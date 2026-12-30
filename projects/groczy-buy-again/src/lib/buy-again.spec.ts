import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, Type, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ActiveCartFacade, OrderEntry } from '@spartacus/cart/base/root';
import { GlobalMessageService, I18nTestingModule, OccEndpointsService, ProductService, RoutingService, SemanticPathService, TranslationResources, UserIdService } from '@spartacus/core';
import { OrderHistoryFacade } from '@spartacus/order/root';
import { MediaModule } from '@spartacus/storefront';
import { BehaviorSubject, map, of } from 'rxjs';
import { BuyAgainTileComponent } from './buy-again-tile.component';
import { BuyAgainInCartComponent, BuyAgainPageComponent } from './buy-again.component';
import { buyAgainTranslations } from './buy-again.translations';
import { OrderAgainComponent } from './order-again.component';

@Component({ selector: 'cx-media', template: '' })
class MediaStub {
  readonly container = input<unknown>();
  readonly format = input<string>();
}

function sameTexts(translations: TranslationResources, chunk: string) {
  const keys = (texts: object, path = ''): string[] => Object.entries(texts).flatMap(([key, text]) => (typeof text === 'string' ? [path + key] : keys(text, `${path}${key}.`)));
  const [en, hi] = ['en', 'hi'].map((language) => keys(translations[language][chunk]).sort());
  expect(hi).toEqual(en);
}

const bought = (...codes: string[]) => ({ products: codes.map((code) => ({ code, orders: 1, last: '2026-12-30T10:00:00Z' })) });

describe('Buy again', () => {
  let http: HttpTestingController;
  let user: string;
  let entries: BehaviorSubject<OrderEntry[]>;
  const routing = { go: jasmine.createSpy('go') };
  const cart = {
    addEntry: jasmine.createSpy('addEntry'),
    addEntries: jasmine.createSpy('addEntries'),
    getEntries: () => entries,
    getLastEntry: (code: string) => entries.pipe(map((all) => all.find((entry) => entry.product?.code === code))),
  };
  const order = { entries: [{ product: { code: 'milk', name: 'Milk' }, quantity: 3 }, { product: { code: 'curd' }, quantity: 0 }, { quantity: 1 }] };

  beforeEach(() => {
    user = 'current';
    entries = new BehaviorSubject<OrderEntry[]>([]);
    [cart.addEntry, cart.addEntries, routing.go].forEach((spy) => spy.calls.reset());
    TestBed.configureTestingModule({
      imports: [I18nTestingModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: SemanticPathService, useValue: { transform: () => ['/'] } },
        { provide: UserIdService, useValue: { getUserId: () => of(user) } },
        { provide: OccEndpointsService, useValue: { buildUrl: (name: string, { urlParams }: { urlParams: { userId: string } }) => `/${name}/${urlParams.userId}` } },
        { provide: ProductService, useValue: { get: (code: string) => of({ code, name: `Name of ${code}`, stock: { stockLevelStatus: code === 'gone' ? 'outOfStock' : 'inStock' } }) } },
        { provide: ActiveCartFacade, useValue: cart },
        { provide: GlobalMessageService, useValue: { add: () => undefined } },
        { provide: RoutingService, useValue: routing },
        { provide: OrderHistoryFacade, useValue: { getOrderDetails: () => of(order) } },
      ],
    });
    TestBed.overrideComponent(BuyAgainTileComponent, { remove: { imports: [MediaModule] }, add: { imports: [MediaStub] } });
    http = TestBed.inject(HttpTestingController);
  });

  function open(kind: Type<unknown>, answer?: object) {
    const page = TestBed.createComponent(kind);
    page.detectChanges();
    if (answer) {
      http.expectOne('/groczyBuyAgain/current').flush(answer);
    }
    const draw = () => (page.detectChanges(), page.detectChanges());
    draw();
    const root: HTMLElement = page.nativeElement;
    return { draw, root, names: () => [...root.querySelectorAll('a')].map((link) => link.textContent) };
  }

  it('shows what was bought in the order of SAP Commerce, and adds one', () => {
    const { root, names, draw } = open(BuyAgainPageComponent, bought('milk', 'gone', 'atta'));
    expect(names()).toEqual(['Name of milk', 'Name of gone', 'Name of atta']);
    const buttons = [...root.querySelectorAll('button')];
    expect(buttons.map((button) => button.disabled)).toEqual([false, true, false]);
    buttons[0].click();
    expect(cart.addEntry).toHaveBeenCalledOnceWith('milk', 1);
    // It says so only when SAP Commerce has it in the cart
    expect(root.textContent).not.toContain('groczyBuyAgain.inCart');
    entries.next([{ product: { code: 'milk' }, quantity: 1 }]);
    draw();
    expect(root.textContent).toContain('groczyBuyAgain.inCart');
  });

  it('tells a new customer from an error', () => {
    expect(open(BuyAgainPageComponent, bought()).root.textContent).toContain('groczyBuyAgain.none');
    const page = TestBed.createComponent(BuyAgainPageComponent);
    page.detectChanges();
    http.expectOne('/groczyBuyAgain/current').flush('', { status: 500, statusText: 'no' });
    page.detectChanges();
    expect(page.nativeElement.textContent).toContain('groczyBuyAgain.error');
  });

  it('reminds in the cart of up to six products that are not in it and can be bought', () => {
    entries.next([{ product: { code: 'a' }, quantity: 1 }]);
    const { names, draw } = open(BuyAgainInCartComponent, bought('a', 'gone', 'b', 'c', 'd', 'e', 'f', 'g', 'h'));
    expect(names().length).toBe(6);
    expect(names()).not.toContain('Name of a');
    expect(names()).not.toContain('Name of gone');
    entries.next([]);
    draw();
    expect(names()[0]).toBe('Name of a');
  });

  it('asks nothing for a guest', () => {
    user = 'anonymous';
    const { root } = open(BuyAgainInCartComponent);
    http.expectNone(() => true);
    expect(root.querySelector('section')).toBeNull();
  });

  it('puts a whole order into the cart, without what was cancelled', () => {
    open(OrderAgainComponent).root.querySelector('button')?.click();
    expect(cart.addEntries).toHaveBeenCalledOnceWith([{ product: { code: 'milk' }, quantity: 3 }]);
    expect(routing.go).toHaveBeenCalledOnceWith({ cxRoute: 'cart' });
  });

  it('has each text in both languages', () => sameTexts(buyAgainTranslations, 'groczyBuyAgain'));
});
