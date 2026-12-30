import { HttpErrorResponse, HttpRequest } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { GlobalMessageType, HttpErrorHandler, Priority, RoutingService } from '@spartacus/core';

const REASONS = ['groczySlotMissing', 'groczySlotGone'];

/** SAP Commerce refused the order, before any payment, because of its window: say so, and let the customer choose another one. */
@Injectable({ providedIn: 'root' })
export class SlotErrorHandler extends HttpErrorHandler {
  override responseStatus = 400;
  private readonly routing = inject(RoutingService);

  override hasMatch(response: HttpErrorResponse): boolean {
    const errors: { reason?: string }[] = response.error?.errors ?? [];
    return super.hasMatch(response) && Array.isArray(errors) && errors.some(({ reason }) => REASONS.includes(reason ?? ''));
  }

  override handleError(_request: HttpRequest<unknown>, _response: HttpErrorResponse): void {
    this.globalMessageService.add({ key: 'groczySlots.gone' }, GlobalMessageType.MSG_TYPE_ERROR);
    this.routing.go({ cxRoute: 'checkoutDeliveryMode' });
  }

  override getPriority(): Priority {
    return Priority.HIGH;
  }
}
