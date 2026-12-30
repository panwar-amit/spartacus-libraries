import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { Started } from './pay.service';

interface CheckoutJs {
  onLoad(ready: () => void): void;
  init(config: object): Promise<unknown>;
  invoke(): void;
  close?(): void;
}

/** Paytm's own window over the page. The script comes from Paytm: they don't allow a copy. */
@Injectable({ providedIn: 'root' })
export class PaytmWindow {
  private readonly document = inject(DOCUMENT);
  private script?: Promise<void>;

  /** @param closed called when the customer closes the window or has finished. What Paytm says there is not used: only the shop knows. */
  async open(started: Started, closed: () => void): Promise<void> {
    await this.load(started.script as string);
    const paytm = (this.document.defaultView as unknown as { Paytm: { CheckoutJS: CheckoutJs } }).Paytm.CheckoutJS;
    await new Promise<void>((ready) => paytm.onLoad(ready));
    await paytm.init({
      root: '',
      flow: 'DEFAULT',
      merchant: { redirect: false },
      data: { orderId: started.payment, token: started.token, tokenType: 'TXN_TOKEN', amount: started.amount },
      handler: {
        notifyMerchant: (event: string) => {
          if (/CLOSE|EXPIRE/i.test(event)) {
            closed();
          }
        },
        transactionStatus: () => {
          paytm.close?.();
          closed();
        },
      },
    });
    paytm.invoke();
  }

  private load(address: string): Promise<void> {
    this.script ??= new Promise((done, failed) => {
      const script = this.document.createElement('script');
      script.src = address;
      script.onload = () => done();
      script.onerror = () => {
        this.script = undefined; // the next click tries again
        script.remove();
        failed(new Error('Paytm did not load'));
      };
      this.document.head.append(script);
    });
    return this.script;
  }
}
