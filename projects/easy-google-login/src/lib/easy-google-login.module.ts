import { NgModule } from '@angular/core';
import { EasyLoginsModule, LOGIN_WAYS } from '@amitpanwar/easy-logins-sap';
import { GoogleButton } from './google-button';

/** The only import a shop needs for the login with Google. */
@NgModule({
  imports: [EasyLoginsModule],
  providers: [{ provide: LOGIN_WAYS, useValue: { id: 'google', button: GoogleButton }, multi: true }],
})
export class EasyGoogleLoginModule {}
