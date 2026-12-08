import { Injectable, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ExtraDto, ExtraService } from './extra.service';
import { GuestDto, GuestService } from './guest.service';
import { today } from './helpers';
import { HotelDto, HotelService } from './hotel.service';
import { PaymentDto, PaymentService } from './payment.service';
import { ReservationDto, ReservationService } from './reservation.service';
import { RoomTypeDto, RoomTypeService } from './room-type.service';
import { RoomDto, RoomService } from './room.service';
import { UiError, toUiError } from './toast.service';

/**
 * Garde toutes les données de l'API dans des signals.
 * Les composants lisent ces signals : l'écran se met à jour tout seul après chaque reload().
 */
@Injectable({ providedIn: 'root' })
export class StoreService {
  private hotelService = inject(HotelService);
  private roomService = inject(RoomService);
  private roomTypeService = inject(RoomTypeService);
  private guestService = inject(GuestService);
  private extraService = inject(ExtraService);
  private reservationService = inject(ReservationService);
  private paymentService = inject(PaymentService);

  readonly hotels = signal<HotelDto[]>([]);
  readonly rooms = signal<RoomDto[]>([]);
  readonly roomTypes = signal<RoomTypeDto[]>([]);
  readonly guests = signal<GuestDto[]>([]);
  readonly extras = signal<ExtraDto[]>([]);
  readonly reservations = signal<ReservationDto[]>([]);
  readonly payments = signal<PaymentDto[]>([]);

  readonly loading = signal(true);
  readonly error = signal<UiError | null>(null);
  readonly apiOk = computed(() => !this.loading() && !this.error());

  // Charge les 7 listes en parallèle (forkJoin attend que toutes les réponses soient arrivées)
  reload(): Promise<void> {
    this.loading.set(true);
    return new Promise((resolve) => {
      forkJoin({
        hotels: this.hotelService.getAll(),
        rooms: this.roomService.getAll(),
        roomTypes: this.roomTypeService.getAll(),
        guests: this.guestService.getAll(),
        extras: this.extraService.getAll(),
        reservations: this.reservationService.getAll(),
        payments: this.paymentService.getAll(),
      }).subscribe({
        next: (data) => {
          this.hotels.set(data.hotels);
          this.rooms.set(data.rooms);
          this.roomTypes.set(data.roomTypes);
          this.guests.set(data.guests);
          this.extras.set(data.extras);
          this.reservations.set(data.reservations);
          this.payments.set(data.payments);
          this.error.set(null);
          this.loading.set(false);
          resolve();
        },
        error: (e) => {
          this.error.set(toUiError(e));
          this.loading.set(false);
          resolve();
        },
      });
    });
  }

  // ---------- Petits calculs utilisés par plusieurs composants ----------
  paidFor(reservationId?: number): number {
    return this.payments()
      .filter((p) => p.reservation?.id === reservationId)
      .reduce((sum, p) => sum + Number(p.amount), 0);
  }

  roomsOf(hotelId?: number): RoomDto[] {
    return this.rooms().filter((r) => r.hotel?.id === hotelId);
  }

  occupiedToday(roomId?: number): boolean {
    const t = today();
    return this.reservations().some(
      (r) => r.room?.id === roomId && r.status !== 'CANCELLED' && r.checkIn <= t && r.checkOut > t,
    );
  }
}
