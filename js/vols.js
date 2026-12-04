// Le fond qui vit : une carte du monde en points, vue en perspective (comme depuis un avion), qui défile sur le côté
// comme un globe qui tourne sur lui-même. Des avions volent entre de vraies villes, avec leur ombre sur la carte.
// Elle tourne toute seule, et plus vite quand on défile. « Réduire les animations » : une image fixe.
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
const PAS = 2;
const POINTS = [];
TERRES.forEach((ligne, i) => {
  const bits = [...ligne].map((c) => parseInt(c, 16).toString(2).padStart(4, '0')).join('');
  for (let j = 0; j < bits.length; j++) if (bits[j] === '1') POINTS.push([-180 + j * PAS + PAS / 2, 80 - i * PAS - PAS / 2]);
});

const VILLES = {
  Paris: [2.35, 48.85], Lisbonne: [-9.1, 38.7], Porto: [-8.6, 41.15], Barcelone: [2.17, 41.4], Rome: [12.5, 41.9],
  Berlin: [13.4, 52.5], Amsterdam: [4.9, 52.37], Marrakech: [-8, 31.6], Athènes: [23.7, 38], 'New York': [-74, 40.7],
  Montréal: [-73.6, 45.5], Dubaï: [55.3, 25.2], Bangkok: [100.5, 13.75], Tokyo: [139.7, 35.7], Mexico: [-99.1, 19.4],
  Reykjavik: [-21.9, 64.1], Istanbul: [29, 41], Dakar: [-17.4, 14.7], 'Le Caire': [31.2, 30], Séoul: [127, 37.5],
  Copenhague: [12.6, 55.7], Londres: [-0.1, 51.5], Miami: [-80.2, 25.8], 'Los Angeles': [-118.2, 34], Delhi: [77.2, 28.6],
};
// Le troisième nombre : le moment du départ dans la boucle, réglé pour qu'il n'y ait jamais trop d'avions
// au même endroit en même temps (surtout au-dessus de l'Europe, au début). Ils peuvent se croiser, pas s'entasser.
const ROUTES = [
  ['Lisbonne', 'Porto', 0.8], ['Paris', 'New York', 0.275], ['Dubaï', 'Bangkok', 0.075], ['Barcelone', 'Rome', 0.35],
  ['Bangkok', 'Tokyo', 0.8], ['New York', 'Mexico', 0.625], ['Reykjavik', 'Montréal', 0.975], ['Séoul', 'Tokyo', 0.625],
  ['Marrakech', 'Dakar', 0.375], ['Miami', 'Los Angeles', 0.775], ['Istanbul', 'Delhi', 0.525], ['Le Caire', 'Dubaï', 0.175],
];

// Un petit avion vu de dessus, nez vers la droite.
// (nez arrondi, ailes en flèche aux bouts arrondis, deux réacteurs, empennage)
const AVION = new Path2D('M12 0C12-.75 11.3-1.15 10-1.15H2.6L-3.6-10.2Q-4.1-10.8-4.9-10.7L-5.3-10.5-3.4-1.2H-8.6L-11-4.3Q-11.4-4.7-12-4.5L-11.6-1Q-12.6-.6-12.6 0T-11.6 1L-12 4.5Q-11.4 4.7-11 4.3L-8.6 1.2H-3.4L-5.3 10.5-4.9 10.7Q-4.1 10.8-3.6 10.2L2.6 1.15H10C11.3 1.15 12 .75 12 0ZM1.7-5H-.5A.65.65 0 0 0-.5-3.7H1.7A.65.65 0 0 0 1.7-5ZM1.7 3.7H-.5A.65.65 0 0 0-.5 5H1.7A.65.65 0 0 0 1.7 3.7Z');
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lisse = (t) => t * t * (3 - 2 * t);
const tour = (l) => ((((l + 180) % 360) + 360) % 360) - 180;          // longitude ramenée entre -180 et 180

export function lancerVols({ toile, zone, calme, pos, titre }) {
  const ctx = toile.getContext('2d');
  let w = 0, h = 0, dpr = 1, visible = true, raf = 0, pLisse = pos(), tPrec = 0;
  // Chaque route : sa durée et son moment de départ, pour que les avions ne partent jamais ensemble.
  const vols = ROUTES.map(([a, b, dec], i) => ({ a: VILLES[a], b: VILLES[b], nb: b, duree: 9 + ((i * 37) % 7), dec }));

  function tailles() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = toile.clientWidth; h = toile.clientHeight;
    toile.width = Math.round(w * dpr); toile.height = Math.round(h * dpr);
  }

  // La caméra : au-dessus de la carte, penchée vers le bas. La carte : x = longitude (moins la rotation), z = latitude.
  const cam = { x: 0, y: 1.6, cos: 1, sin: 0, f: 1, kx: 0.06, rot: 0 };
  const KZ = 0.06, ZC = 3.4;            // l'Europe (45° nord) à mi-distance
  function projeter(X, Y, Z) {
    const dy = Y - cam.y;
    const cz = Z * cam.cos - dy * cam.sin, cy = Z * cam.sin + dy * cam.cos;
    if (cz < 0.4) return null;
    return { x: w / 2 + ((X - cam.x) * cam.f) / cz, y: h / 2 - (cy * cam.f) / cz, d: cz };
  }
  const surCarte = (lon, lat, Y = 0) => projeter(tour(lon - cam.rot) * cam.kx, Y, ZC + (lat - 45) * KZ);
  // Brouillard : tout s'efface au loin et tout près.
  const brume = (d) => lisse(borne((d - 1.1) / 1.2)) * (1 - lisse(borne((d - 4.6) / 2.4)));

  function dessiner(temps) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const dt = tPrec ? Math.min(0.05, (temps - tPrec) / 1000) : 0; tPrec = temps;
    // Le défilement, lissé : la carte tourne sans à-coups.
    const p = calme.matches || !dt ? (pLisse = pos()) : (pLisse += (pos() - pLisse) * (1 - Math.exp(-dt * 6)));
    const petit = w < 700, s = temps / 1000;
    const angle = 0.42 + 0.04 * Math.sin(p * 1.1);
    cam.cos = Math.cos(angle); cam.sin = Math.sin(angle);
    cam.f = Math.max(h, w * 0.75) * 0.9;
    cam.kx = (0.024 * w) / cam.f;                       // une bonne partie du globe au premier plan, le monde entier au loin
    cam.rot = 4 + s * 2.2 + p * 26;                     // le globe tourne : l'Europe d'abord, puis l'Asie, puis l'Amérique…
    cam.x = Math.sin(s * 0.05) * 0.08;
    // Sur téléphone, sous le titre de l'ouverture, le fond se fait discret pour laisser lire.
    const fond = petit ? 0.55 + 0.45 * Math.min(1, p / 0.12) : 1;
    ctx.globalAlpha = fond;
    ctx.lineCap = 'round';

    // L'horizon : une lueur claire au loin, là où la carte disparaît.
    const yh = h / 2 - cam.f * Math.tan(angle);
    const lueur = ctx.createLinearGradient(0, yh - 90, 0, yh + 260);
    lueur.addColorStop(0, 'rgba(255,236,200,0)'); lueur.addColorStop(0.3, 'rgba(255,236,200,0.22)'); lueur.addColorStop(1, 'rgba(255,236,200,0)');
    ctx.fillStyle = lueur; ctx.fillRect(0, yh - 90, w, 350);

    // Méridiens et parallèles, très légers : ils donnent le sens de la rotation.
    ctx.lineWidth = 1;
    for (let lat = 0; lat <= 80; lat += 20) {
      const a = surCarte(cam.rot - 179, lat), b = surCarte(cam.rot + 179, lat);
      if (!a || !b) continue;
      ctx.strokeStyle = `rgba(255,255,255,${(0.14 * brume(a.d)).toFixed(3)})`;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    for (let lon = -180; lon < 180; lon += 20) {
      const l = tour(lon - cam.rot);
      if (Math.abs(l) > 178) continue;
      for (let lat = -10; lat < 82; lat += 8) {
        const a = surCarte(lon, lat), b = surCarte(lon, lat + 8);
        if (!a || !b) continue;
        const al = 0.14 * brume((a.d + b.d) / 2);
        if (al < 0.01) continue;
        ctx.strokeStyle = `rgba(255,255,255,${al.toFixed(3)})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }

    // Les terres : des points, plus gros devant, plus petits et plus pâles au loin. Regroupés par intensité.
    const paquets = Array.from({ length: 8 }, () => []);
    for (const [lon, lat] of POINTS) {
      const q = surCarte(lon, lat);
      if (!q || q.x < -10 || q.x > w + 10 || q.y < -10 || q.y > h + 10) continue;
      const al = brume(q.d);
      if (al < 0.04) continue;
      paquets[Math.min(7, Math.floor(al * 8))].push(q);
    }
    paquets.forEach((liste, i) => {
      if (!liste.length) return;
      ctx.fillStyle = `rgba(255,255,255,${(0.5 * (i + 1) / 8).toFixed(3)})`;
      ctx.beginPath();
      for (const q of liste) { const r = Math.min(5, (PAS * cam.kx * cam.f) / q.d * 0.19); ctx.moveTo(q.x + r, q.y); ctx.ellipse(q.x, q.y, r, r * 0.55, 0, 0, Math.PI * 2); }
      ctx.fill();
    });

    // Les villes : un point et leur nom.
    ctx.textBaseline = 'middle';
    const places = [];                                  // les noms déjà posés : on n'en superpose jamais deux
    for (const [nom, [lon, lat]] of Object.entries(VILLES)) {
      const q = surCarte(lon, lat);
      if (!q || q.x < -80 || q.x > w + 80) continue;
      const al = brume(q.d);
      if (al < 0.05) continue;
      const e = Math.min(2, 4 / q.d);
      ctx.fillStyle = `rgba(255,255,255,${(0.9 * al).toFixed(3)})`;
      ctx.beginPath(); ctx.ellipse(q.x, q.y, 3.4 * e, 1.7 * e, 0, 0, Math.PI * 2); ctx.fill();
      const taille = Math.round((petit ? 10 : 12) * Math.max(0.75, e));
      ctx.font = `600 ${taille}px Poppins, system-ui, sans-serif`;
      const x = q.x + 8 * e, larg = ctx.measureText(nom).width;
      if (places.some(([a, b, c, d]) => x < c + 6 && x + larg + 6 > a && q.y - taille / 2 < d + 3 && q.y + taille / 2 + 3 > b)) continue;
      places.push([x, q.y - taille / 2, x + larg, q.y + taille / 2]);
      ctx.fillStyle = `rgba(255,255,255,${(0.7 * al).toFixed(3)})`;
      ctx.textAlign = 'left';
      ctx.fillText(nom, x, q.y - 1);
    }

    // Les vols : une route en arc au-dessus de la carte, l'avion et son ombre.
    // Sur téléphone, un vol sur deux : sinon ils s'entassent autour de l'Europe.
    for (const v of petit ? vols.filter((_, i) => i % 2 === 0) : vols) {
      const [la, pa] = v.a, [lb, pb] = v.b, dl = tour(lb - la);
      const haut = 0.1 + Math.hypot(dl * cam.kx, (pb - pa) * KZ) * 0.28;
      const point = (t) => [la + dl * t, pa + (pb - pa) * t, Math.sin(Math.PI * t) * haut];
      const milieu = surCarte(...point(0.5));
      if (!milieu || brume(milieu.d) < 0.05) continue;
      const cycle = (s / v.duree + v.dec) % 1;
      const t = Math.min(1, cycle / 0.84), arrive = cycle > 0.84 ? (cycle - 0.84) / 0.16 : 0;
      const pas = 26;
      const trace = (fin, tiret, epais, al) => {
        ctx.setLineDash(tiret); ctx.lineWidth = epais;
        ctx.strokeStyle = `rgba(255,255,255,${al.toFixed(3)})`;
        ctx.beginPath();
        let prec = null;
        for (let i = 0; i <= pas; i++) {
          const q = surCarte(...point((fin * i) / pas));
          // On coupe la ligne quand elle passe d'un bord à l'autre de la carte (derrière le globe).
          if (!q || (prec && Math.abs(q.x - prec.x) > w * 0.5)) { prec = null; continue; }
          if (prec) ctx.lineTo(q.x, q.y); else ctx.moveTo(q.x, q.y);
          prec = q;
        }
        ctx.stroke();
      };
      const al = brume(milieu.d), e = Math.min(1.8, 4.5 / milieu.d);
      trace(1, [2 * e, 7 * e], 1.4 * e, 0.32 * al);
      trace(arrive ? 1 : t, [6 * e, 7 * e], 2 * e, 0.75 * al * (1 - arrive));
      ctx.setLineDash([]);
      if (!arrive) {
        const pt = point(t), q = surCarte(...pt), q2 = surCarte(...point(Math.min(1, t + 0.01))), o = surCarte(pt[0], pt[1]);
        if (!q || !q2 || Math.abs(q2.x - q.x) > w * 0.5) continue;
        const ea = Math.min(2.6, 6.5 / q.d) * (petit ? 0.85 : 1.1), apparait = Math.min(1, t / 0.06, (1 - t) / 0.06 + 0.4);
        const ang = Math.atan2(q2.y - q.y, q2.x - q.x);
        if (o) {                                   // l'ombre sur la carte, aplatie par la perspective
          const eo = Math.min(2.6, 6.5 / o.d) * (petit ? 0.85 : 1.1);
          ctx.save(); ctx.translate(o.x, o.y); ctx.scale(1, 0.45); ctx.rotate(ang); ctx.scale(eo, eo);
          ctx.globalAlpha = fond * 0.2 * apparait * brume(o.d); ctx.fillStyle = '#5a0a2e'; ctx.fill(AVION); ctx.restore();
        }
        ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(ang); ctx.scale(ea, ea);
        ctx.globalAlpha = fond * apparait * brume(q.d); ctx.fillStyle = '#fff'; ctx.fill(AVION); ctx.restore();
      } else {
        // Arrivée : un cercle qui s'ouvre sur la carte autour de la ville.
        const q = surCarte(lb, pb);
        if (!q) continue;
        const ea = Math.min(2, 4.5 / q.d);
        ctx.save(); ctx.translate(q.x, q.y); ctx.scale(1, 0.42);
        ctx.strokeStyle = `rgba(255,224,90,${(0.85 * (1 - arrive) * brume(q.d)).toFixed(3)})`; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.arc(0, 0, (5 + arrive * 30) * ea, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
      }
    }
    ctx.globalAlpha = 1;
  }

  // Sous les textes (le titre de l'ouverture, puis le texte de chaque partie), on efface la carte et les avions,
  // bords adoucis : rien ne passe jamais sur un texte.
  // (Le flou et le décalage de l'ombre ne suivent pas le zoom de la toile : on les multiplie par dpr nous-mêmes.)
  const textes = [...zone.querySelectorAll('.moment .texte')];
  function degager(el, force) {
    const r = el.getBoundingClientRect(), m = 28;
    if (force <= 0 || r.bottom < -m || r.top > h + m || r.width === 0) return;
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.globalAlpha = force;
    ctx.shadowColor = '#000'; ctx.shadowBlur = 36 * dpr; ctx.shadowOffsetX = 10000 * dpr;
    ctx.fillStyle = '#000';
    ctx.beginPath(); ctx.roundRect(r.left - m - 10000, r.top - m, r.width + 2 * m, r.height + 2 * m, 40); ctx.fill();
    ctx.restore();
  }
  function degagerTitre(p) {
    if (titre) degager(titre, 1 - Math.min(1, p / 0.08));
    for (const t of textes) degager(t, 1);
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
