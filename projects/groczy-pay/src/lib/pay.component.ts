import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { ActiveCartFacade } from '@spartacus/cart/base/root';
import { I18nModule, UrlModule, WindowRef } from '@spartacus/core';
import { catchError, filter, firstValueFrom, of, take } from 'rxjs';
import { PayProblem, PayService, Started } from './pay.service';
import { PayWatch } from './pay.watch';
import { PaytmWindow } from './paytm-window';

/** The names are the same in every language. No logos: their owners have rules for them. */
const NAMES: Record<string, string> = { googlepay: 'Google Pay', paytm: 'Paytm' };
const APP_LINK = /^(intent:\/\/pay\?|gpay:\/\/upi\/pay\?)[\w%&=.~+@:/,!*()-]+(#Intent;scheme=upi;package=com\.google\.android\.apps\.nbu\.paisa\.user;end)?$/;

/** On the payment page: the ways to pay online, with the terms, because paying here also places the order. */
@Component({
  selector: 'groczy-pay',
  imports: [I18nModule, RouterLink, UrlModule],
  template: `
    @if (methods().length) {
      <h2 id="groczy-pay-title">{{ 'groczyPay.title' | cxTranslate }}</h2>
      @if (watch.state() === 'waiting') {
        <div class="open">
          @if (link(); as link) {
            <p><a class="btn btn-primary" [href]="link">{{ 'groczyPay.openApp' | cxTranslate }}</a></p>
          }
          @if (image(); as image) {
            <img [src]="image" width="232" height="232" [alt]="'groczyPay.qr' | cxTranslate" />
            <p>{{ 'groczyPay.scan' | cxTranslate: { amount: total() } }}</p>
          }
          <p role="status">{{ 'groczyPay.waiting' | cxTranslate }}</p>
          <button type="button" class="btn btn-link" (click)="other()">{{ 'groczyPay.other' | cxTranslate }}</button>
        </div>
      } @else {
        <p>{{ 'groczyPay.note' | cxTranslate: { amount: total() } }}</p>
        <label class="terms">
          <input type="checkbox" [checked]="terms()" (change)="terms.set(!terms())" />
          <span>
            {{ 'checkoutReview.confirmThatRead' | cxTranslate }}
            <a [routerLink]="{ cxRoute: 'termsAndConditions' } | cxUrl" target="_blank" rel="noopener noreferrer">{{ 'checkoutReview.termsAndConditions' | cxTranslate }}</a>
          </span>
        </label>
        <div class="ways" role="group" aria-labelledby="groczy-pay-title">
          @for (method of methods(); track method) {
            <button type="button" class="btn btn-primary" [disabled]="busy()" (click)="pay(method)">{{ 'groczyPay.with' | cxTranslate: { name: name(method) } }}</button>
          }
        </div>
        <p class="problem" role="alert">
          @if (problem(); as problem) {
            {{ 'groczyPay.' + problem | cxTranslate }}
          }
        </p>
        @if (offer()?.cards) {
          <p>{{ 'groczyPay.orCard' | cxTranslate }}</p>
        }
      }
    }
  `,
  styles: `
    :host { display: block; margin-block-end: 24px; }
    :host(.only) ~ ::ng-deep cx-payment-method { display: none; }
    h2 { font-size: 1.25rem; margin-block-start: 24px; }
    .terms { display: flex; gap: 12px; align-items: flex-start; margin-block: 12px; }
    .terms input { position: static; width: 22px; height: 22px; margin: 0; flex: none; }
    .ways { display: flex; flex-wrap: wrap; gap: 12px; }
    .btn { min-height: 44px; width: auto; }
    .open { padding: 16px; border: 1px solid var(--cx-color-medium, #d3d6db); border-radius: 8px; }
    img { display: block; background: #fff; image-rendering: pixelated; }
    .problem { margin-block: 8px; min-height: 1.5em; color: var(--cx-color-danger, #d20a0a); }
  `,
  host: { '[class.only]': 'methods().length && !offer()?.cards' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PayComponent {
  private readonly service = inject(PayService);
  private readonly paytm = inject(PaytmWindow);
  private readonly carts = inject(ActiveCartFacade);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly browser = inject(WindowRef).nativeWindow?.navigator;
  protected readonly watch = inject(PayWatch);

  protected readonly offer = toSignal(this.service.methods().pipe(catchError(() => of(undefined))));
  /** Google Pay first: more people in India pay with it */
  protected readonly methods = computed(() => (this.offer()?.methods ?? []).filter((id) => NAMES[id]).sort());
  private readonly cart = toSignal(this.carts.getActive());
  protected readonly total = computed(() => (this.cart()?.totalPriceWithTax ?? this.cart()?.totalPrice)?.formattedValue ?? '');
  protected readonly terms = signal(false);
  protected readonly busy = signal(false);
  private readonly refused = signal('');
  protected readonly problem = computed(() => this.refused() || { failed: 'failed', payingBack: 'payingBack', late: 'late', none: '', waiting: '' }[this.watch.state()]);
  private readonly started = signal<Started | undefined>(undefined);
  protected readonly link = computed((): SafeUrl | undefined => {
    const link = this.started()?.link;
    // Angular does not know links to apps. Only the two that open Google Pay for a payment are let through.
    return link && APP_LINK.test(link) ? this.sanitizer.bypassSecurityTrustUrl(link) : undefined;
  });
  protected readonly image = computed(() => {
    const image = this.started()?.image;
    return image && /^[A-Za-z0-9+/=]+$/.test(image) ? `data:image/png;base64,${image}` : undefined;
  });

  protected name(method: string): string {
    return NAMES[method];
  }

  protected async pay(method: string): Promise<void> {
    if (!this.terms()) {
      this.refused.set('terms');
      return;
    }
    this.refused.set('');
    this.watch.stop();
    this.busy.set(true);
    try {
      const cart = await firstValueFrom(this.carts.getActive().pipe(filter((one) => !!one?.code), take(1)));
      const started = await this.service.start(cart, method, this.device());
      this.started.set(started);
      if (started.show === 'paytm') {
        await this.paytm.open(started, () => this.watch.closed());
      }
      this.watch.begin(started.payment, started.cart, started.show === 'paytm');
    } catch (e) {
      const code = e instanceof PayProblem ? e.code : '';
      this.refused.set(['TOTAL_CHANGED', 'CART_CHANGED', 'NOT_COMPLETE'].includes(code) ? 'changed' : 'notAvailable');
      if (code === 'TOTAL_CHANGED' || code === 'CART_CHANGED') {
        this.carts.reloadActiveCart();
      }
    } finally {
      this.busy.set(false);
    }
  }

  protected other(): void {
    this.started.set(undefined);
    this.watch.stop();
  }

  private device(): string {
    const agent = this.browser?.userAgent ?? '';
    return /Android/i.test(agent) ? 'android' : /iPhone|iPad|iPod/i.test(agent) ? 'iphone' : 'other';
  }
}
