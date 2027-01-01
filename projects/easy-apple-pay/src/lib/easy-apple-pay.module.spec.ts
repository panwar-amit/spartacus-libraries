import { TestBed } from '@angular/core/testing';
import { WALLETS } from '@amitpanwar/easy-wallets-sap';
import { EasyApplePayModule } from './easy-apple-pay.module';

describe('EasyApplePayModule', () => {
  it('adds Apple Pay to the wallets, by the name that the extension uses', () => {
    TestBed.configureTestingModule({ imports: [EasyApplePayModule] });
    expect(TestBed.inject(WALLETS)).toEqual([{ id: 'apple_pay', button: 'applePay' }]);
  });
});
