# Personnages dessinés (SVG) : Warren Buffett âgé et Warren à 11 ans, d'après le test validé (tests/perso.html).
# Chaque partie animable a un id préfixé (p = préfixe de la scène) : yeux ouverts / fermés, bouches, bras, canette.
# Repère : 400 x 660 px, pieds (bas du buste) à y = 640.

INK = "#0b0f1a"


def boil_filter(p, scale=3.0):
    """Contour « qui vibre » façon dessin animé : la graine du bruit change 12 fois par seconde (voir boil_tl)."""
    return (f'<filter id="{p}-boil" x="-5%" y="-5%" width="110%" height="110%">'
            f'<feTurbulence id="{p}-turb" type="fractalNoise" baseFrequency="0.03" numOctaves="1" seed="1"/>'
            f'<feDisplacementMap in="SourceGraphic" scale="{scale}"/></filter>')


def boil_tl(p, t0, t1, fps=12):
    """Lignes GSAP : graine du bruit déterministe, image par image (12 i/s)."""
    out, k, t = [], 0, t0
    while t < t1:
        out.append(f'tl.set("#{p}-turb", {{attr: {{seed: {k % 9 + 1}}}}}, {t:.3f});')
        k += 1; t += 1 / fps
    return "\n".join(out)


def buffett(p, arm=False, can=False):
    body = f'''
  <g id="{p}-body">
    <path d="M60 520 Q70 430 150 410 L250 410 Q330 430 340 520 L345 640 L55 640 Z" fill="#1d2a44" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M120 418 L200 520 L280 418" fill="none" stroke="{INK}" stroke-width="5"/>
    <g stroke="#3a4a6a" stroke-width="2" opacity=".7"><path d="M95 450 L90 640"/><path d="M130 440 L128 640"/><path d="M270 440 L272 640"/><path d="M305 450 L310 640"/></g>
    <path d="M150 410 L200 505 L250 410 Z" fill="#fbfbf7" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M150 408 L178 455 L200 418 L222 455 L250 408" fill="#fbfbf7" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>
    <path d="M190 422 L210 422 L216 440 L208 448 L222 560 L200 588 L178 560 L192 448 L184 440 Z" fill="#c5203a" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>
    <g fill="#8e1328"><circle cx="200" cy="470" r="3"/><circle cx="194" cy="495" r="3"/><circle cx="206" cy="518" r="3"/><circle cx="198" cy="542" r="3"/></g>
  </g>'''
    head = f'''
  <g id="{p}-head">
    <path d="M92 214 Q58 206 56 246 Q56 290 96 296" fill="#f1b9a0" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M308 214 Q342 206 344 246 Q344 290 304 296" fill="#f1b9a0" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M70 236 Q78 230 84 248 M330 236 Q322 230 316 248" fill="none" stroke="#c98d77" stroke-width="4" stroke-linecap="round"/>
    <path d="M96 190 Q96 92 200 88 Q304 92 304 190 L308 268 Q316 330 290 368 Q262 404 200 410 Q138 404 110 368 Q84 330 92 268 Z" fill="#f6c6ad" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M156 404 Q200 428 244 404" fill="none" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>
    <path d="M146 128 Q200 116 254 128 M154 146 Q200 136 246 146" fill="none" stroke="#d99b84" stroke-width="4" stroke-linecap="round"/>
    <ellipse cx="126" cy="296" rx="26" ry="15" fill="#ee9c8a" opacity=".5"/><ellipse cx="274" cy="296" rx="26" ry="15" fill="#ee9c8a" opacity=".5"/>
    <path d="M96 236 Q74 168 98 126 Q110 104 128 98 Q122 120 120 150 Q112 186 112 236 Z" fill="#eceef1" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M304 236 Q326 168 302 126 Q290 104 272 98 Q278 120 280 150 Q288 186 288 236 Z" fill="#eceef1" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M110 118 Q112 70 150 48 Q196 26 248 38 Q296 54 296 116 Q284 100 262 98 Q236 88 206 96 Q182 86 156 94 Q130 98 110 118 Z" fill="#f4f5f7" stroke="{INK}" stroke-width="7" stroke-linejoin="round"/>
    <path d="M140 62 Q196 42 262 56 M128 84 Q200 58 282 84 M170 44 Q160 64 168 84" fill="none" stroke="#b9bfc6" stroke-width="4" stroke-linecap="round"/>
    <path d="M100 150 Q104 180 114 196 M300 150 Q296 180 286 196" fill="none" stroke="#b9bfc6" stroke-width="4" stroke-linecap="round"/>
    <g id="{p}-brows">
      <path d="M112 186 Q140 166 182 174 Q184 182 176 184 Q142 178 118 194 Z" fill="#5c5753" stroke="#3d3936" stroke-width="3" stroke-linejoin="round"/>
      <path d="M288 186 Q260 166 218 174 Q216 182 224 184 Q258 178 282 194 Z" fill="#5c5753" stroke="#3d3936" stroke-width="3" stroke-linejoin="round"/>
    </g>
    <g id="{p}-eyes"><ellipse cx="152" cy="222" rx="9" ry="10" fill="#1a1410"/><ellipse cx="248" cy="222" rx="9" ry="10" fill="#1a1410"/>
      <circle cx="155" cy="219" r="3" fill="#fff"/><circle cx="251" cy="219" r="3" fill="#fff"/></g>
    <path id="{p}-eyesc" d="M138 224 Q152 234 166 224 M234 224 Q248 234 262 224" fill="none" stroke="#1a1410" stroke-width="6" stroke-linecap="round" opacity="0"/>
    <path d="M134 244 Q152 252 170 244 M230 244 Q248 252 266 244" fill="none" stroke="#c98d77" stroke-width="4" stroke-linecap="round"/>
    <g fill="#ffffff" fill-opacity=".14" stroke="#3a2418" stroke-width="11" stroke-linejoin="round">
      <path d="M104 194 Q104 188 116 188 L184 188 Q196 188 194 200 L190 240 Q186 262 162 262 L130 262 Q108 262 106 240 Z"/>
      <path d="M296 194 Q296 188 284 188 L216 188 Q204 188 206 200 L210 240 Q214 262 238 262 L270 262 Q292 262 294 240 Z"/></g>
    <path d="M194 210 Q200 202 206 210" fill="none" stroke="#2b1d16" stroke-width="10"/>
    <path d="M100 200 L74 210" stroke="#2b1d16" stroke-width="9"/><path d="M300 200 L326 210" stroke="#2b1d16" stroke-width="9"/>
    <path d="M112 200 L132 200" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/><path d="M216 200 L236 200" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>
    <path d="M190 250 Q184 278 176 290 Q170 306 188 310 Q200 318 214 310 Q232 306 224 290 Q214 276 210 250" fill="#f3b79c" stroke="{INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>
    <path d="M140 310 Q142 338 160 356" fill="none" stroke="#c98d77" stroke-width="5" stroke-linecap="round"/>
    <path d="M260 310 Q258 338 240 356" fill="none" stroke="#c98d77" stroke-width="5" stroke-linecap="round"/>
    <g id="{p}-msmile"><path d="M146 334 Q200 390 256 334 Q200 356 146 334 Z" fill="#7a1f1f" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>
      <path d="M156 338 Q200 352 246 338 L240 349 Q200 362 162 349 Z" fill="#fff"/></g>
    <g id="{p}-mopen" opacity="0"><ellipse cx="200" cy="348" rx="26" ry="20" fill="#7a1f1f" stroke="{INK}" stroke-width="6"/>
      <path d="M180 341 Q200 334 220 341" fill="none" stroke="#fff" stroke-width="6"/></g>
    <path id="{p}-mcalm" d="M162 344 Q205 366 242 334" fill="none" stroke="{INK}" stroke-width="7" stroke-linecap="round" opacity="0"/>
  </g>'''
    armsvg = f'''
  <g id="{p}-arm" opacity="{1 if arm else 0}">
    <path d="M330 520 Q380 470 372 410" fill="none" stroke="#1d2a44" stroke-width="44" stroke-linecap="round"/>
    <path d="M330 520 Q380 470 372 410" fill="none" stroke="{INK}" stroke-width="6" stroke-linecap="round" opacity="0"/>
    <g id="{p}-hand" transform="translate(372 392)" stroke="{INK}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round" fill="#f6c6ad">
      <path d="M-30 10 L-34 -40 Q-34 -50 -26 -50 Q-18 -50 -18 -40 L-16 -8"/>
      <path d="M-16 -6 L-14 -58 Q-14 -68 -5 -68 Q4 -68 4 -58 L4 -8"/>
      <path d="M4 -8 L8 -56 Q9 -66 18 -65 Q26 -64 25 -54 L22 -4"/>
      <path d="M22 -2 L30 -38 Q33 -47 40 -45 Q47 -42 44 -33 L36 10"/>
      <path d="M-32 0 Q-36 36 0 40 Q34 38 36 6 L36 -4 L-30 -6 Z"/>
      <path d="M-30 14 Q-52 0 -56 -16 Q-58 -26 -48 -26 Q-40 -24 -30 -4"/>
    </g>
  </g>'''
    cansvg = f'''
  <g id="{p}-can" opacity="{1 if can else 0}">
    <g transform="translate(250 470) rotate(-8)">
      <rect x="0" y="0" width="70" height="120" rx="10" fill="#D7263D" stroke="{INK}" stroke-width="7"/>
      <rect x="6" y="6" width="58" height="10" fill="#c9ccd1"/>
      <path d="M10 70 Q35 50 60 70" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"/>
    </g>
    <circle cx="270" cy="540" r="28" fill="#f6c6ad" stroke="{INK}" stroke-width="7"/>
  </g>'''
    return (f'<svg id="{p}-svg" viewBox="0 0 400 660" width="400" height="660" overflow="visible">'
            f'<defs>{boil_filter(p)}</defs><g filter="url(#{p}-boil)">{body}{armsvg}{head}{cansvg}</g></svg>')


def kid(p):
    """Warren à 11 ans (1942) : cheveux bruns relevés, grandes oreilles, certificat de 3 actions."""
    return f'''<svg id="{p}-svg" viewBox="0 0 400 660" width="400" height="660" overflow="visible">
  <defs>{boil_filter(p)}</defs>
  <g filter="url(#{p}-boil)">
  <path d="M70 540 Q80 450 150 430 L250 430 Q320 450 330 540 L334 640 L66 640 Z" fill="#f4f1e8" stroke="{INK}" stroke-width="8" stroke-linejoin="round"/>
  <path d="M140 432 L150 640 M260 432 L250 640" stroke="#6b4a2b" stroke-width="12"/>
  <path d="M160 430 L200 470 L240 430" fill="#f4f1e8" stroke="{INK}" stroke-width="6"/>
  <g id="{p}-head">
  <ellipse cx="92" cy="260" rx="30" ry="40" fill="#f6c6ad" stroke="{INK}" stroke-width="8"/>
  <ellipse cx="308" cy="260" rx="30" ry="40" fill="#f6c6ad" stroke="{INK}" stroke-width="8"/>
  <path d="M100 210 Q100 110 200 106 Q300 110 300 210 L300 290 Q290 380 200 400 Q110 380 100 290 Z" fill="#f8cfb6" stroke="{INK}" stroke-width="8"/>
  <path d="M96 222 Q80 120 150 84 Q210 60 270 86 Q316 114 304 222 Q298 160 276 146 Q246 150 220 138 Q190 150 160 140 Q130 150 112 170 Z" fill="#4a3220" stroke="{INK}" stroke-width="8" stroke-linejoin="round"/>
  <path d="M140 100 Q190 80 250 92 M150 120 Q200 100 270 118" fill="none" stroke="#7a5638" stroke-width="5" stroke-linecap="round"/>
  <g id="{p}-eyes"><ellipse cx="155" cy="232" rx="11" ry="13" fill="#1a1410"/><ellipse cx="245" cy="232" rx="11" ry="13" fill="#1a1410"/>
  <circle cx="159" cy="228" r="4" fill="#fff"/><circle cx="249" cy="228" r="4" fill="#fff"/></g>
  <path id="{p}-eyesc" d="M142 234 Q155 244 168 234 M232 234 Q245 244 258 234" fill="none" stroke="#1a1410" stroke-width="6" stroke-linecap="round" opacity="0"/>
  <path d="M130 196 Q155 184 178 194 M222 194 Q245 184 270 196" fill="none" stroke="#5a3d22" stroke-width="9" stroke-linecap="round"/>
  <path d="M195 250 Q188 282 186 290 Q200 298 214 290" fill="none" stroke="{INK}" stroke-width="6" stroke-linecap="round"/>
  <path d="M160 322 Q200 360 240 322 Q200 338 160 322 Z" fill="#7a1f1f" stroke="{INK}" stroke-width="6" stroke-linejoin="round"/>
  <ellipse cx="135" cy="300" rx="20" ry="11" fill="#ee9c8a" opacity=".6"/><ellipse cx="265" cy="300" rx="20" ry="11" fill="#ee9c8a" opacity=".6"/>
  </g>
  <g id="{p}-cert" data-layout-ignore>
    <g transform="translate(200 480) rotate(6)">
      <rect x="-118" y="-64" width="236" height="138" rx="6" fill="#efe2b8" stroke="{INK}" stroke-width="7"/>
      <rect x="-104" y="-50" width="208" height="110" fill="none" stroke="#2E7D4F" stroke-width="5"/>
      <text x="0" y="-14" text-anchor="middle" font-weight="900" font-size="30" fill="#2E7D4F" font-family="Playfair Display">3 ACTIONS</text>
      <text x="0" y="22" text-anchor="middle" font-weight="700" font-size="20" fill="{INK}" font-family="Playfair Display">Cities Service · 1942</text>
    </g>
  </g>
  </g>
</svg>'''
