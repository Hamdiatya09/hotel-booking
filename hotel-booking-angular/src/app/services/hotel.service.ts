import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CrudService } from './crud.service';

export interface HotelDto {
  id?: number;
  name: string;
  city: string;
  address: string;
  stars: number;
}

@Injectable({ providedIn: 'root' })
export class HotelService extends CrudService<HotelDto> {
  protected readonly apiUrl = '/api/hotels';

  // GET /api/hotels/city/{city}
  findByCity(city: string): Observable<HotelDto[]> {
    return this.http.get<HotelDto[]>(`${this.apiUrl}/city/${encodeURIComponent(city)}`);
  }
}
