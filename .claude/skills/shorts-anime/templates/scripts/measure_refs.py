#!/usr/bin/env python3
"""Per-frame measurements of a reference short (any resolution, vertical).

Usage:  python -I measure_refs.py <video.mp4> <out_dir>
Writes <out_dir>/<name>_frames.json : one record per frame with
  - cut metrics   : mad (mean abs diff, 0-1), hcorr (HSV histogram correlation with previous frame)
  - camera        : tx, ty (px/frame at the CENTER, rescaled to 1080x1920), zoom (scale-1 per frame),
                    rot (deg/frame), speed (|t| + |zoom| * 1101 px, i.e. zoom expressed at the frame corner),
                    inl (RANSAC inlier ratio), npts
  - grade         : luma mean/std/p2/p5/p50/p95/p98, sat (HSV S mean), c50/c90 (CIELAB chroma), colorful (Hasler)
  - roll          : median tilt (deg) of long near-vertical line segments (approx. camera roll)
  - caption       : bbox [x0,y0,x1,y1] in 1080x1920 px of the burned-in word (white + dark outline), letter heights
  - faces (every 5th frame): white bean faces, outline width (px @1080) and face width
  - lines (every 10th frame): widths of thin dark lines (black-hat + coverage), px @1080
All pixel values are rescaled to a 1080-px-wide frame so different sources compare directly.
"""
import sys, json, math, os
import numpy as np
import cv2

CAP_BAND = (0.58, 0.82)          # caption band (fraction of height), excluded from camera tracking


def luma(rgb):
    return 0.2126 * rgb[..., 0] + 0.7152 * rgb[..., 1] + 0.0722 * rgb[..., 2]


def grade_stats(bgr):
    rgb = bgr[..., ::-1].astype(np.float32) / 255.0
    y = luma(rgb)
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    lab = cv2.cvtColor(bgr, cv2.COLOR_BGR2LAB).astype(np.float32)
    c = np.hypot(lab[..., 1] - 128, lab[..., 2] - 128)
    R, G, B = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    rg, yb = R - G, 0.5 * (R + G) - B
    colorful = math.hypot(rg.std(), yb.std()) + 0.3 * math.hypot(rg.mean(), yb.mean())
    p = np.percentile(y, [2, 5, 50, 95, 98])
    return dict(lmean=float(y.mean()), lstd=float(y.std()), p2=float(p[0]), p5=float(p[1]), p50=float(p[2]),
                p95=float(p[3]), p98=float(p[4]), sat=float(hsv[..., 1].mean() / 255), c50=float(np.median(c)),
                c90=float(np.percentile(c, 90)), colorful=float(colorful * 100))


def caption_bbox(bgr, k):
    """White text with a dark outline in the caption band. Returns bbox in 1080-scale px or None."""
    H, W = bgr.shape[:2]
    y0, y1 = int(H * 0.50), int(H * 0.90)
    roi = bgr[y0:y1]
    mx = roi.max(axis=2).astype(np.int16)
    mn = roi.min(axis=2).astype(np.int16)
    white = ((mn > 215) & (mx - mn < 30)).astype(np.uint8)
    dark = (mx < 70).astype(np.uint8)
    near_dark = cv2.dilate(dark, np.ones((5, 5), np.uint8))
    n, lab, st, cen = cv2.connectedComponentsWithStats(white, 8)
    keep = []
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if a < 6 or h < 0.006 * H or h > 0.05 * H or w > 0.12 * W:
            continue
        comp = lab[y:y + h, x:x + w] == i
        ring = cv2.dilate(comp.astype(np.uint8), np.ones((3, 3), np.uint8)) - comp.astype(np.uint8)
        if ring.sum() == 0:
            continue
        if near_dark[y:y + h, x:x + w][ring > 0].mean() < 0.7:
            continue
        keep.append((x, y, w, h, cen[i][1]))
    keep = [c for c in keep if c[3] >= 0.012 * H]       # letters, not specks
    if len(keep) < 2:
        return None
    # one text line: the group of components (vertical centres within 0.02 H) with the most letter area
    best = None
    for c0 in keep:
        grp = [c for c in keep if abs(c[4] - c0[4]) < 0.02 * H]
        area = sum(c[2] * c[3] for c in grp)
        if len(grp) >= 2 and (best is None or area > best[0]):
            best = (area, grp)
    if best is None:
        return None
    line = best[1]
    xs0 = min(c[0] for c in line); xs1 = max(c[0] + c[2] for c in line)
    ys0 = min(c[1] for c in line); ys1 = max(c[1] + c[3] for c in line)
    cx = (xs0 + xs1) / 2
    if abs(cx - W / 2) > 0.12 * W:           # captions are centred
        return None
    hs = sorted(c[3] for c in line)
    return dict(bbox=[xs0 * k, (ys0 + y0) * k, xs1 * k, (ys1 + y0) * k], hmax=hs[-1] * k,
                hmed=float(np.median(hs)) * k, n=len(line))


def roll_estimate(gray, lsd):
    lines = lsd.detect(gray)[0]
    if lines is None:
        return None
    H = gray.shape[0]
    angs, wts = [], []
    for x1, y1, x2, y2 in lines.reshape(-1, 4):
        L = math.hypot(x2 - x1, y2 - y1)
        if L < 0.06 * H:
            continue
        a = math.degrees(math.atan2(x2 - x1, y2 - y1))   # 0 = vertical
        a = (a + 90) % 180 - 90
        if abs(a) < 20:
            angs.append(a); wts.append(L)
    if len(angs) < 3:
        return None
    o = np.argsort(angs); a = np.array(angs)[o]; w = np.array(wts)[o]
    cw = np.cumsum(w)
    return float(a[np.searchsorted(cw, cw[-1] / 2)])


def face_outlines(bgr, k):
    """Big white low-saturation blobs (bean faces). Outline width from normal profiles (FWHM of the ink dip)."""
    H, W = bgr.shape[:2]
    g = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
    white = ((g > 0.80) & (hsv[..., 1] < 40)).astype(np.uint8)
    white = cv2.morphologyEx(white, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    n, lab, st, cen = cv2.connectedComponentsWithStats(white, 8)
    out = []
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if a < 0.0012 * H * W or w < 0.04 * W or h < 0.025 * H:
            continue
        if a / float(w * h) < 0.55:                       # bean / oval blobs only
            continue
        mask = (lab == i).astype(np.uint8)
        cnts, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        c = max(cnts, key=len)[:, 0, :].astype(np.float32)
        if len(c) < 60:
            continue
        # a face has eyes: at least 2 small dark holes inside the filled white shape (rejects toilets, tiles, moons)
        filled = np.zeros_like(mask)
        cv2.drawContours(filled, [c.astype(np.int32)], -1, 1, -1)
        holes = ((filled > 0) & (mask == 0) & (g < 0.35)).astype(np.uint8)
        nh, _, sth, _ = cv2.connectedComponentsWithStats(holes, 8)
        eyes = [j for j in range(1, nh) if 0.002 * a <= sth[j][4] <= 0.08 * a]
        if len(eyes) < 2:
            continue
        hull = cv2.convexHull(c.astype(np.int32))
        if a / max(cv2.contourArea(hull), 1) < 0.9:       # faces are convex
            continue
        face_l = float(np.median(g[mask > 0]))
        ws = []
        step = max(1, len(c) // 80)
        for j in range(0, len(c), step):
            p0, p1 = c[(j - 4) % len(c)], c[(j + 4) % len(c)]
            t = p1 - p0; nrm = np.array([t[1], -t[0]]); nn = np.linalg.norm(nrm)
            if nn == 0:
                continue
            nrm /= nn
            q = c[j] + nrm * 2
            if 0 <= int(q[0]) < W and 0 <= int(q[1]) < H and mask[int(q[1]), int(q[0])]:
                nrm = -nrm                                 # make it point outwards
            ds = np.arange(-2, 14, 0.25)
            pts = c[j][None, :] + ds[:, None] * nrm[None, :]
            if (pts[:, 0] < 0).any() or (pts[:, 0] >= W - 1).any() or (pts[:, 1] < 0).any() or (pts[:, 1] >= H - 1).any():
                continue
            prof = cv2.remap(g, pts[:, 0].reshape(1, -1).astype(np.float32), pts[:, 1].reshape(1, -1).astype(np.float32),
                             cv2.INTER_LINEAR)[0]
            imin = int(np.argmin(prof)); vmin = prof[imin]
            outer = prof[-8:].mean()
            if vmin > 0.30 or outer < vmin + 0.22:        # need a visible dip between face and background
                continue
            lo = (face_l + vmin) / 2; hi = (outer + vmin) / 2
            a_ = [i_ for i_ in range(0, imin) if prof[i_] >= lo]
            b_ = [i_ for i_ in range(imin, len(prof)) if prof[i_] >= hi]
            if not a_ or not b_:
                continue
            ia, ib = a_[-1], b_[0]
            # sub-sample crossings
            fa = ds[ia] + (prof[ia] - lo) / max(prof[ia] - prof[ia + 1], 1e-6) * 0.25
            fb = ds[ib - 1] + (hi - prof[ib - 1]) / max(prof[ib] - prof[ib - 1], 1e-6) * 0.25
            if fb > fa:
                ws.append(fb - fa)
        if len(ws) >= 12:
            out.append(dict(w=float(np.median(ws)) * k, n=len(ws), facew=float(w) * k, faceh=float(h) * k,
                            cx=float(cen[i][0]) * k, cy=float(cen[i][1]) * k, facel=face_l))
    return out


def thin_lines(gray, k, cap):
    """Widths of thin dark lines: black-hat, coverage-weighted area / skeleton length per component."""
    H, W = gray.shape
    g = gray.astype(np.float32) / 255
    bh = cv2.morphologyEx(g, cv2.MORPH_BLACKHAT, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (9, 9)))
    m = (bh > 0.18) & (g < 0.25)
    if cap:
        m[int(H * CAP_BAND[0]):int(H * CAP_BAND[1])] = False
    m = m.astype(np.uint8)
    try:
        skel = cv2.ximgproc.thinning(m * 255) > 0
    except AttributeError:
        from skimage.morphology import skeletonize
        skel = skeletonize(m > 0)
    n, lab, st, _ = cv2.connectedComponentsWithStats(m, 8)
    cov = np.clip(bh / 0.6, 0, 1)
    ws = []
    for i in range(1, n):
        x, y, w, h, a = st[i]
        if max(w, h) < 0.025 * H:
            continue
        sl = (slice(y, y + h), slice(x, x + w))
        comp = lab[sl] == i
        L = (skel[sl] & comp).sum()
        if L < 10:
            continue
        cv_ = cv2.dilate(comp.astype(np.uint8), np.ones((3, 3), np.uint8)) > 0
        ws.append((float(cov[sl][cv_].sum() / L) * k, int(L)))
    return ws


def main(path, outdir):
    os.makedirs(outdir, exist_ok=True)
    name = os.path.splitext(os.path.basename(path))[0]
    cap = cv2.VideoCapture(path)
    W = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH)); H = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    fps = cap.get(cv2.CAP_PROP_FPS)
    k = 1080.0 / W                                     # rescale every px value to a 1080-wide frame
    R = math.hypot(540, 960)                           # corner radius at 1080x1920
    lsd = cv2.createLineSegmentDetector()
    track_mask = np.full((H, W), 255, np.uint8)
    track_mask[int(H * CAP_BAND[0]):int(H * CAP_BAND[1])] = 0
    prev = prevh = prevsmall = None
    recs = []
    i = 0
    while True:
        ok, bgr = cap.read()
        if not ok:
            break
        gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)
        small = cv2.resize(gray, (W // 4, H // 4), interpolation=cv2.INTER_AREA).astype(np.float32) / 255
        hsv = cv2.cvtColor(cv2.resize(bgr, (W // 4, H // 4)), cv2.COLOR_BGR2HSV)
        hist = cv2.calcHist([hsv], [0, 1, 2], None, [24, 8, 8], [0, 180, 0, 256, 0, 256])
        cv2.normalize(hist, hist)
        r = dict(f=i, t=round(i / fps, 4))
        r.update(grade_stats(bgr))
        if prev is not None:
            r['mad'] = float(np.abs(small - prevsmall).mean())
            r['hcorr'] = float(cv2.compareHist(prevh, hist, cv2.HISTCMP_CORREL))
            p0 = cv2.goodFeaturesToTrack(prev, 500, 0.005, 7, mask=track_mask)
            if p0 is not None and len(p0) >= 12:
                p1, s, _ = cv2.calcOpticalFlowPyrLK(prev, gray, p0, None, winSize=(21, 21), maxLevel=4)
                ok_ = s[:, 0] == 1
                if ok_.sum() >= 12:
                    M, inl = cv2.estimateAffinePartial2D(p0[ok_], p1[ok_], method=cv2.RANSAC, ransacReprojThreshold=1.0,
                                                         maxIters=4000, confidence=0.995)
                    if M is not None:
                        sc = math.hypot(M[0, 0], M[1, 0]); rot = math.degrees(math.atan2(M[1, 0], M[0, 0]))
                        c = np.array([W / 2, H / 2]); c2 = M[:, :2] @ c + M[:, 2]
                        tx, ty = (c2 - c) * k
                        r.update(tx=float(tx), ty=float(ty), zoom=float(sc - 1), rot=float(rot),
                                 speed=float(math.hypot(tx, ty) + abs(sc - 1) * R),
                                 inl=float(inl.mean()), npts=int(ok_.sum()))
        rl = roll_estimate(gray, lsd)
        if rl is not None:
            r['roll'] = rl
        cb = caption_bbox(bgr, k)
        if cb:
            r['cap'] = cb
        if i % 5 == 0:
            fo = face_outlines(bgr, k)
            if fo:
                r['faces'] = fo
        if i % 10 == 0:
            r['lines'] = thin_lines(gray, k, True)
        recs.append(r)
        prev, prevh, prevsmall = gray, hist, small
        i += 1
    meta = dict(src=os.path.basename(path), w=W, h=H, fps=fps, frames=i, scale_to_1080=k)
    json.dump(dict(meta=meta, frames=recs), open(os.path.join(outdir, f'{name}_frames.json'), 'w'))
    print(name, i, 'frames', W, 'x', H, fps, 'fps')


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
