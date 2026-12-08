import { Component, afterNextRender, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MoneyPipe } from '../../pipes/money-pipe';
import { StatusPipe } from '../../pipes/status-pipe';
import { GuestActivity, GuestService } from '../../services/guest.service';
import {
  PHOTOS, fmtDate, fullName, hotelPhoto, initials, nightsBetween, parseDay, plural, today,
} from '../../services/helpers';
import { HotelRevenue, PaymentService } from '../../services/payment.service';
import { RoomDto } from '../../services/room.service';
import { StoreService } from '../../services/store.service';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, MoneyPipe, StatusPipe],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  protected store = inject(StoreService);
  private paymentService = inject(PaymentService);
  private guestService = inject(GuestService);

  revenue = signal<HotelRevenue[]>([]);
  topGuests = signal<GuestActivity[]>([]);

  // Fonctions utilisées dans le modèle HTML
  protected readonly heroPhoto = PHOTOS.medina(1800);
  protected readonly hotelPhoto = hotelPhoto;
  protected readonly fullName = fullName;
  protected readonly initials = initials;
  protected readonly plural = plural;
  protected readonly nights = nightsBetween;
  protected readonly fmtDate = fmtDate;
  protected readonly day = (iso: string) => parseDay(iso).getDate();

  constructor() {
    // Charger les données seulement dans le navigateur (pas pendant le rendu serveur)
    afterNextRender(() => this.load());
  }

  load() {
    this.store.reload();
    this.paymentService.revenueByHotel().subscribe({ next: (data) => this.revenue.set(data), error: () => {} });
    this.guestService.top(5).subscribe({ next: (data) => this.topGuests.set(data), error: () => {} });
  }

  // ---------- Valeurs calculées (computed se recalcule quand les signals changent) ----------
  active = computed(() => this.store.reservations().filter((r) => ['PENDING', 'CONFIRMED', 'CHECKED_IN'].includes(r.status ?? '')));
  pending = computed(() => this.store.reservations().filter((r) => r.status === 'PENDING').length);
  maintenance = computed(() => this.store.rooms().filter((r) => r.status === 'MAINTENANCE').length);
  cashed = computed(() => this.store.payments().reduce((s, p) => s + Number(p.amount), 0));
  upcoming = computed(() =>
    this.store.reservations()
      .filter((r) => r.status !== 'CANCELLED' && r.checkIn >= today())
      .sort((a, b) => a.checkIn.localeCompare(b.checkIn))
      .slice(0, 6),
  );
  arrivalsToday = computed(() => this.upcoming().filter((r) => r.checkIn === today()).length);
  maxRevenue = computed(() => Math.max(1, ...this.revenue().map((r) => Number(r.revenue))));

  dateLong() {
    const d = new Date().toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    return d.charAt(0).toUpperCase() + d.slice(1);
  }

  sortedRooms(hotelId?: number): RoomDto[] {
    return this.store.roomsOf(hotelId).slice().sort((a, b) => a.number.localeCompare(b.number, 'fr', { numeric: true }));
  }

  doorClass(r: RoomDto) {
    if (r.status === 'MAINTENANCE') return 'maintenance';
    return this.store.occupiedToday(r.id) ? 'taken' : '';
  }

  doorState(r: RoomDto) {
    if (r.status === 'MAINTENANCE') return 'en maintenance';
    return this.store.occupiedToday(r.id) ? 'occupée' : 'libre';
  }

  barWidth(r: HotelRevenue) {
    return `${(Number(r.revenue) / this.maxRevenue()) * 100}%`;
  }

  removeImage(event: Event) {
    (event.target as HTMLElement).remove();
  }
}
