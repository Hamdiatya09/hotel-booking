import { Injectable, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

// Une erreur de l'API, prête à afficher en français
export interface UiError {
  status: number;
  title: string;
  message: string;
  details: string[];
}

const ENTITY: Record<string, string> = {
  Hotel: 'Hôtel', Room: 'Chambre', RoomType: 'Type de chambre', Guest: 'Client',
  Extra: 'Service', Reservation: 'Réservation', Payment: 'Paiement',
};

// Traduction des messages renvoyés en anglais par le back-end (GlobalExceptionHandler)
const MESSAGES: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^Room (\S+) is already booked for these dates$/, (m) => `La chambre ${m[1]} est déjà réservée sur ces dates.`],
  [/^Room (\S+) is under maintenance$/, (m) => `La chambre ${m[1]} est en maintenance.`],
  [/^Check-in date cannot be in the past$/, () => 'La date d’arrivée ne peut pas être dans le passé.'],
  [/^Check-out date must be after check-in date$/, () => 'La date de départ doit être après la date d’arrivée.'],
  [/^Payment exceeds the remaining balance \((.+)\)$/, (m) => `Le montant dépasse le reste à payer (${m[1]} DT).`],
  [/^Cannot pay a cancelled reservation$/, () => 'Une réservation annulée ne peut pas être payée.'],
  [/^Reservation is already cancelled$/, () => 'Cette réservation est déjà annulée.'],
  [/^A reservation already started cannot be cancelled$/, () => 'Un séjour déjà commencé ne peut pas être annulé.'],
  [/^A cancelled or finished reservation cannot be modified$/, () => 'Une réservation annulée ou terminée ne peut plus être modifiée.'],
  [/^(\w+) not found with id (\S+)$/, (m) => `${ENTITY[m[1]] || m[1]} n° ${m[2]} introuvable.`],
  [/^Validation failed$/, () => 'Certains champs ne sont pas valides.'],
  [/^Malformed request/, () => 'Requête invalide : vérifiez les dates, les nombres et les listes.'],
  [/^Data integrity violation/, () => 'Opération impossible : cette valeur existe déjà, ou l’élément est encore utilisé ailleurs.'],
];

const translate = (msg: string) => {
  for (const [re, fn] of MESSAGES) {
    const m = msg.match(re);
    if (m) return fn(m);
  }
  return msg;
};

const TITLES: Record<number, string> = {
  0: 'API injoignable',
  400: 'Demande refusée',
  404: 'Élément introuvable',
  409: 'Conflit',
};

export function toUiError(err: unknown): UiError {
  if (err instanceof HttpErrorResponse) {
    const body = err.error && typeof err.error === 'object' ? err.error : {};
    const unreachable = err.status === 0 || err.status === 502 || err.status === 504;
    return {
      status: unreachable ? 0 : err.status,
      title: TITLES[unreachable ? 0 : err.status] || 'Erreur',
      message: unreachable
        ? "L'API ne répond pas. Vérifiez que l'application Spring Boot est lancée (port 8081)."
        : translate(body.message || `Erreur ${err.status}`),
      details: Array.isArray(body.details) ? body.details : [],
    };
  }
  return { status: -1, title: 'Erreur', message: String(err), details: [] };
}




export interface Toast {
  id: number;
  title: string;
  text: string;
  error: boolean;
  details: string[];
}

// Petites notifications en bas à droite de l'écran
@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<Toast[]>([]);
  private nextId = 1;

  show(title: string, text = '', error = false, details: string[] = []) {
    const toast: Toast = { id: this.nextId++, title, text, error, details };
    this.toasts.update((list) => [...list, toast]);
    setTimeout(() => this.toasts.update((list) => list.filter((t) => t.id !== toast.id)), error ? 7000 : 4500);
  }

  error(e: UiError) {
    this.show(e.title, e.message, true, e.details);
  }
}
