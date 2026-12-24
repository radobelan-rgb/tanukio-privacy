globalThis.Ch = globalThis.Ch || {};
// Ch.tanukiNovy: our 3D tanuki (Blender model, 22 Dec 2026) redrawn flat, without outlines, to match Ch.owl.
// Same options as Ch.tanukiCosmos (expr, pose, handL/handR, grip, look, turn, sweat ...), origin at the feet, ~690 units tall at s = 1.
(function () {
  const Ch = globalThis.Ch, TAU = Math.PI * 2;
  const C = { fur: '#A8674C', furL: '#BE7C5C', furD: '#8A4F3C', dark: '#46302F', darkL: '#5C403C', cream: '#FFE3C8', creamD: '#EFC3A2', coat: '#3B3350', coatD: '#2B2440', coatL: '#5E5480', slvL: '#463D5E', slvR: '#342B4C', pants: '#6A5054', pantsD: '#553F46', green: '#1FA36B', greenD: '#14794F', steel: '#E6E2F0', iris: '#E8902B', irisD: '#B8621A', ink: '#1F1420', mouth: '#6E1B33', tongue: '#F0708A' };
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v) => Math.max(0, Math.min(1, v));
  const ell = (c, x, y, rx, ry, f, r = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, rx, ry, r, 0, TAU); c.fill(); };
  const poly = (c, f, d) => { c.fillStyle = f; c.fill(new Path2D(d)); };
  // eyes: top lid 0..1, lid tilt (+ = angry), lower lid, size, pupil. brows: lift, tilt (+ = worried). mouth: see below
  const EX = {
    confident: { lid: 0.3, tilt: 0.1, low: 0.12, pup: 1, brow: [[-2, -0.16], [-16, -0.02]], mouth: 'smirk' },
    sly: { lid: 0.46, tilt: 0.12, low: 0.2, pup: 0.95, brow: [[4, -0.24], [-24, 0.06]], mouth: 'grin' },
    proud: { arc: 1, brow: [[-14, 0.06], [-14, 0.06]], mouth: 'smile' },
    deadpan: { lid: 0.5, tilt: 0, low: 0.05, pup: 0.95, brow: [[8, 0], [2, 0]], mouth: 'flat' },
    realization: { lid: 0, tilt: 0, low: 0, pup: 0.62, big: 1.14, brow: [[-30, 0.2], [-30, 0.2]], mouth: 'o' },
    disappointed: { lid: 0.34, tilt: -0.24, low: 0, pup: 1.2, brow: [[-6, 0.42], [-6, 0.42]], mouth: 'frown' },
    worried: { lid: 0.1, tilt: -0.2, low: 0, pup: 0.85, big: 1.05, brow: [[-16, 0.46], [-16, 0.46]], mouth: 'grit' },
    angry: { lid: 0.34, tilt: 0.34, low: 0.12, pup: 0.85, brow: [[12, -0.4], [12, -0.4]], mouth: 'grit' },
  };
  const HANG = { L: [-158, -178], R: [158, -178] };
  const N = { lean: 0, shL: 0, shR: 0, headRot: 0, headX: 0, headY: 0, tail: 0, handL: HANG.L, handR: HANG.R, gripL: 'relaxed', gripR: 'relaxed', over: 0 };
  const POSES = {
    neutral: {}, proud: { shL: 6, shR: 6, headY: -4, handL: [-126, -220], handR: [126, -220], gripL: 'fist', gripR: 'fist' },
    slump: { shL: -14, shR: -14, headRot: 0.06, headY: 18, tail: 0.8, handL: [-146, -170], handR: [146, -170] },
    tense: { shL: 16, shR: 16, headY: 6, tail: -0.6, handL: [-190, -262], handR: [190, -262], gripL: 'fist', gripR: 'fist' },
    crossed: { headRot: 0.04, handL: [78, -262], handR: [-78, -238], gripL: 'none', gripR: 'fist', over: 1 },
    shrug: { shL: 18, shR: 18, headRot: 0.07, handL: [-214, -350], handR: [214, -350], gripL: 'open', gripR: 'open' },
    wave: { shR: 10, headRot: -0.05, handR: [226, -520], gripR: 'open' }, up: { shL: 10, shR: 10, headY: -6, tail: -0.6, handL: [-222, -520], handR: [222, -520], gripL: 'open', gripR: 'open' },
    point: { handR: [270, -400], gripR: 'point' }, talk: { handR: [206, -360], gripR: 'open' }, hold: { handL: [-66, -270], handR: [66, -270], gripL: 'fist', gripR: 'fist' },
  };
  const res = (p) => { if (p && p.from !== undefined) { const A = res(p.from), B = res(p.to), t = clamp(p.t ?? 0), R = {}; for (const k in N) R[k] = typeof N[k] === 'number' ? lerp(A[k], B[k], t) : Array.isArray(N[k]) ? [lerp(A[k][0], B[k][0], t), lerp(A[k][1], B[k][1], t)] : t < 0.5 ? A[k] : B[k]; return R; } const R = Object.assign({}, N, typeof p === 'string' ? POSES[p] : p); for (const s of ['L', 'R']) R['hand' + s] = R['hand' + s] || HANG[s]; return R; };

  function limb(c, S, P, sd, grip, col, cuff) {
    const U = 104, F = 104, dx = P[0] - S[0], dy = P[1] - S[1], D = Math.hypot(dx, dy) || 1, d = Math.min(D, (U + F) * 0.99), ux = dx / D, uy = dy / D, h = Math.sqrt(Math.max(0, U * U - (d / 2) ** 2)), m = [S[0] + ux * d / 2, S[1] + uy * d / 2];
    const a = [m[0] - uy * h, m[1] + ux * h], b = [m[0] + uy * h, m[1] - ux * h], sc = (q) => q[1] + sd * q[0] * 0.8, E = sc(a) > sc(b) ? a : b, H = [S[0] + ux * d, S[1] + uy * d], an = Math.atan2(H[1] - E[1], H[0] - E[0]);
    // paw first, so the cuff sits over the wrist
    if (grip !== 'none') {
      c.save(); c.translate(H[0], H[1]); c.rotate(an); const f = (x, y, r, l, w) => { c.save(); c.translate(x, y); c.rotate(r); ell(c, l / 2, 0, l / 2 + w / 2, w / 2, C.dark); c.restore(); };
      if (grip === 'open') for (const r of [-0.55, -0.02, 0.5]) f(28, r * 34, r * 0.8, 34, 22);
      if (grip === 'point') f(30, -8, 0, 46, 20); if (grip === 'relaxed') for (const r of [-0.4, 0, 0.4]) f(26, r * 36, r * 0.3, 20, 21);
      f(6, -sd * 26, -sd * (grip === 'fist' ? 0.2 : 0.9), 24, 20); ell(c, 18, 0, 33, 30, C.dark); if (grip === 'fist') { c.strokeStyle = C.darkL; c.lineWidth = 5; c.lineCap = 'round'; for (const k of [-10, 6]) { c.beginPath(); c.moveTo(34, k); c.lineTo(46, k); c.stroke(); } } else ell(c, 14, 4, 13, 11, C.darkL); c.restore();
    }
    const W = [E[0] + (H[0] - E[0]) * 0.94, E[1] + (H[1] - E[1]) * 0.94]; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 68; c.beginPath(); c.moveTo(S[0], S[1]); c.quadraticCurveTo(E[0], E[1], W[0], W[1]); c.stroke();
    c.save(); c.translate(W[0], W[1]); c.rotate(an); c.fillStyle = cuff; c.beginPath(); c.roundRect(4, -37, 28, 74, 13); c.fill(); c.restore();
  }

  Ch.tanukiNovy = (c, o) => {
    const e = Object.assign({}, EX[o.expr] || EX.confident), P = res(o.pose || 'neutral'); if (o.eyes === 'worried' || o.brows === 'worried') Object.assign(e, EX.worried, { mouth: o.expr === 'disappointed' ? 'frown' : 'grit' });
    if (o.mouth) e.mouth = o.mouth; if (o.handL) P.handL = o.handL; if (o.handR) P.handR = o.handR; if (o.gripL) P.gripL = o.gripL; if (o.gripR) P.gripR = o.gripR;
    const { x, y, s = 1, sx = 1, sy = 1, rot = 0, look = 0, lookY = 0, blink = 0, turn = -0.35, headRot = 0, headY = 0, tail = 0, sweat = 0 } = o;
    c.save(); c.translate(x, y); c.scale(s * sx, s * sy); c.rotate(rot); c.lineCap = 'round'; c.lineJoin = 'round';
    // tail: full brown brush with a dark tip (a tanuki has no rings)
    c.save(); c.translate(84, -150); c.rotate((tail + P.tail) * 0.2); poly(c, C.fur, 'M-30 24 C40 56 128 40 156 -20 C182 -76 160 -132 118 -140 C76 -146 58 -112 52 -84 C44 -56 14 -46 -20 -44 Z'); poly(c, C.dark, 'M160 -34 C178 -82 158 -132 118 -140 C84 -146 64 -124 56 -98 Q84 -106 104 -84 Q124 -58 160 -34 Z'); c.restore();
    // legs and feet
    for (const d of [-1, 1]) { c.fillStyle = d < 0 ? C.pants : C.pantsD; c.beginPath(); c.roundRect(d * 56 - 48, -196, 96, 166, 36); c.fill(); ell(c, d * 66, -22, 60, 25, C.dark); for (const k of [-1, 0, 1]) ell(c, d * 66 + k * 27, -14, 15, 13, C.darkL); }
    const SL = [-98, -322 - P.shL], SR = [98, -322 - P.shR];
    const up = (H) => H[1] < -430; if (!P.over) { if (up(P.handL)) limb(c, SL, P.handL, -1, P.gripL, C.slvL, C.coatL); if (up(P.handR)) limb(c, SR, P.handR, 1, P.gripR, C.slvR, C.coatL); }
    // hoodie
    poly(c, C.coat, 'M-92 -368 C-146 -346 -142 -236 -128 -158 Q0 -128 128 -158 C142 -236 146 -346 92 -368 Z'); poly(c, C.coatD, 'M30 -372 L92 -368 C146 -346 142 -236 128 -158 Q92 -148 62 -145 C92 -220 90 -310 30 -372 Z');
    c.fillStyle = C.coatL; c.beginPath(); c.roundRect(-124, -170, 248, 27, 13); c.fill(); poly(c, C.coatD, 'M-66 -226 L58 -226 L82 -176 L-88 -176 Z');
    // strap, buckle, bag, T
    poly(c, C.green, 'M58 -366 L94 -352 L-92 -176 L-122 -196 Z'); poly(c, C.greenD, 'M94 -352 L-92 -176 L-100 -181 L84 -356 Z');
    c.save(); c.translate(-22, -260); c.rotate(-0.76); c.strokeStyle = C.steel; c.lineWidth = 8; c.beginPath(); c.roundRect(-17, -23, 34, 46, 8); c.stroke(); c.restore();
    c.fillStyle = C.cream; c.beginPath(); c.roundRect(26, -290, 50, 14, 3); c.roundRect(44, -290, 15, 50, 3); c.fill();
    c.save(); c.translate(-128, -160); c.rotate(0.12); c.fillStyle = C.greenD; c.beginPath(); c.roundRect(-44, -34, 84, 82, 18); c.fill(); c.fillStyle = C.green; c.beginPath(); c.roundRect(-44, -34, 84, 48, 18); c.fill(); ell(c, -2, 12, 8, 8, C.steel); c.restore();
    if (P.over) { limb(c, SL, P.handL, -1, P.gripL, C.slvL, C.coatL); limb(c, SR, P.handR, 1, P.gripR, C.slvR, C.coatL); } else { if (!up(P.handL)) limb(c, SL, P.handL, -1, P.gripL, C.slvL, C.coatL); if (!up(P.handR)) limb(c, SR, P.handR, 1, P.gripR, C.slvR, C.coatL); }
    // hood round the neck
    poly(c, C.coatL, 'M-112 -352 C-132 -404 -70 -424 0 -424 C70 -424 132 -404 112 -352 C84 -318 34 -300 0 -292 C-34 -300 -84 -318 -112 -352 Z'); poly(c, C.cream, 'M-62 -400 L62 -400 L4 -310 Z');

    // ---- head
    c.translate(P.headX, P.headY + headY); c.translate(0, -390); c.rotate(P.headRot + headRot); c.translate(0, 390);
    const T = turn * 24, Tn = turn * 40;
    for (const d of [-1, 1]) { ell(c, d * 124 - T * 0.5, -638, 55, 54, C.dark); ell(c, d * 121 - T * 0.2, -630, 29, 31, C.creamD); }
    // cream face with cheek tufts
    poly(c, C.cream, 'M-150 -566 C-166 -546 -172 -534 -206 -528 C-192 -514 -188 -508 -192 -496 L-222 -474 C-200 -464 -190 -458 -186 -444 L-196 -412 C-166 -412 -148 -406 -128 -388 C-92 -362 -44 -352 0 -352 C44 -352 92 -362 128 -388 C148 -406 166 -412 196 -412 L186 -444 C190 -458 200 -464 222 -474 L192 -496 C188 -508 192 -514 206 -528 C172 -534 166 -546 150 -566 Z');
    poly(c, C.creamD, 'M128 -388 C148 -406 166 -412 196 -412 L186 -444 C190 -458 200 -464 222 -474 L192 -496 C178 -440 128 -392 40 -354 C76 -358 106 -370 128 -388 Z');
    // brown cap down to the bridge of the nose
    const cap = `M-168 -536 C-172 -622 -96 -676 0 -676 C96 -676 172 -622 168 -536 C150 -552 120 -540 100 -520 L${34 + T} -486 L${20 + Tn} -458 L${-20 + Tn} -458 L${-34 + T} -486 L-100 -520 C-120 -540 -150 -552 -168 -536 Z`; poly(c, C.fur, cap);
    c.save(); c.clip(new Path2D(cap)); ell(c, -40, -676, 130, 62, C.furL); poly(c, C.furD, 'M112 -680 C190 -640 190 -560 168 -520 L132 -540 C150 -590 140 -640 112 -680 Z'); c.restore();
    // hair: three swept locks
    for (const [f, d] of [[C.furD, 'M52 -650 C46 -716 0 -756 -46 -772 C-14 -734 -14 -704 -34 -640 Z'], [C.furL, 'M30 -636 C-2 -712 -60 -742 -122 -738 C-76 -712 -52 -690 -58 -628 C-30 -616 10 -616 30 -636 Z'], [C.fur, 'M54 -640 C22 -694 -34 -712 -88 -698 C-54 -684 -40 -662 -44 -618 C-10 -604 40 -612 54 -640 Z']]) poly(c, f, d);
    // mask
    for (const d of [-1, 1]) { c.save(); c.translate(T, 0); c.scale(d, 1); poly(c, C.dark, 'M22 -540 C34 -576 92 -588 132 -560 C158 -540 164 -500 150 -466 C142 -446 122 -436 104 -446 C78 -460 46 -470 30 -488 C20 -502 18 -522 22 -540 Z'); c.restore(); }
    // eyes
    [-1, 1].forEach((d, i) => {
      const ex = d * 76 + T * 1.15, ey = -512, R = 35 * (e.big || 1), lk = Math.max(-1.2, Math.min(1.2, look));
      if (e.arc || blink > 0.9) { c.strokeStyle = e.arc ? C.cream : C.furL; c.lineWidth = 9; c.beginPath(); if (e.arc) c.arc(ex, ey + 18, 30, Math.PI * 1.14, Math.PI * 1.86); else c.arc(ex, ey - 12, 30, Math.PI * 0.16, Math.PI * 0.84); c.stroke(); }
      else {
        c.save(); c.beginPath(); c.ellipse(ex, ey, R * 1.06, R, 0, 0, TAU); c.clip(); c.fillStyle = '#FFFDF8'; c.fillRect(ex - 60, ey - 60, 120, 120);
        const px = ex + lk * 13, py = ey + 2 + lookY * 13; ell(c, px, py, 23, 24, C.irisD); ell(c, px, py + 2, 19.5, 20, C.iris); ell(c, px, py, 11.5 * e.pup, 12 * e.pup, C.ink); ell(c, px + 8, py - 9, 6, 6, '#fff');
        c.fillStyle = C.darkL; c.save(); c.translate(ex, ey - R + 2 * R * (e.lid || 0)); c.rotate((e.tilt || 0) * -d * -1); c.fillRect(-70, -90, 140, 90); c.restore(); if (e.low) c.fillRect(ex - 60, ey + R - 2 * R * e.low * 0.6, 120, 60); c.restore();
      }
      const [l, tl] = e.brow[i]; c.save(); c.translate(ex + d * 2, -578 + l); c.rotate(d * tl); c.scale(d, 1); poly(c, C.ink, 'M-40 10 C-36 -10 -4 -18 44 -2 C46 6 40 10 34 10 C0 2 -14 6 -30 18 C-38 20 -41 16 -40 10 Z'); c.restore();
    });
    // nose and mouth
    const nx = Tn * 1.25, my = -404; poly(c, C.ink, `M${nx - 33} -456 C${nx - 34} -476 ${nx + 34} -476 ${nx + 33} -456 C${nx + 30} -440 ${nx + 12} -424 ${nx} -422 C${nx - 12} -424 ${nx - 30} -440 ${nx - 33} -456 Z`); ell(c, nx - 8, -461, 11, 4.5, '#8A7484');
    c.strokeStyle = C.ink; c.lineWidth = 7; c.beginPath(); const mx = Tn * 1.1, M = e.mouth, fang = (a, b, q = 1) => poly(c, '#fff', `M${mx + a - 7} ${b} L${mx + a + 7} ${b} L${mx + a} ${b + 13 * q} Z`);
    if (M === 'smirk') { c.moveTo(mx - 34, my + 6); c.quadraticCurveTo(mx + 14, my + 18, mx + 50, my - 14); c.stroke(); fang(30, my + 1); }
    else if (M === 'smile') { poly(c, C.mouth, `M${mx - 48} ${my - 6} Q${mx} ${my + 8} ${mx + 48} ${my - 6} Q${mx + 32} ${my + 38} ${mx} ${my + 38} Q${mx - 32} ${my + 38} ${mx - 48} ${my - 6} Z`); ell(c, mx, my + 28, 20, 9, C.tongue); fang(-30, my, 1); fang(30, my, 1); }
    else if (M === 'grin') { poly(c, C.mouth, `M${mx - 34} ${my + 6} Q${mx + 16} ${my + 12} ${mx + 56} ${my - 20} Q${mx + 46} ${my + 26} ${mx + 6} ${my + 28} Q${mx - 22} ${my + 26} ${mx - 34} ${my + 6} Z`); poly(c, '#fff', `M${mx - 28} ${my + 7} Q${mx + 16} ${my + 12} ${mx + 52} ${my - 15} L${mx + 47} ${my - 1} L${mx + 38} ${my + 9} L${mx + 32} ${my + 3} Q${mx + 6} ${my + 17} ${mx - 23} ${my + 14} Z`); }
    else if (M === 'flat') { c.moveTo(mx - 32, my + 6); c.lineTo(mx + 32, my + 4); c.stroke(); }
    else if (M === 'frown') { c.moveTo(mx - 34, my + 14); c.quadraticCurveTo(mx, my - 12, mx + 34, my + 14); c.stroke(); }
    else if (M === 'o') { ell(c, mx, my + 14, 21, 25, C.mouth); ell(c, mx, my + 27, 13, 9, C.tongue); fang(-10, my - 7, 0.7); fang(10, my - 7, 0.7); }
    else { c.fillStyle = C.ink; c.beginPath(); c.roundRect(mx - 40, my - 6, 80, 30, 13); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.roundRect(mx - 34, my - 1, 68, 20, 8); c.fill(); c.lineWidth = 4; c.beginPath(); for (const k of [-17, 0, 17]) { c.moveTo(mx + k, my - 1); c.lineTo(mx + k, my + 19); } c.moveTo(mx - 34, my + 9); c.lineTo(mx + 34, my + 9); c.stroke(); }
    if (sweat) poly(c, '#8FE3FF', 'M150 -640 C172 -606 176 -590 160 -580 C142 -574 132 -594 150 -640 Z');
    c.restore();
  };
  Ch.tanukiNovy.EXPRESSIONS = EX; Ch.tanukiNovy.POSES = POSES;
})();
