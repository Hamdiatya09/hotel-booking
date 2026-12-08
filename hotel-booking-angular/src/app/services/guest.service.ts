import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CrudService } from './crud.service';

export interface GuestDto {
  id?: number;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | null;
}

// Résultat de la requête « clients les plus actifs » (projection GuestActivity côté Java)
export interface GuestActivity {
  guestId: number;
  firstName: string;
  lastName: string;
  reservationCount: number;
}

@Injectable({ providedIn: 'root' })
export class GuestService extends CrudService<GuestDto> {
  protected readonly apiUrl = '/api/guests';

  // GET /api/guests/top?limit=   (JPQL + GROUP BY)
  top(limit = 5): Observable<GuestActivity[]> {
    return this.http.get<GuestActivity[]>(`${this.apiUrl}/top`, { params: { limit } });
  }
}
