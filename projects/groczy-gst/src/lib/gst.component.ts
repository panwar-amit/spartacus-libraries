import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { I18nModule, LanguageService } from '@spartacus/core';
import { ReplaySubject, combineLatest, distinctUntilChanged, map, of, switchMap } from 'rxjs';
import { CartOrOrder, GstBand, GstService, GstStatement } from './gst.service';

const PARTS = ['cgst', 'sgst', 'utgst', 'igst'] as const;

/** Under the totals of a cart or an order: which rate applies to how much, and who gets the tax */
@Component({
  selector: 'groczy-gst',
  imports: [AsyncPipe, I18nModule],
  template: `
    @if (view$ | async; as view) {
      <details>
        <summary>{{ 'groczyGst.title' | cxTranslate: { tax: view.tax } }}</summary>
        <table>
          <thead>
            <tr>
              <th scope="col">{{ 'groczyGst.rate' | cxTranslate }}</th>
              <th scope="col">{{ 'groczyGst.taxable' | cxTranslate }}</th>
              <th scope="col">{{ 'groczyGst.tax' | cxTranslate }}</th>
            </tr>
          </thead>
          <tbody>
            @for (band of view.bands; track band.code) {
              <tr>
                <th scope="row">{{ band.rate }}%</th>
                <td>{{ band.taxable }}</td>
                <td>{{ band.tax }}</td>
              </tr>
            }
          </tbody>
          <tfoot>
            @for (part of view.parts; track part.name) {
              <tr>
                <th scope="row" colspan="2">{{ 'groczyGst.' + part.name | cxTranslate }}</th>
                <td>{{ part.amount }}</td>
              </tr>
            }
          </tfoot>
        </table>
        @if (!view.parts.length) {
          <p>{{ 'groczyGst.addressMissing' | cxTranslate }}</p>
        }
      </details>
    }
  `,
  styles: `
    :host { display: block; }
    details { margin-block: 12px; padding: 12px 16px; border: 1px solid var(--cx-color-medium, #d3d6db); border-radius: 8px; font-size: 0.875rem; }
    summary { cursor: pointer; font-weight: 600; }
    table { width: 100%; margin-block-start: 8px; }
    th, td { padding: 4px 0; font-weight: 400; text-align: end; }
    th:first-child { text-align: start; }
    thead th { border-block-end: 1px solid var(--cx-color-medium, #d3d6db); font-weight: 600; }
    tfoot tr:first-child > * { border-block-start: 1px solid var(--cx-color-medium, #d3d6db); }
    p { margin: 8px 0 0; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GstComponent {
  private readonly gst = inject(GstService);
  private readonly shown$ = new ReplaySubject<CartOrOrder | undefined>(1);

  @Input() set cart(cart: CartOrOrder | undefined) {
    this.shown$.next(cart);
  }

  protected readonly view$ = combineLatest([
    this.shown$.pipe(
      distinctUntilChanged(),
      // Each change of the cart comes as a new object. The old statement stays until the new one is here.
      switchMap((cart) => (cart ? this.gst.statement(cart) : of(undefined))),
    ),
    inject(LanguageService).getActive(),
  ]).pipe(map(([statement, language]) => (statement?.bands?.length ? view(statement, language) : undefined)));
}

function view(statement: GstStatement, language: string) {
  // The Indian way to write numbers, in each language: 1,00,000
  const format = new Intl.NumberFormat(`${language}-IN`, { style: 'currency', currency: statement.currency });
  const sum = (part: keyof GstBand) => statement.bands.reduce((paise, band) => paise + Math.round(Number(band[part] ?? 0) * 100), 0);
  return {
    tax: format.format(statement.tax),
    bands: statement.bands.map((band) => ({ code: band.code, rate: band.rate, taxable: format.format(band.taxable), tax: format.format(band.tax) })),
    parts: PARTS.filter((part) => statement.bands.some((band) => band[part] !== undefined)).map((name) => ({ name, amount: format.format(sum(name) / 100) })),
  };
}
