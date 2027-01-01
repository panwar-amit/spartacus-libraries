import { Injectable, inject } from '@angular/core';
import { ActivatedRouteSnapshot, CanActivate, GuardResult, Router, RouterStateSnapshot } from '@angular/router';
import { ActiveCartFacade } from '@spartacus/cart/base/root';
import { GlobalMessageService, GlobalMessageType, RoutingConfigService, SemanticPathService } from '@spartacus/core';
import { Observable, catchError, filter, map, of, switchMap, take } from 'rxjs';
import { SlotsService } from './slots.service';

/** Payment and the last page come only after a window is chosen. It also catches those who open such a page directly. */
@Injectable({ providedIn: 'root' })
export class SlotGuard implements CanActivate {
  private readonly slots = inject(SlotsService);
  private readonly carts = inject(ActiveCartFacade);
  private readonly routes = inject(RoutingConfigService);
  private readonly paths = inject(SemanticPathService);
  private readonly router = inject(Router);
  private readonly messages = inject(GlobalMessageService);

  canActivate(_route: ActivatedRouteSnapshot, state: RouterStateSnapshot): Observable<GuardResult> {
    if (!['checkoutPaymentDetails', 'checkoutReviewOrder'].some((name) => this.isPage(name, state.url))) {
      return of(true);
    }
    return this.carts.takeActive().pipe(
      filter((cart) => !!cart),
      take(1),
      // The cart of Spartacus does not always say its kind of delivery. SAP Commerce knows whether it needs a window.
      switchMap((cart) => (cart.code ? this.slots.offer(cart) : of(undefined))),
      // SAP Commerce checks again when the order is placed, so an error here may let the customer go on
      catchError(() => of(undefined)),
      map((offer) => {
        if (!offer?.needed || offer.selected) {
          return true;
        }
        this.messages.add({ key: 'groczySlots.chooseFirst' }, GlobalMessageType.MSG_TYPE_ERROR);
        return this.router.parseUrl(this.paths.transform({ cxRoute: 'checkoutDeliveryMode' }).join('/').replace('//', '/'));
      }),
    );
  }

  private isPage(name: string, url: string): boolean {
    const path = url.split(/[?#]/)[0];
    return !!this.routes.getRouteConfig(name)?.paths?.some((one) => path.endsWith(`/${one}`));
  }
}
