// Onglets et recherche de voiture. Sans ce fichier, les pages se lisent quand même en entier.
const racine = document.documentElement, anglais = racine.lang === 'en';
racine.classList.add('avec-js');
const $ = s => document.querySelector(s);
const memoire = { lire(k) { try { return localStorage.getItem(k); } catch { return null; } }, garder(k, v) { try { localStorage.setItem(k, v); } catch { } } };

// Un visiteur qui n'a pas choisi sa langue arrive sur l'anglais si son navigateur n'est pas en français.
if (!anglais && !memoire.lire('langue') && !navigator.languages.some(l => l.startsWith('fr'))) location.replace($('[data-langue]').href + location.hash);
$('[data-langue]').addEventListener('click', e => { memoire.garder('langue', e.target.dataset.langue); e.target.href = e.target.href.split('#')[0] + location.hash; });

const boutons = [...document.querySelectorAll('[role=tab]')];
if (boutons.length) {
  const montrer = (nom, bouger) => {
    const b = boutons.find(x => x.dataset.vue === nom) || boutons[0];
    for (const x of boutons) { const oui = x === b; x.setAttribute('aria-selected', oui); x.tabIndex = oui ? 0 : -1; document.getElementById(x.getAttribute('aria-controls')).hidden = !oui; }
    const barre = b.parentElement;
    if (bouger && barre.getBoundingClientRect().top < 0) barre.scrollIntoView({ behavior: 'instant' });
    return b;
  };
  const choisir = b => { history.replaceState(null, '', '#' + b.dataset.vue); montrer(b.dataset.vue, true); };
  boutons.forEach((b, i) => {
    b.addEventListener('click', () => choisir(b));
    b.addEventListener('keydown', e => {
      const n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: boutons.length - 1 }[e.key];
      if (n === undefined) return;
      e.preventDefault(); const c = boutons.at(n % boutons.length); choisir(c); c.focus();
    });
  });
  addEventListener('hashchange', () => montrer(location.hash.slice(1), true));
  montrer(location.hash.slice(1));
}

const simple = t => t.normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').toLowerCase().trim();
$('#voiture')?.addEventListener('input', e => {
  const q = simple(e.target.value); let vus = 0;
  for (const l of document.querySelectorAll('#garage tbody tr')) { l.hidden = !simple(l.cells[0].textContent).includes(q); vus += !l.hidden; }
  $('#aucune').hidden = vus > 0; $('#garage').hidden = !vus;
});
