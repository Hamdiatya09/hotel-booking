import { Injectable } from '@angular/core';
import { CrudService } from './crud.service';

export interface ExtraDto {
  id?: number;
  name: string;
  price: number;
}

@Injectable({ providedIn: 'root' })
export class ExtraService extends CrudService<ExtraDto> {
  protected readonly apiUrl = '/api/extras';
}
