import { Pipe, PipeTransform } from '@angular/core';
import { money } from '../services/helpers';

// {{ 140 | money }}  ->  « 140,00 DT »
@Pipe({
  name: 'money',
})
export class MoneyPipe implements PipeTransform {
  transform(value: number | string | null | undefined): string {
    return money(value);
  }
}
