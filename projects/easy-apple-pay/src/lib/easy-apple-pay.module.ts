import { NgModule } from '@angular/core';
import { EasyWalletsModule, WALLETS } from '@amitpanwar/easy-wallets-sap';

/** The only import a shop needs for Apple Pay: on the payment page, and as "Buy with Apple Pay" on the cart and product pages. */
@NgModule({
  imports: [EasyWalletsModule],
  providers: [{ provide: WALLETS, useValue: { id: 'apple_pay', button: 'applePay' }, multi: true }],
})
export class EasyApplePayModule {}
