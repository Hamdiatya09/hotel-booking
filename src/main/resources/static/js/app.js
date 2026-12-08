/* =========================================================
   Hotel Booking - front-end de réception
   JavaScript sans framework. Toutes les données viennent de
   l'API REST Spring Boot (/api/...), servie par la même
   application : aucune configuration CORS n'est nécessaire.
   ========================================================= */

const API_BASE = ''; // même serveur que l'API (http://localhost:8080)

/* ---------- Outils ---------- */
const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const money = (n) => `${nf.format(Number(n || 0))} DT`;
const isoDate = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const addDays = (iso, n) => { const d = new Date(`${iso}T00:00:00`); d.setDate(d.getDate() + n); return isoDate(d); };
const today = () => isoDate(new Date());
const parseDay = (iso) => new Date(`${iso}T00:00:00`);
const fmtDate = (iso, opts = { day: 'numeric', month: 'short', year: 'numeric' }) => parseDay(iso).toLocaleDateString('fr-FR', opts);
const nightsBetween = (a, b) => Math.round((parseDay(b) - parseDay(a)) / 86400000);
const plural = (n, one, many) => `${n} ${n > 1 ? many : one}`;
const initials = (g) => `${(g.firstName || '?')[0]}${(g.lastName || '')[0] || ''}`.toUpperCase();
const fullName = (g) => (g ? `${g.firstName} ${g.lastName}` : 'Client inconnu');

const STATUS = {
  PENDING: 'En attente',
  CONFIRMED: 'Confirmée',
  CHECKED_IN: 'En séjour',
  CHECKED_OUT: 'Terminée',
  CANCELLED: 'Annulée',
};
const ROOM_STATUS = { ACTIVE: 'En service', MAINTENANCE: 'En maintenance' };
const METHODS = { CARD: 'Carte bancaire', CASH: 'Espèces', TRANSFER: 'Virement' };

const ICON = {
  plus: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
  edit: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/></svg>',
  trash: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
  close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  list: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>',
  ban: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M6.5 6.5l11 11"/></svg>',
};

/* ---------- Photos ----------
   Photos libres de droits (licence Unsplash / Pexels), chargées depuis Internet.
   Pour travailler hors ligne : télécharger les images dans static/img/
   et remplacer les adresses ci-dessous par 'img/nom.jpg'. */
const unsplash = (id, w = 1200) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`;
const PHOTOS = {
  medina: (w) => unsplash('1723579632461-3ba5840fa422', w),   // ruelle de Sidi Bou Saïd
  beach: (w) => unsplash('1757839939502-afa95e78dd60', w),    // hôtel blanc face à la mer
  door: (w) => unsplash('1689430719647-22b16c82bb4f', w),     // porte bleue tunisienne
  single: (w) => unsplash('1702255489644-392758161f1f', w),
  double: (w) => unsplash('1680210851458-b7dc5685e06e', w),
  suite: (w) => unsplash('1663811397091-9a13493eff11', w),
  cosy: (w) => unsplash('1527530462287-d0438a5819fe', w),
  breakfast: (w) => unsplash('1570215171609-a54fb21cb7c1', w),
  transfer: (w) => unsplash('1644748470264-8bac2c3db0e1', w),
  spa: (w) => `https://images.pexels.com/photos/6724305/pexels-photo-6724305.jpeg?auto=compress&cs=tinysrgb&w=${w}`,
};
const pick = (list, id) => list[Math.abs(Number(id) || 0) % list.length];
function hotelPhoto(h, w = 900) {
  const city = (h?.city || '').toLowerCase();
  if (city.includes('tunis') || city.includes('sidi')) return PHOTOS.medina(w);
  if (/sousse|hammamet|djerba|monastir|mahdia|plage|beach/.test(city + (h?.name || '').toLowerCase())) return PHOTOS.beach(w);
  return pick([PHOTOS.medina, PHOTOS.beach, PHOTOS.door], h?.id)(w);
}
function roomPhoto(type, w = 800) {
  const n = (type?.name || '').toLowerCase();
  if (/single|simple|individ/.test(n)) return PHOTOS.single(w);
  if (/double|twin|famil/.test(n)) return PHOTOS.double(w);
  if (/suite|junior|vue|sea|deluxe/.test(n)) return PHOTOS.suite(w);
  return pick([PHOTOS.single, PHOTOS.double, PHOTOS.suite, PHOTOS.cosy], type?.id)(w);
}
function extraPhoto(x, w = 300) {
  const n = (x?.name || '').toLowerCase();
  if (/breakfast|petit|déjeuner|dejeuner|brunch/.test(n)) return PHOTOS.breakfast(w);
  if (/airport|aéroport|aeroport|transfer|transfert|navette|taxi/.test(n)) return PHOTOS.transfer(w);
  if (/spa|massage|hammam|bien-être|wellness/.test(n)) return PHOTOS.spa(w);
  return null;
}
// Une image qui disparaît proprement si elle ne charge pas (pas d'Internet, lien cassé)
const img = (src, alt = '', cls = '') => (src
  ? `<img class="${cls}" src="${esc(src)}" alt="${esc(alt)}" loading="lazy" decoding="async" onerror="this.remove()">`
  : '');

/* ---------- Appels à l'API ---------- */
// Traduction des messages renvoyés en anglais par le back-end
const MESSAGES = [
  [/^Room (\S+) is already booked for these dates$/, (m) => `La chambre ${m[1]} est déjà réservée sur ces dates.`],
  [/^Room (\S+) is under maintenance$/, (m) => `La chambre ${m[1]} est en maintenance.`],
  [/^Check-in date cannot be in the past$/, () => 'La date d’arrivée ne peut pas être dans le passé.'],
  [/^Check-out date must be after check-in date$/, () => 'La date de départ doit être après la date d’arrivée.'],
  [/^Payment exceeds the remaining balance \((.+)\)$/, (m) => `Le montant dépasse le reste à payer (${m[1]} DT).`],
  [/^Cannot pay a cancelled reservation$/, () => 'Une réservation annulée ne peut pas être payée.'],
  [/^Reservation is already cancelled$/, () => 'Cette réservation est déjà annulée.'],
  [/^A reservation already started cannot be cancelled$/, () => 'Un séjour déjà commencé ne peut pas être annulé.'],
  [/^A cancelled or finished reservation cannot be modified$/, () => 'Une réservation annulée ou terminée ne peut plus être modifiée.'],
  [/^(\w+) not found with id (\S+)$/, (m) => `${{ Hotel: 'Hôtel', Room: 'Chambre', RoomType: 'Type de chambre', Guest: 'Client', Extra: 'Service', Reservation: 'Réservation', Payment: 'Paiement' }[m[1]] || m[1]} n° ${m[2]} introuvable.`],
  [/^Validation failed$/, () => 'Certains champs ne sont pas valides.'],
  [/^Malformed request/, () => 'Requête invalide : vérifiez les dates, les nombres et les listes.'],
  [/^Data integrity violation/, () => 'Opération impossible : cette valeur existe déjà, ou l’élément est encore utilisé ailleurs (chambres, réservations…).'],
];
const translate = (msg) => {
  for (const [re, fn] of MESSAGES) { const m = String(msg).match(re); if (m) return fn(m); }
  return msg;
};

class ApiError extends Error {
  constructor(status, body) {
    super(translate(body?.message || `Erreur ${status}`));
    this.status = status;
    this.details = Array.isArray(body?.details) ? body.details : [];
  }
}

async function api(method, path, body) {
  let res;
  try {
    res = await fetch(API_BASE + path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, { message: "L'API ne répond pas. Vérifiez que l'application Spring Boot est lancée." });
  }
  if (res.status === 204) return null;
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = null; }
  if (!res.ok) throw new ApiError(res.status, data || {});
  return data;
}

const errorTitle = (err) => ({
  0: 'API injoignable',
  400: 'Demande refusée',
  404: 'Élément introuvable',
  409: 'Conflit',
}[err.status] || 'Erreur');

/* ---------- Données ---------- */
const S = { hotels: [], rooms: [], roomTypes: [], guests: [], extras: [], reservations: [], payments: [] };

async function loadAll() {
  const [hotels, rooms, roomTypes, guests, extras, reservations, payments] = await Promise.all([
    api('GET', '/api/hotels'),
    api('GET', '/api/rooms'),
    api('GET', '/api/room-types'),
    api('GET', '/api/guests'),
    api('GET', '/api/extras'),
    api('GET', '/api/reservations'),
    api('GET', '/api/payments'),
  ]);
  Object.assign(S, { hotels, rooms, roomTypes, guests, extras, reservations, payments });
}

const paidFor = (resId) => S.payments
  .filter((p) => p.reservation?.id === resId)
  .reduce((sum, p) => sum + Number(p.amount), 0);
const roomsOf = (hotelId) => S.rooms.filter((r) => r.hotel?.id === hotelId);
const occupiedToday = (roomId) => {
  const t = today();
  return S.reservations.some((r) => r.room?.id === roomId && r.status !== 'CANCELLED' && r.checkIn <= t && r.checkOut > t);
};

/* ---------- Notifications ---------- */
function toast(title, text = '', kind = 'ok', details = []) {
  const el = document.createElement('div');
  el.className = `toast ${kind === 'error' ? 'error' : ''}`;
  el.innerHTML = `<b>${esc(title)}</b>${text ? `<p>${esc(text)}</p>` : ''}${details.length ? `<ul>${details.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}`;
  $('#toasts').append(el);
  setTimeout(() => el.remove(), kind === 'error' ? 7000 : 4500);
}
const toastError = (err) => toast(errorTitle(err), err.message, 'error', err.details || []);

/* ---------- Fenêtre modale générique ---------- */
function openModal({ title, subtitle = '', body = '', photo = '', submitLabel = 'Enregistrer', submitClass = 'btn-primary', cancelLabel = 'Annuler', onSubmit, onOpen }) {
  const dlg = $('#modal');
  const form = $('#modal-form');
  form.innerHTML = `
    ${photo ? `<div class="modal-photo">${img(photo, '')}</div>` : ''}
    <div class="modal-head">
      <div><h2 id="modal-title">${esc(title)}</h2>${subtitle ? `<p>${subtitle}</p>` : ''}</div>
      <button type="button" class="icon-btn" data-close aria-label="Fermer">${ICON.close}</button>
    </div>
    <div class="modal-body">${body}<div class="form-error" hidden></div></div>
    <div class="modal-foot">
      <button type="button" class="btn btn-ghost" data-close>${esc(onSubmit ? cancelLabel : 'Fermer')}</button>
      ${onSubmit ? `<button type="submit" class="btn ${submitClass}">${esc(submitLabel)}</button>` : ''}
    </div>`;
  $$('[data-close]', form).forEach((b) => { b.onclick = () => dlg.close(); });
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (!onSubmit) { dlg.close(); return; }
    const errBox = $('.form-error', form);
    errBox.hidden = true;
    if (!validateRequired(form)) return;
    const btn = $('[type=submit]', form);
    btn.disabled = true;
    try {
      const keepOpen = await onSubmit(form);
      if (keepOpen !== true) dlg.close();
    } catch (err) {
      errBox.hidden = false;
      errBox.innerHTML = `<b>${esc(errorTitle(err))} :</b> ${esc(err.message)}${err.details?.length ? `<ul>${err.details.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>` : ''}`;
    } finally {
      btn.disabled = false;
    }
  };
  if (!dlg.open) dlg.showModal();
  onOpen?.(form);
  const first = $('.modal-body .input, .modal-body input', form);
  (first || $('[type=submit]', form) || $('[data-close]', form)).focus();
  return form;
}

function validateRequired(form) {
  let ok = true;
  $$('[required]', form).forEach((input) => {
    const field = input.closest('.field');
    field?.querySelector('.field-error')?.remove();
    field?.classList.remove('invalid');
    if (!String(input.value).trim()) {
      ok = false;
      field?.classList.add('invalid');
      field?.insertAdjacentHTML('beforeend', '<span class="field-error">Ce champ est obligatoire.</span>');
    }
  });
  if (!ok) $('.field.invalid .input', form)?.focus();
  return ok;
}

function fieldHtml(f, value) {
  const id = `f_${f.name}`;
  const v = value ?? f.default ?? '';
  const req = f.required ? 'required' : '';
  let input;
  if (f.type === 'select') {
    input = `<select class="input" id="${id}" name="${f.name}" ${req}>
      ${f.placeholder ? `<option value="">${esc(f.placeholder)}</option>` : ''}
      ${f.options.map((o) => `<option value="${esc(o.value)}" ${String(o.value) === String(v) ? 'selected' : ''}>${esc(o.label)}</option>`).join('')}
    </select>`;
  } else if (f.type === 'textarea') {
    input = `<textarea class="input" id="${id}" name="${f.name}" ${req}>${esc(v)}</textarea>`;
  } else {
    const attrs = ['min', 'max', 'step', 'placeholder'].filter((k) => f[k] != null).map((k) => `${k}="${esc(f[k])}"`).join(' ');
    input = `<input class="input" type="${f.type || 'text'}" id="${id}" name="${f.name}" value="${esc(v)}" ${attrs} ${req}>`;
  }
  return `<div class="field ${f.full ? 'full' : ''}"><label for="${id}">${esc(f.label)}</label>${input}${f.hint ? `<span class="hint">${esc(f.hint)}</span>` : ''}</div>`;
}

function readFields(form, fields) {
  const data = {};
  fields.forEach((f) => {
    const raw = form.elements[f.name].value.trim();
    if (f.rel) data[f.name] = raw ? { id: Number(raw) } : null;
    else if (f.type === 'number') data[f.name] = raw === '' ? null : Number(raw);
    else data[f.name] = raw === '' ? null : raw;
  });
  return data;
}

/* ---------- Entités gérées en CRUD ---------- */
const ENTITIES = {
  hotel: {
    path: '/api/hotels',
    add: 'Nouvel hôtel', addBtn: "Ajouter l'hôtel", edit: "Modifier l'hôtel",
    created: 'Hôtel ajouté', updated: 'Hôtel modifié', deleted: 'Hôtel supprimé',
    name: (h) => h.name,
    fields: () => [
      { name: 'name', label: "Nom de l'hôtel", required: true, full: true },
      { name: 'city', label: 'Ville', required: true },
      { name: 'stars', label: 'Étoiles (1 à 5)', type: 'number', min: 1, max: 5, required: true, default: 3 },
      { name: 'address', label: 'Adresse', required: true, full: true },
    ],
  },
  roomType: {
    path: '/api/room-types',
    add: 'Nouveau type de chambre', addBtn: 'Ajouter le type', edit: 'Modifier le type de chambre',
    created: 'Type de chambre ajouté', updated: 'Type de chambre modifié', deleted: 'Type de chambre supprimé',
    name: (t) => t.name,
    fields: () => [
      { name: 'name', label: 'Nom', required: true, placeholder: 'Double, Suite…' },
      { name: 'capacity', label: 'Capacité (personnes)', type: 'number', min: 1, required: true, default: 2 },
      { name: 'basePrice', label: 'Prix par nuit (DT)', type: 'number', min: 0, step: '0.01', required: true },
      { name: 'description', label: 'Description', type: 'textarea', full: true },
    ],
  },
  room: {
    path: '/api/rooms',
    add: 'Nouvelle chambre', addBtn: 'Ajouter la chambre', edit: 'Modifier la chambre',
    created: 'Chambre ajoutée', updated: 'Chambre modifiée', deleted: 'Chambre supprimée',
    name: (r) => `la chambre ${r.number} (${r.hotel?.name ?? ''})`,
    fields: () => [
      { name: 'hotel', label: 'Hôtel', type: 'select', rel: true, required: true, full: true, placeholder: 'Choisir un hôtel', options: S.hotels.map((h) => ({ value: h.id, label: `${h.name}, ${h.city}` })) },
      { name: 'number', label: 'Numéro', required: true, placeholder: '101' },
      { name: 'floor', label: 'Étage', type: 'number', min: 0, required: true, default: 1 },
      { name: 'roomType', label: 'Type de chambre', type: 'select', rel: true, required: true, placeholder: 'Choisir un type', options: S.roomTypes.map((t) => ({ value: t.id, label: `${t.name} (${t.capacity} pers.)` })) },
      { name: 'status', label: 'État', type: 'select', default: 'ACTIVE', options: Object.entries(ROOM_STATUS).map(([value, label]) => ({ value, label })) },
    ],
  },
  guest: {
    path: '/api/guests',
    add: 'Nouveau client', addBtn: 'Ajouter le client', edit: 'Modifier le client',
    created: 'Client ajouté', updated: 'Client modifié', deleted: 'Client supprimé',
    name: (g) => fullName(g),
    fields: () => [
      { name: 'firstName', label: 'Prénom', required: true },
      { name: 'lastName', label: 'Nom', required: true },
      { name: 'email', label: 'Email', type: 'email', required: true, full: true },
      { name: 'phone', label: 'Téléphone', type: 'tel', full: true, placeholder: '+216 20 111 222', hint: '8 à 15 chiffres, avec + au début si besoin.' },
    ],
  },
  extra: {
    path: '/api/extras',
    add: 'Nouveau service', addBtn: 'Ajouter le service', edit: 'Modifier le service',
    created: 'Service ajouté', updated: 'Service modifié', deleted: 'Service supprimé',
    name: (x) => x.name,
    fields: () => [
      { name: 'name', label: 'Nom du service', required: true, full: true, placeholder: 'Petit-déjeuner, Spa…' },
      { name: 'price', label: 'Prix (DT)', type: 'number', min: 0, step: '0.01', required: true },
    ],
  },
};

function openEntityForm(key, item = null, after = null) {
  const ent = ENTITIES[key];
  const fields = ent.fields();
  const value = (f) => (item ? (f.rel ? item[f.name]?.id : item[f.name]) : undefined);
  openModal({
    title: item ? ent.edit : ent.add,
    body: fields.map((f) => fieldHtml(f, value(f))).join(''),
    submitLabel: item ? 'Enregistrer les modifications' : ent.addBtn,
    submitClass: 'btn-blue',
    onSubmit: async (form) => {
      const payload = readFields(form, fields);
      const saved = item
        ? await api('PUT', `${ent.path}/${item.id}`, payload)
        : await api('POST', ent.path, payload);
      toast(item ? ent.updated : ent.created, ent.name(saved));
      if (after) await after(saved); else await render();
    },
  });
}

function confirmDelete(key, item) {
  const ent = ENTITIES[key];
  openModal({
    title: 'Supprimer définitivement ?',
    subtitle: `Vous allez supprimer <b>${esc(ent.name(item))}</b>. Cette action ne peut pas être annulée.`,
    submitLabel: 'Supprimer',
    submitClass: 'btn-delete',
    cancelLabel: 'Garder',
    onSubmit: async () => {
      await api('DELETE', `${ent.path}/${item.id}`);
      toast(ent.deleted, ent.name(item));
      await render();
    },
  });
}

/* ---------- Gabarits ---------- */
const pageHead = (title, subtitle, actions = '') => `
  <header class="page-head">
    <div><h1>${esc(title)}</h1>${subtitle ? `<p>${subtitle}</p>` : ''}</div>
    ${actions ? `<div class="head-actions">${actions}</div>` : ''}
  </header>`;

const hero = (photo, alt, title, subtitle, actions = '') => `
  <header class="hero">
    ${img(photo, alt)}
    <div class="hero-content">
      <div><h1>${esc(title)}</h1>${subtitle ? `<p>${subtitle}</p>` : ''}</div>
      ${actions ? `<div class="head-actions">${actions}</div>` : ''}
    </div>
  </header>`;

const emptyState = (title, text, action = '') => `
  <div class="empty"><div class="empty-door" aria-hidden="true"></div><h3>${esc(title)}</h3><p>${text}</p>${action}</div>`;

const pill = (status, labels = STATUS) => `<span class="pill ${esc(status)}">${esc(labels[status] || status)}</span>`;
const stars = (n) => `<span class="stars" aria-label="${n} étoiles">${'★'.repeat(n)}<span style="color:#D5DCE5">${'★'.repeat(Math.max(0, 5 - n))}</span></span>`;

function miniDoors(rooms) {
  if (!rooms.length) return '<p class="panel-note">Aucune chambre.</p>';
  return `<div class="mini-doors">${rooms
    .slice().sort((a, b) => String(a.number).localeCompare(String(b.number), 'fr', { numeric: true }))
    .map((r) => {
      const cls = r.status === 'MAINTENANCE' ? 'maintenance' : occupiedToday(r.id) ? 'taken' : '';
      const state = r.status === 'MAINTENANCE' ? 'en maintenance' : occupiedToday(r.id) ? 'occupée' : 'libre';
      return `<span class="mini-door ${cls}" title="Chambre ${esc(r.number)} : ${state}">${esc(r.number)}</span>`;
    }).join('')}</div>`;
}

/* =========================================================
   Écran 1 : tableau de bord
   ========================================================= */
async function viewDashboard(view) {
  const [revenue, top] = await Promise.all([
    api('GET', '/api/payments/stats/revenue-by-hotel'),
    api('GET', '/api/guests/top?limit=5'),
  ]);
  const t = today();
  const active = S.reservations.filter((r) => ['PENDING', 'CONFIRMED', 'CHECKED_IN'].includes(r.status));
  const pending = S.reservations.filter((r) => r.status === 'PENDING').length;
  const maintenance = S.rooms.filter((r) => r.status === 'MAINTENANCE').length;
  const cashed = S.payments.reduce((s, p) => s + Number(p.amount), 0);
  const upcoming = S.reservations
    .filter((r) => r.status !== 'CANCELLED' && r.checkIn >= t)
    .sort((a, b) => a.checkIn.localeCompare(b.checkIn))
    .slice(0, 6);
  const maxRev = Math.max(1, ...revenue.map((r) => Number(r.revenue)));
  const dateLong = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  view.innerHTML = `
    ${hero(PHOTOS.medina(1800), 'Ruelle blanche et bleue de Sidi Bou Saïd',
      'Tableau de bord', `${dateLong.charAt(0).toUpperCase()}${dateLong.slice(1)}. ${plural(upcoming.filter((r) => r.checkIn === t).length, 'arrivée', 'arrivées')} aujourd’hui.`,
      `<a class="btn btn-primary" href="#/reserver">${ICON.plus} Nouvelle réservation</a>`)}

    <section class="stats" aria-label="Chiffres clés">
      <div class="panel stat"><p class="stat-label">Réservations en cours</p><p class="stat-value">${active.length}</p><p class="stat-foot">${plural(pending, 'en attente de paiement', 'en attente de paiement')}</p></div>
      <div class="panel stat"><p class="stat-label">Chambres en service</p><p class="stat-value">${S.rooms.length - maintenance}<small>/ ${S.rooms.length}</small></p><p class="stat-foot">${plural(maintenance, 'chambre en maintenance', 'chambres en maintenance')}</p></div>
      <div class="panel stat"><p class="stat-label">Encaissé</p><p class="stat-value">${nf.format(cashed)}<small>DT</small></p><p class="stat-foot">${plural(S.payments.length, 'paiement', 'paiements')}</p></div>
      <div class="panel stat"><p class="stat-label">Clients</p><p class="stat-value">${S.guests.length}</p><p class="stat-foot">${plural(S.hotels.length, 'hôtel', 'hôtels')} dans la chaîne</p></div>
    </section>

    <div class="dash-grid">
      <div class="dash-col">
        <section class="panel">
          <div class="panel-head"><h2>Les chambres aujourd’hui</h2></div>
          <div class="panel-body" style="display:flex;flex-direction:column;gap:18px">
            ${S.hotels.length ? S.hotels.map((h) => `
              <div class="with-thumb" style="align-items:flex-start">
                <span class="thumb thumb-round">${img(hotelPhoto(h, 160), '')}</span>
                <div><p style="font-weight:600;margin-bottom:8px">${esc(h.name)} <span class="cell-sub">${esc(h.city)}</span></p>
                ${miniDoors(roomsOf(h.id))}</div>
              </div>`).join('') : '<p class="panel-note">Aucun hôtel pour l’instant.</p>'}
            <p class="panel-note" style="display:flex;gap:16px;flex-wrap:wrap">
              <span><span class="mini-door" style="display:inline-block;width:12px;height:16px;vertical-align:-3px;padding:0"></span> Libre</span>
              <span><span class="mini-door taken" style="display:inline-block;width:12px;height:16px;vertical-align:-3px;padding:0"></span> Occupée</span>
              <span><span class="mini-door maintenance" style="display:inline-block;width:12px;height:16px;vertical-align:-3px;padding:0"></span> En maintenance</span>
            </p>
          </div>
        </section>

        <section class="panel">
          <div class="panel-head"><h2>Prochaines arrivées</h2><a href="#/reservations" class="btn btn-ghost btn-sm">Toutes les réservations</a></div>
          <div class="panel-body">
            ${upcoming.length ? `<ul class="arrivals">${upcoming.map((r) => `
              <li>
                <span class="date-chip"><b>${parseDay(r.checkIn).getDate()}</b><span>${fmtDate(r.checkIn, { month: 'short' })}</span></span>
                <span><span class="arrival-who">${esc(fullName(r.guest))}</span><br>
                  <span class="arrival-where">${esc(r.room?.hotel?.name)}, chambre ${esc(r.room?.number)}, ${plural(nightsBetween(r.checkIn, r.checkOut), 'nuit', 'nuits')}</span></span>
                ${pill(r.status)}
              </li>`).join('')}</ul>`
              : emptyState('Aucune arrivée prévue', 'Les prochaines réservations apparaîtront ici.', '<a class="btn btn-primary" href="#/reserver">Réserver une chambre</a>')}
          </div>
        </section>
      </div>

      <div class="dash-col">
        <section class="panel">
          <div class="panel-head"><h2>Chiffre d’affaires par hôtel</h2></div>
          <div class="panel-body">
            ${revenue.length ? `<div class="bars">${revenue.map((r) => `
              <div class="bar-row">
                <span class="bar-name">${esc(r.hotelName)}</span>
                <span class="bar-amount">${money(r.revenue)}</span>
                <span class="bar-track"><span class="bar-fill" style="display:block;width:${(Number(r.revenue) / maxRev) * 100}%"></span></span>
              </div>`).join('')}</div>`
              : '<p class="panel-note">Aucun paiement encaissé pour l’instant.</p>'}
          </div>
        </section>

        <section class="panel">
          <div class="panel-head"><h2>Clients les plus fidèles</h2></div>
          <div class="panel-body">
            ${top.length ? `<ul class="people">${top.map((g) => `
              <li><span class="avatar">${esc(initials(g))}</span>
                <span class="cell-main">${esc(g.firstName)} ${esc(g.lastName)}</span>
                <span class="count">${plural(Number(g.reservationCount), 'réservation', 'réservations')}</span></li>`).join('')}</ul>`
              : '<p class="panel-note">Le classement apparaîtra après les premières réservations.</p>'}
          </div>
        </section>
      </div>
    </div>`;
}

/* =========================================================
   Écran 2 : réserver une chambre
   ========================================================= */
const search = { hotelId: null, checkIn: null, checkOut: null, persons: 1, results: null };

async function viewReserver(view) {
  if (!search.checkIn) { search.checkIn = addDays(today(), 1); search.checkOut = addDays(today(), 3); }
  if (!search.hotelId && S.hotels[0]) search.hotelId = S.hotels[0].id;

  if (!S.hotels.length) {
    view.innerHTML = pageHead('Réserver une chambre', '') + `<div class="panel">${emptyState('Aucun hôtel', 'Ajoutez d’abord un hôtel et ses chambres.', '<a class="btn btn-blue" href="#/hotels">Gérer les hôtels</a>')}</div>`;
    return;
  }

  view.innerHTML = `
    ${hero(PHOTOS.door(1800), 'Porte bleue traditionnelle tunisienne', 'Réserver une chambre', 'Choisissez l’hôtel et les dates : seules les chambres libres sur toute la période s’affichent.')}
    <form class="panel search-bar" id="search-form">
      <div class="field"><label for="s-hotel">Hôtel</label>
        <select class="input" id="s-hotel" name="hotelId">${S.hotels.map((h) => `<option value="${h.id}" ${h.id === search.hotelId ? 'selected' : ''}>${esc(h.name)}, ${esc(h.city)}</option>`).join('')}</select></div>
      <div class="field"><label for="s-in">Arrivée</label><input class="input" type="date" id="s-in" name="checkIn" min="${today()}" value="${search.checkIn}" required></div>
      <div class="field"><label for="s-out">Départ</label><input class="input" type="date" id="s-out" name="checkOut" min="${addDays(today(), 1)}" value="${search.checkOut}" required></div>
      <div class="field"><label for="s-p">Personnes</label><input class="input" type="number" id="s-p" name="persons" min="1" max="10" value="${search.persons}"></div>
      <button class="btn btn-blue" type="submit">Voir les chambres libres</button>
    </form>
    <div id="results"></div>`;

  const form = $('#search-form', view);
  form.onsubmit = async (e) => {
    e.preventDefault();
    search.hotelId = Number(form.hotelId.value);
    search.checkIn = form.checkIn.value;
    search.checkOut = form.checkOut.value;
    search.persons = Math.max(1, Number(form.persons.value) || 1);
    await runSearch();
  };
  form.checkIn.onchange = () => {
    if (form.checkOut.value <= form.checkIn.value) form.checkOut.value = addDays(form.checkIn.value, 1);
    form.checkOut.min = addDays(form.checkIn.value, 1);
  };
  await runSearch();
}

async function runSearch() {
  const box = $('#results');
  if (!box) return;
  if (!search.checkIn || !search.checkOut || search.checkOut <= search.checkIn) {
    box.innerHTML = `<div class="panel">${emptyState('Dates à corriger', 'La date de départ doit être après la date d’arrivée.')}</div>`;
    return;
  }
  box.innerHTML = '<div class="doors"><div class="skeleton" style="height:340px"></div><div class="skeleton" style="height:340px"></div><div class="skeleton" style="height:340px"></div></div>';
  try {
    const q = new URLSearchParams({ hotelId: search.hotelId, checkIn: search.checkIn, checkOut: search.checkOut });
    const rooms = (await api('GET', `/api/rooms/available?${q}`))
      .filter((r) => (r.roomType?.capacity ?? 1) >= search.persons)
      .sort((a, b) => Number(a.roomType?.basePrice) - Number(b.roomType?.basePrice));
    const n = nightsBetween(search.checkIn, search.checkOut);
    const hotel = S.hotels.find((h) => h.id === search.hotelId);
    if (!rooms.length) {
      box.innerHTML = `<div class="panel">${emptyState('Aucune chambre libre', `Rien de disponible à ${esc(hotel?.name)} pour ${plural(search.persons, 'personne', 'personnes')} du ${fmtDate(search.checkIn)} au ${fmtDate(search.checkOut)}. Essayez d’autres dates ou un autre hôtel.`)}</div>`;
      return;
    }
    box.innerHTML = `
      <p class="panel-note" style="margin-bottom:16px">${plural(rooms.length, 'chambre libre', 'chambres libres')} à <b>${esc(hotel?.name)}</b>, du ${fmtDate(search.checkIn)} au ${fmtDate(search.checkOut)} (${plural(n, 'nuit', 'nuits')}).</p>
      <div class="doors">${rooms.map((r) => `
        <article class="door">
          <div class="door-arch photo">${img(roomPhoto(r.roomType, 600), `Chambre ${r.roomType?.name ?? ''}`)}<span class="door-plate">${esc(r.number)}</span></div>
          <div class="door-body">
            <h3 class="door-type">${esc(r.roomType?.name)}</h3>
            <p class="door-meta">${plural(r.roomType?.capacity ?? 1, 'personne', 'personnes')}, étage ${esc(r.floor)}</p>
            ${r.roomType?.description ? `<p class="door-meta">${esc(r.roomType.description)}</p>` : ''}
            <div class="door-price"><b>${money(Number(r.roomType?.basePrice) * n)}</b><span>${money(r.roomType?.basePrice)} / nuit</span></div>
            <button class="btn btn-primary" data-book="${r.id}">Réserver la ${esc(r.number)}</button>
          </div>
        </article>`).join('')}</div>`;
    $$('[data-book]', box).forEach((b) => {
      b.onclick = () => openBooking(rooms.find((r) => r.id === Number(b.dataset.book)));
    });
  } catch (err) {
    box.innerHTML = `<div class="panel">${emptyState(errorTitle(err), esc(err.message))}</div>`;
  }
}

function openBooking(room, guestId = null) {
  const n = nightsBetween(search.checkIn, search.checkOut);
  const base = Number(room.roomType?.basePrice) * n;
  const guestOptions = S.guests
    .slice().sort((a, b) => a.lastName.localeCompare(b.lastName, 'fr'))
    .map((g) => `<option value="${g.id}" ${g.id === guestId ? 'selected' : ''}>${esc(fullName(g))}, ${esc(g.email)}</option>`).join('');

  openModal({
    title: `Chambre ${room.number}, ${room.roomType?.name}`,
    subtitle: `${esc(room.hotel?.name)}, du ${fmtDate(search.checkIn)} au ${fmtDate(search.checkOut)}`,
    photo: roomPhoto(room.roomType, 1100),
    submitLabel: 'Confirmer la réservation',
    body: `
      <div class="field full">
        <label for="b-guest">Client</label>
        <div style="display:flex;gap:8px">
          <select class="input" id="b-guest" name="guest" required style="flex:1">
            <option value="">${S.guests.length ? 'Choisir un client' : 'Aucun client enregistré'}</option>${guestOptions}
          </select>
          <button type="button" class="btn btn-ghost" id="b-new-guest">${ICON.plus} Nouveau</button>
        </div>
      </div>
      <div class="field full">
        <label>Services en plus</label>
        ${S.extras.length ? `<div class="checks">${S.extras.map((x) => `
          <label class="check"><input type="checkbox" name="extra" value="${x.id}" data-price="${Number(x.price)}"><span class="thumb thumb-sm">${img(extraPhoto(x, 120), '')}</span> ${esc(x.name)} <span class="price">${money(x.price)}</span></label>`).join('')}</div>`
          : '<p class="panel-note">Aucun service proposé.</p>'}
      </div>
      <div class="recap">
        <div class="recap-row"><span>${plural(n, 'nuit', 'nuits')} × ${money(room.roomType?.basePrice)}</span><span>${money(base)}</span></div>
        <div class="recap-row"><span>Services</span><span id="b-extras">${money(0)}</span></div>
        <div class="recap-total"><span>Total estimé</span><b id="b-total">${money(base)}</b></div>
        <p class="panel-note">Le total définitif est calculé par le serveur. La réservation reste en attente jusqu’au paiement complet.</p>
      </div>`,
    onOpen: (form) => {
      const update = () => {
        const extras = $$('input[name=extra]:checked', form).reduce((s, c) => s + Number(c.dataset.price), 0);
        $('#b-extras', form).textContent = money(extras);
        $('#b-total', form).textContent = money(base + extras);
      };
      $$('input[name=extra]', form).forEach((c) => { c.onchange = update; });
      $('#b-new-guest', form).onclick = () => openEntityForm('guest', null, async (g) => {
        S.guests.push(g);
        openBooking(room, g.id);
      });
    },
    onSubmit: async (form) => {
      const body = {
        checkIn: search.checkIn,
        checkOut: search.checkOut,
        guest: { id: Number(form.guest.value) },
        room: { id: room.id },
        extras: $$('input[name=extra]:checked', form).map((c) => ({ id: Number(c.value) })),
      };
      const created = await api('POST', '/api/reservations', body);
      toast('Réservation créée', `Chambre ${room.number} pour ${fullName(created.guest)}, total ${money(created.totalPrice)}.`);
      resFilter = 'ALL';
      location.hash = '#/reservations';
    },
  });
}

/* =========================================================
   Écran 3 : réservations
   ========================================================= */
let resFilter = 'ALL';
let resQuery = '';

function viewReservations(view) {
  const counts = { ALL: S.reservations.length };
  Object.keys(STATUS).forEach((k) => { counts[k] = S.reservations.filter((r) => r.status === k).length; });

  view.innerHTML = `
    ${pageHead('Réservations', `${plural(S.reservations.length, 'réservation', 'réservations')} au total`,
      `<a class="btn btn-primary" href="#/reserver">${ICON.plus} Nouvelle réservation</a>`)}
    <div class="toolbar">
      <div class="chips" role="group" aria-label="Filtrer par statut">
        ${[['ALL', 'Toutes'], ...Object.entries(STATUS)].map(([k, label]) => `
          <button class="chip" data-filter="${k}" aria-pressed="${resFilter === k}">${label}<span class="n">${counts[k]}</span></button>`).join('')}
      </div>
      <input class="input search-input" type="search" id="res-q" placeholder="Rechercher un client ou une chambre" value="${esc(resQuery)}" aria-label="Rechercher">
    </div>
    <section class="panel" id="res-table"></section>`;

  $$('[data-filter]', view).forEach((b) => { b.onclick = () => { resFilter = b.dataset.filter; viewReservations(view); }; });
  const q = $('#res-q', view);
  q.oninput = () => { resQuery = q.value; drawReservationTable(); };
  drawReservationTable();
}

function drawReservationTable() {
  const box = $('#res-table');
  const q = resQuery.trim().toLowerCase();
  const rows = S.reservations
    .filter((r) => resFilter === 'ALL' || r.status === resFilter)
    .filter((r) => !q || [fullName(r.guest), r.room?.number, r.room?.hotel?.name, r.guest?.email].join(' ').toLowerCase().includes(q))
    .sort((a, b) => b.checkIn.localeCompare(a.checkIn));

  if (!rows.length) {
    box.innerHTML = emptyState(S.reservations.length ? 'Aucun résultat' : 'Aucune réservation',
      S.reservations.length ? 'Changez le filtre ou la recherche.' : 'Les réservations créées apparaîtront ici.',
      S.reservations.length ? '' : '<a class="btn btn-primary" href="#/reserver">Réserver une chambre</a>');
    return;
  }

  box.innerHTML = `<div class="table-wrap"><table class="data">
    <thead><tr><th>N°</th><th>Client</th><th>Chambre</th><th>Séjour</th><th class="num">Total</th><th>Payé</th><th>Statut</th><th class="actions"><span class="visually-hidden">Actions</span></th></tr></thead>
    <tbody>${rows.map((r) => {
      const paid = paidFor(r.id);
      const total = Number(r.totalPrice || 0);
      const pct = total ? Math.min(100, (paid / total) * 100) : 0;
      const open = ['PENDING', 'CONFIRMED'].includes(r.status);
      return `<tr>
        <td class="cell-sub">#${r.id}</td>
        <td><div class="cell-main">${esc(fullName(r.guest))}</div><div class="cell-sub">${esc(r.guest?.email)}</div></td>
        <td><div class="with-thumb"><span class="thumb">${img(roomPhoto(r.room?.roomType, 120), '')}</span><div><div class="cell-main nowrap">Chambre ${esc(r.room?.number)}</div><div class="cell-sub">${esc(r.room?.hotel?.name)}, ${esc(r.room?.roomType?.name)}</div></div></div></td>
        <td><div class="nowrap">${fmtDate(r.checkIn, { day: 'numeric', month: 'short' })} au ${fmtDate(r.checkOut, { day: 'numeric', month: 'short' })}</div><div class="cell-sub">${parseDay(r.checkIn).getFullYear()}, ${plural(nightsBetween(r.checkIn, r.checkOut), 'nuit', 'nuits')}${r.extras?.length ? `, ${r.extras.map((x) => esc(x.name)).join(', ')}` : ''}</div></td>
        <td class="num cell-main">${money(total)}</td>
        <td class="paid"><div class="cell-sub">${money(paid)}</div><div class="paid-track"><div class="paid-fill" style="width:${pct}%"></div></div></td>
        <td>${pill(r.status)}</td>
        <td class="actions">
          ${open && paid < total ? `<button class="btn btn-blue btn-sm" data-pay="${r.id}">Encaisser</button>` : ''}
          ${r.status === 'CONFIRMED' ? `<button class="btn btn-ghost btn-sm" data-status="${r.id}" data-to="CHECKED_IN">Arrivée</button>` : ''}
          ${r.status === 'CHECKED_IN' ? `<button class="btn btn-ghost btn-sm" data-status="${r.id}" data-to="CHECKED_OUT">Départ</button>` : ''}
          <button class="icon-btn" data-payments="${r.id}" title="Voir les paiements" aria-label="Voir les paiements de la réservation ${r.id}">${ICON.list}</button>
          ${open ? `<button class="icon-btn danger" data-cancel="${r.id}" title="Annuler la réservation" aria-label="Annuler la réservation ${r.id}">${ICON.ban}</button>` : ''}
        </td>
      </tr>`;
    }).join('')}</tbody></table></div>`;

  const find = (id) => S.reservations.find((r) => r.id === Number(id));
  $$('[data-pay]', box).forEach((b) => { b.onclick = () => openPayment(find(b.dataset.pay)); });
  $$('[data-payments]', box).forEach((b) => { b.onclick = () => openPaymentList(find(b.dataset.payments)); });
  $$('[data-cancel]', box).forEach((b) => { b.onclick = () => confirmCancel(find(b.dataset.cancel)); });
  $$('[data-status]', box).forEach((b) => { b.onclick = () => changeStatus(find(b.dataset.status), b.dataset.to, b); });
}

function openPayment(r) {
  const total = Number(r.totalPrice);
  const paid = paidFor(r.id);
  const remaining = Math.round((total - paid) * 100) / 100;
  openModal({
    title: 'Encaisser un paiement',
    subtitle: `Réservation #${r.id}, ${esc(fullName(r.guest))}, chambre ${esc(r.room?.number)}`,
    submitLabel: 'Encaisser',
    submitClass: 'btn-blue',
    body: `
      <div class="recap">
        <div class="recap-row"><span>Total du séjour</span><span>${money(total)}</span></div>
        <div class="recap-row"><span>Déjà payé</span><span>${money(paid)}</span></div>
        <div class="recap-total"><span>Reste à payer</span><b>${money(remaining)}</b></div>
      </div>
      ${fieldHtml({ name: 'amount', label: 'Montant (DT)', type: 'number', min: 0.01, max: remaining, step: '0.01', required: true }, remaining)}
      ${fieldHtml({ name: 'method', label: 'Moyen de paiement', type: 'select', required: true, options: Object.entries(METHODS).map(([value, label]) => ({ value, label })) }, 'CARD')}`,
    onSubmit: async (form) => {
      const amount = Number(form.amount.value);
      await api('POST', '/api/payments', { amount, method: form.method.value, reservation: { id: r.id } });
      const left = Math.round((remaining - amount) * 100) / 100;
      if (left <= 0) toast('Réservation confirmée', `Le séjour de ${fullName(r.guest)} est entièrement payé.`);
      else toast('Paiement encaissé', `${money(amount)} reçus. Reste à payer : ${money(left)}.`);
      await render();
    },
  });
}

async function openPaymentList(r) {
  const list = await api('GET', `/api/payments/reservation/${r.id}`).catch((e) => { toastError(e); return null; });
  if (!list) return;
  openModal({
    title: `Paiements de la réservation #${r.id}`,
    subtitle: `${esc(fullName(r.guest))}, total ${money(r.totalPrice)}`,
    body: list.length
      ? `<ul class="pay-list">${list.map((p) => `<li><span>${p.paymentDate ? new Date(p.paymentDate).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }) : ''}<br><span class="cell-sub">${esc(METHODS[p.method] || p.method)}</span></span><b>${money(p.amount)}</b></li>`).join('')}</ul>`
      : '<p class="panel-note full">Aucun paiement pour cette réservation.</p>',
  });
}

function confirmCancel(r) {
  openModal({
    title: 'Annuler cette réservation ?',
    subtitle: `${esc(fullName(r.guest))}, chambre ${esc(r.room?.number)}, du ${fmtDate(r.checkIn)} au ${fmtDate(r.checkOut)}. La chambre redeviendra libre sur ces dates.`,
    submitLabel: 'Annuler la réservation',
    submitClass: 'btn-delete',
    cancelLabel: 'Garder',
    onSubmit: async () => {
      await api('PATCH', `/api/reservations/${r.id}/cancel`);
      toast('Réservation annulée', `Réservation #${r.id}`);
      await render();
    },
  });
}

async function changeStatus(r, status, btn) {
  btn.disabled = true;
  try {
    await api('PUT', `/api/reservations/${r.id}`, {
      checkIn: r.checkIn,
      checkOut: r.checkOut,
      guest: { id: r.guest.id },
      room: { id: r.room.id },
      extras: (r.extras || []).map((x) => ({ id: x.id })),
      status,
    });
    toast(status === 'CHECKED_IN' ? 'Arrivée enregistrée' : 'Départ enregistré', `${fullName(r.guest)}, chambre ${r.room?.number}`);
    await render();
  } catch (err) {
    toastError(err);
    btn.disabled = false;
  }
}

/* =========================================================
   Écran 4 : hôtels, chambres et types
   ========================================================= */
let hotelTab = 'hotels';

function viewHotels(view) {
  const addLabel = { hotels: 'Ajouter un hôtel', rooms: 'Ajouter une chambre', types: 'Ajouter un type' }[hotelTab];
  const addKey = { hotels: 'hotel', rooms: 'room', types: 'roomType' }[hotelTab];
  view.innerHTML = `
    ${pageHead('Hôtels et chambres', `${plural(S.hotels.length, 'hôtel', 'hôtels')}, ${plural(S.rooms.length, 'chambre', 'chambres')}, ${plural(S.roomTypes.length, 'type de chambre', 'types de chambre')}`,
      `<button class="btn btn-blue" id="add-btn">${ICON.plus} ${addLabel}</button>`)}
    <div class="tabs" role="tablist">
      ${[['hotels', 'Hôtels'], ['rooms', 'Chambres'], ['types', 'Types de chambre']].map(([k, label]) => `
        <button class="tab" role="tab" data-tab="${k}" aria-selected="${hotelTab === k}">${label}</button>`).join('')}
    </div>
    <div id="tab-body"></div>`;

  $$('[data-tab]', view).forEach((b) => { b.onclick = () => { hotelTab = b.dataset.tab; viewHotels(view); }; });
  $('#add-btn', view).onclick = () => {
    if (addKey === 'room' && (!S.hotels.length || !S.roomTypes.length)) {
      toast('Il manque des données', 'Créez d’abord au moins un hôtel et un type de chambre.', 'error');
      return;
    }
    openEntityForm(addKey);
  };
  const body = $('#tab-body', view);

  if (hotelTab === 'hotels') {
    body.innerHTML = S.hotels.length ? `<div class="hotel-grid">${S.hotels.map((h) => {
      const rooms = roomsOf(h.id);
      return `<article class="panel hotel-card">
        <div class="hotel-cover">${img(hotelPhoto(h), `Photo de ${h.name}`)}<span class="stars-badge">${stars(h.stars)}</span></div>
        <div class="hotel-content">
        <div class="hotel-top"><h3>${esc(h.name)}</h3></div>
        <p class="hotel-addr">${esc(h.address)}, ${esc(h.city)}</p>
        ${miniDoors(rooms)}
        <div class="hotel-foot"><span>${plural(rooms.length, 'chambre', 'chambres')}</span>
          <span><button class="icon-btn" data-edit="hotel:${h.id}" aria-label="Modifier ${esc(h.name)}" title="Modifier">${ICON.edit}</button>
          <button class="icon-btn danger" data-del="hotel:${h.id}" aria-label="Supprimer ${esc(h.name)}" title="Supprimer">${ICON.trash}</button></span>
        </div>
        </div>
      </article>`;
    }).join('')}</div>`
      : `<div class="panel">${emptyState('Aucun hôtel', 'Commencez par ajouter le premier hôtel de la chaîne.')}</div>`;
  }

  if (hotelTab === 'rooms') {
    const rooms = S.rooms.slice().sort((a, b) => (a.hotel?.name || '').localeCompare(b.hotel?.name || '') || String(a.number).localeCompare(String(b.number), 'fr', { numeric: true }));
    body.innerHTML = `<section class="panel">${rooms.length ? `<div class="table-wrap"><table class="data">
      <thead><tr><th>Chambre</th><th>Type</th><th>Étage</th><th class="num">Prix / nuit</th><th>État</th><th class="actions"></th></tr></thead>
      <tbody>${rooms.map((r) => `<tr>
        <td><div class="with-thumb"><span class="thumb">${img(roomPhoto(r.roomType, 120), '')}</span><div><div class="cell-main">Chambre ${esc(r.number)}</div><div class="cell-sub">${esc(r.hotel?.name)}</div></div></div></td>
        <td>${esc(r.roomType?.name)} <span class="cell-sub">(${plural(r.roomType?.capacity ?? 1, 'pers.', 'pers.')})</span></td>
        <td>${esc(r.floor)}</td>
        <td class="num">${money(r.roomType?.basePrice)}</td>
        <td>${pill(r.status, ROOM_STATUS)}</td>
        <td class="actions">
          <button class="icon-btn" data-edit="room:${r.id}" aria-label="Modifier la chambre ${esc(r.number)}" title="Modifier">${ICON.edit}</button>
          <button class="icon-btn danger" data-del="room:${r.id}" aria-label="Supprimer la chambre ${esc(r.number)}" title="Supprimer">${ICON.trash}</button>
        </td></tr>`).join('')}</tbody></table></div>`
      : emptyState('Aucune chambre', 'Ajoutez des chambres à vos hôtels.')}</section>`;
  }

  if (hotelTab === 'types') {
    body.innerHTML = `<section class="panel">${S.roomTypes.length ? `<div class="table-wrap"><table class="data">
      <thead><tr><th>Type</th><th>Capacité</th><th class="num">Prix / nuit</th><th>Chambres</th><th class="actions"></th></tr></thead>
      <tbody>${S.roomTypes.map((t) => `<tr>
        <td><div class="with-thumb"><span class="thumb thumb-lg">${img(roomPhoto(t, 200), '')}</span><div><div class="cell-main">${esc(t.name)}</div><div class="cell-sub">${esc(t.description || '')}</div></div></div></td>
        <td>${plural(t.capacity, 'personne', 'personnes')}</td>
        <td class="num">${money(t.basePrice)}</td>
        <td>${S.rooms.filter((r) => r.roomType?.id === t.id).length}</td>
        <td class="actions">
          <button class="icon-btn" data-edit="roomType:${t.id}" aria-label="Modifier ${esc(t.name)}" title="Modifier">${ICON.edit}</button>
          <button class="icon-btn danger" data-del="roomType:${t.id}" aria-label="Supprimer ${esc(t.name)}" title="Supprimer">${ICON.trash}</button>
        </td></tr>`).join('')}</tbody></table></div>`
      : emptyState('Aucun type de chambre', 'Créez les types (Simple, Double, Suite) avec leur prix par nuit.')}</section>`;
  }
  bindRowActions(body);
}

const COLLECTION = { hotel: 'hotels', room: 'rooms', roomType: 'roomTypes', guest: 'guests', extra: 'extras' };
function bindRowActions(root) {
  const get = (v) => { const [key, id] = v.split(':'); return [key, S[COLLECTION[key]].find((x) => x.id === Number(id))]; };
  $$('[data-edit]', root).forEach((b) => { b.onclick = () => { const [k, item] = get(b.dataset.edit); openEntityForm(k, item); }; });
  $$('[data-del]', root).forEach((b) => { b.onclick = () => { const [k, item] = get(b.dataset.del); confirmDelete(k, item); }; });
}

/* =========================================================
   Écran 5 : clients
   ========================================================= */
let guestQuery = '';

function viewClients(view) {
  view.innerHTML = `
    ${pageHead('Clients', plural(S.guests.length, 'client enregistré', 'clients enregistrés'),
      `<button class="btn btn-blue" id="add-guest">${ICON.plus} Ajouter un client</button>`)}
    <div class="toolbar"><span></span>
      <input class="input search-input" type="search" id="g-q" placeholder="Rechercher par nom ou email" value="${esc(guestQuery)}" aria-label="Rechercher un client">
    </div>
    <section class="panel" id="g-table"></section>`;
  $('#add-guest', view).onclick = () => openEntityForm('guest');
  const q = $('#g-q', view);
  q.oninput = () => { guestQuery = q.value; drawGuests(); };
  drawGuests();
}

function drawGuests() {
  const box = $('#g-table');
  const q = guestQuery.trim().toLowerCase();
  const rows = S.guests
    .filter((g) => !q || `${fullName(g)} ${g.email}`.toLowerCase().includes(q))
    .sort((a, b) => a.lastName.localeCompare(b.lastName, 'fr'));
  if (!rows.length) {
    box.innerHTML = emptyState(S.guests.length ? 'Aucun résultat' : 'Aucun client', S.guests.length ? 'Essayez un autre nom.' : 'Ajoutez votre premier client.');
    return;
  }
  box.innerHTML = `<div class="table-wrap"><table class="data">
    <thead><tr><th>Client</th><th>Email</th><th>Téléphone</th><th>Réservations</th><th class="actions"></th></tr></thead>
    <tbody>${rows.map((g) => {
      const nb = S.reservations.filter((r) => r.guest?.id === g.id && r.status !== 'CANCELLED').length;
      return `<tr>
        <td><div style="display:flex;align-items:center;gap:12px"><span class="avatar">${esc(initials(g))}</span><span class="cell-main">${esc(fullName(g))}</span></div></td>
        <td>${esc(g.email)}</td>
        <td>${esc(g.phone || '')}</td>
        <td>${nb}</td>
        <td class="actions">
          <button class="icon-btn" data-edit="guest:${g.id}" aria-label="Modifier ${esc(fullName(g))}" title="Modifier">${ICON.edit}</button>
          <button class="icon-btn danger" data-del="guest:${g.id}" aria-label="Supprimer ${esc(fullName(g))}" title="Supprimer">${ICON.trash}</button>
        </td></tr>`;
    }).join('')}</tbody></table></div>`;
  bindRowActions(box);
}

/* =========================================================
   Écran 6 : services (extras)
   ========================================================= */
function viewServices(view) {
  view.innerHTML = `
    ${pageHead('Services', 'Les services que le client peut ajouter à son séjour, facturés une fois par réservation.',
      `<button class="btn btn-blue" id="add-extra">${ICON.plus} Ajouter un service</button>`)}
    <section class="panel">${S.extras.length ? `<div class="table-wrap"><table class="data">
      <thead><tr><th>Service</th><th class="num">Prix</th><th>Réservations</th><th class="actions"></th></tr></thead>
      <tbody>${S.extras.map((x) => `<tr>
        <td><div class="with-thumb"><span class="thumb thumb-lg">${img(extraPhoto(x, 200), '')}</span><span class="cell-main">${esc(x.name)}</span></div></td>
        <td class="num">${money(x.price)}</td>
        <td>${S.reservations.filter((r) => r.extras?.some((e) => e.id === x.id)).length}</td>
        <td class="actions">
          <button class="icon-btn" data-edit="extra:${x.id}" aria-label="Modifier ${esc(x.name)}" title="Modifier">${ICON.edit}</button>
          <button class="icon-btn danger" data-del="extra:${x.id}" aria-label="Supprimer ${esc(x.name)}" title="Supprimer">${ICON.trash}</button>
        </td></tr>`).join('')}</tbody></table></div>`
      : emptyState('Aucun service', 'Ajoutez par exemple le petit-déjeuner ou le transfert aéroport.')}</section>`;
  $('#add-extra', view).onclick = () => openEntityForm('extra');
  bindRowActions(view);
}

/* =========================================================
   Navigation
   ========================================================= */
const ROUTES = {
  dashboard: viewDashboard,
  reserver: viewReserver,
  reservations: viewReservations,
  hotels: viewHotels,
  clients: viewClients,
  services: viewServices,
};

function setApiStatus(ok) {
  $('#api-dot').className = `api-dot ${ok ? 'ok' : 'ko'}`;
  $('#api-text').textContent = ok ? 'API connectée' : 'API injoignable';
}

let firstLoad = true;
async function render() {
  const name = (location.hash.replace(/^#\/?/, '') || 'dashboard').split('?')[0];
  const route = ROUTES[name] ? name : 'dashboard';
  $$('.nav a').forEach((a) => a.classList.toggle('active', a.dataset.route === route));
  const view = $('#view');
  if (firstLoad) view.innerHTML = '<div class="stats"><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div><div class="skeleton"></div></div><div class="skeleton" style="height:320px"></div>';
  try {
    await loadAll();
    setApiStatus(true);
    await ROUTES[route](view);
    firstLoad = false;
  } catch (err) {
    setApiStatus(err.status !== 0);
    view.innerHTML = `<div class="panel" style="margin-top:40px">${emptyState(errorTitle(err),
      err.status === 0
        ? 'Lancez l’application Spring Boot (Run As &gt; Spring Boot App), vérifiez que MySQL est démarré dans XAMPP, puis réessayez.'
        : esc(err.message),
      '<button class="btn btn-blue" id="retry">Réessayer</button>')}</div>`;
    $('#retry').onclick = render;
  }
}

window.addEventListener('hashchange', () => { render(); $('#view').focus({ preventScroll: true }); });
render();
