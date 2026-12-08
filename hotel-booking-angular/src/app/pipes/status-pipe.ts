import { Pipe, PipeTransform } from '@angular/core';
import { METHOD_LABELS, STATUS_LABELS } from '../services/helpers';

// {{ 'CONFIRMED' | statut }}  ->  « Confirmée »
@Pipe({
  name: 'statut',
})
export class StatusPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) return '';
    return STATUS_LABELS[value] ?? METHOD_LABELS[value] ?? value;
  }
}
