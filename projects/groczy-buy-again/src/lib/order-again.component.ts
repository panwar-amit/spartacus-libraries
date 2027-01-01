import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActiveCartFacade } from '@spartacus/cart/base/root';
import { GlobalMessageService, GlobalMessageType, I18nModule, RoutingService } from '@spartacus/core';
import { OrderHistoryFacade } from '@spartacus/order/root';

/** On the page of an order: everything of it into the cart, beside what is there already */
@Component({
  selector: 'groczy-order-again',
  imports: [I18nModule],
  template: `
    @if (entries().length) {
      <button type="button" class="btn btn-secondary" (click)="add()">{{ 'groczyBuyAgain.all' | cxTranslate }}</button>
    }
  `,
  styles: `button { width: auto; min-height: 44px; margin-block: 16px; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderAgainComponent {
  private readonly carts = inject(ActiveCartFacade);
  private readonly messages = inject(GlobalMessageService);
  private readonly routing = inject(RoutingService);
  private readonly order = toSignal(inject(OrderHistoryFacade).getOrderDetails());
  /** What was cancelled has the quantity 0 */
  protected readonly entries = computed(() =>
    (this.order()?.entries ?? [])
      .filter(({ product, quantity }) => product?.code && quantity)
      .map(({ product, quantity }) => ({ product: { code: product?.code }, quantity })),
  );

  protected add(): void {
    this.carts.addEntries(this.entries());
    this.messages.add({ key: 'groczyBuyAgain.allAdded' }, GlobalMessageType.MSG_TYPE_INFO);
    this.routing.go({ cxRoute: 'cart' });
  }
}
