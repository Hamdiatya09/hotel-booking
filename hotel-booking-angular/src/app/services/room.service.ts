import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CrudService, Ref } from './crud.service';
import { HotelDto } from './hotel.service';
import { RoomTypeDto } from './room-type.service';

export type RoomStatus = 'ACTIVE' | 'MAINTENANCE';

export interface RoomDto {
  id?: number;
  number: string;
  floor: number;
  status?: RoomStatus;
  hotel: HotelDto | Ref;
  roomType: RoomTypeDto | Ref;
}

@Injectable({ providedIn: 'root' })
export class RoomService extends CrudService<RoomDto> {
  protected readonly apiUrl = '/api/rooms';

  // GET /api/rooms/available?hotelId=&checkIn=&checkOut=   (requête JPQL avec NOT EXISTS)
  findAvailable(hotelId: number, checkIn: string, checkOut: string): Observable<RoomDto[]> {
    return this.http.get<RoomDto[]>(`${this.apiUrl}/available`, { params: { hotelId, checkIn, checkOut } });
  }

  // GET /api/rooms/search?city=&capacity=
  search(city: string, capacity: number): Observable<RoomDto[]> {
    return this.http.get<RoomDto[]>(`${this.apiUrl}/search`, { params: { city, capacity } });
  }
}
