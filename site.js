// Onglets, recherche de voiture, rapports. Sans ce fichier, les pages se lisent quand même en entier.
const racine = document.documentElement, SCRIPT = document.currentScript.dataset.script, anglais = racine.lang === 'en';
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

// ---- Rapports
const M = anglais ? {
  toi: 'You', attends: 'Please wait…', pasLu: 'No answer yet. Come back later with the same code.', envoye: 'Sent. Jeffaz will answer here.', copie: 'Copied', lourd: 'This file is too big (20 MB at most).',
  code: 'No report with this code. Check it, or it may have been erased after 90 days.', vide: 'Write a message first (5 characters at least).', plein: 'Too many reports today. Try again tomorrow.', attente: 'You already sent several messages. Wait for Jeffaz’s answer.', long: 'This conversation is full. Send a new report.', panne: 'It did not go through. Check your Internet connection and try again.'
} : {
  toi: 'Toi', attends: 'Un instant…', pasLu: 'Pas encore de réponse. Reviens plus tard avec le même code.', envoye: 'Envoyé. Jeffaz te répondra ici.', copie: 'Copié', lourd: 'Ce fichier est trop lourd (20 Mo au plus).',
  code: 'Aucun rapport avec ce code. Vérifie-le, ou il a été effacé après 90 jours.', vide: 'Écris d’abord un message (5 lettres au moins).', plein: 'Trop de rapports aujourd’hui. Réessaie demain.', attente: 'Tu as déjà envoyé plusieurs messages. Attends la réponse de Jeffaz.', long: 'Cette discussion est pleine. Envoie un nouveau rapport.', panne: 'L’envoi n’a pas marché. Vérifie ta connexion et réessaie.'
};
// En texte simple : le navigateur n'a pas à demander d'autorisation à Google avant l'envoi.
async function demander(corps) {
  try {
    const r = await fetch(SCRIPT, { method: 'POST', body: JSON.stringify(corps), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, credentials: 'omit' });
    return await r.json();
  } catch { return { erreur: 'panne' }; }
}
const dire = (id, texte, ok) => { const e = $(id); e.textContent = texte; e.classList.toggle('ok', !!ok); };
const raison = e => M[{ attends: 'attente' }[e] || e] || M.panne;
async function envoyer(form, etat, corps) {
  const b = form.querySelector('button'); b.disabled = true; dire(etat, M.attends, true);
  const r = await demander(corps); b.disabled = false;
  dire(etat, r.erreur ? raison(r.erreur) : '', false);
  return r;
}
function fil(r) {
  $('#fil').replaceChildren(...r.fil.map(m => {
    const d = document.createElement('div'), s = document.createElement('small'), p = document.createElement('p');
    d.className = 'bulle ' + (m.q === 'jeffaz' ? 'jeffaz' : 'joueur');
    s.textContent = (m.q === 'jeffaz' ? 'Jeffaz' : r.pseudo || M.toi) + ', ' + new Date(m.d).toLocaleString(racine.lang, { dateStyle: 'medium', timeStyle: 'short' });
    p.textContent = m.t; d.append(s, p); return d;
  }));
  $('#f-suite').hidden = false;
}

// Mêmes règles que le mod (Rapport.cs, Propre) : ni nom Windows, ni jeton, ni adresse mail.
function propre(t) {
  const noms = new Set([...t.matchAll(/[a-z]:[\\/]+users[\\/]+([^\\/"'\r\n]+)/gi)].map(m => m[1]).filter(n => n.length > 2 && !/^(public|default)$/i.test(n)));
  t = t.replace(/([a-z]:[\\/]+users[\\/]+)[^\\/"'\r\n]+/gi, '$1***').replace(/\b(token|key|password|secret)(\s*[=:]\s*)\S+/gi, '$1$2***').replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '***@***');
  for (const n of noms) t = t.replace(new RegExp('(?<![\\p{L}\\p{N}_])' + n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '(?![\\p{L}\\p{N}_])', 'giu'), '***');
  return t;
}
async function lireJournaux(fichiers) {
  const part = Math.floor(390000 / fichiers.length); let tout = '';
  for (const f of fichiers) {
    if (f.size > 20e6) throw new Error('lourd');
    const t = propre(await f.text()), debut = Math.floor(part * .4), fin = part - debut - 200;
    tout += `===== ${f.name} =====\n${t.length <= part - 200 ? t : t.slice(0, debut) + '\n[...]\n' + t.slice(-fin)}\n\n`;
  }
  return tout;
}

if ($('#f-rapport')) {
  $('#monCode').value = memoire.lire('code') || '';
  $('#mod').addEventListener('change', e => { $('#version').value = e.target.value === 'Bluetooth++' ? '1.0.0' : $('#version').defaultValue; });
  let enCours = '';
  $('#f-rapport').addEventListener('submit', async e => {
    e.preventDefault();
    let journal; try { journal = await lireJournaux([...$('#journaux').files]); } catch (x) { return dire('#e-rapport', M[x.message] || M.panne); }
    const r = await envoyer(e.target, '#e-rapport', { action: 'rapport', mod: $('#mod').value, version: $('#version').value, langue: racine.lang, pseudo: $('#pseudo').value, sujet: $('#sujet').value, message: $('#message').value, journal, piege: $('#site').value });
    if (!r.code) return;
    memoire.garder('code', r.code); $('#code').textContent = $('#monCode').value = r.code;
    e.target.hidden = true; $('#recu').hidden = false; $('#envoyer').scrollIntoView();
  });
  $('#copier').addEventListener('click', async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText($('#code').textContent); b.textContent = M.copie; } catch { getSelection().selectAllChildren($('#code')); } });
  $('#f-lire').addEventListener('submit', async e => {
    e.preventDefault(); $('#fil').replaceChildren(); $('#f-suite').hidden = true;
    const code = $('#monCode').value, r = await envoyer(e.target, '#e-lire', { action: 'lire', code });
    if (!r.fil) return;
    enCours = code; memoire.garder('code', code); fil(r);
    if (!r.fil.some(m => m.q === 'jeffaz')) dire('#e-lire', M.pasLu, true);
  });
  $('#f-suite').addEventListener('submit', async e => {
    e.preventDefault();
    const r = await envoyer(e.target, '#e-lire', { action: 'repondre', code: enCours, message: $('#suite').value });
    if (!r.fil) return;
    $('#suite').value = ''; fil({ ...r, pseudo: $('#fil small')?.textContent.split(', ')[0] }); dire('#e-lire', M.envoye, true);
  });
}
