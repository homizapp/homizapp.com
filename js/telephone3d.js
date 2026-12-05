// L'iPhone noir en 3D (Three.js) : une seule scène, rendue seulement quand quelque chose bouge et quand elle est à
// l'écran. La progression du défilement (0 → 6) donne la pose du téléphone et ce que montre son écran.
// Modèle : « Apple iPhone 18 Pro Max Black 2026 » par extraakash (Sketchfab), compressé pour le web.

import * as THREE from 'three';
import { GLTFLoader } from './three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from './three/addons/libs/meshopt_decoder.module.js';

const V = new URL(import.meta.url).search;   // même version que la page, pour les captures

const borne = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lisse = (t) => t * t * (3 - 2 * t);
const doux = (t) => { t = borne(t); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
const entre = (a, b, t) => a + (b - a) * t;
const PI = Math.PI;

export async function lancer({ toile, zone, etat, calme, suivi }) {
  // ---------- Rendu ----------
  const rendu = new THREE.WebGLRenderer({ canvas: toile, antialias: true, alpha: true, powerPreference: 'high-performance' });
  rendu.outputColorSpace = THREE.SRGBColorSpace;
  rendu.toneMapping = THREE.ACESFilmicToneMapping;
  rendu.toneMappingExposure = 1.1;
  // Sur téléphone, la toile couvre tout l'écran : en 2x au lieu de 3x, 2,25 fois moins de points à calculer à chaque
  // image (la différence ne se voit pas, la fluidité si).
  const etroit = matchMedia('(max-width: 899px), (max-aspect-ratio: 1/1)');
  let ratio = Math.min(window.devicePixelRatio || 1, etroit.matches ? 2 : 3);
  rendu.setPixelRatio(ratio);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.01, 20);

  // Un studio pour les reflets : grandes boîtes à lumière douces aux couleurs du fond (rose à gauche, orange à droite,
  // blanc chaud en haut). Le métal noir des tranches les reflète : c'est ce qui dessine le contour et l'épaisseur.
  const pmrem = new THREE.PMREMGenerator(rendu);
  scene.environment = pmrem.fromScene(studio(), 0.03).texture;
  pmrem.dispose();
  const cle = new THREE.DirectionalLight(0xfff0e6, 1.4);
  cle.position.set(1.5, 2.5, 3);
  scene.add(cle);

  // ---------- Le modèle ----------
  const chargeur = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf = await chargeur.loadAsync('/modeles/iphone.glb');
  const modele = gltf.scene;
  const boite = new THREE.Box3().setFromObject(modele);
  const HAUT = boite.getSize(new THREE.Vector3()).y;
  modele.position.sub(boite.getCenter(new THREE.Vector3()));
  const pivot = new THREE.Group();
  pivot.add(modele);
  scene.add(pivot);

  // L'écran : une toile 2D où l'on dessine les vraies captures de Homiz, posée sur la surface de l'écran du modèle.
  const ecran = document.createElement('canvas');
  const ctx = ecran.getContext('2d');
  const texture = new THREE.CanvasTexture(ecran);
  texture.flipY = false;                      // l'écran du modèle a v = 0 en haut
  texture.colorSpace = THREE.SRGBColorSpace;
  // Lissage quand l'écran est vu de biais ou de loin (sinon les bords scintillent et semblent se déformer).
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.anisotropy = Math.min(8, rendu.capabilities.getMaxAnisotropy());

  const vitres = [];
  modele.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material, n = m.name || '';
    // L'écran : l'image vient de la lumière propre de l'écran ; la vitre par-dessus reflète le studio comme un vrai verre.
    if (n === 'COLOUR_Black_Screen') {
      // Un écran n'est jamais aussi blanc qu'un reflet de fenêtre : légèrement en dessous, pour que les reflets se voient.
      o.material = new THREE.MeshBasicMaterial({ map: texture, toneMapped: false, color: 0xeaeaea });
      // La vitre : une couche par-dessus l'écran qui n'ajoute que les reflets du studio (comme un vrai verre).
      const vitre = new THREE.Mesh(o.geometry, new THREE.MeshPhysicalMaterial({ color: 0x000000, roughness: 0.04, metalness: 0, specularIntensity: 0.3, envMapIntensity: 0.8, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
      vitre.position.copy(o.position); vitre.quaternion.copy(o.quaternion); vitre.scale.copy(o.scale); vitre.renderOrder = 2;
      vitres.push([o.parent, vitre]);
      // Le reflet d'une grande fenêtre sur la vitre : il glisse quand le téléphone tourne (il dépend de l'angle de vue).
      const reflet = new THREE.Mesh(o.geometry, new THREE.ShaderMaterial({
        vertexShader: 'varying vec3 vN; varying vec3 vP; void main(){ vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * p; }',
        fragmentShader: `varying vec3 vN; varying vec3 vP;
          void main(){
            vec3 n = normalize(vN), v = normalize(vP), r = reflect(v, n);
            float d = r.x * 0.8 + r.y * 0.6;
            float fenetre = smoothstep(0.24, 0.15, abs(d - 0.22));
            float filet = smoothstep(0.035, 0.0, abs(d + 0.34));
            float fres = pow(1.0 - abs(dot(v, n)), 4.0);
            float a = fenetre * 0.22 + filet * 0.14 + fres * 0.25;
            gl_FragColor = vec4(vec3(1.0, 0.97, 0.94) * a, 1.0);
          }`,
        transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
      }));
      reflet.position.copy(o.position); reflet.quaternion.copy(o.quaternion); reflet.scale.copy(o.scale); reflet.renderOrder = 3;
      vitres.push([o.parent, reflet]);
      return;
    }
    // Par défaut, les surfaces non métalliques reflètent peu le studio (sinon le noir vire au violet).
    if (!(m.metalness > 0.5)) m.envMapIntensity = 0.35;
    // Dos : verre noir mat.
    // Le panneau arrière du modèle se superpose mal au verre noir (le dos virait au violet) : on le cache,
    // la coque en dessous donne déjà un dos noir mat.
    if (n === 'COLOUR_Black_Backpanel') { o.visible = false; return; }
    if (n === 'COLOUR_Black_Antenna') Object.assign(m, { metalness: 0, roughness: 0.6, envMapIntensity: 0.07 }), m.color.set(0x050506);
    // Coque en aluminium (tranches + dos + plateau photo, une seule pièce dans le modèle) :
    // métal noir satiné sur les tranches, noir mat sur le dos (selon l'orientation de chaque face).
    else if (n === 'COLOUR_Black_Side_Panel') { Object.assign(m, { metalness: 1, roughness: 0.3 }); m.color.set(0x34343a); dosMat(m); }
    else if (n === 'COLOUR_Black_Side_Panel_Gloss' || n.startsWith('COLOUR_Black_Aniso')) Object.assign(m, { metalness: 1, roughness: 0.2 }), m.color.set(0x3a3a40);
    // Objectifs : verre brillant.
    else if (n === 'BASE_Glass' || n === 'BASE_Cam_Lens_Outer') Object.assign(m, { roughness: 0.02, metalness: 0, envMapIntensity: 1.8 });
    else if (n.startsWith('BASE_Cam_Lens')) Object.assign(m, { roughness: 0.06, envMapIntensity: 1.6 });
    // Vitre avant autour de l'écran : noire et brillante.
    else if (n === 'BASE_Glass_Black') Object.assign(m, { roughness: 0.05, metalness: 0 });
    // Logo : brillant sur le dos mat, pour qu'on le voie.
    else if (n === 'COLOUR_Black_Apple') Object.assign(m, { roughness: 0.12, metalness: 0.6 }), m.color.set(0x2a2a30);
  });

  vitres.forEach(([parent, v]) => parent.add(v));

  if (location.search.includes('debug')) window.__tel3d = { THREE, scene, camera, rendu, modele, ecran };

  // ---------- Les captures ----------
  const ECR = {
    qg: { f: 'qg.jpg', bas: 140, clair: true, net: 8 },
    vote: { f: 'vote.jpg', bas: 140, net: 8 },
    vote2: { f: 'vote2.jpg', bas: 140, net: 8 },
    verdict: { f: 'verdict.jpg', bas: 218, clair: true, net: 19 },
    billets: { f: 'billets-long.jpg', bas: 130, clair: true },
    villes: { f: 'villes.jpg', bas: 168, clair: true, net: 16 },
    programme: { f: 'programme.jpg', bas: 168, net: 12 },
    porto: { f: 'programme-porto.jpg', bas: 168 },
    budget: { f: 'budget-long.jpg', bas: 300, clair: true },
  };
  const IMG = {};
  let besoin = true;
  for (const [k, e] of Object.entries(ECR)) {
    const im = new Image();
    im.decoding = 'async';
    im.onload = () => { besoin = true; demander(); };
    im.src = '/ecrans/' + e.f + V;
    IMG[k] = im;
  }
  const charge = (k) => IMG[k].complete && IMG[k].naturalWidth > 0;

  // Unités : la toile fait 780 de large (comme les captures) ; HU = sa hauteur dans ces unités.
  // Le haut (ST) reçoit l'heure et l'île, comme sur un vrai iPhone ; les captures commencent dessous.
  const L = 780, RAPPORT = 0.4606;            // largeur / hauteur de la surface d'écran du modèle
  // Les captures font 390 × 755 points (l'écran d'un iPhone moins l'heure et la barre d'accueil), en 3x.
  // En haut (ST) : l'heure et l'île ; en bas (BAS_IOS) : la barre d'accueil. Ainsi rien n'est rogné par les coins.
  const HU = Math.round(L / RAPPORT), BAS_IOS = 68, ST = HU - BAS_IOS - 1510, FOND = '#F6F6F9';
  // Dessine une partie d'une capture, en unités de 780 de large (les captures sont en 1170).
  const img = (im, sx, sy, sw, sh, dx, dy, dw, dh) => { const f = (im.naturalWidth || im.width) / L; ctx.drawImage(im, sx * f, sy * f, sw * f, sh * f, dx, dy, dw, dh); };
  const hauteur = (im) => im.naturalHeight * L / im.naturalWidth;

  // Dessine une capture : contenu (défilable), bande du haut étirée sous l'heure, barre du bas, barre d'accueil.
  function capture(nom, o = {}) {
    const e = ECR[nom], im = IMG[nom];
    ctx.save();
    ctx.translate(o.dx || 0, o.dy || 0);
    ctx.globalAlpha = o.alpha ?? 1;
    ctx.fillStyle = FOND;
    ctx.fillRect(0, 0, L, HU);
    if (!charge(nom)) { ctx.restore(); return; }
    const H = hauteur(im), sc = o.defile || 0, h = H - e.bas, bas = HU - BAS_IOS - e.bas;
    // Sous l'heure : la couleur du haut de la capture (sa toute première ligne, unie), même quand l'écran défile.
    // (Avant, c'était une ligne du milieu de l'écran qui était étirée : un effet de bande déformée.)
    img(im, 0, 0, L, 2, 0, 0, L, ST + 1);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, ST, L, bas - ST); ctx.clip();
    ctx.translate(0, ST - sc);
    if (o.contenu) o.contenu(im, h); else img(im, 0, 0, L, h, 0, 0, L, h);
    ctx.restore();
    img(im, 0, h, L, e.bas, 0, bas, L, e.bas);
    // net : le haut de la barre du bas contenait encore un bout de carte coupée ; on le repeint en fond.
    if (e.net) { ctx.fillStyle = FOND; ctx.fillRect(0, bas, L, e.net); }
    img(im, 0, H - 2, L, 2, 0, HU - BAS_IOS - 1, L, BAS_IOS + 1);
    ctx.fillStyle = 'rgba(16,10,30,0.88)';
    ctx.beginPath(); ctx.roundRect(L / 2 - 134, HU - 30, 268, 10, 5); ctx.fill();
    ctx.restore();
  }

  // Passage d'un écran à l'autre, comme dans iOS : le nouveau arrive de la droite, l'ancien recule un peu.
  function pousser(avant, apres, t) {
    avant({ dx: -t * L * 0.3 });
    ctx.fillStyle = `rgba(26,16,51,${(0.25 * t).toFixed(3)})`;
    ctx.fillRect(0, 0, L, HU);
    const x = (1 - t) * L;
    const g = ctx.createLinearGradient(x - 40, 0, x, 0);
    g.addColorStop(0, 'rgba(26,16,51,0)'); g.addColorStop(1, `rgba(26,16,51,${(0.22 * (1 - t)).toFixed(3)})`);
    ctx.fillStyle = g; ctx.fillRect(x - 40, 0, 40, HU);
    apres({ dx: x });
  }

  const arrondi = (x, y, w, h, r) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); };

  // ----- Retouches : sur le site, rien ne doit se chevaucher dans l'écran -----
  // Une carte coupée par la barre du bas : on la referme proprement plus haut (coins arrondis), le fond en dessous.
  function fermerCarte(im, x, y, w, yFin, r, hFond, bord) {
    ctx.fillStyle = FOND; ctx.fillRect(x - 24, yFin - r, w + 48, hFond - (yFin - r));
    ctx.save(); arrondi(x, y, w, yFin - y, r); ctx.clip(); img(im, x, y, w, yFin - y, x, y, w, yFin - y); ctx.restore();
    if (bord) { ctx.strokeStyle = bord; ctx.lineWidth = 2; arrondi(x + 1, y + 1, w - 2, yFin - y - 2, r); ctx.stroke(); }
  }
  // Vote : les boutons ✕ et ♥ (pris sur la capture, découpés en rond), un peu plus petits, sous la carte.
  const BOUTONS = [[284, 1252, 62, '#fff', 'rgba(26,16,51,0.10)'], [480, 1252, 78, '#FF5A4A', 'rgba(255,52,138,0.38)']];
  function boutonsVote(im, h, coeur = 1) {
    BOUTONS.forEach(([cx, cy, r, couleur, ombre], i) => {
      const s = 0.86 * (i ? coeur : 1);
      ctx.save(); ctx.translate(cx, 1284); ctx.scale(s, s);
      ctx.shadowColor = ombre; ctx.shadowBlur = i ? 40 : 26; ctx.shadowOffsetY = i ? 14 : 8;
      ctx.beginPath(); ctx.arc(0, 0, r - 1, 0, 2 * PI); ctx.fillStyle = couleur; ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.beginPath(); ctx.arc(0, 0, r, 0, 2 * PI); ctx.clip();
      img(im, cx - r, cy - r, 2 * r, 2 * r, -r, -r, 2 * r, 2 * r);
      ctx.restore();
    });
  }

  // Sur la capture de l'app, le haut de la carte passe sous les puces Lisbonne / Porto, et le bas sous les boutons.
  // Pour le site, on reconstruit l'écran proprement : le fond sans carte (les puces gardées entières), puis une carte
  // nettoyée, posée un peu plus bas et un peu plus petite, avec de l'air autour. Le swipe utilise la même carte.
  const DEST = [57, 386, 666, 819], R_DEST = 64;                     // la carte sur le site : sous les puces, au-dessus des boutons
  const PROPRE = {};
  function preparer(nom) {
    if (PROPRE[nom] || !charge(nom)) return PROPRE[nom];
    const im = IMG[nom], W = im.naturalWidth, H = im.naturalHeight, f = W / L;
    // 1. Le fond : la capture, sans la carte (sous les puces, on ne garde que les puces elles-mêmes).
    const fond = document.createElement('canvas'); fond.width = W; fond.height = H;
    const c = fond.getContext('2d'); c.drawImage(im, 0, 0);
    // La carte commence à 351 et couvre tout ce qui est dessous, y compris le bas des puces : on efface tout,
    // puis on referme les deux puces (leur couleur prise au milieu, leur forme de pilule).
    const teinte = (x, y) => { const q = c.getImageData(Math.round(x * f), Math.round(y * f), 1, 1).data; return `rgb(${q[0]},${q[1]},${q[2]})`; };
    const PUCES = [[48, 198, teinte(54, 343)], [267, 152, teinte(273, 343)]];
    const y0 = Math.round(351 * f);
    c.fillStyle = FOND; c.fillRect(0, y0, W, Math.round(1372 * f) - y0);
    // Le bas des lettres descend jusqu'à ~354 : on remet les puces telles quelles jusqu'à 359 (la carte ne les
    // couvre qu'en dessous), puis on referme leur bas d'une couleur unie.
    const y1 = Math.round(359 * f);
    for (const [x, w, coul] of PUCES) {
      c.save(); c.beginPath(); c.roundRect(x * f, 315 * f, w * f, 56 * f, 28 * f); c.clip();
      c.drawImage(im, x * f, y0, w * f, y1 - y0, x * f, y0, w * f, y1 - y0);
      c.fillStyle = coul; c.fillRect(x * f, y1, w * f, 15 * f); c.restore();
    }
    // 2. La carte seule. Sur la capture, son haut arrondi passe sous les puces : à ses coins, on voyait le fond
    //    gris clair (le « carré » en haut de la photo). On prend donc la carte à partir de 384, on bouche les
    //    deux petits coins avec la photo juste à côté, et on prolonge le ciel de la photo vers le haut (une seule
    //    ligne étirée : aucune couture). Le bas, caché par les boutons, est refait avec le blanc de la carte.
    const X0 = 48, Y0 = 384, Y1 = 1192, BANDE = 30, CW = 684;
    const carte = document.createElement('canvas');
    carte.width = Math.round(CW * f); carte.height = Math.round((Y1 - Y0 + BANDE) * f);
    const k = carte.getContext('2d');
    const vers = (y) => (y - Y0 + BANDE) * f;                 // y de la capture → y dans la carte
    k.drawImage(im, X0 * f, Y0 * f, CW * f, (Y1 - Y0) * f, 0, vers(Y0), CW * f, (Y1 - Y0) * f);
    const colonne = (sx, x0, x1, y0, y1) =>                    // étire une colonne propre sur une zone
      k.drawImage(im, sx * f, y0 * f, f, (y1 - y0) * f, (x0 - X0) * f, vers(y0), (x1 - x0) * f, (y1 - y0) * f);
    colonne(68, 48, 68, Y0, 430);                              // coin haut gauche
    colonne(712, 712, 732, Y0, 430);                           // coin haut droit
    const ligne = document.createElement('canvas'); ligne.width = carte.width; ligne.height = Math.max(1, Math.round(f));
    ligne.getContext('2d').drawImage(carte, 0, vers(Y0), carte.width, ligne.height, 0, 0, carte.width, ligne.height);
    k.drawImage(ligne, 0, 0, ligne.width, ligne.height, 0, 0, carte.width, vers(Y0) + 1);   // le ciel prolongé
    k.drawImage(im, 150 * f, 1158 * f, 12 * f, 34 * f, (180 - X0) * f, vers(1158), 440 * f, 34 * f);  // le bas
    return (PROPRE[nom] = { fond, carte });
  }
  function poserCarte(carte, ombre = 1) {
    const [x, y, w, hc] = DEST;
    ctx.save();
    ctx.shadowColor = `rgba(26,16,51,${(0.1 * ombre).toFixed(3)})`; ctx.shadowBlur = 40; ctx.shadowOffsetY = 14;
    arrondi(x, y, w, hc, R_DEST); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.clip(); ctx.drawImage(carte, 0, 0, carte.width, carte.height, x, y, w, hc);
    ctx.restore();
  }
  // L'écran du vote propre : le fond, les boutons, la carte ; puis (pendant le swipe) la carte qui part.
  function ecranVote(nom, h, coeur = 1, part) {
    const pr = preparer(nom);
    if (!pr) return img(IMG[nom], 0, 0, L, h, 0, 0, L, h);
    img(pr.fond, 0, 0, L, h, 0, 0, L, h);
    poserCarte(pr.carte);
    if (part) part();
    boutonsVote(IMG[nom], h, coeur);      // les boutons toujours par-dessus : la carte qui part passe dessous
  }
  const contenuVote = (im, h) => ecranVote('vote', h);

  // ----- Ce que montre l'écran à chaque moment (l = avancée dans le moment, de 0 à 1) -----
  // Vote : la carte bascule sous le pouce et part à droite (« j'aime »), la suivante est dessous, puis le gagnant.
  // Le swipe ne suit plus le défilement (une carte arrêtée à moitié avait l'air d'un bug) : dès qu'on arrive
  // au vote, il part tout seul en un geste complet (~0,6 s), comme un vrai doigt ; en remontant, il revient.
  function vote(l, o = {}) {
    const sw = l >= 1 ? 1 : swipe, vr = doux((l - 0.62) / 0.16);
    const fondVote = (oo) => {
      if (sw <= 0) return capture('vote', { ...oo, contenu: contenuVote });
      capture('vote2', { ...oo, contenu: (im, h) => {
        // Dessous, la carte suivante (Loft Graça) ; le cœur s'enfonce puis remonte au moment du swipe.
        ecranVote('vote2', h, 1 - 0.1 * Math.sin(PI * borne(sw / 0.5)), () => {
          const pr = preparer('vote');
          if (!pr) return;
          // Comme dans l'app : la carte penche un peu sous le pouce puis file à droite en s'effaçant.
          // Elle tourne autour de son centre et descend juste ce qu'il faut pour que son coin gauche ne monte
          // jamais sur les puces ; les boutons sont redessinés par-dessus.
          const bascule = doux(sw / 0.35), glisse = Math.pow(borne((sw - 0.15) / 0.85), 1.5);
          const [x, y, w, hc] = DEST, px = x + w / 2, py = y + hc / 2;
          const th = 0.05 * bascule + 0.2 * glisse, s = 1 - 0.03 * bascule;
          ctx.save();
          ctx.beginPath(); ctx.rect(0, 375, L, HU); ctx.clip();
          ctx.globalAlpha = 1 - Math.pow(glisse, 2);
          ctx.translate(px + 26 * bascule + 820 * glisse, py + (w / 2) * s * Math.sin(th) + 6 * bascule);
          ctx.rotate(th); ctx.scale(s, s);
          ctx.translate(-px, -py);
          poserCarte(pr.carte, 1 + 2 * bascule);
          ctx.restore();
        });
      } });
    };
    if (vr <= 0) return fondVote(o);
    if (vr >= 1) return capture('verdict', { ...o, contenu: contenuVerdict });
    fondVote({ ...o });
    ctx.fillStyle = `rgba(26,16,51,${(0.3 * vr).toFixed(3)})`; ctx.fillRect(0, 0, L, HU);
    capture('verdict', { ...o, dy: (1 - vr) * HU, contenu: contenuVerdict });
  }
  // Gagnant : la 3e place passait sous le bouton « Réserver ce logement ». On s'arrête à la 2e.
  const contenuVerdict = (im, h) => { img(im, 0, 0, L, h, 0, 0, L, h); ctx.fillStyle = FOND; ctx.fillRect(0, 1126, L, h - 1126); };
  // Billets : le billet remonte depuis le bas, puis l'écran défile pour présenter son code.
  function billets(l, o = {}) {
    const monte = doux(l / 0.34), sc = doux((l - 0.56) / 0.22) * 280;
    capture('billets', { ...o, defile: sc, contenu: (im, h) => {
      img(im, 0, 0, L, 392, 0, 0, L, 392);
      ctx.save(); ctx.beginPath(); ctx.rect(0, 392, L, h); ctx.clip();
      ctx.globalAlpha = 0.35 + 0.65 * monte;
      img(im, 0, 392, L, h - 392, 0, 392 + (1 - monte) * 260, L, h - 392);
      ctx.restore();
    } });
  }
  // Villes : Lisbonne d'abord, puis Porto arrive avec son jour d'arrivée.
  const PORTO = [47, 606, 684, 214], R_PORTO = 34;
  function villes(l, o = {}) {
    const p = doux((l - 0.22) / 0.3);
    capture('villes', { ...o, contenu: (im, h) => {
      img(im, 0, 0, L, h, 0, 0, L, h);
      fermerCarte(im, 49, 975, 682, 1318, 47, h, 'rgba(26,16,51,0.08)');   // le calendrier, sous le bouton Enregistrer
      if (p >= 1) return;
      const [x, y, w, hc] = PORTO;
      ctx.fillStyle = FOND; ctx.fillRect(x - 8, y - 6, w + 16, hc + 12);
      ctx.save(); ctx.translate((1 - p) * 820, 0); ctx.globalAlpha = 0.4 + 0.6 * p;
      arrondi(x, y, w, hc, R_PORTO); ctx.clip(); img(im, x, y, w, hc, x, y, w, hc); ctx.restore();
    } });
  }
  // Programme : on passe d'un jour à Lisbonne à un jour à Porto.
  function programme(l, o = {}) {
    const p = doux((l - 0.42) / 0.26), coupe = 478;
    capture('programme', { ...o, contenu: (im, h) => {
      img(im, 0, 0, L, coupe, 0, 0, L, coupe);
      if (p > 0 && charge('porto')) { ctx.globalAlpha = p; img(IMG.porto, 0, 0, L, coupe, 0, 0, L, coupe); ctx.globalAlpha = 1; }
      ctx.save(); ctx.beginPath(); ctx.rect(0, coupe, L, h); ctx.clip();
      img(im, 0, coupe, L, h - coupe, -p * L, coupe, L, h - coupe);
      // La 2e activité passait sous le bouton « Ajouter une activité » : on la referme plus haut.
      ctx.save(); ctx.translate(-p * L, 0); fermerCarte(im, 50, 1048, 681, 1318, 40, h); ctx.restore();
      if (p > 0 && charge('porto')) img(IMG.porto, 0, coupe, L, h - coupe, (1 - p) * L, coupe, L, h - coupe);
      ctx.restore();
    } });
  }
  // Budget : on voit d'abord les dépenses, puis tout remonte jusqu'aux soldes (Noah en positif).
  function budget(l, o = {}) {
    const im = IMG.budget, max = charge('budget') ? (hauteur(im) - 300) - (HU - ST - 300 - BAS_IOS) : 0;
    const sc = max * (1 - doux((l - 0.22) / 0.4));
    capture('budget', { ...o, defile: sc, contenu: (im, h) => {
      img(im, 0, 0, L, h, 0, 0, L, h);
      // Remonté tout en haut, « Qui doit quoi » resterait coupé sous le bouton : on l'efface en douceur à l'arrivée,
      // l'écran finit sur les soldes entiers.
      const a = 1 - borne(sc / 80);
      if (a > 0) { ctx.globalAlpha = a; ctx.fillStyle = FOND; ctx.fillRect(0, 992, L, h - 992); ctx.globalAlpha = 1; }
    } });
  }
  // QG : les cartes « Au programme » passaient sous la barre d'onglets (titre coupé) : on les referme plus haut.
  const contenuQG = (im, h) => { img(im, 0, 0, L, h, 0, 0, L, h); fermerCarte(im, 48, 1035, 587, 1326, 47, h); fermerCarte(im, 660, 1035, 200, 1326, 47, h); };
  const qg = (o = {}) => capture('qg', { ...o, contenu: contenuQG });
  const MOMENTS = [null, vote, billets, villes, programme, budget];
  const FINS = [qg, (o) => vote(1, o), (o) => billets(1, o), (o) => villes(1, o), (o) => programme(1, o), (o) => budget(1, o)];

  // Heure, réseau et batterie, par-dessus tout.
  function barre(clair) {
    const c = clair ? '#fff' : '#1A1033';
    ctx.fillStyle = c; ctx.strokeStyle = c;
    ctx.font = '600 31px -apple-system, "SF Pro Text", system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('9:41', 132, 56);
    for (let i = 0; i < 4; i++) { arrondi(560 + i * 11, 64 - 7 - i * 5, 7, 9 + i * 5, 2); ctx.fill(); }
    ctx.lineWidth = 2.5; ctx.globalAlpha = 0.45; arrondi(622, 44, 50, 24, 7); ctx.stroke(); ctx.globalAlpha = 1;
    arrondi(626, 48, 38, 16, 4); ctx.fill();
    arrondi(675, 51, 4, 10, 2); ctx.globalAlpha = 0.45; ctx.fill(); ctx.globalAlpha = 1;
    // L'île (Dynamic Island) n'est pas dessinée ici : le modèle a la sienne, avec la caméra.
  }

  // Version calme (« Réduire les animations ») : pas d'animation dans l'écran, seulement un fondu d'un écran à l'autre.
  const souvenir = document.createElement('canvas'), sctx = souvenir.getContext('2d');
  let cleCalme = '', fonduDebut = 0;
  function etatCalme(pos) {
    if (pos < 1) return [0, 0];
    const i = Math.min(5, Math.floor(pos)), l = pos - i;
    return [i, (i === 1 || i === 4) && l < 0.55 ? 0.3 : 1];
  }

  let signature = '', swipe = 0;
  function dessinerEcran(pos) {
    const k = ecran.width / L;
    if (calme.matches) {
      const [i, l] = etatCalme(pos), cleN = i + ':' + l;
      const t = performance.now();
      if (cleN !== cleCalme) {
        if (cleCalme) { souvenir.width = ecran.width; souvenir.height = ecran.height; sctx.drawImage(ecran, 0, 0); fonduDebut = t; }
        cleCalme = cleN;
      }
      const a = borne((t - fonduDebut) / 350);
      const sig = cleN + a.toFixed(2) + ecran.width;
      if (sig === signature && !besoin) return false;
      signature = sig;
      ctx.setTransform(k, 0, 0, k, 0, 0);
      if (i === 0) qg(); else if (i === 1 && l < 1) capture('vote', { contenu: contenuVote }); else if (i === 4 && l < 1) capture('programme'); else FINS[i]();
      barre(i === 0 || i === 2 || i === 3 || i === 5 || (i === 1 && l === 1));
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (a < 1) { ctx.globalAlpha = 1 - a; ctx.drawImage(souvenir, 0, 0); ctx.globalAlpha = 1; }
      return true;
    }
    const sig = (pos < 1 ? 'qg' : pos.toFixed(4)) + ecran.width + (pos > 1 && pos < 2 ? 's' + swipe.toFixed(3) : '');
    if (sig === signature && !besoin) return false;
    signature = sig;
    ctx.setTransform(k, 0, 0, k, 0, 0);
    let clair = true;
    if (pos < 1) {
      qg();                          // l'écran est allumé dès le début : on le voit dès que le téléphone se retourne
      barre(true);
    } else {
      const i = Math.min(5, Math.floor(pos)), l = pos >= 6 ? 1 : pos - i;
      const t = doux(l / 0.14);
      if (t < 1) pousser(FINS[i - 1], (o) => MOMENTS[i](l, o), t); else MOMENTS[i](l);
      if (i === 1) clair = t < 0.5 ? true : l > 0.7;
      else if (i === 4) clair = t < 0.5;
      else if (i === 5) clair = t < 0.5 ? false : l > 0.5;
      barre(clair);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    return true;
  }

  // ---------- Poses du téléphone : [progression, centre x, centre y (part de l'écran), hauteur (part de l'écran), rotations y, x, z] ----------
  // Ouverture : de dos. Puis il se retourne (gros plan sur les objectifs, la tranche) jusqu'au QG de face.
  // Ensuite, à chaque partie : le téléphone en entier, vu de biais, qui pivote d'un côté à l'autre.
  // L'ouverture montre l'app tout de suite (de face, un peu tournée vers le titre). En descendant : zoom sur le haut
  // du QG (le voyage, les dates, les potes), puis on recule et le téléphone pivote pour se poser de face.
  // Jamais de dos (pas de logo Apple à l'écran).
  const A0 = -0.38, S0 = 0.05;
  // Les plans de chaque partie : le téléphone arrive en se déplaçant (un peu penché, l'écran toujours tourné vers nous),
  // puis on zoome sur ce qui se passe à l'écran, puis on recule pour le voir en entier, et il repart vers le plan suivant.
  // PLANS : [rotation y, x, z, taille, côté] ; côté = -1 à gauche, +1 à droite (l'écran se tourne alors vers le centre).
  const PLANS = [
    [-0.42, 0.12, 0.05, 0.96, 1],
    [0.36, 0.3, -0.06, 0.92, -1],     // vu d'un peu au-dessus
    [-0.38, -0.24, 0.08, 0.94, 1],    // vu d'un peu en dessous
    [0.3, 0.16, 0.18, 0.92, -1],      // penché, comme tenu à la main
    [-0.3, -0.34, -0.05, 0.92, 1],
    [0.22, 0.1, -0.06, 0.96, -1],
  ];
  // Où zoomer dans chaque partie (hauteur dans le téléphone, 0 = milieu, négatif = vers le haut) :
  // la carte du vote, le billet, la ville de Porto, la première activité, la liste du budget (qui défile).
  const ZOOM = [-0.03, -0.13, -0.12, -0.1, -0.04];
  // lim (téléphone) : [haut, bas] de la place libre entre la barre du haut et le texte ; le zoom n'en sort jamais.
  // cxDe(i) : le centre du téléphone pour le QG (0) et chaque partie (1 à 5) ; cotes[i] = 1 s'il est à droite
  // (texte à gauche), -1 s'il est à gauche (texte à droite). Sur ordinateur, il est toujours tourné vers le texte.
  function suite(K, e, cxDe, cy, hf, zoom, ecart, lim) {
    const cote = (i) => (e.mobile ? 1 : e.cotes?.[i] ?? 1);
    const vers = (i, v) => (e.mobile ? v : -cote(i) * Math.abs(v));            // une rotation tournée vers le texte
    const plan = (pos, [ry, rx, rz, g, c], i) => {
      const r = e.mobile ? ry : vers(i, Math.abs(ry) * 0.7 + 0.04);
      K.push([pos, cxDe(i) + c * ecart, cy, hf * g, r, rx, rz]);
    };
    plan(0.99, PLANS[0], 1); plan(1, PLANS[0], 1);
    for (let i = 1; i <= 5; i++) {
      const hz = hf * zoom, fy = ZOOM[i - 1], s = i % 2 ? 1 : -1, cx = cxDe(i);
      const cz = (v) => {              // le point zoomé arrive à la hauteur voulue
        const c = v - fy * hz;
        return lim ? borne(c, lim[0] + hz * 0.52, lim[1] - hz * 0.52) : c;
      };
      plan(i + 0.1, PLANS[i - 1], i);
      const arret = e.mobile ? -0.06 : vers(i, 0.17);
      K.push(
        [i + 0.3, cx, cz(cy - 0.04), hz, e.mobile ? s * 0.1 : vers(i, 0.1), -0.04, s * 0.02],    // zoom sur l'écran
        [i + 0.5, cx, cz(cy - 0.04), hz * 1.04, e.mobile ? -s * 0.06 : vers(i, 0.05), -0.02, 0], // il glisse doucement
        // On recule : le téléphone en entier, l'écran tourné vers le texte, en perspective. Il reste ainsi à
        // l'arrêt de la partie (i + 0,82 sur téléphone), puis part vers la place de la partie suivante.
        [i + 0.7, cx, cy, hf * 1.02, arret, 0.03, 0],
        [i + 0.9, cx, cy, hf * 1.02, arret, 0.03, 0],
      );
      plan(i + 0.99, PLANS[i], Math.min(5, i + 1));
    }
    plan(6, PLANS[5], 5);
  }
  function poses(e) {
    const K = [];
    if (e.mobile) {
      const cyHero = (e.heroBas + 26) / e.vh + 0.31;
      // Sur téléphone, l'iPhone est vu en entier dans le cadre entre l'en-tête et le texte (jamais coupé en haut ni en
      // bas) : il reste au centre, sans aller-retour de gauche à droite. Ce sont les angles qui changent (penché, vu
      // d'en dessous, de face…), avec un léger rapprochement à chaque nouvelle partie.
      // Le cadre de chaque partie : de l'en-tête jusqu'au haut de son texte (les textes courts laissent plus de place).
      const large = (0.94 * e.vw) / (0.485 * e.vh);                     // la taille où il prend toute la largeur
      const cadreDe = (i) => {
        const haut = 74 / e.vh, bas = ((e.hautsTextes?.[i] ?? e.hautTextes) - 12) / e.vh;
        const hz = Math.min((bas - haut) * 1.0, large);                // le plus proche : il remplit le cadre
        return { cy: (haut + bas) / 2, hz, hf: hz * 0.92 };            // hf : au repos, un peu plus loin
      };
      const q = cadreDe(0), Z = q.hz * 1.9;   // Z : la taille du gros plan
      K.push(
        [0, 0.55, cyHero, 0.6, A0, 0.06, -0.05],
        [S0, 0.54, cyHero - 0.03, 0.62, A0, 0.06, -0.05],
        // Le QG : d'abord un gros plan sur le haut de l'écran (la ville, les dates, les potes) qui glisse de côté,
        // puis on recule et il se pose de face.
        [0.3, 0.34, 0.09 + Z / 2, Z, -0.62, 0.2, 0.12],
        [0.55, 0.62, 0.1 + Z / 2 + 0.02, Z * 1.03, -0.2, 0.1, -0.04],
        [0.76, 0.5, q.cy, q.hz, 0.06, 0.05, 0],
        [0.9, 0.5, q.cy, q.hf, 0.05, 0.04, -0.01],
      );
      // Chaque partie : [gros plan : ry, rx, rz] puis [au repos : ry, rx, rz]. rx > 0 : vu d'un peu en dessous.
      const ANGLES = [
        [[-0.24, 0.22, 0.06], [-0.07, 0.07, 0.02]],    // le vote : penché, vu d'en dessous
        [[0.2, -0.14, -0.07], [0.06, 0.03, -0.03]],    // les billets : vu d'un peu au-dessus
        [[-0.14, 0.26, -0.05], [-0.03, 0.08, 0.02]],   // les villes
        [[0.26, 0.12, 0.08], [0.05, 0.04, 0]],         // le programme : tenu à la main
        [[-0.1, -0.18, 0.03], [0, 0.05, 0]],           // le budget
      ];
      for (let i = 1; i <= 5; i++) {
        const [[ya, xa, za], [yr, xr, zr]] = ANGLES[i - 1], { cy, hz, hf } = cadreDe(i);
        K.push(
          [i + 0.12, 0.5, cy, hz, ya, xa, za],                               // tout près, penché
          [i + 0.45, 0.5, cy, hz, ya * 0.6, xa * 0.7, za * 0.5],             // il se redresse doucement
          [i + 0.7, 0.5, cy, hf, yr, xr, zr],                                // on recule un peu
          [i + 0.92, 0.5, cy, hf, yr * 0.7, xr, zr],
        );
      }
      const f = cadreDe(5);
      K.push([6, 0.5, f.cy, f.hf, 0, 0.05, 0]);
      return K;
    }
    // Grand écran : texte à gauche, téléphone à droite, sans jamais passer sous le texte. Pendant le tour,
    // le titre est parti : le téléphone a tout l'écran.
    const libre = e.vw - e.texteDroite, cxD = (e.texteDroite + e.vw) / 2 / e.vw;
    const libreG = e.texteGauche ?? e.vw, cxG = libreG / 2 / e.vw;          // la place à gauche des textes de droite
    const hfMax = (Math.min(libre, libreG) - 60) / (0.485 * e.vh);
    const h = (v) => Math.min(v, hfMax);
    K.push(
      [0, cxD, 0.55, h(0.82), A0, 0.06, -0.05],
      [S0, cxD, 0.55, h(0.86), A0, 0.06, -0.05],
    );
    // Le QG : à droite du texte « Le QG », un zoom court sur le haut de l'écran (dates, J-12, les potes), puis il recule.
    const hd = h(0.78), largeur = hd * 0.485 * e.vh, hz = h(hd * 1.35);
    K.push(
      [0.45, cxD, 0.03 + hz / 2, hz, -0.12, 0.06, 0.02],          // le haut passe sous la barre (en verre dépoli)
      [0.62, cxD, 0.03 + hz / 2 - 0.02, hz, -0.04, 0.03, 0],
      [0.84, cxD, 0.54, hd, -0.12, 0.02, 0],
      [0.9, cxD, 0.54, hd, -0.12, 0.02, 0],          // il attend que le texte du QG s'efface avant de changer de côté
    );
    // Le téléphone peut se déplacer dans la place libre à droite du texte.
    const ecart = Math.max(0, Math.min(0.03, ((libre - largeur) / 2 - 40) / e.vw));   // il ne part jamais trop à droite
    suite(K, e, (i) => ((e.cotes?.[i] ?? 1) < 0 ? cxG : cxD), 0.54, hd, 1.6, ecart);
    return K;
  }
  function pose(pos, e) {
    const K = poses(e);
    if (calme.matches) {
      // Version calme : de face, sans mouvement ; une seule pose pour l'ouverture, une pour le reste.
      const k = pos < 0.5 ? [...K[0]] : [...K[K.length - 1]];
      k[3] = Math.min(k[3], e.mobile ? 0.62 : 0.9);
      k[4] = -0.06; k[5] = 0.02; k[6] = 0;
      return k;
    }
    let a = K[0], b = K[0];
    for (let i = 0; i < K.length - 1; i++) { if (pos <= K[i + 1][0]) { a = K[i]; b = K[i + 1]; break; } a = b = K[K.length - 1]; }
    const t = a === b ? 0 : lisse(borne((pos - a[0]) / (b[0] - a[0])));
    const p = a.map((v, i) => entre(v, b[i], t));
    return p;
  }
  function placer(p, e, temps) {
    const [, cx, cy, hf, ry, rx, rz] = p;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = HAUT / (hf * 2 * tan), visH = 2 * d * tan, visW = visH * camera.aspect;
    pivot.position.set((cx - 0.5) * visW, (0.5 - cy) * visH, -d);
    // Au repos, le téléphone flotte un peu et les reflets glissent dessus, même sans défiler.
    const t = calme.matches ? 0 : temps / 1000;   // l'heure de l'image : le mouvement reste régulier
    pivot.position.y += Math.sin(t * 0.9) * HAUT * 0.012;
    pivot.rotation.set(rx + Math.sin(t * 0.7) * 0.025, ry + Math.sin(t * 0.45) * 0.05, rz + Math.sin(t * 0.6) * 0.012, 'YXZ');
    scene.environmentRotation.y = Math.sin(t * 0.22) * 0.9;
  }

  // ---------- Tailles ----------
  function tailles() {
    const e = etat(), w = toile.clientWidth, h = toile.clientHeight;
    // Sur ordinateur, la toile dépasse au-dessus de l'écran (sous la barre de Safari) : la caméra garde le cadrage
    // de l'écran et dessine en plus ce bout du haut.
    const deborde = Math.max(0, -toile.offsetTop), hv = h - deborde;
    rendu.setSize(w, h, false);
    camera.aspect = w / hv;
    if (deborde) camera.setViewOffset(w, hv, 0, -deborde, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    // Toile de l'écran : à peu près la taille où on la voit, pour que les captures restent nettes.
    const vu = (0.073 / 0.163) * 0.9 * hv * ratio;
    const W = Math.round(borne(vu, 600, 1170) / 2) * 2;
    if (W !== ecran.width) { ecran.width = W; ecran.height = Math.round(W / RAPPORT); texture.dispose(); }
    besoin = true;
    return e;
  }

  // ---------- Boucle : rendu seulement si quelque chose change et si la scène est visible ----------
  let visible = true, raf = 0, tPrec = 0, posAff = etat().pos, dernierePose = '', poseCalme = -1;
  let cumul = 0, nb = 0, vit = 0;
  // Sur téléphone, le téléphone ne suit plus le doigt : il a des étapes (l'ouverture, le QG, puis la fin de chaque
  // partie). Dès que le texte d'une partie arrive, il joue tout seul, lentement, le passage jusqu'à elle (zoom, swipe,
  // recul), sans jamais s'arrêter au milieu. Si on change d'avis en route, il repart de là où il est, avec son élan.
  const ETAPES = [0, 0.9, 1.92, 2.92, 3.92, 4.92, 5.92];
  let etape = -1, trajet = null, raccourci = null, poseAff = null;
  function etapeDe(pos) {
    let k = pos < 0.02 ? 0 : Math.min(6, Math.floor(pos) + 1);
    if (etape >= 0 && k !== etape) {                       // un peu de marge à la frontière : pas d'hésitation
      const bord = (j) => (j <= 1 ? 0.02 : j - 1);
      if (Math.abs(pos - bord(Math.max(k, etape))) < 0.012) k = etape;
    }
    return k;
  }
  // Le premier passage (de l'accueil au QG) suit le doigt : gros plan, glissé de côté, puis il se pose.
  // Il est posé (0,76) quand le texte du QG arrive, puis recule doucement jusqu'à 0,9.
  const premier = (p) => (p < 0.58 ? 0.76 * Math.max(0, p) / 0.58 : 0.76 + 0.14 * Math.min(1, (p - 0.58) / 0.37));
  function suivreEtapes(e, t, dtVrai) {
    if (e.pos < 1) {
      const cible = premier(e.pos);
      if (etape < 0) { posAff = cible; vit = 0; }
      else if (etape >= 2) {   // on revient d'une partie plus loin : il y va en douceur depuis là où il est
        raccourci = poseAff ? { de: poseAff, t0: t, d: 0.55 } : null;
        posAff = cible; vit = 0;
      } else {
        // Un ressort très court, sans rebond : collé au doigt, mais sans à-coup.
        const w = (2 * PI) / 0.18, x0 = posAff - cible, c2 = vit + w * x0, amorti = Math.exp(-w * dtVrai);
        posAff = cible + (x0 + c2 * dtVrai) * amorti;
        vit = (c2 - w * (x0 + c2 * dtVrai)) * amorti;
      }
      etape = e.pos < 0.02 ? 0 : 1; trajet = null;
      return;
    }
    const k = etapeDe(e.pos);
    if (etape < 0) { etape = k; posAff = ETAPES[k]; vit = 0; trajet = null; return; }   // à l'arrivée : déjà en place
    if (k !== etape) {
      etape = k;
      const de = posAff, a = ETAPES[k], dist = Math.abs(a - de);
      if (a < de - 0.01 || dist > 1.15) {
        // En arrière, ou plusieurs parties d'un coup : il ne rejoue pas tout, il va droit à sa place, vite et
        // en douceur (il suit le texte), en partant de là où il est à l'écran.
        raccourci = poseAff ? { de: poseAff, t0: t, d: 0.55 + 0.1 * Math.min(3, dist) } : null;
        trajet = null; posAff = a; vit = 0;
        return;
      }
      const d = a <= 0.9 && de <= 0.9 ? 2.2 : Math.min(3.2, 1.1 + 1.5 * dist);   // une partie ≈ 2,6 s ; le début, 2,2 s
      const v0 = Math.sign(vit) === Math.sign(a - de) ? vit : 0;
      raccourci = null;
      trajet = { de, a, v0, t0: t, d };
    }
    if (!trajet) return;
    // Courbe douce (Hermite) qui part avec l'élan actuel et arrive à l'arrêt, sans à-coup.
    const { de, a, v0, t0, d } = trajet, s = Math.min(1, (t - t0) / 1000 / d), m = v0 * d;
    const s2 = s * s, s3 = s2 * s;
    posAff = (2 * s3 - 3 * s2 + 1) * de + (s3 - 2 * s2 + s) * m + (-2 * s3 + 3 * s2) * a;
    vit = ((6 * s2 - 6 * s) * de + (3 * s2 - 4 * s + 1) * m + (-6 * s2 + 6 * s) * a) / d;
    if (s >= 1) { posAff = a; vit = 0; trajet = null; }
  }
  tailles();
  function image(t) {
    raf = 0;
    if (!visible || document.hidden) return;
    const e = etat(), dt = tPrec ? Math.min(0.05, (t - tPrec) / 1000) : 1 / 60;
    const dtVrai = tPrec ? Math.min(0.3, (t - tPrec) / 1000) : 1 / 60;   // le vrai temps écoulé (pour le swipe)
    tPrec = t;
    if (calme.matches) posAff = e.pos;
    else if (e.mobile) suivreEtapes(e, t, dtVrai);
    else {
      // Un ressort sans rebond (comme chez Apple) : le téléphone suit le défilement en gardant son élan,
      // ce qui lisse les à-coups de la molette et du doigt.
      // Sur téléphone, le doigt est déjà fluide : ressort très court, le téléphone reste calé sur le texte.
      // Calcul exact du ressort (pas d'approximation) : stable même si une image arrive en retard.
      const w = (2 * PI) / (e.mobile ? 0.14 : 0.42);
      const x0 = posAff - e.pos, c2 = vit + w * x0, amorti = Math.exp(-w * dtVrai);
      posAff = e.pos + (x0 + c2 * dtVrai) * amorti;
      vit = (c2 - w * (x0 + c2 * dtVrai)) * amorti;
      if (Math.abs(e.pos - posAff) < 0.0003 && Math.abs(vit) < 0.002) { posAff = e.pos; vit = 0; }
    }
    // Version calme : on change de pose derrière un fondu.
    if (calme.matches) {
      const idx = posAff < 0.5 ? 0 : 1;
      if (poseCalme !== -1 && idx !== poseCalme && !toile.classList.contains('fondu')) {
        toile.classList.add('fondu');
        setTimeout(() => { poseCalme = idx; besoin = true; toile.classList.remove('fondu'); demander(); }, 260);
      } else if (poseCalme === -1) poseCalme = idx;
    }
    suivi?.(posAff);
    let p = pose(calme.matches ? (poseCalme === 0 ? 0 : 6) : posAff, e);
    if (raccourci && e.mobile && !calme.matches) {
      const s = Math.min(1, (t - raccourci.t0) / 1000 / raccourci.d), f = 1 - Math.pow(1 - s, 3);   // part vite, arrive doucement
      const de = raccourci.de;
      p = p.map((v, i) => de[i] + (v - de[i]) * f);
      if (s >= 1) raccourci = null;
    }
    poseAff = p;
    if (location.search.includes('debug')) window.__tel = { posAff, p, e };
    const cleP = p.map((v) => v.toFixed(4)).join();
    // Le swipe du vote : un geste entier, à vitesse fixe, déclenché quand on arrive au milieu du vote.
    const cible = posAff >= 1.3 ? 1 : 0;
    if (swipe !== cible) swipe = cible > swipe ? Math.min(1, swipe + dtVrai / 0.6) : Math.max(0, swipe - dtVrai / 0.4);
    const ecranChange = dessinerEcran(posAff);
    if (ecranChange) texture.needsUpdate = true;
    if (cleP !== dernierePose || ecranChange || besoin || !calme.matches) {
      placer(p, e, t);
      rendu.render(scene, camera);
      dernierePose = cleP; besoin = false;
      // Si les images tardent, on baisse la résolution (téléphones modestes).
      if (dt < 0.1) { cumul += dt; nb++; if (nb >= 40) { if (cumul / nb > 0.024 && ratio > 2) { ratio = 2; rendu.setPixelRatio(ratio); tailles(); } cumul = 0; nb = 0; } }
      if (e.pret !== false && !toile.classList.contains('pret')) toile.classList.add('pret');
    }
    const fonduCalme = calme.matches && performance.now() - fonduDebut < 400;
    if (posAff !== e.pos || fonduCalme || !calme.matches) demander();
    else tPrec = 0;
  }
  function demander() { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(image); }
  addEventListener('scroll', demander, { passive: true });
  addEventListener('resize', () => { tailles(); demander(); });
  document.addEventListener('visibilitychange', demander);
  calme.addEventListener?.('change', () => { besoin = true; poseCalme = -1; demander(); });
  new IntersectionObserver(([x]) => { visible = x.isIntersecting; if (visible) { besoin = true; demander(); } }).observe(zone);
  demander();
}

// Les faces tournées vers l'avant ou l'arrière deviennent noires et mates ; les tranches gardent le métal satiné.
function dosMat(m) {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vNo;')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvNo = objectNormal;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vNo;')
      .replace('#include <color_fragment>', '#include <color_fragment>\nfloat dos = smoothstep(0.55, 0.85, abs(normalize(vNo).z));\ndiffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.006), dos);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.0, dos);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.62, dos);')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectSpecular *= mix(1.0, 0.18, dos);\nreflectedLight.indirectDiffuse *= mix(1.0, 0.25, dos);\n#include <aomap_fragment>');
  };
  m.customProgramCacheKey = () => 'dos-mat';
}

// Le studio de lumière (pour les reflets seulement, il n'est jamais affiché).
function studio() {
  const s = new THREE.Scene();
  s.background = new THREE.Color(0x140a10);
  const panneau = (w, h, rvb, force, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    m.material.color.setRGB(rvb[0] * force, rvb[1] * force, rvb[2] * force);
    m.position.set(...pos);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  // Devant le téléphone, presque rien : le dos et l'écran restent noirs. Les couleurs sont derrière et sur les côtés :
  // ce sont les arêtes, vues de biais, qui les reflètent (le contour chaud).
  panneau(3, 4, [1, 0.2, 0.54], 5, [-1.8, 0.3, -2.4]);      // rose, derrière à gauche
  panneau(3, 4, [1, 0.47, 0.1], 5, [1.8, 0.2, -2.4]);       // orange, derrière à droite
  panneau(2.4, 1.4, [1, 0.83, 0.2], 1.6, [0, -1.2, -2.4]);    // jaune, derrière en bas
  panneau(2.6, 4, [1, 0.32, 0.5], 2.8, [-2.8, 0.2, -0.2]);       // rose, côté gauche
  panneau(2.6, 4, [1, 0.55, 0.2], 2.8, [2.8, 0.2, -0.2]);        // orange, côté droit
  panneau(4, 1.2, [1, 0.9, 0.78], 1.8, [0, 2.8, -0.4]);       // blanc chaud, en haut
  panneau(1.6, 0.35, [1, 0.95, 0.9], 0.7, [0.6, 1.5, 2.4]);   // petit reflet blanc devant (objectifs, vitre)
  panneau(1.4, 3.2, [1, 0.97, 0.95], 1.1, [-1.7, 1.2, 2.2]);  // grande fenêtre douce devant à gauche : le reflet qui glisse sur la vitre
  panneau(0.5, 3.4, [1, 0.95, 0.92], 0.9, [2.0, 0.4, 1.8]);    // bande fine devant à droite : le liseré de lumière sur la vitre
  return s;
}
