import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { CrudService, Ref } from './crud.service';
import { ReservationDto } from './reservation.service';

export type PaymentMethod = 'CASH' | 'CARD' | 'TRANSFER';

export interface PaymentDto {
  id?: number;
  amount: number;
  method: PaymentMethod;
  paymentDate?: string;
  reservation: ReservationDto | Ref;
}

// Résultat de la requête « chiffre d'affaires par hôtel » (projection HotelRevenue côté Java)
export interface HotelRevenue {
  hotelName: string;
  revenue: number;
}

@Injectable({ providedIn: 'root' })
export class PaymentService extends CrudService<PaymentDto> {
  protected readonly apiUrl = '/api/payments';

  // GET /api/payments/reservation/{id}
  byReservation(reservationId: number): Observable<PaymentDto[]> {
    return this.http.get<PaymentDto[]>(`${this.apiUrl}/reservation/${reservationId}`);
  }

  // GET /api/payments/stats/revenue-by-hotel   (JPQL + SUM)
  revenueByHotel(): Observable<HotelRevenue[]> {
    return this.http.get<HotelRevenue[]>(`${this.apiUrl}/stats/revenue-by-hotel`);
  }
}
