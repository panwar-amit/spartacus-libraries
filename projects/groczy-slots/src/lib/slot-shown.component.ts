import { AsyncPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, Input, inject } from '@angular/core';
import { ActiveCartFacade } from '@spartacus/cart/base/root';
import { I18nModule, LanguageService } from '@spartacus/core';
import { OutletContextData } from '@spartacus/storefront';
import { catchError, distinctUntilChanged, filter, map, of, switchMap, take } from 'rxjs';
import { SlotTimePipe } from './slot-time.pipe';
import { PlacedOrder, Slot, SlotsService } from './slots.service';

@Component({
  selector: 'groczy-slot-shown',
  imports: [AsyncPipe, I18nModule, SlotTimePipe],
  template: `
    @if (slot; as slot) {
      <p><strong>{{ 'groczySlots.title' | cxTranslate }}</strong> {{ slot | groczySlotTime: (language$ | async) }}</p>
    }
  `,
  styles: `p { margin: 0 0 16px; padding: 12px 16px; border: 1px solid var(--cx-color-medium, #d3d6db); border-radius: 8px; } strong { display: block; }`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SlotShownComponent {
  @Input() slot?: Slot | null;
  protected readonly language$ = inject(LanguageService).getActive();
}

/** On the last page of the checkout, before the customer places the order */
@Component({
  selector: 'groczy-slot-of-cart',
  imports: [AsyncPipe, SlotShownComponent],
  template: `<groczy-slot-shown [slot]="slot$ | async" />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SlotOfCartComponent {
  private readonly slots = inject(SlotsService);
  protected readonly slot$ = inject(ActiveCartFacade)
    .getActive()
    .pipe(
      filter((cart) => !!cart?.code),
      take(1),
      switchMap((cart) => this.slots.offer(cart)),
      map(({ selected }) => selected),
      catchError(() => of(undefined)),
    );
}

/** Above the summary of an order. The summary of a cart is the same place, so this looks for the day of the order, which a cart has not. */
@Component({
  selector: 'groczy-slot-of-order',
  imports: [AsyncPipe, SlotShownComponent],
  template: `<groczy-slot-shown [slot]="slot$ | async" />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SlotOfOrderComponent {
  private readonly slots = inject(SlotsService);
  protected readonly slot$ = inject<OutletContextData<PlacedOrder>>(OutletContextData).context$.pipe(
    filter((order) => !!order?.code && !!order.created),
    distinctUntilChanged((a, b) => a.code === b.code),
    switchMap((order) => this.slots.ofOrder(order)),
  );
}
