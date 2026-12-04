// Page d'accueil : mesure où on en est dans le récit (une progression continue de 0 à 6), règle les couleurs du fond,
// le fondu du titre, la place des textes, puis charge l'iPhone en 3D. Sans 3D, un téléphone dessiné prend le relais.

// Numéro de version (dans l'adresse de ce fichier) : les navigateurs reprennent les nouveaux fichiers à chaque mise à jour.
const V = new URL(import.meta.url).search;
const calme = matchMedia('(prefers-reduced-motion: reduce)');
const etroit = matchMedia('(max-width: 899px), (max-aspect-ratio: 1/1)');
const $ = (s) => document.querySelector(s);
const nav = $('#nav'), recit = $('#recit'), scene = $('#scene'), fond = $('#fond'), toile = $('#toile');
const heroTexte = $('#heroTexte');
const blocs = [...recit.querySelectorAll('.bloc')];            // ouverture, rotation, vote, billets, villes, programme, budget
const moments = blocs.slice(2);
const textes = blocs.slice(1).map((m) => m.querySelector('.texte'));   // le QG et chaque partie
// Où est le téléphone sur ordinateur, pour le QG puis chaque partie : 1 = à droite (texte à gauche), -1 = à gauche.
const cotes = blocs.slice(1).map((m) => (m.classList.contains('droite') ? -1 : 1));
const secours = [...document.querySelectorAll('#secours img')];

// La page s'ouvre toujours en haut, sauf si on arrive par un lien vers une partie (#vote…).
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
if (!location.hash) scrollTo(0, 0);

const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lisse = (t) => t * t * (3 - 2 * t);

// ---------- Mesures ----------
// Bornes du défilement : on passe au moment suivant quand son texte arrive aux 6/10 de l'écran.
let B = [0, 1, 2, 3, 4, 5, 6], vh = innerHeight, vw = innerWidth, texteDroite = 0, texteGauche = 0, heroBas = 0, hautTextes = 0;
const haut = (el) => el.getBoundingClientRect().top + scrollY;
function mesurer() {
  vh = scene.clientHeight || innerHeight; vw = innerWidth;
  const mobile = etroit.matches;
  // Les textes des moments : centrés en hauteur sur grand écran ; en bas de l'écran sur téléphone (sous l'iPhone).
  const hMax = Math.max(...textes.map((t) => t.offsetHeight));
  hautTextes = mobile ? Math.max(vh * 0.52, vh - hMax - 46) : Math.max(90, (vh - hMax) / 2);
  textes.forEach((t) => t.style.setProperty('--haut-texte', (mobile ? hautTextes : Math.max(90, (vh - t.offsetHeight) / 2)) + 'px'));
  const ancre = mobile ? hautTextes + 40 : vh * 0.6;
  B = [0, ...moments.map((m) => haut(m) - ancre), haut(moments.at(-1)) + moments.at(-1).offsetHeight - vh];
  // Sur ordinateur : la place libre à droite des textes de gauche, et à gauche des textes de droite.
  const aDroite = (t) => t.closest('.moment').classList.contains('droite');
  texteDroite = mobile ? 0 : Math.max(...textes.filter((t) => !aDroite(t)).map((t) => t.getBoundingClientRect().right), heroTexte.getBoundingClientRect().right);
  texteGauche = mobile ? vw : Math.min(vw, ...textes.filter(aDroite).map((t) => t.getBoundingClientRect().left));
  heroBas = heroTexte.getBoundingClientRect().bottom + scrollY;
  poserCrans();
}

// ---------- Les étapes (ordinateur) ----------
// Deux façons de descendre, comme sur les sites qui racontent au défilement :
//  - un petit coup de molette ou de trackpad : la page continue toute seule jusqu'à l'étape suivante ;
//  - un long défilement : on va où on veut, librement ; quand on lâche, la page finit doucement jusqu'à
//    l'étape suivante dans le sens où on allait (jamais bloquée entre deux).
// Le passage animé va à vitesse lente et régulière (~4 s pour une étape entière) : on a le temps de voir le
// téléphone tourner, la carte partir, le billet monter… Reprendre la molette arrête le passage aussitôt.
// Sur téléphone (écran tactile), défilement libre au doigt, sans étapes.
// Un arrêt par écran complet : l'ouverture, le QG, puis chaque partie une fois son animation finie.
const ARRETS = [0, 0.84, 1.82, 2.82, 3.82, 4.82, 5.82];
const versY = (p) => { const i = Math.min(B.length - 2, Math.floor(p)); return B[i] + (p - i) * (B[i + 1] - B[i]); };
let arrets = [];                                   // en pixels, + le haut du récap (la sortie de l'histoire)
function poserCrans() {
  arrets = ARRETS.map((p) => Math.round(versY(p)));
  const recap = $('#recap');
  if (recap) arrets.push(Math.round(recap.getBoundingClientRect().top + scrollY));
}
const tactile = matchMedia('(pointer: coarse)').matches;
let anim = null;
const enHistoire = () => scrollY < arrets.at(-1) - 4;
function allerVers(y) {
  if (anim) cancelAnimationFrame(anim.raf);
  const de = scrollY, dist = y - de;
  if (Math.abs(dist) < 2) return;
  // Même vitesse lente partout (une étape entière ≈ 4 s) ; courbe douce, sans accélération brusque.
  const duree = calme.matches ? 450 : Math.max(700, Math.min(4800, Math.abs(dist) * 2.4));
  const t0 = performance.now(), doux = (t) => (1 - Math.cos(Math.PI * t)) / 2;
  const pas = (t) => {
    if (!anim) return;
    const k = Math.min(1, (t - t0) / duree);
    scrollTo({ top: de + dist * doux(k), behavior: 'instant' });
    if (k < 1) anim.raf = requestAnimationFrame(pas); else { anim = null; posee = scrollY; }
  };
  anim = { raf: requestAnimationFrame(pas), vers: y };
}
const arreter = () => { if (anim) { cancelAnimationFrame(anim.raf); anim = null; posee = scrollY; } };
const suivant = (y, sens) => (sens > 0 ? arrets.find((a) => a > y + 4) : [...arrets].reverse().find((a) => a < y - 4));
// La molette reprend la main tout de suite (on peut toujours défiler librement, même pendant un passage).
addEventListener('wheel', arreter, { passive: true });
addEventListener('mousedown', arreter, { passive: true });   // la barre de défilement
// Quand on lâche : on finit jusqu'à l'étape suivante dans le sens du geste.
// « posee » = où la page était posée avant le geste (le premier événement arrive déjà un peu plus loin).
let posee = scrollY, calage = 0;
addEventListener('scroll', () => {
  if (anim || tactile) return;
  clearTimeout(calage);
  calage = setTimeout(() => {
    const parti = posee; posee = scrollY;
    if (anim || !enHistoire()) return;
    const bouge = scrollY - parti;
    let cible;
    if (Math.abs(bouge) < 6) cible = arrets.reduce((m, a) => (Math.abs(a - scrollY) < Math.abs(m - scrollY) ? a : m), arrets[0]);
    else cible = bouge > 0 ? arrets.find((a) => a >= scrollY - 2) : [...arrets].reverse().find((a) => a <= scrollY + 2);
    if (cible !== undefined && Math.abs(cible - scrollY) > 3) allerVers(cible);
  }, 160);
}, { passive: true });
// Clavier : flèches, Page suivante / précédente, espace → l'étape d'à côté.
const concerne = (sens) => (sens > 0 ? scrollY < arrets.at(-1) - 4 : scrollY <= arrets.at(-1) + 4 && scrollY > 2);
addEventListener('keydown', (ev) => {
  if (ev.target.closest?.('input, textarea, select, [contenteditable]')) return;
  const sens = { ArrowDown: 1, PageDown: 1, ' ': ev.shiftKey ? -1 : 1, ArrowUp: -1, PageUp: -1 }[ev.key];
  if (!sens || !concerne(sens)) return;
  ev.preventDefault();
  const c = suivant(anim ? anim.vers : scrollY, sens);
  if (c !== undefined) allerVers(c);
});
// Les liens du menu (Le vote, Les billets…) mènent à l'étape de la partie, avec le même passage animé.
document.addEventListener('click', (ev) => {
  const a = ev.target.closest?.('a[href^="#"]');
  const cible = a && document.querySelector(a.getAttribute('href'));
  const k = cible ? blocs.indexOf(cible) : -1;
  if (k < 0) return;
  ev.preventDefault();
  history.replaceState(null, '', a.getAttribute('href'));
  allerVers(arrets[k]);
});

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
  // En arrivant sur le QG : un peu plus de rose à gauche (puis il s'efface doucement au vote).
  s.setProperty('--rose', (0.78 * lisse(borne((pos - 0.04) / 0.36)) * (1 - lisse(borne((pos - 1.1) / 0.5)))).toFixed(3));
}

// ---------- À chaque image : fond, titre qui s'efface, barre du haut, téléphone de secours ----------
let ecranActif = '';
function maj() {
  const pos = progression();
  peindre(pos);
  if (!calme.matches) {
    // Le titre s'efface vite, avant d'arriver sous la barre du haut (plus de texte fantôme).
    const f = borne(pos / (etroit.matches ? 0.035 : 0.09));
    heroTexte.style.opacity = (1 - f).toFixed(3);
    heroTexte.style.visibility = f >= 1 ? 'hidden' : '';
  }
  // Passation des textes : un seul à la fois. Celui qui s'en va s'efface dès qu'il quitte sa place ; le suivant
  // n'apparaît qu'en arrivant près de la sienne. Même arrêté entre deux, on ne voit jamais deux textes collés.
  if (!calme.matches) textes.forEach((t, k) => {
    const place = parseFloat(t.style.getPropertyValue('--haut-texte')) || 0;
    const ecart = t.getBoundingClientRect().top - place;
    let op = ecart < 0 ? 1 - -ecart / 80 : 1 - (ecart - 50) / 130;
    // Sur ordinateur, quand la partie suivante a son texte de l'autre côté, le téléphone traverse l'écran
    // (de 0,9 à 0,99) : le texte s'efface juste avant, pour que le téléphone ne passe jamais dessus.
    if (!etroit.matches && cotes[k + 1] !== undefined && cotes[k + 1] !== cotes[k]) op = Math.min(op, 1 - lisse(borne((pos - k - 0.85) / 0.05)));
    t.style.opacity = op >= 1 ? '' : Math.max(0, op).toFixed(3);
  });
  const colle = scrollY > recit.offsetTop + recit.offsetHeight - 70;
  nav.classList.toggle('colle', colle);
  nav.classList.toggle('defile', !colle && scrollY > 30);
  const i = Math.min(blocs.length - 1, Math.max(1, Math.floor(pos) + 1));
  const bloc = pos < 0.5 ? blocs[0] : blocs[i];
  if (bloc.dataset.ecran + bloc.dataset.alt !== ecranActif) {
    ecranActif = bloc.dataset.ecran + bloc.dataset.alt;
    toile.setAttribute('aria-label', bloc.dataset.alt);
    secours.forEach((im) => im.classList.toggle('actif', im.dataset.ecran === bloc.dataset.ecran));
  }
}
// « Descends pour la suite » : visible à l'arrêt (après 1,2 s sans défiler) tant qu'il reste de l'histoire à voir.
// Sur téléphone, pas sur l'ouverture : le bouton « Voir comment ça marche » le dit déjà (et l'iPhone est juste dessous).
const indice = $('#indice');
let repos = 0;
function montrerIndice() {
  indice.classList.remove('visible');
  clearTimeout(repos);
  repos = setTimeout(() => { const p = progression(); indice.classList.toggle('visible', (p > 0.6 || !etroit.matches) && p < 5.85); }, 1200);
}
let attente = 0;
const demander = () => { if (!attente) attente = requestAnimationFrame(() => { attente = 0; maj(); }); };
addEventListener('scroll', demander, { passive: true });
addEventListener('scroll', montrerIndice, { passive: true });
montrerIndice();
const remesurer = () => { mesurer(); maj(); };
addEventListener('resize', remesurer);
etroit.addEventListener('change', remesurer);
document.fonts?.ready.then(remesurer);
remesurer();

// ---------- Le fond : des avions qui volent d'une ville à l'autre ----------
import('./vols.js' + V).then((m) => m.lancerVols({ toile: $('#vols'), zone: recit, calme, pos: progression, titre: heroTexte })).catch(() => {});

// ---------- L'iPhone en 3D ----------
const webgl = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();
const sans3d = () => document.documentElement.classList.add('sans-3d');
if (!webgl) sans3d();
else {
  import('./telephone3d.js' + V)
    .then((m) => m.lancer({
      toile, zone: recit, calme,
      etat: () => ({ pos: progression(), mobile: etroit.matches, vw, vh, texteDroite, texteGauche, heroBas, hautTextes, cotes }),
    }))
    .catch((err) => { console.warn('3D indisponible', err); sans3d(); });
}

// Pour les tests (?debug) : aller à une progression donnée.
if (location.search.includes("debug")) window.__pos = () => progression();
if (location.search.includes("debug")) window.allerA = (p) => { const i = Math.min(B.length - 2, Math.floor(p)); scrollTo(0, B[i] + (B[i + 1] - B[i]) * (p - i)); return scrollY; };
