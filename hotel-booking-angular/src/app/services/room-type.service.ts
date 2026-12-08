import { Injectable } from '@angular/core';
import { CrudService } from './crud.service';

export interface RoomTypeDto {
  id?: number;
  name: string;
  description?: string | null;
  basePrice: number;
  capacity: number;
}

@Injectable({ providedIn: 'root' })
export class RoomTypeService extends CrudService<RoomTypeDto> {
  protected readonly apiUrl = '/api/room-types';
}
