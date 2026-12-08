import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CrudService, Ref } from './crud.service';
import { ExtraDto } from './extra.service';
import { GuestDto } from './guest.service';
import { RoomDto } from './room.service';

export type ReservationStatus = 'PENDING' | 'CONFIRMED' | 'CHECKED_IN' | 'CHECKED_OUT' | 'CANCELLED';

export interface ReservationDto {
  id?: number;
  checkIn: string; // AAAA-MM-JJ
  checkOut: string;
  status?: ReservationStatus;
  totalPrice?: number;
  guest: GuestDto | Ref;
  room: RoomDto | Ref;
  extras?: (ExtraDto | Ref)[];
}

@Injectable({ providedIn: 'root' })
export class ReservationService extends CrudService<ReservationDto> {
  protected readonly apiUrl = '/api/reservations';

  // PATCH /api/reservations/{id}/cancel
  cancel(id: number): Observable<ReservationDto> {
    return this.http.patch<ReservationDto>(`${this.apiUrl}/${id}/cancel`, {});
  }

  // GET /api/reservations/guest/{guestId}
  byGuest(guestId: number): Observable<ReservationDto[]> {
    return this.http.get<ReservationDto[]>(`${this.apiUrl}/guest/${guestId}`);
  }

  // GET /api/reservations/period?from=&to=
  byPeriod(from: string, to: string): Observable<ReservationDto[]> {
    return this.http.get<ReservationDto[]>(`${this.apiUrl}/period`, { params: { from, to } });
  }
}
