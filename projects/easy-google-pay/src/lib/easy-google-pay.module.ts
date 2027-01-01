import { NgModule } from '@angular/core';
import { EasyWalletsModule, WALLETS } from '@amitpanwar/easy-wallets-sap';

/** The only import a shop needs for Google Pay: on the payment page, and as "Buy with Google Pay" on the cart and product pages. */
@NgModule({
  imports: [EasyWalletsModule],
  providers: [{ provide: WALLETS, useValue: { id: 'google_pay', button: 'googlePay' }, multi: true }],
})
export class EasyGooglePayModule {}
