import { Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MoneyPipe } from '../../pipes/money-pipe';
import { ExtraDto } from '../../services/extra.service';
import { GuestDto, GuestService } from '../../services/guest.service';
import { PHOTOS, addDays, extraPhoto, fmtDate, fullName, nightsBetween, plural, roomPhoto, today } from '../../services/helpers';
import { ReservationService } from '../../services/reservation.service';
import { RoomTypeDto } from '../../services/room-type.service';
import { RoomDto, RoomService } from '../../services/room.service';
import { StoreService } from '../../services/store.service';
import { ToastService, UiError, toUiError } from '../../services/toast.service';
import { Modal } from '../modal/modal';

@Component({
  selector: 'app-reserver',
  imports: [FormsModule, RouterLink, MoneyPipe, Modal],
  templateUrl: './reserver.html',
  styleUrl: './reserver.css',
})
export class Reserver {
  protected store = inject(StoreService);
  private roomService = inject(RoomService);
  private reservationService = inject(ReservationService);
  private guestService = inject(GuestService);
  private toast = inject(ToastService);
  private router = inject(Router);

  // Formulaire de recherche (lié avec [(ngModel)])
  hotelId: number | null = null;
  checkIn = addDays(today(), 1);
  checkOut = addDays(today(), 3);
  persons = 1;
  readonly minDate = today();

  results = signal<RoomDto[] | null>(null);
  searchError = signal<UiError | null>(null);
  searching = signal(false);

  // Fenêtre de réservation
  selectedRoom = signal<RoomDto | null>(null);
  guestId: number | null = null;
  chosenExtras = signal<number[]>([]);
  newGuestOpen = false;
  newGuest: GuestDto = { firstName: '', lastName: '', email: '', phone: '' };
  formError = signal<UiError | null>(null);
  saving = signal(false);

  protected readonly heroPhoto = PHOTOS.door(1800);
  protected readonly roomPhoto = roomPhoto;
  protected readonly extraPhoto = extraPhoto;
  protected readonly fullName = fullName;
  protected readonly plural = plural;
  protected readonly fmtDate = fmtDate;

  constructor() {
    afterNextRender(async () => {
      await this.store.reload();
      this.hotelId = this.store.hotels()[0]?.id ?? null;
      if (this.hotelId) this.search();
    });
  }

  nights() {
    return nightsBetween(this.checkIn, this.checkOut);
  }

  hotelName() {
    return this.store.hotels().find((h) => h.id === this.hotelId)?.name ?? '';
  }

  type(r: RoomDto) {
    return r.roomType as RoomTypeDto;
  }

  onCheckInChange() {
    if (this.checkOut <= this.checkIn) this.checkOut = addDays(this.checkIn, 1);
  }

  // GET /api/rooms/available puis filtre sur le nombre de personnes
  search() {
    if (!this.hotelId) return;
    if (this.checkOut <= this.checkIn) {
      this.searchError.set({ status: 400, title: 'Dates à corriger', message: 'La date de départ doit être après la date d’arrivée.', details: [] });
      this.results.set(null);
      return;
    }
    this.searching.set(true);
    this.searchError.set(null);
    this.roomService.findAvailable(this.hotelId, this.checkIn, this.checkOut).subscribe({
      next: (rooms) => {
        this.results.set(
          rooms
            .filter((r) => (this.type(r).capacity ?? 1) >= this.persons)
            .sort((a, b) => Number(this.type(a).basePrice) - Number(this.type(b).basePrice)),
        );
        this.searching.set(false);
      },
      error: (e) => {
        this.searchError.set(toUiError(e));
        this.searching.set(false);
      },
    });
  }

  // ---------- Fenêtre de réservation ----------
  openBooking(room: RoomDto) {
    this.guestId = null;
    this.chosenExtras.set([]);
    this.newGuestOpen = false;
    this.formError.set(null);
    this.selectedRoom.set(room);
  }

  toggleExtra(x: ExtraDto, checked: boolean) {
    this.chosenExtras.update((ids) => (checked ? [...ids, x.id!] : ids.filter((id) => id !== x.id)));
  }

  baseTotal = computed(() => {
    const room = this.selectedRoom();
    return room ? Number(this.type(room).basePrice) * this.nights() : 0;
  });

  extrasTotal = computed(() =>
    this.store.extras().filter((x) => this.chosenExtras().includes(x.id!)).reduce((s, x) => s + Number(x.price), 0),
  );

  sortedGuests() {
    return this.store.guests().slice().sort((a, b) => a.lastName.localeCompare(b.lastName, 'fr'));
  }

  // POST /api/guests
  addGuest() {
    this.guestService.create(this.newGuest).subscribe({
      next: (g) => {
        this.store.guests.update((list) => [...list, g]);
        this.guestId = g.id!;
        this.newGuestOpen = false;
        this.newGuest = { firstName: '', lastName: '', email: '', phone: '' };
        this.toast.show('Client ajouté', fullName(g));
      },
      error: (e) => this.formError.set(toUiError(e)),
    });
  }

  // POST /api/reservations : le serveur calcule le prix et vérifie que la chambre est libre
  confirm(modal: Modal) {
    const room = this.selectedRoom();
    if (!room || !this.guestId) {
      this.formError.set({ status: 400, title: 'Client manquant', message: 'Choisissez un client.', details: [] });
      return;
    }
    this.saving.set(true);
    this.reservationService
      .create({
        checkIn: this.checkIn,
        checkOut: this.checkOut,
        guest: { id: this.guestId },
        room: { id: room.id! },
        extras: this.chosenExtras().map((id) => ({ id })),
      })
      .subscribe({
        next: (created) => {
          this.saving.set(false);
          modal.close();
          this.toast.show('Réservation créée', `Chambre ${room.number} pour ${fullName(created.guest as GuestDto)}, total ${created.totalPrice} DT.`);
          this.router.navigateByUrl('/reservations');
        },
        error: (e) => {
          this.saving.set(false);
          this.formError.set(toUiError(e));
        },
      });
  }

  removeImage(event: Event) {
    (event.target as HTMLElement).remove();
  }
}
