// Le fond qui vit : des avions qui volent d'une ville à l'autre, en pointillés, derrière l'iPhone.
// Ils bougent tout le temps (même sans défiler) ; au défilement, la carte glisse doucement.
// « Réduire les animations » : une image fixe. Pause quand le récit n'est plus à l'écran.

const VILLES = {
  // x, y : place sur une carte deux fois plus haute que l'écran (0..1 en largeur, 0..2 en hauteur)
  Paris: [0.5, 0.18], Lisbonne: [0.12, 0.5], Porto: [0.2, 0.3], Barcelone: [0.42, 0.62], Rome: [0.8, 0.66],
  Berlin: [0.86, 0.12], Amsterdam: [0.7, 0.3], Marrakech: [0.18, 0.9], Athènes: [0.9, 1.0], Séville: [0.3, 1.18],
  Naples: [0.66, 1.24], Copenhague: [0.88, 1.45], Dublin: [0.12, 1.42], Split: [0.55, 1.62], Madrid: [0.2, 1.82], Prague: [0.82, 1.86],
};
const ROUTES = [
  ['Paris', 'Lisbonne'], ['Lisbonne', 'Porto'], ['Amsterdam', 'Barcelone'], ['Berlin', 'Rome'], ['Porto', 'Marrakech'],
  ['Rome', 'Athènes'], ['Barcelone', 'Séville'], ['Naples', 'Copenhague'], ['Dublin', 'Split'], ['Séville', 'Madrid'], ['Split', 'Prague'],
];

// Un petit avion vu de dessus, nez vers la droite.
const AVION = new Path2D('M11 0 2.5-1.5-3-9h-2.4l2.6 7.4-5.6.2L-11-4.6h-1.6l1.4 4.6-1.4 4.6h1.6l2.6-3.2 5.6.2L-5.4 9H-3l5.5-7.5Z');

export function lancerVols({ toile, zone, calme, pos, titre }) {
  const ctx = toile.getContext('2d');
  let w = 0, h = 0, dpr = 1, visible = true, raf = 0, pLisse = pos(), tPrec = 0;
  // Chaque route : sa vitesse et son décalage, pour que les avions ne partent jamais ensemble.
  const vols = ROUTES.map(([a, b], i) => ({ a: VILLES[a], b: VILLES[b], duree: 7 + ((i * 37) % 6), dec: (i * 0.37) % 1, sens: i % 2 ? 1 : -1 }));

  function tailles() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    w = toile.clientWidth; h = toile.clientHeight;
    toile.width = Math.round(w * dpr); toile.height = Math.round(h * dpr);
  }

  // Point de la courbe (un arc qui monte comme une route aérienne) et sa direction.
  function arc(v, t, decY) {
    const [ax, ay] = v.a, [bx, by] = v.b;
    const x1 = ax * w, y1 = ay * h - decY, x2 = bx * w, y2 = by * h - decY;
    const mx = (x1 + x2) / 2, my = (y1 + y2) / 2, dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1;
    const cx = mx - (dy / l) * l * 0.28 * v.sens, cy = my + (dx / l) * l * 0.28 * v.sens;
    const u = 1 - t;
    return {
      x: u * u * x1 + 2 * u * t * cx + t * t * x2, y: u * u * y1 + 2 * u * t * cy + t * t * y2,
      ang: Math.atan2(2 * u * (cy - y1) + 2 * t * (y2 - cy), 2 * u * (cx - x1) + 2 * t * (x2 - cx)),
      x1, y1, x2, y2, cx, cy,
    };
  }

  function dessiner(temps) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    // Le défilement, lissé : la carte glisse sans à-coups.
    const dt = tPrec ? Math.min(0.05, (temps - tPrec) / 1000) : 0; tPrec = temps;
    const p = calme.matches || !dt ? (pLisse = pos()) : (pLisse += (pos() - pLisse) * (1 - Math.exp(-dt * 8)));
    const decY = (p / 6) * h;                          // la carte remonte d'un écran sur tout le récit
    const petit = w < 700;
    // Sur téléphone, sous le titre de l'ouverture, le fond se fait discret pour laisser lire.
    ctx.globalAlpha = petit ? 0.5 + 0.5 * Math.min(1, p / 0.12) : 1;
    // Les villes : un point et leur nom, très discrets.
    ctx.font = `600 ${petit ? 10 : 12}px Poppins, system-ui, sans-serif`;
    ctx.textBaseline = 'middle';
    for (const [nom, [x, y]] of Object.entries(VILLES)) {
      const X = x * w, Y = y * h - decY;
      if (Y < -30 || Y > h + 30) continue;
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath(); ctx.arc(X, Y, petit ? 2.5 : 3, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.38)';
      ctx.textAlign = x > 0.6 ? 'right' : 'left';
      ctx.fillText(nom, X + (x > 0.6 ? -8 : 8), Y);
    }
    for (const v of vols) {
      const k = arc(v, 0, decY);
      if (Math.max(k.y1, k.y2) < -60 || Math.min(k.y1, k.y2) > h + 60) continue;
      // Avancement : l'avion part, arrive, la ville d'arrivée s'allume, puis on recommence.
      const cycle = ((temps / 1000) / v.duree + v.dec) % 1;
      const t = Math.min(1, cycle / 0.82), arrive = cycle > 0.82 ? (cycle - 0.82) / 0.18 : 0;
      // La route entière, en pointillés très légers.
      ctx.setLineDash([2, 7]); ctx.lineCap = 'round'; ctx.lineWidth = 1.5;
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.beginPath(); ctx.moveTo(k.x1, k.y1); ctx.quadraticCurveTo(k.cx, k.cy, k.x2, k.y2); ctx.stroke();
      // Le chemin déjà parcouru, plus marqué.
      const pas = 28, fin = arrive ? 1 : t;
      ctx.setLineDash([6, 7]); ctx.lineWidth = 2;
      ctx.strokeStyle = `rgba(255,255,255,${(0.55 * (1 - arrive)).toFixed(3)})`;
      ctx.beginPath();
      for (let i = 0; i <= pas; i++) { const q = arc(v, (fin * i) / pas, decY); i ? ctx.lineTo(q.x, q.y) : ctx.moveTo(q.x, q.y); }
      ctx.stroke();
      ctx.setLineDash([]);
      if (!arrive) {
        // L'avion, qui grossit un peu au milieu du trajet (il monte) et suit la courbe.
        const a = arc(v, t, decY), monte = 0.85 + Math.sin(t * Math.PI) * 0.35;
        const apparait = Math.min(1, t / 0.06, (1 - t) / 0.06 + 0.4);
        ctx.save();
        ctx.translate(a.x, a.y); ctx.rotate(a.ang); ctx.scale(monte * (petit ? 0.95 : 1.15), monte * (petit ? 0.95 : 1.15));
        ctx.globalAlpha = apparait;
        ctx.fillStyle = 'rgba(80,10,40,0.18)';
        ctx.translate(-3, 5); ctx.fill(AVION); ctx.translate(3, -5);        // son ombre
        ctx.fillStyle = '#fff'; ctx.fill(AVION);
        ctx.restore();
      } else {
        // Arrivée : un cercle qui s'ouvre autour de la ville.
        ctx.strokeStyle = `rgba(255,224,90,${(0.8 * (1 - arrive)).toFixed(3)})`;
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(k.x2, k.y2, 4 + arrive * 22, 0, Math.PI * 2); ctx.stroke();
      }
    }
  }

  // Sous le titre de l'ouverture, on efface les avions et les villes (bords adoucis) : le texte reste lisible.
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
