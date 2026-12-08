// Petites fonctions partagées par tous les composants : dates, montants, photos
import { ExtraDto } from './extra.service';
import { GuestDto } from './guest.service';
import { HotelDto } from './hotel.service';
import { RoomTypeDto } from './room-type.service';

const nf = new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const money = (n: number | string | null | undefined) => `${nf.format(Number(n || 0))} DT`;

export const isoDate = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
export const today = () => isoDate(new Date());
export const addDays = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00`);
  d.setDate(d.getDate() + n);
  return isoDate(d);
};
export const parseDay = (iso: string) => new Date(`${iso}T00:00:00`);
export const fmtDate = (iso: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) =>
  parseDay(iso).toLocaleDateString('fr-FR', opts);
export const nightsBetween = (a: string, b: string) => Math.round((parseDay(b).getTime() - parseDay(a).getTime()) / 86400000);
export const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;
export const fullName = (g?: Partial<GuestDto> | null) => (g ? `${g.firstName} ${g.lastName}` : 'Client inconnu');
export const initials = (g?: { firstName?: string; lastName?: string } | null) =>
  `${(g?.firstName || '?')[0]}${(g?.lastName || '')[0] || ''}`.toUpperCase();

// ---------- Photos libres de droits (Unsplash / Pexels), chargées depuis Internet ----------
const unsplash = (id: string, w: number) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`;
export const PHOTOS = {
  medina: (w = 1200) => unsplash('1723579632461-3ba5840fa422', w),
  beach: (w = 1200) => unsplash('1757839939502-afa95e78dd60', w),
  door: (w = 1200) => unsplash('1689430719647-22b16c82bb4f', w),
  single: (w = 800) => unsplash('1702255489644-392758161f1f', w),
  double: (w = 800) => unsplash('1680210851458-b7dc5685e06e', w),
  suite: (w = 800) => unsplash('1663811397091-9a13493eff11', w),
  cosy: (w = 800) => unsplash('1527530462287-d0438a5819fe', w),
  breakfast: (w = 300) => unsplash('1570215171609-a54fb21cb7c1', w),
  transfer: (w = 300) => unsplash('1644748470264-8bac2c3db0e1', w),
  spa: (w = 300) => `https://images.pexels.com/photos/6724305/pexels-photo-6724305.jpeg?auto=compress&cs=tinysrgb&w=${w}`,
};

const pick = <T>(list: T[], id?: number) => list[Math.abs(Number(id) || 0) % list.length];

export function hotelPhoto(h?: Partial<HotelDto> | null, w = 900) {
  const city = (h?.city || '').toLowerCase();
  if (city.includes('tunis') || city.includes('sidi')) return PHOTOS.medina(w);
  if (/sousse|hammamet|djerba|monastir|mahdia|plage|beach/.test(city + (h?.name || '').toLowerCase())) return PHOTOS.beach(w);
  return pick([PHOTOS.medina, PHOTOS.beach, PHOTOS.door], h?.id)(w);
}

export function roomPhoto(type?: Partial<RoomTypeDto> | null, w = 800) {
  const n = (type?.name || '').toLowerCase();
  if (/single|simple|individ/.test(n)) return PHOTOS.single(w);
  if (/double|twin|famil/.test(n)) return PHOTOS.double(w);
  if (/suite|junior|vue|sea|deluxe/.test(n)) return PHOTOS.suite(w);
  return pick([PHOTOS.single, PHOTOS.double, PHOTOS.suite, PHOTOS.cosy], type?.id)(w);
}

export function extraPhoto(x?: Partial<ExtraDto> | null, w = 300): string | null {
  const n = (x?.name || '').toLowerCase();
  if (/breakfast|petit|déjeuner|dejeuner|brunch/.test(n)) return PHOTOS.breakfast(w);
  if (/airport|aéroport|aeroport|transfer|transfert|navette|taxi/.test(n)) return PHOTOS.transfer(w);
  if (/spa|massage|hammam|bien-être|wellness/.test(n)) return PHOTOS.spa(w);
  return null;
}

// Libellés en français
export const STATUS_LABELS: Record<string, string> = {
  PENDING: 'En attente',
  CONFIRMED: 'Confirmée',
  CHECKED_IN: 'En séjour',
  CHECKED_OUT: 'Terminée',
  CANCELLED: 'Annulée',
  ACTIVE: 'En service',
  MAINTENANCE: 'En maintenance',
};

export const METHOD_LABELS: Record<string, string> = {
  CARD: 'Carte bancaire',
  CASH: 'Espèces',
  TRANSFER: 'Virement',
};
