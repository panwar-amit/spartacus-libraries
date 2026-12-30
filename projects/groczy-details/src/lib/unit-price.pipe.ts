import { Pipe, PipeTransform } from '@angular/core';
import { UnitPrice } from './details.service';

/** Writes "₹116.00 / kg", with numbers the Indian way in each language */
@Pipe({ name: 'groczyUnitPrice' })
export class UnitPricePipe implements PipeTransform {
  transform(price: UnitPrice, language: string | null): string {
    const amount = new Intl.NumberFormat(`${language ?? 'en'}-IN`, { style: 'currency', currency: price.currencyIso }).format(price.value);
    return `${amount} / ${price.unit}`;
  }
}
