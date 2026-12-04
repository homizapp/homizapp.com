// Le fond qui vit : une carte de voyage vue en perspective, comme depuis un avion. Elle s'enfonce vers l'horizon
// (quadrillage qui se resserre, villes et avions plus petits et plus pâles au loin) ; des avions volent d'une ville
// à l'autre au-dessus, avec leur ombre sur la carte. Elle avance toute seule, et plus vite quand on défile.
// « Réduire les animations » : une image fixe. Pause quand le récit n'est plus à l'écran.

// Une « tuile » de carte de 16 unités de profondeur, répétée à l'infini. x : de gauche (-) à droite (+), z : vers le loin.
const PZ = 16;
const VILLES = [
  ['Paris', 0.2, 1.5], ['Lisbonne', -2.2, 3.2], ['Porto', -1.4, 5.4], ['Barcelone', 1.1, 4.4], ['Rome', 2.4, 7.0],
  ['Berlin', 1.6, 9.6], ['Amsterdam', -0.6, 8.4], ['Marrakech', -2.6, 11.2], ['Athènes', 2.8, 12.4], ['Séville', -1.0, 13.6],
  ['Naples', 0.9, 15.0], ['Dublin', -2.9, 7.6], ['Split', 2.9, 3.0],
];
const ROUTES = [[0, 1], [1, 2], [3, 6], [5, 4], [2, 7], [4, 8], [3, 9], [10, 5], [11, 0], [12, 3], [7, 9], [6, 11]];

// Un petit avion vu de dessus, nez vers la droite.
const AVION = new Path2D('M11 0 2.5-1.5-3-9h-2.4l2.6 7.4-5.6.2L-11-4.6h-1.6l1.4 4.6-1.4 4.6h1.6l2.6-3.2 5.6.2L-5.4 9H-3l5.5-7.5Z');
const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lisse = (t) => t * t * (3 - 2 * t);

export function lancerVols({ toile, zone, calme, pos, titre }) {
  const ctx = toile.getContext('2d');
  let w = 0, h = 0, dpr = 1, visible = true, raf = 0, pLisse = pos(), tPrec = 0;
  // Chaque route : sa durée et son décalage, pour que les avions ne partent jamais ensemble.
  const vols = ROUTES.map(([a, b], i) => ({ a: VILLES[a], b: VILLES[b], duree: 8 + ((i * 37) % 7), dec: (i * 0.41) % 1 }));

  function tailles() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = toile.clientWidth; h = toile.clientHeight;
    toile.width = Math.round(w * dpr); toile.height = Math.round(h * dpr);
  }

  // La caméra : au-dessus de la carte, penchée vers le bas.
  const cam = { x: 0, y: 1.6, z: 0, cos: 1, sin: 0, f: 1 };
  function projeter(X, Y, Z) {
    const dz = Z - cam.z, dy = Y - cam.y;
    const cz = dz * cam.cos - dy * cam.sin, cy = dz * cam.sin + dy * cam.cos;
    if (cz < 0.4) return null;
    return { x: w / 2 + ((X - cam.x) * cam.f) / cz, y: h / 2 - (cy * cam.f) / cz, d: cz };
  }
  // Brouillard : tout s'efface au loin et tout près (pas de géant qui passe devant).
  const brume = (d) => lisse(borne((d - 1.2) / 1.2)) * (1 - lisse(borne((d - 7) / 9)));

  function dessiner(temps) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const dt = tPrec ? Math.min(0.05, (temps - tPrec) / 1000) : 0; tPrec = temps;
    // Le défilement, lissé : la carte avance sans à-coups.
    const p = calme.matches || !dt ? (pLisse = pos()) : (pLisse += (pos() - pLisse) * (1 - Math.exp(-dt * 6)));
    const petit = w < 700, s = temps / 1000;
    const angle = 0.4 + 0.06 * Math.sin(p * 1.1);
    cam.cos = Math.cos(angle); cam.sin = Math.sin(angle);
    cam.f = Math.max(h, w * 0.75) * 0.9;
    cam.z = p * 2.4 + s * 0.1;
    cam.x = Math.sin(s * 0.06 + p * 0.5) * 0.35;
    // Sur téléphone, sous le titre de l'ouverture, le fond se fait discret pour laisser lire.
    const fond = petit ? 0.5 + 0.5 * Math.min(1, p / 0.12) : 1;
    ctx.globalAlpha = fond;
    ctx.lineCap = 'round';
    // L'horizon : une lueur claire au loin, là où la carte disparaît (l'air qui donne la profondeur).
    const yh = h / 2 - cam.f * Math.tan(angle);
    const lueur = ctx.createLinearGradient(0, yh - 90, 0, yh + 260);
    lueur.addColorStop(0, 'rgba(255,236,200,0)'); lueur.addColorStop(0.3, 'rgba(255,236,200,0.22)'); lueur.addColorStop(1, 'rgba(255,236,200,0)');
    ctx.fillStyle = lueur; ctx.fillRect(0, yh - 90, w, 350);

    // Le quadrillage de la carte : les lignes vers le loin se rejoignent, les lignes en travers se resserrent.
    const z0 = Math.floor(cam.z) + 1, zMax = cam.z + 18;
    ctx.lineWidth = 1;
    for (let k = -8; k <= 8; k++) {
      const X = k * 0.8;
      for (let z = z0; z < zMax; z += 1) {
        const a = projeter(X, 0, z), b = projeter(X, 0, z + 1);
        if (!a || !b) continue;
        const al = 0.3 * brume((a.d + b.d) / 2);
        if (al < 0.01) continue;
        ctx.strokeStyle = `rgba(255,255,255,${al.toFixed(3)})`;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
    }
    for (let z = z0; z < zMax; z += 1) {
      const a = projeter(-6.4, 0, z), b = projeter(6.4, 0, z);
      if (!a || !b) continue;
      const al = 0.24 * brume(a.d);
      if (al < 0.01) continue;
      ctx.strokeStyle = `rgba(255,255,255,${al.toFixed(3)})`;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }

    // Les tuiles de carte visibles.
    const t0 = Math.floor(cam.z / PZ), tuiles = [t0, t0 + 1, t0 + 2];

    // Les villes : un point posé sur la carte et leur nom, plus petits au loin.
    ctx.textBaseline = 'middle';
    for (const k of tuiles) for (const [nom, X, Z0] of VILLES) {
      const q = projeter(X, 0, Z0 + k * PZ);
      if (!q) continue;
      const al = brume(q.d);
      if (al < 0.03 || q.x < -80 || q.x > w + 80 || q.y < -20 || q.y > h + 20) continue;
      const e = Math.min(2, 4.5 / q.d);
      ctx.fillStyle = `rgba(255,255,255,${(0.75 * al).toFixed(3)})`;
      ctx.beginPath(); ctx.ellipse(q.x, q.y, 3.4 * e, 1.6 * e, 0, 0, Math.PI * 2); ctx.fill();
      ctx.font = `600 ${Math.round((petit ? 10 : 12) * Math.max(0.75, e))}px Poppins, system-ui, sans-serif`;
      ctx.fillStyle = `rgba(255,255,255,${(0.6 * al).toFixed(3)})`;
      ctx.textAlign = X > 1.5 ? 'right' : 'left';
      ctx.fillText(nom, q.x + (X > 1.5 ? -8 : 8) * e, q.y - 1);
    }

    // Les vols : une route en arc au-dessus de la carte, l'avion et son ombre.
    for (const k of tuiles) for (const v of vols) {
      const za = v.a[2] + k * PZ, zb = v.b[2] + k * PZ, xa = v.a[1], xb = v.b[1];
      const long = Math.hypot(xb - xa, zb - za), haut = 0.35 + long * 0.12;
      const point = (t) => [xa + (xb - xa) * t, Math.sin(Math.PI * t) * haut, za + (zb - za) * t];
      const milieu = projeter(...point(0.5));
      if (!milieu || brume(milieu.d) < 0.03) continue;
      const cycle = (s / v.duree + v.dec + k * 0.37) % 1;
      const t = Math.min(1, cycle / 0.84), arrive = cycle > 0.84 ? (cycle - 0.84) / 0.16 : 0;
      // La route entière, en pointillés légers, puis le chemin déjà parcouru, plus marqué.
      const pas = 26;
      const trace = (fin, tiret, epais, al) => {
        ctx.setLineDash(tiret); ctx.lineWidth = epais;
        ctx.strokeStyle = `rgba(255,255,255,${al.toFixed(3)})`;
        ctx.beginPath();
        let premier = true;
        for (let i = 0; i <= pas; i++) {
          const q = projeter(...point((fin * i) / pas));
          if (!q) { premier = true; continue; }
          if (premier) ctx.moveTo(q.x, q.y); else ctx.lineTo(q.x, q.y);
          premier = false;
        }
        ctx.stroke();
      };
      const al = brume(milieu.d), e = Math.min(1.8, 4.5 / milieu.d);
      trace(1, [2 * e, 7 * e], 1.4 * e, 0.32 * al);
      trace(arrive ? 1 : t, [6 * e, 7 * e], 2 * e, 0.7 * al * (1 - arrive));
      ctx.setLineDash([]);
      if (!arrive) {
        const pa = point(t), q = projeter(...pa), q2 = projeter(...point(Math.min(1, t + 0.01))), o = projeter(pa[0], 0, pa[2]);
        if (!q || !q2) continue;
        const ea = Math.min(2.6, 6.5 / q.d) * (petit ? 0.85 : 1.1), apparait = Math.min(1, t / 0.06, (1 - t) / 0.06 + 0.4);
        const ang = Math.atan2(q2.y - q.y, q2.x - q.x);
        if (o) {                                   // l'ombre sur la carte, aplatie par la perspective
          const eo = Math.min(2.6, 6.5 / o.d) * (petit ? 0.85 : 1.1);
          ctx.save(); ctx.translate(o.x, o.y); ctx.scale(1, 0.45); ctx.rotate(ang); ctx.scale(eo, eo);
          ctx.globalAlpha = fond * 0.22 * apparait * brume(o.d); ctx.fillStyle = '#5a0a2e'; ctx.fill(AVION); ctx.restore();
        }
        ctx.save(); ctx.translate(q.x, q.y); ctx.rotate(ang); ctx.scale(ea, ea);
        ctx.globalAlpha = fond * apparait * brume(q.d); ctx.fillStyle = '#fff'; ctx.fill(AVION); ctx.restore();
      } else {
        // Arrivée : un cercle qui s'ouvre sur la carte autour de la ville (aplati par la perspective).
        const q = projeter(xb, 0, zb);
        if (!q) continue;
        const ea = Math.min(2, 4.5 / q.d);
        ctx.save(); ctx.translate(q.x, q.y); ctx.scale(1, 0.42);
        ctx.strokeStyle = `rgba(255,224,90,${(0.85 * (1 - arrive) * brume(q.d)).toFixed(3)})`; ctx.lineWidth = 2.4;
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
