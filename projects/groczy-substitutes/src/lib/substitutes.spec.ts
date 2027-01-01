import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, input } from '@angular/core';
import { TestBed, fakeAsync, tick } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ActiveCartFacade, CartItemContext, OrderEntry } from '@spartacus/cart/base/root';
import { GlobalMessageService, GlobalMessageType, I18nTestingModule, OccEndpointsService, Product, ProductService, SemanticPathService, TranslationResources, UrlModule } from '@spartacus/core';
import { MediaModule, OutletContextData } from '@spartacus/storefront';
import { BehaviorSubject, map, of } from 'rxjs';
import { SubstituteRowComponent } from './substitute-row.component';
import { SubstitutesOfEntryComponent, SubstitutesOfProductComponent } from './substitutes.component';
import { Substitute, SubstitutesService } from './substitutes.service';
import { substitutesTranslations } from './substitutes.translations';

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

const soldOut = (code: string): Product => ({ code, stock: { stockLevelStatus: 'outOfStock' } });

describe('Substitutes', () => {
  let http: HttpTestingController;
  let entries: BehaviorSubject<OrderEntry[]>;
  let product: BehaviorSubject<Product>;
  let readonly: BehaviorSubject<boolean>;
  const messages = { add: jasmine.createSpy('add') };
  const cart = {
    addEntry: jasmine.createSpy('addEntry'),
    removeEntry: jasmine.createSpy('removeEntry'),
    getLastEntry: (code: string) => entries.pipe(map((all) => all.find((entry) => entry.product?.code === code))),
  };

  beforeEach(() => {
    entries = new BehaviorSubject<OrderEntry[]>([{ entryNumber: 0, quantity: 2, product: soldOut('atta-5kg') }]);
    product = new BehaviorSubject<Product>(soldOut('atta-5kg'));
    readonly = new BehaviorSubject(false);
    messages.add.calls.reset();
    cart.addEntry.calls.reset();
    cart.removeEntry.calls.reset();
    TestBed.configureTestingModule({
      imports: [I18nTestingModule],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: SemanticPathService, useValue: { transform: () => ['/'] } },
        { provide: OccEndpointsService, useValue: { buildUrl: (name: string, { queryParams }: { queryParams: { codes: string } }) => `/${name}?${queryParams.codes}` } },
        { provide: ProductService, useValue: { get: (code: string) => of({ code, name: `Name of ${code}`, price: { formattedValue: '₹53.00' } }) } },
        { provide: ActiveCartFacade, useValue: cart },
        { provide: GlobalMessageService, useValue: messages },
        { provide: OutletContextData, useFactory: () => ({ context$: product.pipe(map((one) => ({ product: one }))) }) },
        { provide: CartItemContext, useFactory: () => ({ item$: entries.pipe(map(([first]) => first)), readonly$: readonly }) },
      ],
    });
    TestBed.overrideComponent(SubstituteRowComponent, { remove: { imports: [MediaModule] }, add: { imports: [MediaStub] } });
    http = TestBed.inject(HttpTestingController);
  });

  function open(kind: typeof SubstitutesOfProductComponent | typeof SubstitutesOfEntryComponent, ...substitutes: Substitute[]) {
    const page = TestBed.createComponent<unknown>(kind);
    page.detectChanges();
    http.expectOne('/groczySubstitutes?atta-5kg').flush({ products: [{ code: 'atta-5kg', substitutes }] });
    page.detectChanges();
    page.detectChanges();
    const root: HTMLElement = page.nativeElement;
    return { page, root, button: () => root.querySelector('button') as HTMLButtonElement };
  }

  it('asks nothing for a product that is in stock', () => {
    product.next({ code: 'atta-5kg', stock: { stockLevelStatus: 'lowStock' } });
    const page = TestBed.createComponent(SubstitutesOfProductComponent);
    page.detectChanges();
    http.expectNone(() => true);
    expect(page.nativeElement.textContent.trim()).toBe('');
  });

  it('offers what is similar on the page of a product, and adds so many packs as stand in for one', () => {
    const { root, button } = open(SubstitutesOfProductComponent, { code: 'atta-1kg', quantity: 5 });
    expect(root.textContent).toContain('Name of atta-1kg');
    expect(root.textContent).toContain('5 × ₹53.00');
    button().click();
    expect(cart.addEntry).toHaveBeenCalledOnceWith('atta-1kg', 5);
    expect(cart.removeEntry).not.toHaveBeenCalled();
  });

  it('shows nothing if there is nothing similar, or if the question fails', () => {
    expect(open(SubstitutesOfProductComponent).root.querySelector('section')).toBeNull();
    const page = TestBed.createComponent(SubstitutesOfProductComponent);
    page.detectChanges();
    http.expectOne('/groczySubstitutes?atta-5kg').flush('', { status: 500, statusText: 'no' });
    page.detectChanges();
    expect(page.nativeElement.querySelector('section')).toBeNull();
  });

  it('warns of new allergens, also of one that it has no word for', () => {
    const { root } = open(SubstitutesOfProductComponent, { code: 'a', quantity: 1, newAllergens: ['milk', 'celery'] }, { code: 'b', quantity: 1, allergensUnknown: true }, { code: 'c', quantity: 1 });
    const warnings = [...root.querySelectorAll('groczy-substitute-row')].map((row) => row.querySelector('strong')?.textContent?.replace(/\s+/g, ' ').trim());
    expect(warnings).toEqual(['groczySubstitutes.contains groczySubstitutes.allergens.milk, celery', 'groczySubstitutes.allergensUnknown', undefined]);
  });

  it('offers nothing in an order, which nobody can change', () => {
    readonly.next(true);
    TestBed.createComponent(SubstitutesOfEntryComponent).detectChanges();
    http.expectNone(() => true);
    expect().nothing();
  });

  it('takes the sold out product away only after the other one is in the cart', fakeAsync(() => {
    const { page, root, button } = open(SubstitutesOfEntryComponent, { code: 'atta-1kg', quantity: 5 });
    expect(root.textContent).toContain('10 ×');
    button().click();
    page.detectChanges();
    expect(cart.addEntry).toHaveBeenCalledOnceWith('atta-1kg', 10);
    expect(cart.removeEntry).not.toHaveBeenCalled();
    expect(button().disabled).toBeTrue();
    // Only 7 were left
    entries.next([...entries.value, { entryNumber: 1, quantity: 7, product: { code: 'atta-1kg' } }]);
    tick();
    expect(cart.removeEntry).toHaveBeenCalledOnceWith(jasmine.objectContaining({ entryNumber: 0 }));
    expect(messages.add).toHaveBeenCalledOnceWith({ key: 'groczySubstitutes.replaced', params: { quantity: 7, name: 'Name of atta-1kg' } }, GlobalMessageType.MSG_TYPE_CONFIRMATION);
  }));

  it('keeps the sold out product if the other one does not come', fakeAsync(() => {
    const { page, button } = open(SubstitutesOfEntryComponent, { code: 'atta-1kg', quantity: 1 });
    button().click();
    tick(15_000);
    page.detectChanges();
    expect(cart.removeEntry).not.toHaveBeenCalled();
    expect(messages.add).toHaveBeenCalledOnceWith({ key: 'groczySubstitutes.failed' }, GlobalMessageType.MSG_TYPE_ERROR);
    expect(button().disabled).toBeFalse();
  }));

  it('has each text in both languages', () => sameTexts(substitutesTranslations, 'groczySubstitutes'));
});
