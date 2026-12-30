import { HttpClient } from '@angular/common/http';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CartOutlets } from '@spartacus/cart/base/root';
import { LanguageService, OccEndpointsService, UserIdService } from '@spartacus/core';
import { OutletContextData, OutletModule, OutletPosition, OutletService } from '@spartacus/storefront';
import { of } from 'rxjs';
import { GstSummaryComponent } from './gst-places.component';
import { GstModule } from './gst.module';

describe('GstModule', () => {
  // The cart page does not use the outlet of the order summary. Without an own place, the statement is missing there.
  for (const place of [CartOutlets.ORDER_SUMMARY, 'CartTotalsComponent']) {
    it(`puts the statement under ${place}`, () => {
      TestBed.configureTestingModule({ imports: [OutletModule.forRoot(), GstModule] });
      expect(TestBed.inject(OutletService).get(place, OutletPosition.AFTER)).toBeTruthy();
    });
  }

  it('stays below the summary, although Spartacus adds the summary later', () => {
    @Component({ imports: [GstSummaryComponent], template: '<groczy-gst-summary>x</groczy-gst-summary><p>Summary</p>' })
    class Page {}
    TestBed.configureTestingModule({ providers: [
        { provide: OutletContextData, useValue: { context$: of(undefined) } },
        { provide: LanguageService, useValue: { getActive: () => of('en') } },
        { provide: UserIdService, useValue: {} },
        { provide: OccEndpointsService, useValue: {} },
        { provide: HttpClient, useValue: {} },
      ] });
    const page = TestBed.createComponent(Page);
    page.detectChanges();
    const [statement, summary] = [...page.nativeElement.children].map((element: Element) => element.getBoundingClientRect());
    expect(statement.top).toBeGreaterThanOrEqual(summary.bottom);
  });
});
