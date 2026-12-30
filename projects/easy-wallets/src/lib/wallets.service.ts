import { inject, Injectable } from '@angular/core';
import {
  BaseSiteService,
  ConverterService,
  CurrencyService,
  EventService,
  LanguageService,
  RoutingService,
  UserIdService,
} from '@spartacus/core';
import { ActiveCartFacade } from '@spartacus/cart/base/root';
import { Order, ORDER_NORMALIZER, OrderFacade, OrderPlacedEvent } from '@spartacus/order/root';
import { filter, firstValueFrom, take } from 'rxjs';
import { Stripe, StripeLoader } from './stripe';
import { WalletsClient } from './wallets-client';
import { CartAddress, WalletOrderAnswer, WalletOrderRequest, WalletProblem, WALLETS, Wallet, WalletSettings } from './wallets.model';

export interface OfferedWallet extends Wallet {
  name: string;
  express: boolean;
}

/** What all places with a wallet have in common: which wallets there are, and how an order is placed with one. */
@Injectable({ providedIn: 'root' })
export class WalletsService {
  private readonly client = inject(WalletsClient);
  private readonly loader = inject(StripeLoader);
  private readonly known = inject(WALLETS, { optional: true }) ?? [];
  private readonly sites = inject(BaseSiteService);
  private readonly languages = inject(LanguageService);
  private readonly currencies = inject(CurrencyService);
  private readonly users = inject(UserIdService);
  private readonly carts = inject(ActiveCartFacade);
  private readonly orders = inject(OrderFacade);
  private readonly events = inject(EventService);
  private readonly routing = inject(RoutingService);
  private readonly converter = inject(ConverterService);
  private readonly settings = new Map<string, Promise<WalletSettings>>();

  /** The wallets of this shop that the storefront has a library for. Empty if the extension is not installed. */
  async offered(): Promise<OfferedWallet[]> {
    const settings = await this.read();
    return !settings.publishableKey
      ? []
      : this.known.flatMap((wallet) => {
          const found = settings.wallets.find((w) => w.id === wallet.id);
          return found ? [{ ...wallet, name: found.name, express: found.express }] : [];
        });
  }

  async stripe(): Promise<Stripe> {
    const { publishableKey } = await this.read();
    return this.loader.load(publishableKey as string, await firstValueFrom(this.languages.getActive()));
  }

  currency(): Promise<string> {
    return firstValueFrom(this.currencies.getActive());
  }

  user(): Promise<string> {
    return firstValueFrom(this.users.takeUserId());
  }

  async activeCart(): Promise<CartAddress> {
    return { userId: await this.user(), cartId: await firstValueFrom(this.carts.takeActiveCartId()) };
  }

  /**
   * Places the order. Sends the same request again if the answer got lost, or after the customer's bank has asked something. The shop holds
   * the money only once, however often it is asked.
   */
  async place(at: CartAddress, guid: string, request: WalletOrderRequest, pause = 1500): Promise<WalletOrderAnswer> {
    for (let lost = 0, asked = 0; ; ) {
      let answer: WalletOrderAnswer;
      try {
        answer = await this.client.order(at, request);
      } catch (e) {
        // The cart is gone when its order exists, so another problem can also mean that an earlier request did work.
        const placed = await this.client.placed(guid).catch(() => undefined);
        if (placed) {
          return placed;
        }
        if (!(e instanceof WalletProblem) || e.code !== 'UNKNOWN' || ++lost > 2) {
          throw e;
        }
        await new Promise((wait) => setTimeout(wait, pause));
        continue;
      }
      if (answer.action !== 'BANK') {
        return answer;
      }
      if (++asked > 2) {
        throw new WalletProblem('DECLINED');
      }
      const checked = await (await this.stripe()).handleNextAction({ clientSecret: answer.clientSecret as string });
      if (checked.error) {
        throw new WalletProblem('DECLINED');
      }
    }
  }

  /** Shows the page that thanks for the order, as after the normal checkout. */
  async thank(at: CartAddress, answer: WalletOrderAnswer): Promise<void> {
    const order = this.converter.convert(answer.order ?? { code: answer.orderCode }, ORDER_NORMALIZER) as Order;
    this.orders.setPlacedOrder(order);
    await firstValueFrom(this.orders.getOrderDetails().pipe(filter(Boolean), take(1)));
    this.events.dispatch({ userId: at.userId, cartId: at.cartId, cartCode: at.cartId, order }, OrderPlacedEvent);
    this.routing.go({ cxRoute: 'orderConfirmation' });
  }

  private async read(): Promise<WalletSettings> {
    const site = await firstValueFrom(this.sites.getActive());
    let settings = this.settings.get(site);
    if (!settings) {
      settings = this.client.settings().catch(() => {
        this.settings.delete(site);
        return { wallets: [] };
      });
      this.settings.set(site, settings);
    }
    return settings;
  }
}
