// The whole set as one three.js scene: shader sky + painted backdrop, Commercial Street (cobbles), brick tenements,
// quay and harbour, the tank, the elevated railway, the firehouse, cargo, the wave and pool, the kitchen mini-set,
// the court props, the cast (docker, rescuer, horses) and 2D effects. update(id, f, cam) poses everything for shot
// `id` at frame f (pure function of id + f).
import * as THREE from "three";
import { Batch, boxGeo, V, lam, house, quad } from "./build";
import { cobbleHD, planksHD, stoneHD, ctex, rng } from "./paint";
import { Pen, Outfit } from "./toon";
import { TONE, CHAR, untone } from "./shade";
import { NOINK } from "./ink";
import { Pool, Actor, Fx, SU } from "./sprites";
import { drawDocker, Pose, DOCKER, RESCUER, ARMS, armPts, skeleton, HandProp } from "./docker";
import { drop, splash, rivet, spark, sparkle, swirl, horse } from "./fxdraw";
import { Tank, ElRail, Firehouse, cargo, Thermometer, Kitchen, Court, newsTex, crateMat } from "./props";
import { Wave } from "./wave";
import { Backdrop } from "./backdrop";
import { lightState } from "./lightmix";
import {
  FPS, SHOTS, camAt, lightAt, waveAt, smooth, lerp, clamp01, easeOut, V3, HERO, KITCHEN, TANK, TANK_R, RIVETS, wordF, SF,
} from "./story";

const S_ = (n: number) => SHOTS[n - 1];
const BODY = (() => { const g = new THREE.PlaneGeometry(600 * SU, 1000 * SU); g.translate(0, (975 - 500) * SU, 0); return g; })();
/** horse card: 1000 x 1000 design, hooves at y = 880 -> world y 0, 3.2 m square */
const HORSE = (() => { const g = new THREE.PlaneGeometry(3.2, 3.2); g.translate(0, 0.38 * 3.2, 0); return g; })();
/** canvas size by camera distance (sized for a 720 x 1280 render, upscaled to 1080 x 1920) */
const tier = (d: number): [number, number, number] => (d < 3.2 ? [960, 1600, 1.6] : d < 6.5 ? [600, 1000, 1.0] : d < 16 ? [300, 500, 0.5] : [150, 250, 0.25]);
const q = (v: number, n = 60) => Math.round(v * n) / n;
const blinkAt = (f: number, seed: number) => { const per = 52 + (seed * 17) % 31, k = (f + seed * 13) % per; return k < 4 ? [0.5, 1, 1, 0.5][k] : 0; };

const waterTex = () => ctex("harbour", 512, 512, (g, r) => {
  g.fillStyle = "#2f7fb0"; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { const x = r() * 512, y = r() * 512, w = 30 + r() * 60; g.strokeStyle = r() < 0.5 ? "rgba(160,220,240,0.7)" : "rgba(20,60,110,0.5)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + w / 2, y - 6, x + w, y); g.stroke(); }
});
const skyMaterial = () => new THREE.ShaderMaterial({
  uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
  vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP;
    void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
      vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el)); c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el));
      gl_FragColor = vec4(c, 1.0); }`,
  side: THREE.BackSide, depthWrite: false, fog: false,
});

type Place = { key: string; draw: (p: Pen) => void; x: number; y: number; z: number; geo?: THREE.BufferGeometry; mirror?: boolean; size: [number, number, number] };
type FxP = { key: string; cw: number; ch: number; draw: (p: Pen) => void; x: number; y: number; z: number; w: number; h: number; flat?: boolean; rot?: number };

export class World {
  root = new THREE.Group();
  private pool = new Pool();
  private actors: Actor[] = []; private fxs: Fx[] = [];
  private hemi: THREE.HemisphereLight; private sun: THREE.DirectionalLight;
  private sky: THREE.Mesh; private skyMat: THREE.ShaderMaterial; private fog = new THREE.Fog("#bccbec", 25, 300);
  private backdrop: Backdrop; private tank: Tank; private el: ElRail; private fire: Firehouse; private thermo: Thermometer;
  private kitchen: Kitchen; private court: Court; private wave: Wave;
  private news: THREE.Mesh; private rope: THREE.Mesh; private plank: THREE.Mesh; private ladder: THREE.Group;
  private sunCache = new Map<number, THREE.Vector3>();

  constructor() {
    const R = this.root;
    this.skyMat = skyMaterial();
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat);
    this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK); R.add(this.sky);
    this.hemi = new THREE.HemisphereLight("#cfe6ff", "#6c5c8c", 1.1);
    this.sun = new THREE.DirectionalLight("#fff0d6", 2.6); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.hemi, this.sun, this.sun.target);
    this.backdrop = new Backdrop(R, new THREE.Vector3(10, 0, -10));

    // ---- ground: street cobbles, kerbs, quay, wharf planks, harbour water ----
    const b = new Batch();
    const cob = lam("cobbleHD", () => ({ map: cobbleHD() })), quay = lam("quayStone", () => ({ map: stoneHD("quayHD", ["#b9ab96", "#ad9f8a", "#c3b6a1", "#a49681"], "#8a7c69") }));
    const plank = lam("wharf", () => ({ map: planksHD() })), kerb = lam("kerb", () => ({ map: stoneHD("copeHD") }));
    const up = (x0: number, x1: number, z0: number, z1: number, y: number, mat: THREE.Material, tile: number) =>
      b.add(quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0), (x1 - x0) / tile, (z1 - z0) / tile), mat);
    up(-110, 130, -7, 7, 0, cob, 4);
    up(-110, 130, -46, -7.6, 0, quay, 6);
    up(-110, 130, 7.6, 40, 0, quay, 6);
    up(-110, 130, -54, -46, 0.02, plank, 4);
    for (const z of [-7.6, 7]) b.add(boxGeo(V(-110, 0, z), V(130, 0.16, z + 0.6), 2), kerb);
    // tenements on the north side, fronts facing the street (-z)
    const r = rng(19);
    for (let x = -70; x < 110;) { const w = [8, 9, 10][Math.floor(r() * 3)], h = [9.8, 11.2, 12.6][Math.floor(r() * 3)]; house(b, x + w / 2, 7.6 + 5, Math.PI, w, 10, h, [7, 2, 7, 5, 7, 0][Math.floor(r() * 6)]); x += w + 0.2; }
    // warehouses on the quay west of the tank, fronts facing the street (+z)
    for (let x = -70; x < 2;) { const w = [10, 12][Math.floor(r() * 2)], h = [8.4, 9.8][Math.floor(r() * 2)]; house(b, x + w / 2, -14 - 5, 0, w, 10, h, [7, 6, 2][Math.floor(r() * 3)]); x += w + 1.5; }
    for (let x = 70; x < 120;) { const w = 10, h = 8.4; house(b, x + w / 2, -14 - 5, 0, w, 10, h, 7); x += w + 2; }
    // wharf pilings
    for (let x = -100; x < 120; x += 4) b.add(new THREE.CylinderGeometry(0.22, 0.22, 3, 8).translate(x, -1, -54), lam("piling", () => ({ color: "#6a4a30" })));
    b.build(R);
    const water = new THREE.Mesh(new THREE.PlaneGeometry(1400, 600).rotateX(-Math.PI / 2), lam("harbourWater", () => ({ map: (() => { const t = waterTex().clone(); t.repeat.set(60, 26); t.needsUpdate = true; return t; })() })));
    water.position.set(0, -0.8, -354); water.receiveShadow = true; R.add(water);

    // ---- props ----
    this.tank = new Tank(R);
    this.el = new ElRail(R);
    this.fire = new Firehouse(R);
    cargo(R, [
      { at: [13, 0, -12], n: 9, seed: 3 }, { at: [30, 0, -11], n: 8, seed: 5 }, { at: [6, 0, -9.5], n: 6, seed: 7 },
      { at: [-9, 0, 5.2], n: 3, seed: 9 }, { at: [40, 0, 5.6], n: 5, seed: 11 }, { at: [-22, 0, -9.6], n: 6, seed: 13 },
    ]);
    // stage crates (S11 lookout, S16 court table + docker's perch)
    const sb = new Batch(), crate = crateMat();
    for (const [x, z, s] of [[-9.2, 4.4, 1.0], [14.2, -7.2, 1.0], [16.8, -7.7, 1.0], [-9.0, 4.2 - 1.05, 0.95]] as const)
      sb.add(new THREE.BoxGeometry(s, s, s), crate, new THREE.Matrix4().makeTranslation(x, s / 2, z));
    sb.build(R);
    this.thermo = new Thermometer(R, [HERO[0] + 1.9, 0, HERO[2] - 0.8]);
    this.kitchen = new Kitchen(R);
    this.court = new Court(R, [14.2, 1.0, -7.2], [15.5, 0.6, -7.0]);
    this.wave = new Wave(R);
    // newspaper, rescue plank and rope, painter's ladder
    this.news = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 1.0), lam("news", () => ({ map: newsTex(), side: THREE.DoubleSide })));
    this.news.castShadow = true; R.add(this.news);
    this.plank = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 0.5), lam("wharf", () => ({ map: planksHD() })));
    this.plank.position.set(HERO[0] + 2.6, 0.66, HERO[2] - 0.1); this.plank.rotation.y = 0.3; R.add(this.plank);
    this.rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 8), lam("rope", () => ({ color: "#d8c08a" })));
    R.add(this.rope);
    this.ladder = new THREE.Group();
    const lb = new Batch(), wood = lam("ladder", () => ({ color: "#a87a48" }));
    for (const s of [-0.28, 0.28]) lb.add(boxGeo(V(s - 0.04, 0, -0.04), V(s + 0.04, 5.2, 0.04)), wood);
    for (let y = 0.35; y < 5.1; y += 0.42) lb.add(boxGeo(V(-0.28, y - 0.03, -0.03), V(0.28, y + 0.03, 0.03)), wood);
    lb.build(this.ladder);
    this.ladder.position.set(17.0, 0, -9.95); this.ladder.rotation.set(-0.18, -0.35, 0); R.add(this.ladder);
  }

  private actor(i: number, geo: THREE.BufferGeometry = BODY) { while (this.actors.length <= i) this.actors.push(new Actor(this.root, geo)); const a = this.actors[i]; if (a.mesh.geometry !== geo) a.mesh.geometry = geo; return a; }
  private fx(i: number) { while (this.fxs.length <= i) this.fxs.push(new Fx(this.root)); return this.fxs[i]; }

  /** sun direction toward the sun, camera-relative per preset (az from the shot camera's forward), frozen per shot */
  private shotSun(id: number, az: number, el: number, base: string) {
    const key = id * 10 + (base === "golden" ? 2 : base === "night" ? 1 : 0);
    let d = this.sunCache.get(key);
    if (!d) {
      const c = camAt(id, SHOTS[id - 1].a), fwd = V(c.look[0] - c.pos[0], 0, c.look[2] - c.pos[2]).normalize();
      const a = THREE.MathUtils.degToRad(az), e = THREE.MathUtils.degToRad(el);
      const h = fwd.clone().applyAxisAngle(V(0, 1, 0), -a);
      d = V(h.x * Math.cos(e), Math.sin(e), h.z * Math.cos(e)).normalize();
      this.sunCache.set(key, d);
    }
    return d;
  }

  update(id: number, f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const t = f / FPS, s = SHOTS[id - 1];
    // ---- camera ----
    const c = camAt(id, f);
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(THREE.MathUtils.degToRad(c.roll));
    cam.fov = c.fov; cam.near = 0.15; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    cam.layers.enable(NOINK);
    const focus = V(...c.look), dist = cam.position.distanceTo(focus);
    // ---- light ----
    const ls = lightAt(f), { L, look } = lightState(ls.base, ls.k);
    const baseName = ls.base === "golden" ? "golden" : ls.k > 0.5 ? "night" : "day";
    const sunDir = this.shotSun(id, L.az, L.el, baseName);
    this.hemi.color.set(L.sky); this.hemi.groundColor.set(L.ground); this.hemi.intensity = L.hemiI;
    this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI;
    const Rr = THREE.MathUtils.clamp(dist * 1.2 + 8, 12, 70);
    this.sun.position.copy(focus).addScaledVector(sunDir, 220); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera; sc.left = -Rr; sc.right = Rr; sc.top = Rr; sc.bottom = -Rr; sc.near = 20; sc.far = 480; sc.updateProjectionMatrix();
    this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift);
    TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...look.bounce); TONE.uSat.value = look.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms;
    look.sky.c.forEach((h, i) => untone(h, su["c" + i].value));
    const e = look.sky.e.map((deg) => THREE.MathUtils.degToRad(deg)); su.e.value.set(e[1], e[2], e[3], e[4]);
    this.sky.position.copy(cam.position);
    untone(L.fog, this.fog.color); this.fog.near = L.fogNear; this.fog.far = L.fogFar; scene.fog = this.fog; scene.background = null;
    this.backdrop.set(ls.base, ls.k);
    // ---- props per shot ----
    const ws = waveAt(f);
    const paintU = id < 5 ? 0 : id === 5 ? clamp01((f - s.a) / (s.b - s.a)) * 0.9 + 0.08 : 1;
    const bulge = id === 4 ? 0.012 * Math.sin(t * 16) * smooth((f - s.a) / 10) : 0;
    this.tank.state(ws.burst, paintU, bulge);
    this.tank.root.visible = id !== 17;
    const bendU = id >= 8 && id < 17 ? (id === 8 ? smooth((f - wordF(8, "bends")) / 18) : 1) : 0;
    this.el.bend(28, 46, bendU);
    const crushU = id >= 8 && id < 17 ? (id === 8 ? smooth((f - wordF(8, "crushes")) / 14) : 1) : 0;
    this.fire.crush(crushU);
    const pop = id === 10 ? easeOut((f - (s.a + 8)) / 10) * (1 + 0.15 * Math.sin(Math.min(1, (f - s.a - 8) / 14) * Math.PI)) : id === 11 ? 1 : 0;
    this.thermo.set(id === 11 ? lerp(0.25, 0.75, smooth((f - s.a) / 60)) : 0.25, pop);
    this.kitchen.g.visible = id === 12;
    if (id === 12) this.kitchen.set(smooth((f - s.a - 4) / 14), smooth((f - wordF(12, "same")) / 12));
    this.court.g.visible = id === 16;
    if (id === 16) { const hit = wordF(16, "court"); this.court.strike(f < hit - 8 ? 0 : f < hit ? smooth((f - hit + 8) / 8) : 1 - 0.3 * smooth((f - hit) / 20)); }
    this.wave.update(ws, t);
    this.ladder.visible = id === 5;
    const nf = wordF(15, "company") - 2;
    this.news.visible = id === 15 || id === 16;
    if (this.news.visible) {
      const u = clamp01((f - nf) / 22);
      this.news.position.set(HERO[0] + 1.2 + 0.4 * (1 - u), lerp(2.8, ws.pool + 0.03, easeOut(u)), HERO[2] + 1.0);
      this.news.rotation.set(-Math.PI / 2 * easeOut(u) - 0.3 * (1 - u), 0, 0.4 + 2.2 * (1 - u));
    }
    this.plank.visible = id === 14;

    // ---- cast + effects ----
    const right = V(0, 0, 0).setFromMatrixColumn(cam.matrixWorld, 0);
    const places: Place[] = [], fxs: FxP[] = [];
    const light2D = () => { const sx = sunDir.dot(right), sy = -sunDir.y; return Math.round(Math.atan2(sy, sx) / (Math.PI / 4)) * (Math.PI / 4); };
    const person = (x: number, y: number, z: number, P: Pose, who = "d", o: Outfit = DOCKER) => {
      const d = cam.position.distanceTo(V(x, y + 1.2, z)), [w, h, k] = tier(d);
      const P2: Pose = { ...P, light: light2D(), o, seed: who === "d" ? 3 : 5, blink: P.blink ?? blinkAt(f, who === "d" ? 3 : 7) };
      const key = `${who}|${JSON.stringify(P2, (_k, v) => (typeof v === "number" ? q(v) : v === o ? undefined : v))}`;
      places.push({ key, x, y, z, draw: (p) => drawDocker(p, P2), size: [w, h, k] });
      return P2;
    };
    /** world position of a hand of a placed puppet (card faces the camera) */
    const handW = (x: number, y: number, z: number, P: Pose, side: -1 | 1) => {
      const [, , Hd] = armPts(P, side); void skeleton;
      return V(x, y, z).addScaledVector(right, (Hd[0] - 300) * SU).add(V(0, (975 - Hd[1]) * SU, 0));
    };
    const H = HERO, hold = (p: HandProp): Partial<Pose> => ({ armR: ARMS.hold, propR: p });
    if (id === 1) person(H[0], 0, H[2], { mood: "happy", ...hold("sandwich"), armL: ARMS.hang, look: 0.3 });
    if (id === 2) person(15.6, 0, -3.6, { mood: "neutral", headTilt: -6, look: 0.6, armL: ARMS.hang, armR: ARMS.hips });
    if (id === 3) {
      const P = person(19.3, 0, -9.4, { mood: "happy", armR: { a: 125, e: 35 }, propR: "cup", armL: ARMS.hips });
      const cup = handW(19.3, 0, -9.4, P, 1).add(V(0, 0.06, 0));
      for (let k = 0; k < 4; k++) {
        const ph = ((f - s.a) / 26 + k / 4) % 1, y = lerp(cup.y + 1.6, cup.y + 0.05, ph * ph);
        fxs.push({ key: "drop", cw: 128, ch: 128, draw: drop, x: cup.x, y, z: cup.z - 0.05, w: 0.09, h: 0.11 });
      }
    }
    if (id === 4) person(15.5, 0, -5.2, { mood: "nervous", armL: { a: 30, e: 40 }, armR: { a: 30, e: 40 }, look: 0.5 });
    if (id === 5) person(17.15, 1.3, -9.7, { mood: "confused", legs: "ladder", armR: { a: 150, e: 20 }, propR: "brush", armL: { a: 60, e: 70 } });
    if (id === 6) {
      if (f > RIVETS[4] - 4) person(16.8, 0, -5.6, { mood: "shocked", armL: ARMS.raise, armR: ARMS.raise });
      RIVETS.forEach((rf, k) => {
        const u = (f - rf) / 16; if (u < 0 || u > 1.2) return;
        const th = 0.08 + 0.05 * k, y0 = 5.4 + 0.35 * ((k * 3) % 4), o = this.tank.at(th, y0);
        const dir = cam.position.clone().sub(o).normalize().add(V(0.25 * (k % 2 ? 1 : -1), 0.15, 0)).normalize();
        const p = o.clone().addScaledVector(dir, 5.5 * u).add(V(0, -2.2 * u * u, 0));
        fxs.push({ key: "rivet", cw: 128, ch: 128, draw: rivet, x: p.x, y: p.y, z: p.z, w: 0.28, h: 0.28, rot: u * 8 });
        if (u < 0.3) fxs.push({ key: `spark${Math.round(u * 20)}`, cw: 256, ch: 256, draw: (pp) => spark(pp, u / 0.3), x: o.x, y: o.y, z: o.z + 0.1, w: 1.6, h: 1.6 });
      });
    }
    if (id === 7) {
      const u = (f - s.a) / (s.b - s.a);
      person(lerp(-2, -11.5, u), 0, 1.4, { mood: "shouting", legs: "run", phase: t * 2.3, armL: ARMS.up, armR: ARMS.up, lean: -4 });
      for (let k = 0; k < 6; k++) { // splashes riding the front
        const th = -1.0 + k * 0.3, R = ws.R + 0.2, x = TANK[0] + R * Math.sin(th), z = TANK[2] + R * Math.cos(th), ph = ((t * 1.7 + k * 0.37) % 1);
        fxs.push({ key: `spl${Math.round(ph * 12)}|${k % 3}`, cw: 512, ch: 512, draw: (p) => splash(p, ph, k), x, y: ws.H * 0.7, z, w: 3.2, h: 3.2 });
      }
    }
    if (id === 8) {
      for (const [hx, hz, coat] of [[39.5, -6.5, "#8a5a36"], [45.5, -5.2, "#5b3a2a"]] as const) {
        const d = cam.position.distanceTo(V(hx, 1, hz)), w = d < 10 ? 600 : 300;
        places.push({ key: `horse|${coat}|${w}`, x: hx, y: Math.min(0, ws.pool - 1.2), z: hz, geo: HORSE, mirror: hx > 42, draw: (p) => horse(p, coat), size: [w, w, w / 1000] });
      }
    }
    if (id === 9) person(H[0], 0, H[2], { mood: "confused", ...hold("jar"), armL: ARMS.scratch, question: true });
    if (id === 10) person(H[0], 0, H[2], { mood: "neutral", armR: ARMS.point, armL: ARMS.hang, look: 0.8 });
    if (id === 11) person(-9.1, 1.0, 4.3, { mood: "neutral", armL: ARMS.hips, armR: ARMS.hips, look: 0.7 });
    if (id === 12) {
      const sameF = wordF(12, "same");
      person(KITCHEN[0] + 0.35, 0, KITCHEN[2] - 1.3, f < sameF ? { mood: "confused", armL: ARMS.point, armR: ARMS.hang, look: -0.8 } : { mood: "happy", armR: ARMS.point, armL: ARMS.hips, look: 0.8 });
    }
    if (id >= 13 && id <= 15) {
      const sink = -0.55 * smooth((f - S_(13).a) / 60) - (id > 13 ? 0.55 : 0) * (id > 13 ? 1 : 0) + (id > 13 ? 0.55 : 0);
      const P = person(H[0], Math.min(0, sink), H[2], id === 15 ? { mood: "confused", armL: ARMS.out, armR: ARMS.hang } : { mood: "nervous", armL: ARMS.out, armR: id === 14 ? { a: 120, e: 10 } : ARMS.out, look: id === 14 ? 0.8 : 0 });
      if (id === 14) {
        const rx = H[0] + 2.7, rz = H[2] - 0.2, RP = person(rx, 0.71, rz, { mood: "shouting", armL: { a: 60, e: 20 }, armR: { a: 70, e: 15 }, lean: 6, look: -0.8 }, "r", RESCUER);
        const a = handW(H[0], Math.min(0, sink), H[2], P, 1), b = handW(rx, 0.71, rz, RP, -1);
        const mid = a.clone().add(b).multiplyScalar(0.5), len = a.distanceTo(b);
        this.rope.visible = true; this.rope.position.copy(mid); this.rope.scale.set(1, len, 1);
        this.rope.quaternion.setFromUnitVectors(V(0, 1, 0), b.clone().sub(a).normalize());
      }
      const fr = ws.frost;
      for (let k = 0; k < 14; k++) {
        const a = k * 2.399, rr = 0.6 + (k % 5) * 0.55, x = H[0] + Math.cos(a) * rr, z = H[2] + Math.sin(a) * rr * 0.8, tw = 0.5 + 0.5 * Math.sin(t * 5 + k);
        if (fr * tw > 0.15) fxs.push({ key: `spk${Math.round(fr * tw * 8)}`, cw: 256, ch: 256, draw: (p) => sparkle(p, fr * tw), x, y: ws.pool + 0.05, z, w: 0.22, h: 0.22 });
      }
    }
    if (id !== 14) this.rope.visible = false;
    if (id === 16) person(16.9, 1.0, -7.75, { mood: "neutral", armL: ARMS.point, armR: ARMS.hips, look: -0.6 });
    if (id === 17) {
      person(H[0], 0, H[2], { mood: "happy", headTilt: -9, armL: ARMS.hips, armR: ARMS.hips, blink: 1 });
      for (let k = 0; k < 7; k++) {
        const ph = (t * 0.45 + k / 7) % 1, x = H[0] - 2.2 + k * 0.75, z = H[2] - 1.2 + (k % 3) * 0.6;
        fxs.push({ key: `sw${Math.round(ph * 20)}|${k % 3}`, cw: 256, ch: 512, draw: (p) => swirl(p, ph * 6 + k), x, y: 0.4 + ph * 2.2, z, w: 0.32, h: 0.64 });
      }
    }
    // ---- bind sprites ----
    let ai = 0;
    const used: Actor[] = [];
    for (const p of places) {
      const a = this.actor(ai++, p.geo ?? BODY), [w, h, k] = p.size;
      a.r = this.pool.req(p.key, w, h, k, p.draw);
      a.mesh.visible = true; a.mesh.position.set(p.x, p.y, p.z);
      a.mesh.rotation.set(0, Math.atan2(cam.position.x - p.x, cam.position.z - p.z), 0);
      a.mesh.scale.set(p.mirror ? -1 : 1, 1, 1);
      a.mesh.castShadow = baseName === "golden";
      used.push(a);
    }
    for (let i = ai; i < this.actors.length; i++) this.actors[i].mesh.visible = false;
    let fi = 0;
    const fused: Fx[] = [];
    for (const p of fxs) {
      const e2 = this.fx(fi++);
      e2.r = this.pool.req(p.key, p.cw, p.ch, 1, p.draw); e2.use(false);
      e2.mesh.visible = true; e2.mesh.position.set(p.x, p.y, p.z);
      if (p.flat) e2.mesh.rotation.set(-Math.PI / 2, 0, p.rot ?? 0); else { e2.mesh.quaternion.copy(cam.quaternion); e2.mesh.rotateZ(p.rot ?? 0); }
      e2.mesh.scale.set(p.w, p.h, 1);
      fused.push(e2);
    }
    for (let i = fi; i < this.fxs.length; i++) this.fxs[i].mesh.visible = false;
    this.pool.flush();
    for (const a of used) a.bind();
    for (const e2 of fused) e2.bind();
    void TANK_R; void SF;
    return places.length && !places[0].geo ? V(places[0].x, places[0].y + 1.45, places[0].z) : focus;
  }
}
