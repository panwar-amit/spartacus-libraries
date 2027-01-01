import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { CurrencyService, I18nTestingModule, LanguageService, OccEndpointsService } from '@spartacus/core';
import { OutletContextData } from '@spartacus/storefront';
import { BehaviorSubject, of } from 'rxjs';
import { DetailsComponent } from './details.component';
import { DetailsService, ProductDetails } from './details.service';
import { detailsTranslations } from './details.translations';

describe('Details of a product', () => {
  let http: HttpTestingController;
  let language: BehaviorSubject<string>;

  beforeEach(() => {
    language = new BehaviorSubject('en');
    TestBed.configureTestingModule({
      imports: [I18nTestingModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: LanguageService, useValue: { getActive: () => language } },
        { provide: CurrencyService, useValue: { getActive: () => of('INR') } },
        { provide: OccEndpointsService, useValue: { buildUrl: (_: string, { queryParams }: { queryParams: { codes: string } }) => `/details?codes=${queryParams.codes}` } },
        { provide: OutletContextData, useValue: { context$: of({ product: { code: 'eggs-6' } }) } },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  function open(details: Partial<ProductDetails>): HTMLElement {
    const page: ComponentFixture<DetailsComponent> = TestBed.createComponent(DetailsComponent);
    page.detectChanges();
    tick(20);
    http.expectOne('/details?codes=eggs-6').flush({ products: [{ code: 'eggs-6', ...details }] });
    page.detectChanges();
    return page.nativeElement;
  }

  it('asks once for all products of a page, and gives each its own', fakeAsync(() => {
    const seen: Record<string, ProductDetails | undefined> = {};
    const service = TestBed.inject(DetailsService);
    ['a', 'b', 'a', 'gone'].forEach((code) => service.details(code).subscribe((details) => (seen[code] = details)));
    tick(20);
    http.expectOne('/details?codes=a,b,gone').flush({ products: [{ code: 'b', diet: 'veg' }, { code: 'a' }] });
    expect(seen).toEqual({ a: { code: 'a' }, b: { code: 'b', diet: 'veg' }, gone: undefined });
  }));

  it('asks in parts when there are more products than the service takes', fakeAsync(() => {
    const service = TestBed.inject(DetailsService);
    Array.from({ length: 60 }, (_, i) => service.details(`p${i}`).subscribe());
    tick(20);
    expect(http.match(() => true).map(({ request }) => request.url.split(',').length)).toEqual([50, 10]);
  }));

  it('asks again in the new language, and after an error', fakeAsync(() => {
    const seen: (ProductDetails | undefined)[] = [];
    TestBed.inject(DetailsService).details('a').subscribe((details) => seen.push(details));
    tick(20);
    http.expectOne('/details?codes=a').flush('', { status: 500, statusText: 'Error' });
    language.next('hi');
    tick(20);
    http.expectOne('/details?codes=a').flush({ products: [{ code: 'a' }] });
    expect(seen).toEqual([undefined, { code: 'a' }]);
  }));

  it('says that it does not know the allergens, instead of none', fakeAsync(() => {
    expect(open({ diet: 'veg' }).textContent).toContain('allergensUnknown');
  }));

  it('says that there are none only if somebody has checked', fakeAsync(() => {
    const text = open({ diet: 'veg', allergens: [] }).textContent;
    expect(text).toContain('allergensNone');
    expect(text).not.toContain('allergensUnknown');
  }));

  it('shows an allergen that it has no word for', fakeAsync(() => {
    const names = [...open({ diet: 'nonveg', allergens: ['egg', 'mustard'] }).querySelectorAll('strong')].map((name) => name.textContent);
    expect(names).toEqual(['groczyDetails.allergens.egg', 'mustard']);
  }));

  it('shows the price of a kilo the Indian way', fakeAsync(() => {
    expect(open({ unitPrice: { value: 125000.5, currencyIso: 'INR', unit: 'kg' } }).querySelector('.unit-price')?.textContent).toBe('₹1,25,000.50 / kg');
  }));

  it('says nothing about diet and allergens for soap', fakeAsync(() => {
    expect(open({ shelfLifeDays: 1 }).querySelectorAll('dt').length).toBe(1);
  }));

  it('has the same texts in both languages', () => {
    const keys = (found: object): string[] => Object.entries(found).flatMap(([key, value]) => (typeof value === 'object' ? keys(value).map((inner) => `${key}.${inner}`) : [key]));
    expect(keys(detailsTranslations['hi'])).toEqual(keys(detailsTranslations['en']));
  });
});
