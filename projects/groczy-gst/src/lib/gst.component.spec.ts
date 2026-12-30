import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { I18nTestingModule, LanguageService, OccEndpointsService, UserIdService } from '@spartacus/core';
import { of } from 'rxjs';
import { GstComponent } from './gst.component';
import { CartOrOrder } from './gst.service';
import { gstTranslations } from './gst.translations';

describe('GstComponent', () => {
  const BANDS = [
    { code: 'gst-5', rate: 5, gross: 135, taxable: 128.57, tax: 6.43, cgst: 3.22, sgst: 3.21 },
    { code: 'gst-18', rate: 18, gross: 125, taxable: 105.93, tax: 19.07, cgst: 9.54, sgst: 9.53 },
  ];
  const answer = (bands: object[]) => ({ currency: 'INR', total: 260, taxable: 234.5, tax: 25.5, bands });
  let http: HttpTestingController;
  let page: ComponentFixture<GstComponent>;

  function open(cart: CartOrOrder, userId = 'anonymous', language = 'en') {
    TestBed.configureTestingModule({
      imports: [I18nTestingModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: LanguageService, useValue: { getActive: () => of(language) } },
        { provide: UserIdService, useValue: { getUserId: () => of(userId) } },
        {
          provide: OccEndpointsService,
          useValue: { buildUrl: (name: string, { urlParams }: { urlParams: Record<string, string> }) => `/${name}/${urlParams['userId']}/${urlParams['id']}` },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    page = TestBed.createComponent(GstComponent);
    change(cart);
  }

  function change(cart: CartOrOrder) {
    page.componentRef.setInput('cart', cart);
    page.detectChanges();
  }

  const cells = (rows: string) =>
    [...page.nativeElement.querySelectorAll(rows)].map((row: HTMLElement) => [...row.children].map((cell) => cell.textContent?.trim()));

  it('shows each rate, and adds up who gets the tax', () => {
    open({ code: '1', guid: 'long' });
    http.expectOne('/cartGst/anonymous/long').flush(answer(BANDS));
    page.detectChanges();
    expect(cells('tbody tr')).toEqual([['5%', '₹128.57', '₹6.43'], ['18%', '₹105.93', '₹19.07']]);
    expect(cells('tfoot tr').map((row) => row[1])).toEqual(['₹12.76', '₹12.74']);
  });

  it('says that the address is missing as long as nobody knows who gets the tax', () => {
    open({ code: '1', guid: 'long' });
    http.expectOne('/cartGst/anonymous/long').flush(answer([{ code: 'gst-5', rate: 5, gross: 105, taxable: 100, tax: 5 }]));
    page.detectChanges();
    expect(page.nativeElement.querySelector('tfoot tr')).toBeNull();
    expect(page.nativeElement.querySelector('p').textContent).toContain('addressMissing');
  });

  it('asks for an order by its code, and as a guest by its GUID', () => {
    open({ code: '1', guid: 'long', created: '2026-12-30' }, 'current');
    expect(http.match('/orderGst/current/1').length).toBe(1);
    TestBed.resetTestingModule();
    open({ code: '1', guid: 'long', created: '2026-12-30' });
    expect(http.match('/orderGst/anonymous/long').length).toBe(1);
  });

  it('asks again when the cart changes, and shows only the newest answer', () => {
    open({ code: '1', guid: 'long' });
    const old = http.expectOne('/cartGst/anonymous/long');
    change({ code: '1', guid: 'long' });
    expect(old.cancelled).toBeTrue();
    http.expectOne('/cartGst/anonymous/long').flush(answer(BANDS));
    page.detectChanges();
    expect(cells('tbody tr').length).toBe(2);
  });

  it('shows nothing when SAP Commerce does not answer, and recovers with the next change', () => {
    open({ code: '1', guid: 'long' });
    http.expectOne('/cartGst/anonymous/long').flush('', { status: 500, statusText: 'Error' });
    page.detectChanges();
    expect(page.nativeElement.textContent.trim()).toBe('');
    change({ code: '1', guid: 'long' });
    http.expectOne('/cartGst/anonymous/long').flush(answer(BANDS));
    page.detectChanges();
    expect(page.nativeElement.querySelector('details')).not.toBeNull();
  });

  it('writes large amounts the Indian way, in Hindi too', () => {
    open({ code: '1', guid: 'long' }, 'anonymous', 'hi');
    http.expectOne('/cartGst/anonymous/long').flush(answer([{ code: 'gst-0', rate: 0, gross: 150000, taxable: 150000, tax: 0 }]));
    page.detectChanges();
    expect(cells('tbody tr')[0][1]).toBe('₹1,50,000.00');
  });

  it('has the same texts in both languages', () => {
    const keys = (language: string) => Object.keys((gstTranslations[language]['groczyGst'] as Record<string, object>)['groczyGst']);
    expect(keys('hi')).toEqual(keys('en'));
  });
});
