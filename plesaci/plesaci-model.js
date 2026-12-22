// Plesači: model igračke u milimetrima (korijen je umanjen na metre).
// Os X = lijevo/desno, Y = gore, +Z = smjer vožnje.
export const MJERE = { kotac: 30, valjak: 18, krak: 28 }; // polumjeri i udaljenost dodira od okomite osi
export function napravi(T) {
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(77);
  // ---------- tekstura drva: godovi teku uzduž V ----------
  const platno = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
  const tex = (c, ch = 0) => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.channel = ch; return t; };
  const god = platno(512, 512, (g, w, h) => {
    const N = 64, tab = Array.from({ length: N * N }, rnd), sm = x => x * x * (3 - 2 * x);
    const noise = (x, y, px, py) => { const i = Math.floor(x), j = Math.floor(y), a = sm(x - i), b = sm(y - j), q = (m, n) => tab[((n % py + py) % py) * N + ((m % px + px) % px)];
      return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const u = x / w, v = y / h, val = noise(u * 5, v * 3, 5, 3), r = (u * 11 + val * 1.7) % 1, prst = Math.pow(r, 3);
      const vl = noise(u * 64, v * 5, 64, 5) * .6 + noise(u * 32 + 7, v * 9, 32, 9) * .4;
      const s = 1 - .13 * prst - .10 * (vl - .5) - .07 * (val - .5), k = (y * w + x) * 4;
      im.data[k] = 255 * Math.min(1, s * .97); im.data[k + 1] = 255 * Math.min(1, s * s * .955); im.data[k + 2] = 255 * Math.min(1, s * s * s * .93); im.data[k + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  });
  const godT = tex(god), D = c => new T.MeshStandardMaterial({ color: c, map: godT, bumpMap: godT, bumpScale: .6, roughness: .68, fog: false });
  const lipa = D('#ecd0a0'), bukva = D('#dcae7c'), javor = D('#f2dcb6'), hrast = D('#c79763');
  const koza = new T.MeshStandardMaterial({ color: '#4b2f20', roughness: .85, fog: false }), zeljezo = new T.MeshStandardMaterial({ color: '#8b8f94', metalness: .9, roughness: .38, fog: false }), mrak = new T.MeshStandardMaterial({ color: '#2a1a10', roughness: 1, fog: false });

  // drvo(g,os): UV po najjačoj normali, godovi uzduž zadane osi; uv1 ostaje za oslik
  const drvo = (g, os = 'y', mj = 70, o2 = {}) => {
    g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), ox = rnd(), oy = rnd();
    const V = ['x', 'y', 'z'], o = V.indexOf(os);
    for (let f = 0; f < p.count; f += 3) {
      const s = [0, 1, 2].map(k => Math.abs(n.getComponent(f, k) + n.getComponent(f + 1, k) + n.getComponent(f + 2, k))), m = o2.ploha ?? s.indexOf(Math.max(...s));
      const a = m === o ? (o + 1) % 3 : o, b = [0, 1, 2].find(k => k !== m && k !== a);
      for (let i = f; i < f + 3; i++) { if (o2.obod && m !== 1) { const z = p.getZ(i), y = p.getY(i); uv[i * 2] = y / mj + ox; uv[i * 2 + 1] = (z + (z < 0 ? -1 : 1) * (o2.obod - Math.abs(p.getX(i)))) / (mj * 2) + oy; continue; } uv[i * 2] = p.getComponent(i, b) / mj + ox; uv[i * 2 + 1] = p.getComponent(i, a) / (mj * 2) + oy; }
    }
    g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return g;
  };
  // tokareni komad: rubne točke su oštre, ostale teku kao krivulja; uv1: opseg (0.5 = naprijed), visina
  const tokar = (oštro, meko = [], kraj = [], seg = 48, mjU = 1) => {
    const t = [...oštro, ...(meko.length ? new T.SplineCurve(meko.map(q => new T.Vector2(...q))).getPoints(meko.length * 7).map(q => [Math.max(0, q.x), q.y]) : []), ...kraj].map(q => new T.Vector2(...q));
    const g = new T.LatheGeometry(t, seg, Math.PI, Math.PI * 2), p = g.attributes.position, u = g.attributes.uv; g.computeBoundingBox(); const a = g.boundingBox.min.y, h = g.boundingBox.max.y - a, u1 = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { const U = u.getX(i), y = p.getY(i); u1[i * 2] = U; u1[i * 2 + 1] = (y - a) / h; u.setXY(i, Math.round(mjU) * U, y / 140 + .1); }
    g.setAttribute('uv1', new T.BufferAttribute(u1, 2)); return g;
  };
  // ploča s blago skošenim rubom; uv1 = pogled odozgo
  const kolut = (R, d, r0 = 0, f = 1.2, os = 'x') => {
    const q = [[r0, 0], [R - f, 0], [R - f * .3, f * .3], [R, f], [R, d - f], [R - f * .3, d - f * .3], [R - f, d], [r0, d]]; if (r0) q.push([r0, 0]);
    const pts = []; q.forEach(([x, y], i) => { pts.push(new T.Vector2(x, y)); if (i && i < q.length - 1) pts.push(new T.Vector2(x, y)); });
    let g = new T.LatheGeometry(pts, 72).toNonIndexed(); g.computeVertexNormals(); g = rub(g, d, R);
    const p = g.attributes.position, u1 = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { u1[i * 2] = .5 + p.getX(i) / R / 2; u1[i * 2 + 1] = .5 - p.getZ(i) / R / 2; }
    g.setAttribute('uv1', new T.BufferAttribute(u1, 2)); return drvo(g, os, 70, { ploha: 1 });
  };
  // glatke normale po obodu koluta
  const rub = (g) => { const p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { const ny = n.getY(i), r = Math.hypot(p.getX(i), p.getZ(i)), h = Math.sqrt(Math.max(0, 1 - ny * ny)); if (r > .01 && h > .02) { const z = Math.sign(n.getX(i) * p.getX(i) + n.getZ(i) * p.getZ(i)) || 1; n.setXYZ(i, z * h * p.getX(i) / r, ny, z * h * p.getZ(i) / r); } } return g; };
  const M = (g, m, ime, rod) => { const o = new T.Mesh(g, m); o.name = ime; rod && rod.add(o); return o; };
  const G = (ime, rod) => { const o = new T.Group; o.name = ime; rod && rod.add(o); return o; };
  const stap = (R, L, os = 'y') => { const g = new T.CylinderGeometry(R, R, L, 28); return drvo(g, os, 60); };
  const planar = (g, fx) => { const p = g.attributes.position, u = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { const q = fx(p.getX(i), p.getY(i), p.getZ(i)); u[i * 2] = q[0]; u[i * 2 + 1] = q[1]; } g.setAttribute('uv1', new T.BufferAttribute(u, 2)); return g; };

  const korijen = G('Plesaci'); korijen.scale.setScalar(.001);
  // ---------- daska: gornja ploha y=74, debljina 14 ----------
  const zaob = (x0, y0, x1, y1, r) => { const s = new T.Shape; s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); return s; };
  const B = { bevelEnabled: true, bevelThickness: 1, bevelSize: 1, bevelSegments: 3, curveSegments: 20 };
  { const s = zaob(-54, -47, 54, 79, 12); const r = new T.Path; r.absarc(0, 0, 6.6, 0, Math.PI * 2, true); s.holes.push(r);
    const g = new T.ExtrudeGeometry(s, { depth: 12, ...B }); g.rotateX(-Math.PI / 2); g.translate(0, 61, 0);
    M(planar(drvo(g, 'z', 70, { obod: 55 }), (x, y, z) => [(x + 55) / 110, (48 - z) / 128]), lipa, 'Daska', korijen); }
  // držač štapa na stražnjem kraju daske
  { const s = new T.Shape([[46, 74], [46, 96], [49, 98.2], [62, 98.2], [78, 77.8], [78, 74]].map(q => new T.Vector2(...q))), g = new T.ExtrudeGeometry(s, { depth: 24, ...B, bevelSize: .6, bevelThickness: .8 });
    g.translate(0, 0, -12); g.rotateY(Math.PI / 2); // (z,y) -> (-z)
    const d = M(drvo(g, 'z'), bukva, 'Drzac', korijen); const r = M(new T.CircleGeometry(6.1, 32), mrak, 'Rupa', d); r.position.set(0, 88.45, -70.7); r.lookAt(0, 88.45 + .616, -70.7 - .788); }
  { const o = G('Stap', korijen); const g = stap(5.7, 640); g.translate(0, 304, 0); const m = M(g, javor, 'Stap_drvo', o); o.position.set(0, 88, -70); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(0, .616, -.788)); }
  // bočnice drže osovinu
  for (const s of [1, -1]) {
    const S = s > 0 ? '_L' : '_D', h = new T.Shape; h.moveTo(-25, 60); h.lineTo(25, 60); h.lineTo(25, 52); h.quadraticCurveTo(14, 46, 12.5, 30); h.absarc(0, 30, 12.5, 0, -Math.PI, true); h.quadraticCurveTo(-14, 46, -25, 52); h.closePath();
    const r = new T.Path; r.absarc(0, 30, 4.7, 0, Math.PI * 2, true); h.holes.push(r);
    const g = new T.ExtrudeGeometry(h, { depth: 7, ...B, bevelSize: .7 }); g.translate(0, 0, -3.5); g.rotateY(Math.PI / 2);
    const m = M(planar(drvo(g, 'y'), (x, y, z) => [(z + 26) / 52, (y - 16) / 46]), bukva, 'Bocnica' + S, korijen); m.position.x = s * 47;
    const c = G('Cavli' + S, korijen); for (const z of [-17, 17]) { const k = M(new T.SphereGeometry(2.3, 20, 10, 0, 6.3, 0, 1.45), zeljezo, 'Cavao', c); k.scale.y = .45; k.position.set(s * 47, 74, z); const t = M(new T.CylinderGeometry(.75, .75, 24, 10), zeljezo, 'Cavao_trn', c); t.position.set(s * 47, 62, z); }
  }
  // ---------- pogon: osovina, kotači, valjak s kožnim obručem ----------
  const pogon = G('Pogon', korijen); pogon.position.y = 30;
  { const g = new T.CylinderGeometry(4.1, 4.1, 144, 28); g.rotateZ(Math.PI / 2); M(drvo(g, 'x', 50), javor, 'Osovina', pogon); }
  for (const s of [1, -1]) { const g = kolut(MJERE.kotac, 9, 4.1, 1.5, 'z'); g.rotateZ(-s * Math.PI / 2); M(g, bukva, 'Kotac' + (s > 0 ? '_L' : '_D'), pogon).position.x = s * 57; }
  { const o = G('Valjak', pogon); o.position.x = MJERE.krak; const g = kolut(MJERE.valjak - 1.4, 11, 4.1, .6, 'z'); g.rotateZ(-Math.PI / 2); g.translate(-5.5, 0, 0); M(g, hrast, 'Valjak_drvo', o);
    const k = new T.LatheGeometry([[16.6, -4.6], [17.6, -4.6], [18, -4.1], [18, 4.1], [17.6, 4.6], [16.6, 4.6]].map(q => new T.Vector2(...q)), 72); k.rotateZ(Math.PI / 2); M(k, koza, 'Kozni_obruc', o); }
  // ---------- vrtnja: donja ploča leži na valjku i nosi sve gore ----------
  const vrt = G('Vrtnja', korijen);
  { const o = G('Donja_ploca', vrt); M(kolut(37, 8, 0, 1), hrast, 'Donja_ploca_drvo', o); o.position.y = 48; const g = stap(5.4, 33); g.translate(0, 21.5, 0); M(g, javor, 'Okomita_osovina', o); }
  { const o = M(kolut(42, 8, 5.4, 1.4), lipa, 'Podij', vrt); o.position.y = 78; }

  // ---------- plesači ----------
  const glava = (r, y) => { const m = []; for (let i = 0; i <= 14; i++) { const a = Math.PI * i / 14; m.push([r * Math.sin(a) * (1 - .06 * Math.cos(a)), y - r * 1.12 * Math.cos(a)]); } return tokar([], m); };
  const ruka = (t, r = 2.7) => { const g = new T.Group, c = new T.CatmullRomCurve3(t.map(q => new T.Vector3(...q))), G1 = new T.TubeGeometry(c, 28, r, 14); G1.attributes.uv.array.forEach((v, i, a) => { if (i % 2 === 0) { const w = a[i]; a[i] = a[i + 1] * .3; a[i + 1] = w * .3; } }); M(G1, lipa, 'Rukav', g); M(new T.SphereGeometry(r * 1.02, 16, 12), lipa, 'Rame', g).position.set(...t[0]); const s = M(new T.SphereGeometry(r * 1.12, 18, 14), lipa, 'Saka', g); s.position.set(...t[t.length - 1]); return g; };
  const nos = (o, y, z) => { const n = M(new T.SphereGeometry(1.35, 16, 12), lipa, 'Nos', o); n.position.set(0, y, z); n.scale.set(.85, 1, 1); };
  { const o = G('Plesacica', vrt); o.position.set(-19.5, 86, 0); o.rotation.y = Math.PI / 2;
    M(tokar([[0, 0], [16.2, 0], [16.2, 0], [17, .9]], [[17, 1], [16.6, 7], [14.4, 17], [10.6, 28], [7.2, 36], [5.9, 40], [6.7, 44.5], [8.7, 50.5], [8, 55.5], [4.6, 59], [3.1, 61], [3, 64]], [[0, 64]], 64, 1), lipa, 'Zena_tijelo', o);
    for (const s of [1, -1]) o.add(ruka([[s * 8.2, 53, 0], [s * 11.5, 53.5, 9], [s * 12, 56, 21], [s * 10.6, 59.6, 35]], 2.5));
    const h = G('Zena_glava', o); M(glava(7.3, 69), lipa, 'Zena_lice', h); nos(h, 68.4, 7.3);
    const mr = G('Marama', o), a = []; for (let i = 0; i <= 12; i++) { const f = i / 12 * 1.86; a.push([8.25 * Math.sin(f), 8.7 * Math.cos(f)]); } const b = a.map(([x, y]) => [x * .9, y * .9]).reverse();
    const g = tokar([], a, b.slice(0, -1).concat([[0, b.at(-1)[1]]]), 48, 1); g.rotateX(-.86); M(g, bukva, 'Marama_drvo', mr).position.set(0, 69.3, -.3);
    const c = new T.ConeGeometry(4.4, 12, 24); c.scale(1, 1, .42); c.rotateX(Math.PI + .16); M(planar(drvo(c, 'y'), (x, y) => [x / 40 + .5, y / 20 + .5]), bukva, 'Marama_rep', mr).position.set(0, 60, -7.6); }
  { const o = G('Plesac', vrt); o.position.set(19.5, 86, 0); o.rotation.y = -Math.PI / 2;
    for (const s of [1, -1]) { const n = M(tokar([[0, 0], [4.3, 0], [4.3, 0], [4.7, .6]], [[4.7, .8], [4.4, 4], [3.5, 9]], [[3.5, 9], [5.7, 9.2], [5.7, 9.2], [5.4, 16], [4.7, 29], [0, 29]], 36), lipa, 'Noga', o); n.position.x = s * 5.1; const st = M(new T.SphereGeometry(3.6, 20, 12), lipa, 'Cizma', o); st.scale.set(.95, .62, 1.55); st.position.set(s * 5.1, 2.2, 3.4); }
    M(tokar([[0, 25], [9.6, 25], [9.6, 25], [10.3, 25.8]], [[10.3, 26], [9.4, 32], [8.4, 40], [9.6, 49], [10, 54], [8.2, 58.5], [4.6, 61.2], [3.3, 63], [3.2, 66]], [[0, 66]], 56), lipa, 'Muz_tijelo', o);
    for (const s of [1, -1]) o.add(ruka([[s * 9.6, 55, 0], [s * 14.6, 50.5, 9], [s * 14.4, 46.6, 20], [s * 8.2, 44.6, 34]], 2.8));
    const h = G('Muz_glava', o); M(glava(7.5, 71.6), lipa, 'Muz_lice', h); nos(h, 71, 7.5);
    const k = G('Sesir', o); M(tokar([[0, 76.4], [11.6, 76.4], [11.6, 76.4], [12.2, 77], [11.7, 77.8], [7.9, 78.2], [7.9, 78.2]], [[7.8, 78.4], [7.3, 82], [7, 85.4], [5.6, 87.4], [3, 87], [0, 86.6]], [], 48), bukva, 'Sesir_drvo', k); k.rotation.x = -.05; }

  // ---------- oslik: crta se tek kad zatreba ----------
  const C = { cr: '#b9161f', pl: '#1c5fa8', zu: '#f4bf1c', bi: '#fffaf0', cn: '#1c1a1c', ko: '#efc39c', ze: '#2f7d3f' };
  const krug = (g, x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const cvijet = (g, x, y, r, lat, sred = C.zu, n = 6) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832; g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(r * .62, 0, r * .4, r * .27, 0, 0, 7); g.fillStyle = lat; g.fill(); g.lineWidth = r * .07; g.strokeStyle = C.bi; g.stroke(); krug(g, r * .66, 0, r * .09, C.bi); g.restore(); krug(g, x + r * 1.18 * Math.cos(a + Math.PI / n), y + r * 1.18 * Math.sin(a + Math.PI / n), r * .09, C.bi); } krug(g, x, y, r * .27, sred); krug(g, x, y, r * .1, C.cr); };
  const tocke = (g, w, y, n, r, c) => { for (let i = 0; i < n; i++) krug(g, (i + .5) * w / n, y, r, c); };
  const cik = (g, w, y, n, h, c, lw) => { g.strokeStyle = c; g.lineWidth = lw; g.lineJoin = 'round'; g.beginPath(); for (let i = 0; i <= n * 2; i++) g.lineTo(i * w / n / 2, y + (i % 2 ? h : -h)); g.stroke(); };
  function oslik() {
    const P = (w, h, f) => new T.MeshStandardMaterial({ map: tex(platno(w, h, f), 1), roughness: .46, fog: false }), B = c => new T.MeshStandardMaterial({ color: c, roughness: .46, fog: false });
    const lice = (muz) => P(1024, 512, (g, w, h) => { g.fillStyle = C.ko; g.fillRect(0, 0, w, h); const x = w / 2;
      g.fillStyle = muz ? '#3a2417' : '#6b3d1c'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0); g.lineTo(w, h * .72); g.lineTo(x + 235, h * .66); g.quadraticCurveTo(x + 205, h * .3, x + 120, h * .24); g.quadraticCurveTo(x, h * .16, x - 120, h * .24); g.quadraticCurveTo(x - 205, h * .3, x - 235, h * .66); g.lineTo(0, h * .72); g.fill();
      for (const s of [1, -1]) { g.fillStyle = C.bi; g.beginPath(); g.ellipse(x + s * 62, h * .47, 25, 21, 0, 0, 7); g.fill(); krug(g, x + s * 60, h * .475, 14, muz ? C.cn : C.pl); krug(g, x + s * 56, h * .46, 4, C.bi); g.strokeStyle = '#3a2417'; g.lineWidth = 8; g.lineCap = 'round'; g.beginPath(); g.arc(x + s * 62, h * .47 + 8, 42, -2.2, -.94); g.stroke(); g.globalAlpha = .55; krug(g, x + s * 118, h * .62, 27, '#d9483f'); g.globalAlpha = 1; }
      g.strokeStyle = C.cr; g.lineWidth = 11; g.lineCap = 'round'; g.beginPath(); g.arc(x, h * .65, 42, .5, 2.64); g.stroke();
      if (muz) { g.fillStyle = '#3a2417'; for (const s of [1, -1]) { g.beginPath(); g.moveTo(x, h * .635); g.quadraticCurveTo(x + s * 50, h * .59, x + s * 98, h * .69); g.quadraticCurveTo(x + s * 45, h * .71, x, h * .675); g.fill(); } } });
    const mat = {
      Zena_tijelo: P(2048, 1024, (g, w, h) => { const Y = y => h * (1 - y / 64); g.fillStyle = C.cr; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 8; i++) cvijet(g, (i + .5) * w / 8, Y(20), 62, i % 2 ? C.pl : C.zu, i % 2 ? C.zu : C.pl);
        g.fillStyle = C.pl; g.fillRect(0, Y(9), w, Y(4.5) - Y(9)); tocke(g, w, Y(6.7), 48, 11, C.bi); g.fillStyle = C.zu; g.fillRect(0, Y(9.8), w, 13); g.fillRect(0, Y(4.6), w, 13); cik(g, w, Y(2.2), 48, 11, C.bi, 7); cik(g, w, Y(33), 24, 9, C.zu, 7);
        const x = w / 2, a = [[-150, 39], [-215, 6], [215, 6], [150, 39]]; g.fillStyle = C.bi; g.beginPath(); a.forEach(([d, y]) => g.lineTo(x + d, Y(y))); g.fill(); g.save(); g.clip(); g.translate(x - 220, 0); cik(g, 440, Y(9), 11, 10, C.cr, 8); g.fillStyle = C.cr; g.fillRect(0, Y(12), 440, 9); g.fillRect(0, Y(7), 440, 9); g.restore(); cvijet(g, x, Y(22), 66, C.cr); for (const s of [1, -1]) { krug(g, x + s * 105, Y(17), 12, C.pl); krug(g, x + s * 95, Y(27), 12, C.pl); krug(g, x + s * 45, Y(33), 10, C.ze); }
        g.fillStyle = C.bi; g.fillRect(0, Y(59.5), w, Y(41) - Y(59.5)); g.fillStyle = C.pl; g.fillStyle = C.zu; g.fillRect(0, Y(42.2), w, Y(38.8) - Y(42.2)); tocke(g, w, Y(40.5), 40, 10, C.cr); cik(g, w, Y(45.5), 28, 9, C.cr, 7);
        g.fillStyle = C.ko; g.fillRect(0, 0, w, Y(59.3)); tocke(g, w, Y(58.8), 30, 19, C.cr); tocke(g, w, Y(56.6), 30, 13, C.cr); }),
      Muz_tijelo: P(2048, 1024, (g, w, h) => { const Y = y => h * (1 - (y - 25) / 41), x = w / 2; g.fillStyle = C.pl; g.fillRect(0, 0, w, h);
        g.fillStyle = C.bi; g.beginPath(); g.moveTo(x - 60, h); g.lineTo(x - 60, Y(38)); g.lineTo(x - 190, Y(61)); g.lineTo(x + 190, Y(61)); g.lineTo(x + 60, Y(38)); g.lineTo(x + 60, h); g.fill(); g.strokeStyle = C.zu; g.lineWidth = 16; for (const s of [1, -1]) { g.beginPath(); g.moveTo(x + s * 66, h); g.lineTo(x + s * 66, Y(38)); g.lineTo(x + s * 198, Y(61)); g.stroke(); for (let i = 0; i < 4; i++) krug(g, x + s * 108, Y(29 + i * 4.2), 14, C.zu); cvijet(g, x + s * 275, Y(46), 66, C.cr); cvijet(g, x + s * 700, Y(46), 74, C.cr); cvijet(g, x + s * 470, Y(33), 52, C.zu, C.cr); }
        krug(g, x, Y(56), 13, C.cr); krug(g, x, Y(51), 11, C.cr); krug(g, x, Y(46), 11, C.cr); g.fillStyle = C.cr; g.fillRect(0, Y(27.6), w, h); tocke(g, w, Y(26.4), 44, 9, C.bi); g.fillStyle = C.bi; g.fillRect(0, Y(63), w, Y(60.6) - Y(63)); g.fillStyle = C.ko; g.fillRect(0, 0, w, Y(62.6)); }),
      Noga: P(256, 512, (g, w, h) => { const Y = y => h * (1 - y / 29); g.fillStyle = C.bi; g.fillRect(0, 0, w, h); g.fillStyle = C.cn; g.fillRect(0, Y(9.1), w, h); cik(g, w, Y(11.4), 10, 7, C.cr, 5); }),
      Zena_lice: lice(false), Muz_lice: lice(true),
      Sesir_drvo: P(1024, 256, (g, w, h) => { const Y = y => h * (1 - (y - 76.4) / 11); g.fillStyle = C.cn; g.fillRect(0, 0, w, h); g.fillStyle = C.cr; g.fillRect(0, Y(81), w, Y(78.4) - Y(81)); tocke(g, w, Y(79.7), 26, 8, C.bi); }),
      Marama_drvo: P(1024, 512, (g, w, h) => { g.fillStyle = C.zu; g.fillRect(0, 0, w, h); for (let j = 0; j < 4; j++) for (let i = 0; i < 9 - j; i++) krug(g, (i + (j % 2) / 2 + .25) * w / (9 - j), h * (.86 - j * .2), 19, j % 2 ? C.pl : C.cr); g.fillStyle = C.cr; g.fillRect(0, h * .965, w, 20); }),
      Podij: P(1024, 1024, (g, w) => { const c = w / 2; g.fillStyle = C.cr; g.fillRect(0, 0, w, w); krug(g, c, c, 492, C.zu); krug(g, c, c, 468, C.cr); for (let i = 0; i < 40; i++) krug(g, c + 442 * Math.cos(i * .15708), c + 442 * Math.sin(i * .15708), 9, C.bi); krug(g, c, c, 416, C.zu); for (let i = 0; i < 8; i++) { const a = (i + .5) * .7854; cvijet(g, c + 318 * Math.cos(a), c + 318 * Math.sin(a), 66, i % 2 ? C.pl : C.cr, i % 2 ? C.zu : C.bi); } }),
      Daska: P(1100, 1280, (g, w, h) => { g.fillStyle = C.zu; g.fillRect(0, 0, w, h); const o = (d, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(d, d, w - 2 * d, h - 2 * d, r); g.fill(); }; o(26, 100, C.pl); o(74, 70, C.bi); o(84, 62, C.cr); const n = 26; for (let i = 0; i < n; i++) { const t = (i + .5) / n; krug(g, 110 + t * (w - 220), 50, 8, C.bi); krug(g, 110 + t * (w - 220), h - 50, 8, C.bi); krug(g, 50, 110 + t * (h - 220), 8, C.bi); krug(g, w - 50, 110 + t * (h - 220), 8, C.bi); }
        for (const [x, y] of [[180, 180], [w - 180, 180], [180, h - 190], [w - 180, h - 190]]) { cvijet(g, x, y, 78, C.pl); } for (const [x, y] of [[w / 2 - 240, h - 160], [w / 2 + 240, h - 160]]) cvijet(g, x, y, 44, C.zu, C.pl); cvijet(g, 150, h * .4, 40, C.zu, C.pl); cvijet(g, w - 150, h * .4, 40, C.zu, C.pl); }),
      Bocnica: P(512, 512, (g, w) => { g.fillStyle = C.pl; g.fillRect(0, 0, w, w); cvijet(g, w / 2, 130, 58, C.cr); }),
      Kotac: P(1024, 1024, (g, w) => { const c = w / 2; g.fillStyle = C.zu; g.fillRect(0, 0, w, w); krug(g, c, c, 455, C.pl); for (let i = 0; i < 30; i++) krug(g, c + 412 * Math.cos(i * .20944), c + 412 * Math.sin(i * .20944), 12, C.bi); for (let i = 0; i < 8; i++) { g.save(); g.translate(c, c); g.rotate(i * .7854); g.beginPath(); g.ellipse(236, 0, 118, 52, 0, 0, 7); g.fillStyle = i % 2 ? C.zu : C.cr; g.fill(); g.lineWidth = 13; g.strokeStyle = C.bi; g.stroke(); krug(g, 270, 0, 17, C.bi); g.restore(); } krug(g, c, c, 118, C.zu); }),
    };
    const jed = { Rukav: B(C.bi), Rame: B(C.bi), Saka: B(C.ko), Nos: B(C.ko), Cizma: B(C.cn), Marama_rep: B(C.zu), Drzac: B(C.cr) };
    const popis = []; korijen.traverse(o => { if (!o.isMesh) return; const m = mat[o.name] || mat[o.name.replace(/_[LD]$/, '')] || jed[o.name]; if (m) popis.push([o, o.material, m]); });
    return popis;
  }

  // rastavljanje: [dio, prvi pomak, drugi pomak] u milimetrima
  const RD = [
    ['Sesir', [0, 12, 0], [0, 8, 0]], ['Muz_glava', [0, 5, 0], [0, 4, 0]], ['Marama', [0, 12, -4], [0, 6, -4]], ['Zena_glava', [0, 5, 0], [0, 4, 0]],
    ['Plesac', [8, 46, 0], [10, 62, 0]], ['Plesacica', [-8, 46, 0], [-10, 62, 0]], ['Podij', [0, 24, 0], [0, 62, 0]],
    ['Stap', [0, 0, 0], [0, 111, -58]], ['Drzac', [0, 0, 0], [0, 82, 0]], ['Daska', [0, 0, 0], [0, 68, 0]], ['Donja_ploca', [0, 0, 0], [0, 26, 0]],
    ...[1, -1].flatMap(s => { const S = s > 0 ? '_L' : '_D'; return [['Cavli' + S, [0, 0, 0], [0, 100, 0]], ['Bocnica' + S, [0, 0, 0], [s * 7, 0, 0]], ['Kotac' + S, [0, 0, 0], [s * 34, 0, 0]]]; }),
  ].map(([n, a, b]) => { const o = korijen.getObjectByName(n); return { o, b: o.position.clone(), a: new T.Vector3(...a), c: new T.Vector3(...b) }; });
  // put u metrima -> kut kotača i kut plesača
  const pokret = put => { const k = put * 1000 / MJERE.kotac; pogon.rotation.x = k % (Math.PI * 2); vrt.rotation.y = -(k * MJERE.valjak / MJERE.krak) % (Math.PI * 2); };
  const rastavi = x => { const a = Math.min(1, x * 2), b = Math.max(0, x * 2 - 1), s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b); for (const r of RD) r.o.position.copy(r.b).addScaledVector(r.a, s).addScaledVector(r.c, t); return s * .35 + t * .65; };
  return { korijen, pokret, rastavi, oslik };
}
