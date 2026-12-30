import { Pipe, PipeTransform } from '@angular/core';

/** Writes "Thu, 31 Dec" and "7:00 am – 10:00 am" in the language of the page. The times are those of the shop, wherever the customer is. */
@Pipe({ name: 'groczySlotTime' })
export class SlotTimePipe implements PipeTransform {
  transform(slot: { day?: string; start?: string; end?: string }, language: string | null): string {
    const locale = `${language ?? 'en'}-IN`;
    const parts: string[] = [];
    if (slot.day) {
      parts.push(new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' }).format(new Date(`${slot.day}T00:00:00Z`)));
    }
    if (slot.start && slot.end) {
      const time = new Intl.DateTimeFormat(locale, { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });
      parts.push([slot.start, slot.end].map((at) => time.format(new Date(`2000-01-01T${at}:00Z`))).join(' – '));
    }
    return parts.join(', ');
  }
}
