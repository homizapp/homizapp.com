// Le fond qui vit : un globe en relief, vu de près (on voit sa courbe à l'horizon), qui tourne vers nous,
// de l'arrière vers l'avant. Les terres sont des lignes de relief qui se soulèvent sur les montagnes (Alpes, Himalaya,
// Andes, Rocheuses…) et cachent ce qui est derrière. Des avions volent entre de vraies villes, avec leur ombre.
// Il tourne tout seul, et plus vite quand on défile. « Réduire les animations » : une image fixe.
// Pause quand le récit n'est plus à l'écran.

// Les terres : une grille de 2° × 2° (de 80° nord à 58° sud, de 180° ouest à 180° est), une ligne par latitude,
// en hexadécimal (1 = terre). Contours simplifiés dessinés à la main.
const TERRES = [
  '00000000000001ffffff0000000000000000000000000',
  '00000000000000ffffff8000000000000000000000000',
  '0000000000000007ffff80000000000007ff000000000',
  '000000000000e007ffff0000000000003ffff80000000',
  '0018000000f3fc03fffe00000000003ffffffffff8000',
  '00fffffc3fffff83fff000001fe003ffffffffffffffc',
  '01ffffffffffffe1ff8000007ffffffffffffffffffff',
  '03ffffffffffffc0ff03e001f3fffffffffffffffffff',
  '01fffffffff87fc07e000007e7ffffffffffffffffffe',
  '01ffffffffe01fe01c000007e7fffffffffffffffffc0',
  '00f807ffffc01fe000000007e3ffffffffffffffffe00',
  '00e001fffff81ff000000182c7ffffffffffffff00e00',
  '000000fffffe1ff8000001830ffffffffffffffe00c00',
  '0000003fffff9ffc000006e7fffffffffffffffe00800',
  '0000001ffffffff8000001ffffffffffffffffff00000',
  '0000000ffffffff0000000ffffffffffffffffff00000',
  '0000000fffffffc00000007fffffffffffffffff00000',
  '0000000fffffff000000007f7f8f87fffffffffc00000',
  '0000000ffffffe00000007f19f83c7fffffffff0c0000',
  '0000000ffffff800000007e04fffc7ffffffffc080000',
  '0000000ffffff800000007c02dffe7fffffffe4080000',
  '00000007fffff0000000078001ffe7fffffffe4300000',
  '00000007fffff000000001fe000ffffffffff84f00000',
  '00000001ffffe000000003ff001ffffffffffc1000000',
  '00000000ffff8000000007fff71ffffffffffe0000000',
  '000000007ff8c00000000fffffdfdffffffffe0000000',
  '000000003f80400000001fffffefe3fffffffc0000000',
  '000000001f80000000001fffffefe41ffffffa0000000',
  '000000000f80000000003ffffff7fe0ffffff20000000',
  '0000000007c0700000007ffffff3fe03fcff000000000',
  '0000000001f4000000003ffffffbfe03f07e000000000',
  '00000000007c000000003ffffff9f803e07f020000000',
  '00000000001f000000003ffffffde001c01f030000000',
  '000000000007000000003ffffffe0001c01f010000000',
  '0000000000010f8000001fffffffe000c017010000000',
  '000000000000fff000001fffffffe0008012018000000',
  '0000000000001ffc000007ffffffc0002010018000000',
  '0000000000001fff00000387ffffc0000008080000000',
  '0000000000001fff00000001ffff80000038380000000',
  '0000000000001fff80000001ffff00000018780000000',
  '0000000000003fffc0000001fffe0000000c780000000',
  '0000000000003ffff8000000fffc00000004700f80000',
  '0000000000003fffff000000fff8000000020001e0000',
  '0000000000003fffff000000fffc00000001c000f0000',
  '0000000000003fffff000000fffc000000000000f0000',
  '0000000000001fffff000000fffc00000000000000000',
  '0000000000000ffffe000000fffc20000000001c40000',
  '00000000000007fffc000000fffc6000000000fc60000',
  '00000000000003fffc000000fff8e000000001ffe0000',
  '00000000000001fffc000000ffe0e000000007ffe0000',
  '00000000000001fffc0000007ff0c00000001ffff8000',
  '00000000000001fff80000007ff0c00000001ffffc000',
  '00000000000001ffe00000007fc0800000001ffffc000',
  '00000000000001ffc00000007fc0000000001ffffe000',
  '00000000000001ff800000003f80000000001ffffe000',
  '00000000000003ff000000003f00000000001ffffe000',
  '00000000000003ff000000001e00000000001f87fc000',
  '00000000000003fe000000000000000000000003fc008',
  '00000000000007fc000000000000000000000000f8006',
  '00000000000007e00000000000000000000000000000e',
  '00000000000007c000000000000000000000000000004',
  '000000000000078000000000000000000000000000000',
  '000000000000078000000000000000000000000000020',
  '000000000000078000000000000000000000000000000',
  '000000000000070000000000000000000000000000000',
  '000000000000070000000000000000000000000000000',
  '000000000000070000000000000000000000000000000',
  '000000000000000000000000000000000000000000000',
  '000000000000000000000000000000000000000000000',
];
const PAS = 2, NB_COL = 180;
const MASQUE = TERRES.map((ligne) => [...ligne].map((c) => parseInt(c, 16).toString(2).padStart(4, '0')).join(''));
const terre = (r, lon) => MASQUE[r][((Math.floor((lon + 180) / PAS) % NB_COL) + NB_COL) % NB_COL] === '1';

// Le relief : les grandes chaînes de montagnes (longitude, latitude, hauteur, étendue en degrés).
const MONTS = [
  [10, 46, 0.55, 3], [0.5, 42.7, 0.35, 2.5], [-5, 31.5, 0.35, 4], [13, 64, 0.3, 5], [44, 42.5, 0.45, 3],
  [59, 52, 0.2, 4], [60, 58, 0.2, 4], [61, 64, 0.2, 4], [80, 31, 1, 5], [88, 28.5, 1, 4], [95, 29, 0.8, 4],
  [88, 33, 0.6, 9], [80, 42, 0.5, 5], [88, 49, 0.4, 5], [50, 32, 0.35, 5], [35, 39, 0.3, 5], [39, 9, 0.45, 5],
  [37, -3, 0.4, 3], [29, -29, 0.3, 4], [-110, 40, 0.6, 6], [-115, 47, 0.5, 6], [-122, 55, 0.5, 6], [-106, 35, 0.45, 6],
  [-119, 37, 0.4, 3], [-150, 62, 0.6, 5], [-100, 20, 0.4, 5], [-70, -33, 0.85, 4], [-68, -22, 0.85, 4],
  [-75, -10, 0.7, 4], [-76, 2, 0.5, 4], [-72, -45, 0.5, 4], [-40, 73, 0.4, 9], [138, 36, 0.3, 3], [55, 33, 0.3, 6],
  [100, 47, 0.3, 8], [110, 60, 0.2, 10], [-80, 37, 0.2, 5], [-45, -18, 0.2, 7], [148, -30, 0.2, 5], [170, -44, 0.35, 3],
];
const bruit = (x, y) => { const v = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return v - Math.floor(v); };
function altitude(lon, lat) {
  let h = 0.05 + 0.06 * bruit(Math.round(lon), Math.round(lat));     // un peu de relief partout sur terre
  for (const [mx, my, a, e] of MONTS) {
    let dx = Math.abs(lon - mx); if (dx > 180) dx = 360 - dx;
    const d2 = (dx * Math.cos((lat * Math.PI) / 180)) ** 2 + (lat - my) ** 2;
    if (d2 < 9 * e * e) h += a * Math.exp(-d2 / (e * e));
  }
  return h;
}
// Les altitudes, calculées une fois : une ligne par latitude, un point par degré de longitude.
const ALT = MASQUE.map((_, r) => Float32Array.from({ length: 360 }, (_, k) => altitude(-180 + k + 0.5, 80 - r * PAS - PAS / 2)));
const altDe = (r, lon) => ALT[r][((Math.floor(lon + 180) % 360) + 360) % 360];

const VILLES = {
  Paris: [2.35, 48.85], Lisbonne: [-9.1, 38.7], 'New York': [-74, 40.7], Rome: [12.5, 41.9], 'Le Caire': [31.2, 30],
  Dubaï: [55.3, 25.2], Bangkok: [100.5, 13.75], Tokyo: [139.7, 35.7], Mexico: [-99.1, 19.4], Reykjavik: [-21.9, 64.1],
  Montréal: [-73.6, 45.5], Rio: [-43.2, -22.9], 'Le Cap': [18.4, -33.9], Nairobi: [36.8, -1.3], Sydney: [151.2, -33.9],
  Bali: [115.2, -8.6], Delhi: [77.2, 28.6], 'Los Angeles': [-118.2, 34], Miami: [-80.2, 25.8], Moscou: [37.6, 55.75],
  Istanbul: [29, 41], Marrakech: [-8, 31.6],
};
// Des vols partout sur le globe (pas tous en Europe).
const ROUTES = [
  ['Paris', 'Lisbonne'], ['Dubaï', 'Bangkok'], ['New York', 'Mexico'], ['Lisbonne', 'Rio'], ['Bangkok', 'Tokyo'],
  ['Le Cap', 'Nairobi'], ['Reykjavik', 'Montréal'], ['Bali', 'Sydney'], ['Rome', 'Le Caire'], ['Los Angeles', 'Miami'],
  ['Delhi', 'Dubaï'], ['Moscou', 'Istanbul'], ['Paris', 'New York'], ['Marrakech', 'Lisbonne'],
];

// Un petit avion vu de dessus, nez vers la droite.
const AVION = new Path2D('M11 0 2.5-1.5-3-9h-2.4l2.6 7.4-5.6.2L-11-4.6h-1.6l1.4 4.6-1.4 4.6h1.6l2.6-3.2 5.6.2L-5.4 9H-3l5.5-7.5Z');
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lisse = (t) => t * t * (3 - 2 * t);
const RAD = Math.PI / 180;

export function lancerVols({ toile, zone, calme, pos, titre }) {
  const ctx = toile.getContext('2d');
  let w = 0, h = 0, dpr = 1, visible = true, raf = 0, pLisse = pos(), tPrec = 0;
  // Chaque route : sa durée et son décalage, pour que les avions ne partent jamais ensemble.
  const vols = ROUTES.map(([a, b], i) => ({ a: VILLES[a], b: VILLES[b], duree: 10 + ((i * 37) % 7), dec: (i * 0.41) % 1 }));

  function tailles() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = toile.clientWidth; h = toile.clientHeight;
    toile.width = Math.round(w * dpr); toile.height = Math.round(h * dpr);
  }

  // Le globe : rayon R, son sommet juste devant la caméra. La caméra est au-dessus, penchée vers le bas.
  const R = 8, D = 4.2, HM = R * 0.075;
  const cam = { y: 3.4, cos: 1, sin: 0, f: 1, haut: 40 * RAD, lon0: 0, sb: 0, cb: 1 };
  // Un point du globe (longitude, latitude, altitude au-dessus du sol) -> l'écran. null s'il est caché derrière le globe.
  function surGlobe(lon, lat, alt = 0) {
    const l = (lon - cam.lon0) * RAD, p = lat * RAD, cp = Math.cos(p);
    const vx = cp * Math.sin(l), vy = Math.sin(p), vz = cp * Math.cos(l);
    // Rotation : le point « haut » (latitude cam.haut) vient au sommet ; le nord part vers le loin.
    const y1 = vy * cam.cb + vz * cam.sb, z1 = -vy * cam.sb + vz * cam.cb;
    const nx = vx, ny = y1, nz = -z1;
    const r = R + alt;
    const X = nx * r, Y = -R + ny * r, Z = D + nz * r;
    // Caché si la face regarde de l'autre côté de la caméra.
    const ex = -X, ey = cam.y - Y, ez = -Z, el = Math.hypot(ex, ey, ez);
    const face = (nx * ex + ny * ey + nz * ez) / el;
    if (face < 0.01) return null;
    const dy = Y - cam.y;
    const cz = Z * cam.cos - dy * cam.sin, cy = Z * cam.sin + dy * cam.cos;
    if (cz < 0.4) return null;
    return { x: w / 2 + (X * cam.f) / cz, y: h / 2 - (cy * cam.f) / cz, d: cz, face };
  }
  // Brouillard : tout s'efface au loin, tout près, et à l'horizon du globe.
  const brume = (q) => lisse(borne((q.d - 1.2) / 1.4)) * (1 - 0.55 * lisse(borne((q.d - 5) / 5))) * lisse(borne(q.face / 0.18));

  function dessiner(temps) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const dt = tPrec ? Math.min(0.05, (temps - tPrec) / 1000) : 0; tPrec = temps;
    // Le défilement, lissé : le globe tourne sans à-coups.
    const p = calme.matches || !dt ? (pLisse = pos()) : (pLisse += (pos() - pLisse) * (1 - Math.exp(-dt * 6)));
    const petit = w < 700, s = temps / 1000;
    const angle = (petit ? 0.8 : 0.68) + 0.03 * Math.sin(p * 1.1);
    cam.cos = Math.cos(angle); cam.sin = Math.sin(angle);
    cam.f = petit ? h * 0.56 : Math.max(h, w * 0.7) * 0.82;
    // Il tourne d'avant en arrière : l'Europe, puis la Méditerranée, le Sahara, l'Afrique… Il respire un peu tout seul.
    cam.haut = (54 - p * 13.5 + 8 * Math.sin(s * 0.06)) * RAD;
    const b = Math.PI / 2 - cam.haut; cam.sb = Math.sin(b); cam.cb = Math.cos(b);
    cam.lon0 = 16 + 4 * Math.sin(s * 0.035);
    const fond = petit ? 0.55 + 0.45 * Math.min(1, p / 0.12) : 1;
    ctx.globalAlpha = fond;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';

    // L'horizon : une lueur claire au loin.
    const yh = h / 2 - cam.f * Math.tan(angle);
    const lueur = ctx.createLinearGradient(0, yh - 90, 0, yh + 260);
    lueur.addColorStop(0, 'rgba(255,236,200,0)'); lueur.addColorStop(0.3, 'rgba(255,236,200,0.2)'); lueur.addColorStop(1, 'rgba(255,236,200,0)');
    ctx.fillStyle = lueur; ctx.fillRect(0, yh - 90, w, 350);

    // Les lignes de latitude, de la plus lointaine à la plus proche (les plus proches cachent celles de derrière).
    const lignes = [];
    for (let k = 0; k < MASQUE.length * PAS; k++) {
      const lat = 80 - k - 0.5, r = Math.floor(k / PAS);
      const c = surGlobe(cam.lon0, lat);
      if (c) lignes.push([c.d, r, lat]);
    }
    lignes.sort((a, b2) => b2[0] - a[0]);
    const largeur = petit ? 70 : 80;                   // degrés de longitude de chaque côté
    for (const [, r, lat] of lignes) {
      let crete = [], sol = [];
      const finir = () => {
        if (crete.length > 1) {
          // On efface ce qui est derrière la montagne, puis on trace sa crête.
          ctx.globalCompositeOperation = 'destination-out';
          ctx.globalAlpha = 1;
          ctx.beginPath(); ctx.moveTo(crete[0].x, crete[0].y);
          for (const q of crete) ctx.lineTo(q.x, q.y);
          for (let i = sol.length - 1; i >= 0; i--) ctx.lineTo(sol[i].x, sol[i].y);
          ctx.closePath(); ctx.fill();
          ctx.globalCompositeOperation = 'source-over';
          let al = 0; for (const q of crete) al += brume(q); al /= crete.length;
          ctx.globalAlpha = fond;
          ctx.fillStyle = `rgba(255,255,255,${(0.04 * al).toFixed(3)})`; ctx.fill();
          ctx.strokeStyle = `rgba(255,255,255,${(0.9 * al).toFixed(3)})`;
          ctx.lineWidth = borne(4.5 / crete[0].d, 0.9, 2.4);
          ctx.beginPath(); ctx.moveTo(crete[0].x, crete[0].y);
          for (const q of crete) ctx.lineTo(q.x, q.y);
          ctx.stroke();
        }
        crete = []; sol = [];
      };
      const l0 = Math.round(cam.lon0);
      for (let k = -largeur; k <= largeur; k++) {
        const lon = l0 + k;
        // Les côtes un peu irrégulières (la grille de 2° ferait des marches d'escalier).
        if (!terre(r, lon + (bruit(lon, lat) - 0.5) * 3.2)) {
          finir();
          // La mer : quelques points très légers, pour voir la courbe du globe.
          if (k % 3 === 0 && Math.round(lat + 0.5) % 4 === 0) {
            const q = surGlobe(lon, lat);
            if (q) { const al = 0.22 * brume(q); if (al > 0.02) { ctx.fillStyle = `rgba(255,255,255,${al.toFixed(3)})`; ctx.fillRect(q.x - 1, q.y - 0.6, 2, 1.2); } }
          }
          continue;
        }
        const a = altDe(r, lon) * HM, q = surGlobe(lon, lat, a), q0 = surGlobe(lon, lat);
        if (!q || !q0) { finir(); continue; }
        crete.push(q); sol.push(q0);
      }
      finir();
    }
    ctx.globalAlpha = fond;

    // Les villes : un point et leur nom (jamais deux noms l'un sur l'autre).
    ctx.textBaseline = 'middle';
    const places = [];
    for (const [nom, [lon, lat]] of Object.entries(VILLES)) {
      const r = borne(Math.floor((80 - lat) / PAS), 0, MASQUE.length - 1);
      const q = surGlobe(lon, lat, altDe(r, lon) * HM);
      if (!q || q.x < -80 || q.x > w + 80) continue;
      const al = brume(q);
      if (al < 0.05) continue;
      const e = Math.min(2, 4 / q.d);
      ctx.fillStyle = `rgba(255,255,255,${(0.95 * al).toFixed(3)})`;
      ctx.beginPath(); ctx.ellipse(q.x, q.y, 3.4 * e, 1.7 * e, 0, 0, Math.PI * 2); ctx.fill();
      const taille = Math.round((petit ? 10 : 12) * Math.max(0.75, e));
      ctx.font = `600 ${taille}px Poppins, system-ui, sans-serif`;
      const x = q.x + 8 * e, larg = ctx.measureText(nom).width;
      if (places.some(([a1, b1, c1, d1]) => x < c1 + 6 && x + larg + 6 > a1 && q.y - taille / 2 < d1 + 3 && q.y + taille / 2 + 3 > b1)) continue;
      places.push([x, q.y - taille / 2, x + larg, q.y + taille / 2]);
      ctx.fillStyle = `rgba(255,255,255,${(0.75 * al).toFixed(3)})`;
      ctx.textAlign = 'left';
      ctx.fillText(nom, x, q.y - 1);
    }

    // Les vols : une route en arc au-dessus du globe, l'avion et son ombre.
    for (const v of petit ? vols.filter((_, i) => i % 2 === 0) : vols) {
      const [la, pa] = v.a, [lb, pb] = v.b;
      let dl = lb - la; if (dl > 180) dl -= 360; if (dl < -180) dl += 360;
      const ang = Math.acos(borne(Math.sin(pa * RAD) * Math.sin(pb * RAD) + Math.cos(pa * RAD) * Math.cos(pb * RAD) * Math.cos(dl * RAD), -1, 1));
      const haut = 0.12 + ang * R * 0.14;
      const point = (t) => [la + dl * t, pa + (pb - pa) * t, Math.sin(Math.PI * t) * haut];
      const milieu = surGlobe(...point(0.5));
      if (!milieu || brume(milieu) < 0.05) continue;
      const cycle = (s / v.duree + v.dec) % 1;
      const t = Math.min(1, cycle / 0.84), arrive = cycle > 0.84 ? (cycle - 0.84) / 0.16 : 0;
      const pas = 28;
      const trace = (fin, tiret, epais, al) => {
        ctx.setLineDash(tiret); ctx.lineWidth = epais;
        ctx.strokeStyle = `rgba(255,255,255,${al.toFixed(3)})`;
        ctx.beginPath();
        let prec = null;
        for (let i = 0; i <= pas; i++) {
          const q = surGlobe(...point((fin * i) / pas));
          if (!q) { prec = null; continue; }
          if (prec) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y);
          prec = q;
        }
        ctx.stroke();
      };
      const al = brume(milieu), e = Math.min(1.8, 4.5 / milieu.d);
      trace(1, [2 * e, 7 * e], 1.4 * e, 0.34 * al);
      trace(arrive ? 1 : t, [6 * e, 7 * e], 2 * e, 0.75 * al * (1 - arrive));
      ctx.setLineDash([]);
      if (!arrive) {
        const pt = point(t), q = surGlobe(...pt), q2 = surGlobe(...point(Math.min(1, t + 0.01))), o = surGlobe(pt[0], pt[1]);
        if (!q || !q2) continue;
        const ea = Math.min(2.6, 6.5 / q.d) * (petit ? 0.85 : 1.1), apparait = Math.min(1, t / 0.06, (1 - t) / 0.06 + 0.4);
        const dir = Math.atan2(q2.y - q.y, q2.x - q.x);
        if (o) {                                   // l'ombre sur le globe, aplatie par la perspective
          const eo = Math.min(2.6, 6.5 / o.d) * (petit ? 0.85 : 1.1);
          ctx.save(); ctx.translate(o.x, o.y); ctx.scale(1, 0.45); ctx.rotate(dir); ctx.scale(eo, eo);
          ctx.globalAlpha = fond * 0.2 * apparait * brume(o); ctx.fillStyle = '#5a0a2e'; ctx.fill(AVION); ctx.restore();
        }
        ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(dir); ctx.scale(ea, ea);
        ctx.globalAlpha = fond * apparait * brume(q); ctx.fillStyle = '#fff'; ctx.fill(AVION); ctx.restore();
      } else {
        // Arrivée : un cercle qui s'ouvre au sol autour de la ville.
        const q = surGlobe(lb, pb);
        if (!q) continue;
        const ea = Math.min(2, 4.5 / q.d);
        ctx.save(); ctx.translate(q.x, q.y); ctx.scale(1, 0.42);
        ctx.strokeStyle = `rgba(255,224,90,${(0.85 * (1 - arrive) * brume(q)).toFixed(3)})`; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(0, 0, (5 + arrive * 30) * ea, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Sous le titre de l'ouverture, on efface la carte (bords adoucis) : le texte reste lisible.
  function degagerTitre(p) {
    const force = 1 - Math.min(1, p / 0.08);
    if (!titre || force <= 0) return;
    const r = titre.getBoundingClientRect(), m = 28;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = force;
    ctx.shadowColor = '#000'; ctx.shadowBlur = 36; ctx.shadowOffsetX = 10000;
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.roundRect(r.left - m - 10000, r.top - m, r.width + 2 * m, r.height + 2 * m, 40); ctx.fill();
    ctx.restore();
  }

  function image(t) {
    raf = 0;
    if (!visible || document.hidden) return;
    dessiner(calme.matches ? 2600 : t);
    degagerTitre(pLisse);
    if (!calme.matches) raf = requestAnimationFrame(image);
    else tPrec = 0;
  }
  const demander = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(image); };
  tailles();
  addEventListener('resize', () => { tailles(); demander(); });
  addEventListener('scroll', demander, { passive: true });
  document.addEventListener('visibilitychange', demander);
  calme.addEventListener?.('change', demander);
  document.fonts?.ready.then(demander);
  new IntersectionObserver(([x]) => { visible = x.isIntersecting; demander(); }).observe(zone);
  demander();
}
