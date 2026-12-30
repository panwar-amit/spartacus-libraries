import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, ViewEncapsulation, inject } from '@angular/core';
import { ActiveCartFacade } from '@spartacus/cart/base/root';
import { OutletContextData } from '@spartacus/storefront';
import { GstComponent } from './gst.component';
import { CartOrOrder } from './gst.service';

/** Under the summary of the checkout and of an order. Spartacus hands over what it shows there. */
@Component({
  selector: 'groczy-gst-summary',
  imports: [AsyncPipe, GstComponent],
  template: `<groczy-gst [cart]="(cart$ | async) ?? undefined" />`,
  // Spartacus loads its summary later and puts it below what is there already. This keeps the statement last. The rule is about the
  // element around this component, so it cannot be limited to the component.
  styles: `
    :has(> groczy-gst-summary) { display: flex; flex-direction: column; }
    groczy-gst-summary { order: 1; }
  `,
  encapsulation: ViewEncapsulation.None,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GstSummaryComponent {
  protected readonly cart$ = inject<OutletContextData<CartOrOrder>>(OutletContextData).context$;
}

/** Under the totals of the cart page. There Spartacus hands over nothing, so this asks for the cart itself. */
@Component({
  selector: 'groczy-gst-cart',
  imports: [AsyncPipe, GstComponent],
  template: `<groczy-gst [cart]="(cart$ | async) ?? undefined" />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GstCartComponent {
  protected readonly cart$ = inject(ActiveCartFacade).getActive();
}
