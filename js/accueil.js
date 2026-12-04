// Page d'accueil : mesure où on en est dans le récit (une progression continue de 0 à 6), règle les couleurs du fond,
// le fondu du titre, la place des textes, puis charge l'iPhone en 3D. Sans 3D, un téléphone dessiné prend le relais.

const calme = matchMedia('(prefers-reduced-motion: reduce)');
const etroit = matchMedia('(max-width: 899px), (max-aspect-ratio: 1/1)');
const $ = (s) => document.querySelector(s);
const nav = $('#nav'), recit = $('#recit'), scene = $('#scene'), fond = $('#fond'), toile = $('#toile');
const heroTexte = $('#heroTexte'), heroCompteur = $('#heroCompteur'), motFond = $('#motFond');
const blocs = [...recit.querySelectorAll('.bloc')];            // ouverture, rotation, vote, billets, villes, programme, budget
const moments = blocs.slice(2);
const textes = moments.map((m) => m.querySelector('.texte'));
const secours = [...document.querySelectorAll('#secours img')];

// La page s'ouvre toujours en haut, sauf si on arrive par un lien vers une partie (#vote…).
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (!location.hash) scrollTo(0, 0);

const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lisse = (t) => t * t * (3 - 2 * t);

// ---------- Mesures ----------
// Bornes du défilement : on passe au moment suivant quand son texte arrive aux 6/10 de l'écran.
let B = [0, 1, 2, 3, 4, 5, 6], vh = innerHeight, vw = innerWidth, texteDroite = 0, heroBas = 0, hautTextes = 0;
const haut = (el) => el.getBoundingClientRect().top + scrollY;
function mesurer() {
  vh = scene.clientHeight || innerHeight; vw = innerWidth;
  const mobile = etroit.matches;
  // Les textes des moments : centrés en hauteur sur grand écran ; en bas de l'écran sur téléphone (sous l'iPhone).
  const hMax = Math.max(...textes.map((t) => t.offsetHeight));
  hautTextes = mobile ? Math.max(vh * 0.52, vh - hMax - 14) : Math.max(90, (vh - hMax) / 2);
  textes.forEach((t) => t.style.setProperty('--haut-texte', (mobile ? hautTextes : Math.max(90, (vh - t.offsetHeight) / 2)) + 'px'));
  const ancre = mobile ? hautTextes + 40 : vh * 0.6;
  B = [0, ...moments.map((m) => haut(m) - ancre), haut(moments.at(-1)) + moments.at(-1).offsetHeight - vh];
  texteDroite = mobile ? 0 : Math.max(...textes.map((t) => t.getBoundingClientRect().right), heroTexte.getBoundingClientRect().right);
  heroBas = heroTexte.getBoundingClientRect().bottom + scrollY;
}

// Progression continue : 0 = ouverture (dos), 1 = QG de face, 2 = fin du vote, … 6 = fin du budget.
function progression() {
  const y = scrollY;
  for (let i = 0; i < B.length - 1; i++) if (y < B[i + 1]) return i + borne((y - B[i]) / Math.max(1, B[i + 1] - B[i]));
  return B.length - 1;
}

// ---------- Couleurs du fond : la palette Homiz qui vit d'une partie à l'autre ----------
const FONDS = [
  // pos, couleur 1, couleur 2, lumière x %, y %, force
  [0, '#FF348A', '#FF791B', 76, 46, 0.40],
  [0.6, '#F42E84', '#FF6E2E', 60, 48, 0.46],
  [1, '#EE2A80', '#FF6A2E', 50, 50, 0.48],
  [1.6, '#FF348A', '#FF5E4A', 68, 46, 0.42],
  [2.6, '#FF4660', '#FF861B', 70, 42, 0.40],
  [3.6, '#FF5638', '#FF961B', 66, 46, 0.52],
  [4.6, '#FF348A', '#FF7A2E', 70, 44, 0.40],
  [5.6, '#F72F7F', '#FF791B', 66, 48, 0.42],
];
const rvb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const melange = (a, b, t) => { const x = rvb(a), y = rvb(b); return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(',')})`; };
function peindre(pos) {
  let k = FONDS.length - 1;
  for (let i = 0; i < FONDS.length - 1; i++) if (pos < FONDS[i + 1][0]) { k = i; break; }
  const A = FONDS[k], Bf = FONDS[Math.min(k + 1, FONDS.length - 1)];
  const t = A === Bf ? 0 : lisse(borne((pos - A[0]) / (Bf[0] - A[0])));
  const s = fond.style, mobile = etroit.matches;
  s.setProperty('--a', melange(A[1], Bf[1], t));
  s.setProperty('--b', melange(A[2], Bf[2], t));
  s.setProperty('--lx', (mobile ? 50 : A[3] + (Bf[3] - A[3]) * t) + '%');
  s.setProperty('--ly', (mobile ? (pos < 0.5 ? 72 : 38) : A[4] + (Bf[4] - A[4]) * t) + '%');
  s.setProperty('--lumiere', (A[5] + (Bf[5] - A[5]) * t).toFixed(3));
}

// ---------- À chaque image : fond, titre qui s'efface, barre du haut, téléphone de secours ----------
let ecranActif = '';
function maj() {
  const pos = progression();
  peindre(pos);
  if (!calme.matches) {
    const f = borne((pos - 0.04) / 0.3);
    heroTexte.style.opacity = heroCompteur.style.opacity = (1 - f).toFixed(3);
    heroTexte.style.transform = `translate3d(0, ${(-f * 40).toFixed(1)}px, 0)`;
    motFond.style.opacity = (1 - borne(pos / 0.45)).toFixed(3);
  }
  nav.classList.toggle('colle', scrollY > recit.offsetTop + recit.offsetHeight - 70);
  const i = Math.min(blocs.length - 1, Math.max(1, Math.floor(pos) + 1));
  const bloc = pos < 0.5 ? blocs[0] : blocs[i];
  if (bloc.dataset.ecran + bloc.dataset.alt !== ecranActif) {
    ecranActif = bloc.dataset.ecran + bloc.dataset.alt;
    toile.setAttribute('aria-label', bloc.dataset.alt);
    secours.forEach((im) => im.classList.toggle('actif', im.dataset.ecran === bloc.dataset.ecran));
  }
}
let attente = 0;
const demander = () => { if (!attente) attente = requestAnimationFrame(() => { attente = 0; maj(); }); };
addEventListener('scroll', demander, { passive: true });
const remesurer = () => { mesurer(); maj(); };
addEventListener('resize', remesurer);
etroit.addEventListener('change', remesurer);
document.fonts?.ready.then(remesurer);
remesurer();

// ---------- Grands chiffres qui comptent (J-30 → J-12 pour le compte à rebours) ----------
const compter = (el) => {
  if (el.dataset.fait) return;
  el.dataset.fait = '1';
  const cible = +el.dataset.cible, de = +(el.dataset.de ?? 0), avant = el.dataset.avant ?? '';
  if (calme.matches) return (el.textContent = avant + cible);
  const t0 = performance.now(), duree = 1100;
  const pas = (t) => {
    const p = Math.min(1, (t - t0) / duree), e = 1 - Math.pow(1 - p, 3);
    el.textContent = avant + Math.round(de + (cible - de) * e);
    if (p < 1) requestAnimationFrame(pas);
  };
  requestAnimationFrame(pas);
};
const vus = new IntersectionObserver((es) => es.forEach((e) => e.isIntersecting && (compter(e.target), vus.unobserve(e.target))), { threshold: 0.6 });
document.querySelectorAll('.compteur').forEach((el) => { if (!calme.matches) el.textContent = (el.dataset.avant ?? '') + (el.dataset.de ?? 0); vus.observe(el); });

// ---------- L'iPhone en 3D ----------
const webgl = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();
const sans3d = () => document.documentElement.classList.add('sans-3d');
if (!webgl) sans3d();
else {
  import('./telephone3d.js')
    .then((m) => m.lancer({
      toile, zone: recit, calme,
      etat: () => ({ pos: progression(), mobile: etroit.matches, vw, vh, texteDroite, heroBas, hautTextes }),
    }))
    .catch((err) => { console.warn('3D indisponible', err); sans3d(); });
}
