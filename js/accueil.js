// Page d'accueil : mesure où on en est dans le récit (une progression continue de 0 à 6), règle les couleurs du fond,
// le fondu du titre, la place des textes, puis charge l'iPhone en 3D. Sans 3D, un téléphone dessiné prend le relais.

// Numéro de version (dans l'adresse de ce fichier) : les navigateurs reprennent les nouveaux fichiers à chaque mise à jour.
const V = new URL(import.meta.url).search;
const calme = matchMedia('(prefers-reduced-motion: reduce)');
const etroit = matchMedia('(max-width: 899px), (max-aspect-ratio: 1/1)');
const $ = (s) => document.querySelector(s);
const vols = $('#vols'), nav = $('#nav'), recit = $('#recit'), scene = $('#scene'), fond = $('#fond'), toile = $('#toile');
const heroTexte = $('#heroTexte');
const blocs = [...recit.querySelectorAll('.bloc')];            // ouverture, rotation, vote, billets, villes, programme, budget
const moments = blocs.slice(2);
const textes = blocs.slice(1).map((m) => m.querySelector('.texte'));   // le QG et chaque partie
// Sur ordinateur, les textes sont posés à leur place et apparaissent au rythme du téléphone ; sur téléphone, ils
// défilent normalement sous le doigt (dans la moitié basse) et s'effacent en passant sous l'iPhone.
document.documentElement.classList.toggle('textes-fixes', !etroit.matches);
// Où est le téléphone sur ordinateur, pour le QG puis chaque partie : 1 = à droite (texte à gauche), -1 = à gauche.
const cotes = blocs.slice(1).map((m) => (m.classList.contains('droite') ? -1 : 1));
const secours = [...document.querySelectorAll('#secours img')];

// La page s'ouvre toujours en haut, sauf si on arrive par un lien vers une partie (#vote…).
// Recharger la page repart aussi tout en haut, même si l'adresse garde une partie.
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
const recharge = performance.getEntriesByType?.('navigation')[0]?.type === 'reload';
if (recharge && location.hash) history.replaceState(null, '', location.pathname + location.search);
if (!location.hash) {
  scrollTo(0, 0);
  // Safari peut encore remettre l'ancienne position une fois tout chargé : on repart en haut si on n'a pas encore bougé.
  let touche = false;
  const bouge = () => { touche = true; };
  addEventListener('touchstart', bouge, { passive: true, once: true });
  addEventListener('wheel', bouge, { passive: true, once: true });
  addEventListener('keydown', bouge, { once: true });
  addEventListener('load', () => { if (!touche) scrollTo(0, 0); }, { once: true });
}

const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lisse = (t) => t * t * (3 - 2 * t);

// ---------- Mesures ----------
// Bornes du défilement : on passe au moment suivant quand son texte arrive aux 6/10 de l'écran.
let B = [0, 1, 2, 3, 4, 5, 6], vh = innerHeight, vw = innerWidth, texteDroite = 0, texteGauche = 0, heroBas = 0, hautTextes = 0, hautsTextes = [];
// Mesures gardées (lues une fois, pas à chaque image : lire la page en pleine animation la ralentit).
let couleurBord = '', fonduH = 1, fenetre = 0, morceaux = [], morceauxVus = [], boitesDoc = [], polices = false;
let posTel = -1, nbQG = 0;   // où en est le téléphone (sur iPhone, il joue ses passages tout seul)
let navBas = 0, recitBas = 0, lignesHero = [], boites = [], opacites = [];
const haut = (el) => el.getBoundingClientRect().top + scrollY;
function mesurer() {
  vh = scene.clientHeight || innerHeight; vw = innerWidth;   // l'écran (la toile, elle, peut dépasser en haut)
  const mobile = etroit.matches;
  document.documentElement.classList.toggle('textes-fixes', !mobile);
  // Sur téléphone : l'iPhone tient dans le haut de l'écran, les textes défilent dessous (à partir de « fenetre »).
  // Une place fixe (pas mesurée sur les textes) : le téléphone ne saute plus quand la barre de Safari se réduit.
  fenetre = Math.round(vh * 0.6);
  if (mobile) {
    textes.forEach((t) => { t.style.opacity = ''; t.style.visibility = ''; t.style.translate = ''; });
    morceaux = textes.flatMap((t) => [...t.querySelectorAll('.surtitre, h2, .chapo, li')])
      .map((el) => { el.style.opacity = ''; const r = el.getBoundingClientRect(); return [el, r.top + scrollY, r.height]; });
    morceauxVus = [];
    nbQG = textes[0].querySelectorAll('.surtitre, h2, .chapo, li').length;   // les premiers morceaux : le texte du QG
    boitesDoc = textes.map((t) => { const r = t.getBoundingClientRect(); return [r.left, r.top + scrollY, r.right, r.bottom + scrollY]; });
  } else if (morceaux.length) { morceaux.forEach(([el]) => { el.style.opacity = ''; }); morceaux = []; }
  // Les textes des moments : centrés en hauteur sur grand écran ; en bas de l'écran sur téléphone (sous l'iPhone).
  const hMax = Math.max(...textes.map((t) => t.offsetHeight));
  hautsTextes = mobile ? textes.map(() => fenetre) : [];
  const decaleDe = (t) => parseFloat((t.style.translate || '0 0').split(' ')[1]) || 0;
  boites = textes.map((t) => { const r = t.getBoundingClientRect(), d = decaleDe(t); return [r.left, r.top - d, r.right, r.bottom - d]; });
  navBas = nav.getBoundingClientRect().bottom;
  recitBas = recit.getBoundingClientRect().bottom + scrollY;
  fonduH = parseFloat(getComputedStyle(document.querySelector('.recap'), '::before').height) || vh * 0.38;
  lignesHero = [...heroTexte.children].map((el) => [el, el.getBoundingClientRect().top + scrollY]);   // le haut de chaque texte : le téléphone de cette partie tient au-dessus
  hautTextes = mobile ? Math.min(...hautsTextes) : Math.max(90, (vh - hMax) / 2);
  if (!mobile) textes.forEach((t) => t.style.setProperty('--haut-texte', Math.max(90, (vh - t.offsetHeight) / 2) + 'px'));
  // On passe à la partie suivante quand son titre arrive au tiers de la place des textes (sur téléphone).
  const ancre = mobile ? fenetre + (vh - fenetre) * 0.35 : vh * 0.6;
  B = [0, ...moments.map((m) => haut(m) - ancre), haut(moments.at(-1)) + moments.at(-1).offsetHeight - vh];
  // Sur ordinateur : la place libre à droite des textes de gauche, et à gauche des textes de droite.
  const aDroite = (t) => t.closest('.moment').classList.contains('droite');
  texteDroite = mobile ? 0 : Math.max(...textes.filter((t) => !aDroite(t)).map((t) => t.getBoundingClientRect().right), heroTexte.getBoundingClientRect().right);
  texteGauche = mobile ? vw : Math.min(vw, ...textes.filter(aDroite).map((t) => t.getBoundingClientRect().left));
  heroBas = heroTexte.getBoundingClientRect().bottom + scrollY;
  poserCrans();
}

// ---------- Le défilement : libre, et un téléphone qui garde son rythme ----------
// Comme les pages produit d'Apple : on défile librement (molette, trackpad, doigt, clavier, barre), rien n'est
// bloqué ni tiré tout seul. Ce qui était « trop rapide », c'est que l'animation suivait le défilement au pixel :
// un coup de trackpad jouait 2 s d'animation en 0,3 s. Désormais l'histoire (le téléphone, ses écrans, les textes,
// les couleurs) suit le défilement avec un rythme à elle : elle rattrape vite quand on est loin, mais ralentit en
// approchant, et ne descend jamais sous un pas tranquille. Arrêté n'importe où, elle finit son mouvement en douceur.
// Les liens du menu mènent à l'écran complet de chaque partie (l'ouverture, le QG, puis chaque partie animée).
const ARRETS = [0, 0.84, 1.82, 2.82, 3.82, 4.82, 5.82];
const versY = (p) => { const i = Math.min(B.length - 2, Math.floor(p)); return B[i] + (p - i) * (B[i + 1] - B[i]); };
let arrets = [];
// Sur téléphone, on arrive sur chaque partie avec son titre bien en vue, sous l'iPhone déjà tourné vers elle.
const ARRETS_TEL = [0, 0.7, 1.14, 2.14, 3.14, 4.14, 5.14];
function poserCrans() {
  arrets = (etroit.matches ? ARRETS_TEL : ARRETS).map((p) => Math.round(versY(p)));
  // Sur téléphone, « Voir comment ça marche » s'arrête pile quand « Le QG » arrive sous l'iPhone (bien visible),
  // quelle que soit la hauteur de l'écran (sans dépasser jusqu'aux dates).
  if (etroit.matches && morceaux.length) arrets[1] = Math.round(Math.max(versY(0.62), morceaux[0][1] - fenetre - 90));
}
let anim = null;
function allerVers(y, lent = 0) {
  if (anim) cancelAnimationFrame(anim.raf);
  const de = scrollY, dist = y - de;
  if (Math.abs(dist) < 2) return;
  const duree = calme.matches ? 0 : lent || Math.max(500, Math.min(1400, 400 + Math.abs(dist) * 0.25));
  const t0 = performance.now(), doux = (t) => (1 - Math.cos(Math.PI * t)) / 2;
  const pas = (t) => {
    if (!anim) return;
    const k = duree ? Math.min(1, (t - t0) / duree) : 1;
    scrollTo({ top: de + dist * doux(k), behavior: 'instant' });
    if (k < 1) anim.raf = requestAnimationFrame(pas); else anim = null;
  };
  anim = { raf: requestAnimationFrame(pas) };
}
const arreter = () => { if (anim) { cancelAnimationFrame(anim.raf); anim = null; } };
addEventListener('wheel', arreter, { passive: true });
addEventListener('touchstart', arreter, { passive: true });
document.addEventListener('click', (ev) => {
  const a = ev.target.closest?.('a[href^="#"]');
  const cible = a && document.querySelector(a.getAttribute('href'));
  const k = cible ? blocs.indexOf(cible) : -1;
  if (k < 0) return;
  ev.preventDefault();
  // « Voir comment ça marche » (vers le QG) : un départ lent, le téléphone se tourne doucement puis le QG apparaît.
  // L'adresse ne garde pas la partie : recharger la page repart en haut.
  allerVers(arrets[k], k === 1 ? 2400 : 0);
});

// Progression continue : 0 = ouverture (dos), 1 = QG de face, 2 = fin du vote, … 6 = fin du budget.
function progression() {
  const y = scrollY;
  for (let i = 0; i < B.length - 1; i++) if (y < B[i + 1]) return i + borne((y - B[i]) / Math.max(1, B[i + 1] - B[i]));
  return B.length - 1;
}

// ---------- Couleurs du fond : la palette Homiz qui vit d'une partie à l'autre ----------
// Les couleurs de l'app (rose #FF348A, corail, orange #FF791B), franches : le rose reste bien présent à côté de l'orange.
const FONDS = [
  // pos, couleur 1, couleur 2, lumière x %, y %, force — aussi vives que sur téléphone (peu de lumière blanche qui délave)
  [0, '#FF1A8C', '#FF6A00', 76, 46, 0.08],
  [0.6, '#FF168A', '#FF6200', 60, 48, 0.08],
  [1, '#FF1488', '#FF6600', 50, 50, 0.08],
  [1.6, '#FF1A8C', '#FF5E10', 68, 46, 0.07],
  [2.6, '#FF2070', '#FF7400', 70, 42, 0.06],
  [3.6, '#FF2A5C', '#FF7C00', 66, 46, 0.08],
  [4.6, '#FF1A8C', '#FF6800', 70, 44, 0.06],
  [5.6, '#FF168A', '#FF6A00', 66, 48, 0.07],
];
// Sur téléphone, un fond fixe : le repeindre à chaque image pendant le défilement coûterait de la fluidité.
const FOND_TEL = [0, '#FF1A8C', '#FF6A00', 50, 34, 0.06];
let couleurHaut = '';
const fondVu = {};
const themeCouleur = document.querySelector('meta[name="theme-color"]');
const rvb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const melange = (a, b, t) => { const x = rvb(a), y = rvb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
function peindre(pos) {
  const mobile = etroit.matches;
  let k = FONDS.length - 1;
  for (let i = 0; i < FONDS.length - 1; i++) if (pos < FONDS[i + 1][0]) { k = i; break; }
  const A = mobile ? FOND_TEL : FONDS[k], Bf = mobile ? FOND_TEL : FONDS[Math.min(k + 1, FONDS.length - 1)];
  const t = A === Bf ? 0 : lisse(borne((pos - A[0]) / (Bf[0] - A[0])));
  // Le fond n'est repeint que si une valeur a vraiment changé (repeindre tout l'écran coûte cher sur téléphone).
  const s = { setProperty: (k, v) => { if (fondVu[k] !== v) { fondVu[k] = v; fond.style.setProperty(k, v); } } };
  s.setProperty('--a', melange(A[1], Bf[1], t));
  s.setProperty('--b', melange(A[2], Bf[2], t));
  s.setProperty('--lx', (A[3] + (Bf[3] - A[3]) * t) + '%');
  s.setProperty('--ly', (A[4] + (Bf[4] - A[4]) * t) + '%');
  s.setProperty('--lumiere', (A[5] + (Bf[5] - A[5]) * t).toFixed(3));
  // Bords de l'écran sur iPhone : Safari met derrière l'heure la couleur du document (en haut de page) ou la page qui
  // défile (plus bas), et sous sa barre du bas la page qui défile. Une seule couleur, prise au milieu du dégradé, sert
  // donc au document, à la page de l'histoire et aux bords du fond collé (qui s'y fondent en haut et en bas) :
  // aucune cassure, quel que soit l'état des barres. Une fois sorti de l'histoire (le récap, clair), le document redevient clair.
  // À la fin, la barre de l'heure prend la couleur du fondu vers le blanc au bord bas de l'en-tête (vide à ce moment-là)
  // (le fondu est linéaire : u = part déjà passée), sans marche entre la barre et la page.
  const bord = melange(melange(A[1], Bf[1], t), melange(A[2], Bf[2], t), 0.55);
  const u = borne((scrollY + navBas - (recitBas - fonduH)) / fonduH);   // au bord bas de l'en-tête
  const haut = u >= 1 ? '#f6f6f9' : u <= 0 ? bord : melange(bord, '#f6f6f9', Math.round(u * 40) / 40);
  if (bord !== couleurBord) { couleurBord = bord; scene.style.setProperty('--bord', bord); recit.style.setProperty('--teinte', bord); }
  if (haut !== couleurHaut) {
    couleurHaut = haut;
    // Sur ordinateur, la page reste claire derrière : la barre de Safari (en verre) n'a pas de couleur, seul le
    // téléphone passe dessous en montant. Sur iPhone, la couleur du haut se fond sous l'heure.
    const doc = mobile ? haut : '#f6f6f9';
    document.documentElement.style.setProperty('background', doc, 'important');
    document.body.style.setProperty('background', doc, 'important');
    document.documentElement.style.setProperty('--haut', haut);
    themeCouleur?.setAttribute('content', haut);
  }
  // En arrivant sur le QG : un peu plus de rose à gauche (puis il s'efface doucement au vote).
  s.setProperty('--rose', mobile ? '0.75' : (0.6 + 0.2 * lisse(borne((pos - 0.04) / 0.36)) * (1 - lisse(borne((pos - 1.1) / 0.5)))).toFixed(3));
}

// ---------- À chaque image : fond, titre qui s'efface, barre du haut, téléphone de secours ----------
let ecranActif = '';
// La position « de l'histoire » : elle suit le défilement à son rythme (voir plus haut).
let posL = 0, tPrec = 0, boucle = 0;
function lisser(t) {
  boucle = 0;
  const cible = progression();
  tPrec = t;
  // Plus de rythme imposé : l'histoire suit directement le doigt ou la molette (le téléphone garde son petit ressort).
  posL = cible;
  maj();
  if (posL !== cible) boucle = requestAnimationFrame(lisser); else tPrec = 0;
}
function maj() {
  const pos = posL;
  peindre(pos);
  if (!calme.matches) {
    // Le titre s'efface vite, avant d'arriver sous la barre du haut (plus de texte fantôme).
    const f = borne(progression() / (etroit.matches ? 0.035 : 0.09));   // lui suit le défilement (il défile avec la page)
    heroTexte.style.opacity = (1 - f).toFixed(3);
    heroTexte.style.visibility = f >= 1 ? 'hidden' : '';
    // Sur téléphone, chaque ligne s'efface en arrivant sous le logo (la barre du haut est transparente).
    if (etroit.matches && f < 1) {
      for (const [el, y0] of lignesHero) {
        const marge = Math.min(60, y0 - navBas);                            // déjà tout près au départ : marge réduite
        el.style.opacity = borne((y0 - scrollY - navBas - marge + 60) / 60).toFixed(3);
      }
    }
  }
  // Les textes sont posés à leur place, fixes : un seul à la fois, qui apparaît et s'efface avec l'histoire
  // (pas avec le défilement), pour rester en phase avec le téléphone. Quand le texte suivant est de l'autre côté,
  // le téléphone traverse vers 0,9 : le texte est déjà parti.
  const fin = scrollY - B.at(-1);                                   // après la dernière partie : le récap arrive
  // Combien la partie blanche est déjà montée dans l'écran (mesuré à l'écran : juste aussi quand Safari réduit sa barre).
  const monte = innerHeight - (recitBas - scrollY);
  if (etroit.matches) {
    // Sur téléphone, le texte défile avec le doigt (le navigateur s'en charge) : on règle seulement la transparence
    // de chaque morceau (titre, phrase, points), qui s'efface avant d'arriver sous l'iPhone. Aucune mesure ici.
    for (let i = 0; i < morceaux.length; i++) {
      const [el, y, h] = morceaux[i];
      const ecranY = y - scrollY;
      if ((ecranY > vh + 60 && i >= nbQG) || ecranY + h < -60) continue;   // le QG toujours réglé (il peut être sous la barre de Safari)
      // Le morceau a disparu quand son haut arrive sous l'iPhone : rien ne passe jamais devant le téléphone.
      const ecart = ecranY - fenetre;
      let o = calme.matches ? (ecart > 30 ? 1 : 0) : lisse(borne(ecart / 70));
      // Le texte du QG attend que le téléphone ait quitté l'ouverture (il ne passe jamais sur lui).
      // (tant que le téléphone n'est pas chargé, on se cale sur le défilement)
      if (i < nbQG && !calme.matches) o *= lisse(borne(((posTel >= 0 ? posTel : 1.3 * posL) - 0.52) / 0.2));
      const v = o.toFixed(2);
      if (morceauxVus[i] !== v) { morceauxVus[i] = v; el.style.opacity = v; }
    }
  } else textes.forEach((t, k) => {
    const entree = k === 0 ? lisse(borne((pos - 0.06) / 0.1)) : lisse(borne((pos - k + 0.03) / 0.1));
    const sortie = k === textes.length - 1 ? Math.min(1 - borne(fin / (vh * 0.2)), 1 - borne((monte + vh * 0.12) / (vh * 0.12))) : 1 - lisse(borne((pos - k - 0.86) / 0.07));
    const op = calme.matches ? (Math.min(entree, sortie) > 0.5 ? 1 : 0) : Math.min(entree, sortie);
    opacites[k] = op;
    t.style.opacity = op.toFixed(3);
    t.style.translate = calme.matches ? '' : `0 ${((1 - entree) * 14 - (1 - sortie) * 10).toFixed(1)}px`;
    t.style.visibility = op <= 0.001 ? 'hidden' : 'visible';
  });
  // À la fin, dès que la partie blanche monte, la carte (villes, avions) et le haut s'effacent : plus rien ne se chevauche.
  vols.style.opacity = (1 - borne((monte + vh * 0.1) / (vh * 0.25))).toFixed(3);
  // Le téléphone aussi : il s'efface avant de passer sous la barre de l'heure (plus de téléphone coupé net en haut).
  // Sur iPhone, il s'efface lentement, en même temps que la fin du texte (pas d'un coup).
  const sortieTel = etroit.matches ? 1 - lisse(borne(monte / (vh * 0.45))) : 1 - borne((monte + vh * 0.05) / (vh * 0.3));
  if (sortieTel < 1) { toile.style.transition = 'none'; toile.style.opacity = sortieTel.toFixed(3); }
  else if (toile.style.opacity) { toile.style.opacity = ''; toile.style.transition = ''; }
  // Sur iPhone, le décor fixe se cache une fois entièrement recouvert par la partie blanche.
  const cache = etroit.matches && monte > vh * 1.1;
  if (scene.style.visibility !== (cache ? 'hidden' : '')) scene.style.visibility = cache ? 'hidden' : '';
  const colle = monte > -vh * 0.05;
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
function montrerIndice() {
  const p = progression();
  // Sur téléphone, tout en haut, le bouton « Voir comment ça marche » le dit déjà (et la flèche tomberait sur l'iPhone).
  indice.classList.toggle('visible', !etroit.matches && p < 5.85 && recit.getBoundingClientRect().bottom > innerHeight * 1.15);
}
const demander = () => { if (!boucle) boucle = requestAnimationFrame(lisser); };
addEventListener('scroll', demander, { passive: true });
addEventListener('scroll', montrerIndice, { passive: true });
montrerIndice();
const remesurer = () => { mesurer(); demander(); };
addEventListener('resize', remesurer);
etroit.addEventListener('change', remesurer);
// Le téléphone n'apparaît qu'une fois les polices chargées et la page mesurée : plus de petit saut au début.
if (document.fonts) document.fonts.ready.then(() => { polices = true; remesurer(); }); else polices = true;
remesurer();
// Arrivée par un lien vers une partie (#vote…) : on se place comme avec le menu (titre en vue, téléphone tourné vers elle).
const partieDuLien = (() => { try { return location.hash ? blocs.indexOf(document.querySelector(location.hash)) : -1; } catch { return -1; } })();
if (partieDuLien > 0) requestAnimationFrame(() => scrollTo(0, arrets[partieDuLien]));

// ---------- Le fond : des avions qui volent d'une ville à l'autre ----------
// Où sont les textes à l'écran (les noms de villes les évitent) : sur téléphone, ils défilent sous l'iPhone.
const boitesVols = () => etroit.matches
  ? boitesDoc.map(([l, t, r, b]) => [l, Math.max(t - scrollY, fenetre), r, b - scrollY, b - scrollY > fenetre ? 1 : 0])
  : boites.map((b, k) => [...b, opacites[k] || 0]);
import('./vols.js' + V).then((m) => m.lancerVols({ toile: $('#vols'), zone: recit, calme, pos: progression, titre: heroTexte, textes: boitesVols })).catch(() => {});

// ---------- L'iPhone en 3D ----------
const webgl = (() => { try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; } })();
const sans3d = () => document.documentElement.classList.add('sans-3d');
if (!webgl) sans3d();
else {
  import('./telephone3d.js' + V)
    .then((m) => m.lancer({
      toile, zone: recit, calme,
      suivi: (p) => { if (p !== posTel) { const avant = posTel; posTel = p; const porte = (x) => borne((x - 0.52) / 0.2); if (etroit.matches && porte(p) !== porte(avant)) maj(); /* seulement quand le texte du QG en dépend */ } },
      etat: () => ({ pret: polices, pos: etroit.matches ? progression() : posL,   // sur téléphone : le défilement de cette image même (pas celui de l'image d'avant)
      mobile: etroit.matches, vw, vh, texteDroite, texteGauche, heroBas, hautTextes, hautsTextes, cotes }),
    }))
    .catch((err) => { console.warn('3D indisponible', err); sans3d(); });
}

// Pour les tests (?debug) : aller à une progression donnée.
if (location.search.includes("debug")) window.__pos = () => progression();
if (location.search.includes("debug")) window.allerA = (p) => { const i = Math.min(B.length - 2, Math.floor(p)); scrollTo(0, B[i] + (B[i + 1] - B[i]) * (p - i)); return scrollY; };
