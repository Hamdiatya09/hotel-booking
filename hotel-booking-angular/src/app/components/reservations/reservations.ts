import { Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MoneyPipe } from '../../pipes/money-pipe';
import { StatusPipe } from '../../pipes/status-pipe';
import { ExtraDto } from '../../services/extra.service';
import { GuestDto } from '../../services/guest.service';
import { METHOD_LABELS, STATUS_LABELS, fmtDate, fullName, nightsBetween, parseDay, plural, roomPhoto } from '../../services/helpers';
import { PaymentDto, PaymentMethod, PaymentService } from '../../services/payment.service';
import { ReservationDto, ReservationService, ReservationStatus } from '../../services/reservation.service';
import { RoomDto } from '../../services/room.service';
import { StoreService } from '../../services/store.service';
import { ToastService, UiError, toUiError } from '../../services/toast.service';
import { Modal } from '../modal/modal';

type Dialog = { kind: 'pay' | 'list' | 'cancel'; r: ReservationDto } | null;

@Component({
  selector: 'app-reservations',
  imports: [FormsModule, RouterLink, MoneyPipe, StatusPipe, Modal],
  templateUrl: './reservations.html',
  styleUrl: './reservations.css',
})
export class Reservations {
  protected store = inject(StoreService);
  private reservationService = inject(ReservationService);
  private paymentService = inject(PaymentService);
  private toast = inject(ToastService);

  filter = signal<'ALL' | ReservationStatus>('ALL');
  query = signal('');

  dialog = signal<Dialog>(null);
  payments = signal<PaymentDto[]>([]);
  amount = 0;
  method: PaymentMethod = 'CARD';
  formError = signal<UiError | null>(null);
  saving = signal(false);

  protected readonly filters = [['ALL', 'Toutes'], ...Object.entries(STATUS_LABELS).slice(0, 5)] as [string, string][];
  protected readonly methods = Object.entries(METHOD_LABELS) as [PaymentMethod, string][];
  protected readonly fullName = fullName;
  protected readonly plural = plural;
  protected readonly fmtDate = fmtDate;
  protected readonly roomPhoto = roomPhoto;
  protected readonly nights = nightsBetween;
  protected readonly year = (iso: string) => parseDay(iso).getFullYear();

  constructor() {
    afterNextRender(() => this.store.reload());
  }

  count(status: string) {
    const all = this.store.reservations();
    return status === 'ALL' ? all.length : all.filter((r) => r.status === status).length;
  }

  rows = computed(() => {
    const q = this.query().trim().toLowerCase();
    return this.store.reservations()
      .filter((r) => this.filter() === 'ALL' || r.status === this.filter())
      .filter((r) => !q || [fullName(this.guest(r)), this.room(r)?.number, this.hotelName(r), this.guest(r)?.email].join(' ').toLowerCase().includes(q))
      .sort((a, b) => b.checkIn.localeCompare(a.checkIn));
  });

  guest(r: ReservationDto) { return r.guest as GuestDto; }
  room(r: ReservationDto) { return r.room as RoomDto; }
  hotelName(r: ReservationDto) { return (this.room(r)?.hotel as { name?: string })?.name ?? ''; }
  typeName(r: ReservationDto) { return (this.room(r)?.roomType as { name?: string })?.name ?? ''; }
  extrasText(r: ReservationDto) { return (r.extras as ExtraDto[] | undefined)?.map((x) => x.name).join(', ') ?? ''; }
  paid(r: ReservationDto) { return this.store.paidFor(r.id); }
  total(r: ReservationDto) { return Number(r.totalPrice || 0); }
  paidPct(r: ReservationDto) { return this.total(r) ? Math.min(100, (this.paid(r) / this.total(r)) * 100) : 0; }
  isOpen(r: ReservationDto) { return r.status === 'PENDING' || r.status === 'CONFIRMED'; }
  remaining(r: ReservationDto) { return Math.round((this.total(r) - this.paid(r)) * 100) / 100; }

  // ---------- Encaisser : POST /api/payments ----------
  openPay(r: ReservationDto) {
    this.amount = this.remaining(r);
    this.method = 'CARD';
    this.formError.set(null);
    this.dialog.set({ kind: 'pay', r });
  }

  pay(r: ReservationDto, modal: Modal) {
    this.saving.set(true);
    this.paymentService.create({ amount: this.amount, method: this.method, reservation: { id: r.id! } }).subscribe({
      next: () => {
        const left = Math.round((this.remaining(r) - this.amount) * 100) / 100;
        this.saving.set(false);
        modal.close();
        if (left <= 0) this.toast.show('Réservation confirmée', `Le séjour de ${fullName(this.guest(r))} est entièrement payé.`);
        else this.toast.show('Paiement encaissé', `Reste à payer : ${left} DT.`);
        this.store.reload();
      },
      error: (e) => {
        this.saving.set(false);
        this.formError.set(toUiError(e));
      },
    });
  }

  // ---------- Liste des paiements : GET /api/payments/reservation/{id} ----------
  openList(r: ReservationDto) {
    this.payments.set([]);
    this.paymentService.byReservation(r.id!).subscribe({
      next: (list) => {
        this.payments.set(list);
        this.dialog.set({ kind: 'list', r });
      },
      error: (e) => this.toast.error(toUiError(e)),
    });
  }

  // ---------- Annuler : PATCH /api/reservations/{id}/cancel ----------
  openCancel(r: ReservationDto) {
    this.formError.set(null);
    this.dialog.set({ kind: 'cancel', r });
  }

  cancel(r: ReservationDto, modal: Modal) {
    this.reservationService.cancel(r.id!).subscribe({
      next: () => {
        modal.close();
        this.toast.show('Réservation annulée', `Réservation #${r.id}`);
        this.store.reload();
      },
      error: (e) => this.formError.set(toUiError(e)),
    });
  }

  // ---------- Arrivée / Départ : PUT /api/reservations/{id} avec le nouveau statut ----------
  changeStatus(r: ReservationDto, status: ReservationStatus) {
    this.reservationService
      .update(r.id!, {
        checkIn: r.checkIn,
        checkOut: r.checkOut,
        guest: { id: this.guest(r).id! },
        room: { id: this.room(r).id! },
        extras: (r.extras ?? []).map((x) => ({ id: x.id! })),
        status,
      })
      .subscribe({
        next: () => {
          this.toast.show(status === 'CHECKED_IN' ? 'Arrivée enregistrée' : 'Départ enregistré', `${fullName(this.guest(r))}, chambre ${this.room(r).number}`);
          this.store.reload();
        },
        error: (e) => this.toast.error(toUiError(e)),
      });
  }

  paymentDate(p: PaymentDto) {
    return p.paymentDate ? new Date(p.paymentDate).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }) : '';
  }

  removeImage(event: Event) {
    (event.target as HTMLElement).remove();
  }
}
