import { NgModule } from '@angular/core';
import { EasyLoginsModule, LOGIN_WAYS } from '@amitpanwar/easy-logins-sap';
import { AppleButton } from './apple-button';

/** The only import a shop needs for the login with Apple. */
@NgModule({
  imports: [EasyLoginsModule],
  providers: [{ provide: LOGIN_WAYS, useValue: { id: 'apple', button: AppleButton }, multi: true }],
})
export class EasyAppleLoginModule {}
