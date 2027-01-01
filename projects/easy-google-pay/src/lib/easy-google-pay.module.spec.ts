import { TestBed } from '@angular/core/testing';
import { WALLETS } from '@amitpanwar/easy-wallets-sap';
import { EasyGooglePayModule } from './easy-google-pay.module';

describe('EasyGooglePayModule', () => {
  it('adds Google Pay to the wallets, by the name that the extension uses', () => {
    TestBed.configureTestingModule({ imports: [EasyGooglePayModule] });
    expect(TestBed.inject(WALLETS)).toEqual([{ id: 'google_pay', button: 'googlePay' }]);
  });
});
