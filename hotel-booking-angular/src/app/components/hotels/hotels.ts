import { Component, afterNextRender, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { MoneyPipe } from '../../pipes/money-pipe';
import { StatusPipe } from '../../pipes/status-pipe';
import { HotelDto, HotelService } from '../../services/hotel.service';
import { hotelPhoto, plural, roomPhoto } from '../../services/helpers';
import { RoomTypeDto, RoomTypeService } from '../../services/room-type.service';
import { RoomDto, RoomService } from '../../services/room.service';
import { StoreService } from '../../services/store.service';
import { ToastService, UiError, toUiError } from '../../services/toast.service';
import { Modal } from '../modal/modal';

type Tab = 'hotels' | 'rooms' | 'types';
type Kind = 'hotel' | 'room' | 'type';

// Formulaire de chambre : les relations sont gardées comme de simples id
interface RoomForm {
  number: string;
  floor: number;
  status: 'ACTIVE' | 'MAINTENANCE';
  hotelId: number | null;
  roomTypeId: number | null;
}

@Component({
  selector: 'app-hotels',
  imports: [FormsModule, MoneyPipe, StatusPipe, Modal],
  templateUrl: './hotels.html',
  styleUrl: './hotels.css',
})
export class Hotels {
  protected store = inject(StoreService);
  private hotelService = inject(HotelService);
  private roomService = inject(RoomService);
  private roomTypeService = inject(RoomTypeService);
  private toast = inject(ToastService);

  tab = signal<Tab>('hotels');

  // Fenêtre ouverte : ajout / modification / suppression
  editing = signal<{ kind: Kind; id: number | null } | null>(null);
  deleting = signal<{ kind: Kind; id: number; name: string } | null>(null);
  formError = signal<UiError | null>(null);

  hotelForm: HotelDto = this.emptyHotel();
  roomForm: RoomForm = this.emptyRoom();
  typeForm: RoomTypeDto = this.emptyType();

  protected readonly hotelPhoto = hotelPhoto;
  protected readonly roomPhoto = roomPhoto;
  protected readonly plural = plural;

  constructor() {
    afterNextRender(() => this.store.reload());
  }

  emptyHotel(): HotelDto { return { name: '', city: '', address: '', stars: 3 }; }
  emptyRoom(): RoomForm { return { number: '', floor: 1, status: 'ACTIVE', hotelId: null, roomTypeId: null }; }
  emptyType(): RoomTypeDto { return { name: '', capacity: 2, basePrice: 0, description: '' }; }

  stars(n: number) { return '★'.repeat(n); }
  greyStars(n: number) { return '★'.repeat(Math.max(0, 5 - n)); }
  hotelOf(r: RoomDto) { return r.hotel as HotelDto; }
  typeOf(r: RoomDto) { return r.roomType as RoomTypeDto; }
  roomsOfType(t: RoomTypeDto) { return this.store.rooms().filter((r) => r.roomType?.id === t.id).length; }

  sortedRooms() {
    return this.store.rooms().slice().sort((a, b) =>
      (this.hotelOf(a)?.name || '').localeCompare(this.hotelOf(b)?.name || '') || a.number.localeCompare(b.number, 'fr', { numeric: true }));
  }

  doorClass(r: RoomDto) {
    if (r.status === 'MAINTENANCE') return 'mini-door maintenance';
    return this.store.occupiedToday(r.id) ? 'mini-door taken' : 'mini-door';
  }

  addLabel() {
    return { hotels: 'Ajouter un hôtel', rooms: 'Ajouter une chambre', types: 'Ajouter un type' }[this.tab()];
  }

  // ---------- Ouvrir le formulaire ----------
  openAdd() {
    const kind: Kind = { hotels: 'hotel', rooms: 'room', types: 'type' }[this.tab()] as Kind;
    if (kind === 'room' && (!this.store.hotels().length || !this.store.roomTypes().length)) {
      this.toast.show('Il manque des données', 'Créez d’abord au moins un hôtel et un type de chambre.', true);
      return;
    }
    this.hotelForm = this.emptyHotel();
    this.roomForm = this.emptyRoom();
    this.typeForm = this.emptyType();
    this.formError.set(null);
    this.editing.set({ kind, id: null });
  }

  editHotel(h: HotelDto) {
    this.hotelForm = { ...h };
    this.formError.set(null);
    this.editing.set({ kind: 'hotel', id: h.id! });
  }

  editRoom(r: RoomDto) {
    this.roomForm = { number: r.number, floor: r.floor, status: r.status ?? 'ACTIVE', hotelId: r.hotel?.id ?? null, roomTypeId: r.roomType?.id ?? null };
    this.formError.set(null);
    this.editing.set({ kind: 'room', id: r.id! });
  }

  editType(t: RoomTypeDto) {
    this.typeForm = { ...t };
    this.formError.set(null);
    this.editing.set({ kind: 'type', id: t.id! });
  }

  formTitle() {
    const e = this.editing();
    const names = { hotel: ['Nouvel hôtel', 'Modifier l’hôtel'], room: ['Nouvelle chambre', 'Modifier la chambre'], type: ['Nouveau type de chambre', 'Modifier le type'] };
    return e ? names[e.kind][e.id === null ? 0 : 1] : '';
  }

  // ---------- Enregistrer : POST si nouveau, PUT si modification ----------
  save(modal: Modal) {
    const e = this.editing();
    if (!e) return;
    let request: Observable<unknown>;
    if (e.kind === 'hotel') {
      request = e.id === null ? this.hotelService.create(this.hotelForm) : this.hotelService.update(e.id, this.hotelForm);
    } else if (e.kind === 'type') {
      request = e.id === null ? this.roomTypeService.create(this.typeForm) : this.roomTypeService.update(e.id, this.typeForm);
    } else {
      const f = this.roomForm;
      const room: RoomDto = {
        number: f.number, floor: f.floor, status: f.status,
        hotel: { id: f.hotelId ?? 0 }, roomType: { id: f.roomTypeId ?? 0 },
      };
      request = e.id === null ? this.roomService.create(room) : this.roomService.update(e.id, room);
    }
    request.subscribe({
      next: () => {
        modal.close();
        this.toast.show(e.id === null ? 'Ajouté' : 'Modifié', this.formTitle());
        this.store.reload();
      },
      error: (err: unknown) => this.formError.set(toUiError(err)),
    });
  }

  // ---------- Supprimer : DELETE ----------
  askDelete(kind: Kind, id: number, name: string) {
    this.formError.set(null);
    this.deleting.set({ kind, id, name });
  }

  confirmDelete(modal: Modal) {
    const d = this.deleting();
    if (!d) return;
    const request: Observable<void> =
      d.kind === 'hotel' ? this.hotelService.delete(d.id) : d.kind === 'room' ? this.roomService.delete(d.id) : this.roomTypeService.delete(d.id);
    request.subscribe({
      next: () => {
        modal.close();
        this.toast.show('Supprimé', d.name);
        this.store.reload();
      },
      error: (err) => this.formError.set(toUiError(err)),
    });
  }

  removeImage(event: Event) {
    (event.target as HTMLElement).remove();
  }
}
