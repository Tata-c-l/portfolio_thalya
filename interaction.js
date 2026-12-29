// Menu burger (mobile) : ouverture en cercle depuis l’étoile, puis les liens apparaissent un à un
const menu = document.querySelector('.menu');
const ferme = 'circle(0% at 87% 6%)';
const ouvert = 'circle(150% at 87% 6%)';
const sansAnimation = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let animation;

function ouvrirMenu() {
  if (animation) animation.cancel();
  menu.hidden = false;
  menu.dataset.etat = 'ouvert';
  document.body.style.overflow = 'hidden';
  if (sansAnimation) return;
  animation = menu.animate([{ clipPath: ferme }, { clipPath: ouvert }],
    { duration: 650, easing: 'cubic-bezier(.65, 0, .35, 1)' });
  menu.querySelectorAll('a.lien').forEach((lien, i) => {
    lien.animate([{ opacity: 0, translate: '0 24px' }, { opacity: 1, translate: '0 0' }],
      { duration: 450, delay: 250 + i * 110, easing: 'ease-out', fill: 'backwards' });
  });
}

function fermerMenu() {
  if (animation) animation.cancel();
  menu.dataset.etat = 'ferme';
  document.body.style.overflow = '';
  if (sansAnimation) { menu.hidden = true; return; }
  animation = menu.animate([{ clipPath: ouvert }, { clipPath: ferme }],
    { duration: 500, easing: 'cubic-bezier(.65, 0, .35, 1)', fill: 'forwards' });
  animation.onfinish = () => { menu.hidden = true; animation.cancel(); };
}

document.querySelectorAll('[data-menu]').forEach(b => b.addEventListener('click', () =>
  menu.hidden || menu.dataset.etat === 'ferme' ? ouvrirMenu() : fermerMenu()));
// si l’écran repasse en version ordinateur, on ferme le menu
window.matchMedia('(min-width: 768px)').addEventListener('change', e => {
  if (e.matches && !menu.hidden) fermerMenu();
});

// Bandeaux qui défilent en continu (deux groupes identiques : la boucle est invisible)
document.querySelectorAll('[data-marquee] .piste').forEach(piste => {
  piste.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-50%)' }],
    { duration: 18000, iterations: Infinity, easing: 'linear' });
});

// Lien « À propos » : descend jusqu’à « Qui suis-je ? » à chaque clic
function allerAPropos() {
  const titre = [...document.querySelectorAll('[data-apropos]')].find(t => t.offsetParent !== null);
  if (titre) titre.scrollIntoView({ behavior: 'smooth' });
  return !!titre;
}
document.querySelectorAll('a[href$="#apropos"]').forEach(lien => lien.addEventListener('click', e => {
  lien.blur();
  // déjà sur l’accueil : on fait défiler nous-mêmes, et on ferme le menu mobile
  if (document.querySelector('[data-apropos]')) {
    e.preventDefault();
    if (menu && !menu.hidden) fermerMenu();
    allerAPropos();
  }
}));
// arrivée depuis une autre page
window.addEventListener('load', () => { if (location.hash === '#apropos') allerAPropos(); });

// Filtres de la page "Mes projets" (le bouton choisi reste coloré)
document.querySelectorAll('.page').forEach(page => {
  const barre = page.querySelector('[data-filtres]');
  const zone = page.querySelector('[data-cartes]');
  if (!barre || !zone) return;
  const boutons = [...barre.children];
  const cartes = [...zone.children];
  let places;
  boutons.forEach(bouton => {
    bouton.style.cursor = 'pointer';
    bouton.addEventListener('click', () => {
      // au premier clic, on mémorise une fois pour toutes l’ordre et les emplacements de la maquette
      places = places || cartes.map(c => ({ carte: c, x: c.offsetLeft / zone.offsetWidth, y: c.offsetTop / zone.offsetWidth }))
        .sort((a, b) => Math.abs(a.y - b.y) > .05 ? a.y - b.y : a.x - b.x);
      // un second clic sur le filtre actif réaffiche tout (mobile : pas de bouton « Tout »)
      const annule = bouton.classList.contains('actif') && !bouton.textContent.includes('Tout');
      boutons.forEach(b => b.classList.toggle('actif', b === bouton && !annule));
      const nom = bouton.textContent.trim();
      // on filtre à partir de cet ordre d’origine, jamais à partir des positions actuelles
      const visibles = places.map(p => p.carte)
        .filter(c => annule || nom.startsWith('Tout') || nom.startsWith(c.dataset.cat));
      cartes.forEach(c => c.style.display = visibles.includes(c) ? '' : 'none');
      visibles.forEach((c, n) => {
        const l = zone.offsetWidth / page.offsetWidth; // conversion vers la largeur de la page
        c.style.left = places[n].x * l * 100 + 'cqw';
        c.style.top = places[n].y * l * 100 + 'cqw';
      });
      ajusterHauteur(page, cartes, visibles);
    });
  });
  boutons.find(b => b.textContent.trim().startsWith('Tout'))?.classList.add('actif');
});

// Après un filtre : le footer remonte sous le dernier projet visible (plus de vide)
function ajusterHauteur(page, cartes, visibles) {
  const footer = page.querySelector(':scope > [data-footer]');
  if (!footer || !visibles.length) return;
  footer.style.top = '';
  page.style.height = '';
  const bas = liste => Math.max(...liste.map(c => {
    const cache = c.style.display;
    c.style.display = '';
    const y = c.getBoundingClientRect().bottom;
    c.style.display = cache;
    return y;
  }));
  // position de toutes les cartes de la maquette, comparée aux cartes affichées
  const toutes = cartes.map(c => ({ c, haut: c.style.top }));
  const basVisible = bas(visibles);
  toutes.forEach(t => t.c.style.top = '');
  const basComplet = bas(cartes);
  toutes.forEach(t => t.c.style.top = t.haut);
  const gain = Math.max(0, basComplet - basVisible);
  const haut = footer.offsetTop - gain;
  footer.style.top = haut + 'px';
  page.style.height = haut + footer.offsetHeight + 'px';
}

// « Retour aux projets » : on revient à l'endroit où l'on était, avec le même filtre
const memoire = {
  lire: () => { try { return JSON.parse(sessionStorage.getItem('projets')); } catch (e) { return null; } },
  ecrire: v => { try { sessionStorage.setItem('projets', JSON.stringify(v)); } catch (e) {} }
};
const pageProjets = [...document.querySelectorAll('.page')].find(p => p.offsetParent !== null && p.querySelector('[data-cartes]'));
if (pageProjets) {
  pageProjets.querySelectorAll('[data-cartes] > a').forEach(carte => carte.addEventListener('click', () => {
    const actif = pageProjets.querySelector('[data-filtres] > .actif');
    memoire.ecrire({ y: window.scrollY, filtre: actif ? actif.textContent.trim() : 'Tout', retour: false });
  }));
}
document.querySelectorAll('a.retour').forEach(lien => lien.addEventListener('click', () => {
  const m = memoire.lire();
  if (m) memoire.ecrire({ ...m, retour: true });
}));
window.addEventListener('load', () => {
  const m = memoire.lire();
  if (!pageProjets || !m || !m.retour) return;
  const bouton = [...pageProjets.querySelectorAll('[data-filtres] > *')].find(b => b.textContent.trim() === m.filtre);
  if (bouton && !bouton.classList.contains('actif')) bouton.click();
  window.scrollTo(0, m.y);
  memoire.ecrire({ ...m, retour: false });
});
window.addEventListener('resize', () => {
  document.querySelectorAll('.page > [data-footer]').forEach(f => {
    const actif = f.parentElement.querySelector('[data-filtres] > .actif');
    if (actif && f.style.top && f.parentElement.offsetParent) { actif.classList.remove('actif'); actif.click(); }
  });
});
