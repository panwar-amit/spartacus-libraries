import { NgModule } from '@angular/core';
import { HttpErrorHandler, I18nConfig, OccConfig, provideConfig } from '@spartacus/core';
import { OutletPosition, provideOutlet } from '@spartacus/storefront';
import { LoginErrorHandler } from './login-error-handler';
import { LoginsComponent } from './logins.component';
import { loginTranslationChunks, loginTranslations } from './logins.translations';

/** What the logins have in common. A shop does not import this: the module of each login does it. */
@NgModule({
  providers: [
    provideOutlet({ id: 'ReturningCustomerLoginComponent', position: OutletPosition.AFTER, component: LoginsComponent }),
    { provide: HttpErrorHandler, useExisting: LoginErrorHandler, multi: true },
    provideConfig(<OccConfig>{ backend: { occ: { endpoints: { easyLogins: 'easy/logins', easyLoginToken: 'easy/logins/token' } } } }),
    provideConfig(<I18nConfig>{ i18n: { resources: loginTranslations, chunks: loginTranslationChunks } }),
  ],
})
export class EasyLoginsModule {}
