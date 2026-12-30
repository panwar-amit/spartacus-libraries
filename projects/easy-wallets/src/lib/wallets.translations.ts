import { TranslationChunksConfig, TranslationResources } from '@spartacus/core';

export const problemTexts = {
  UNKNOWN: 'We do not know yet if your order was placed. Please do not pay again. Look for our e-mail, or try again in a few minutes.',
  DECLINED: 'Your payment was declined. Please choose another card or another way to pay.',
  TOTAL_CHANGED: 'The total has changed. Please check it and try again.',
  CART_CHANGED: 'Your cart has changed. Please check it and pay again.',
  PAY_AGAIN: 'Your order has changed since you paid. Nothing was taken. Please pay again.',
  CARD_BRAND: 'The shop does not take this kind of card. Please choose another one.',
  NO_DELIVERY: 'We do not deliver to this address. Please choose another one.',
  ADDRESS_INCOMPLETE: 'The address from your wallet is not complete. Please add what is missing, or use the normal checkout.',
  EMAIL_MISSING: 'We need your e-mail address for the order. Please use the normal checkout.',
  PICKUP: 'You want to pick up a product in a store. Please use the normal checkout.',
  OUT_OF_STOCK: 'There are not enough of this product in stock.',
  NOT_COMPLETE: 'Something is still missing for this order. Please use the normal checkout.',
  REFUSED: 'This did not work. Nothing was taken. Please try again or choose another way to pay.',
};

export const walletTranslations: TranslationResources = {
  en: {
    easyWallets: {
      easyWallets: {
        payWith: 'Pay with your wallet',
        payNote: 'You choose your card now. Your order is placed only on the next page.',
        orCard: 'Or pay by card',
        chosen: 'You pay with {{name}}.',
        goOn: 'Continue',
        buyNow: 'Buy now',
        buyNote: 'Address and contact come from your wallet. When you approve there, you place the order and accept our',
        terms: 'Terms & Conditions',
        working: 'Please wait…',
        problem: problemTexts,
      },
    },
  },
  de: {
    easyWallets: {
      easyWallets: {
        payWith: 'Mit Wallet bezahlen',
        payNote: 'Sie wählen jetzt Ihre Karte. Bestellt wird erst auf der nächsten Seite.',
        orCard: 'Oder mit Karte bezahlen',
        chosen: 'Sie bezahlen mit {{name}}.',
        goOn: 'Weiter',
        buyNow: 'Sofort kaufen',
        buyNote: 'Adresse und Kontakt kommen aus Ihrem Wallet. Mit der Freigabe dort bestellen Sie zahlungspflichtig und akzeptieren unsere',
        terms: 'Allgemeinen Geschäftsbedingungen',
        working: 'Bitte warten…',
        problem: {
          UNKNOWN: 'Wir wissen noch nicht, ob Ihre Bestellung angekommen ist. Bitte bezahlen Sie nicht noch einmal. Achten Sie auf unsere E-Mail oder versuchen Sie es in einigen Minuten wieder.',
          DECLINED: 'Ihre Zahlung wurde abgelehnt. Bitte wählen Sie eine andere Karte oder Zahlungsart.',
          TOTAL_CHANGED: 'Der Gesamtbetrag hat sich geändert. Bitte prüfen Sie ihn und versuchen Sie es noch einmal.',
          CART_CHANGED: 'Ihr Warenkorb hat sich geändert. Bitte prüfen Sie ihn und bezahlen Sie noch einmal.',
          PAY_AGAIN: 'Ihre Bestellung hat sich seit der Zahlung geändert. Es wurde nichts abgebucht. Bitte bezahlen Sie noch einmal.',
          CARD_BRAND: 'Der Shop nimmt diese Kartenart nicht an. Bitte wählen Sie eine andere.',
          NO_DELIVERY: 'An diese Adresse liefern wir nicht. Bitte wählen Sie eine andere.',
          ADDRESS_INCOMPLETE: 'Die Adresse aus Ihrem Wallet ist nicht vollständig. Bitte ergänzen Sie sie oder nutzen Sie die normale Kasse.',
          EMAIL_MISSING: 'Wir brauchen Ihre E-Mail-Adresse für die Bestellung. Bitte nutzen Sie die normale Kasse.',
          PICKUP: 'Sie möchten ein Produkt im Geschäft abholen. Bitte nutzen Sie die normale Kasse.',
          OUT_OF_STOCK: 'Von diesem Produkt sind nicht genug auf Lager.',
          NOT_COMPLETE: 'Für diese Bestellung fehlt noch etwas. Bitte nutzen Sie die normale Kasse.',
          REFUSED: 'Das hat nicht geklappt. Es wurde nichts abgebucht. Bitte versuchen Sie es noch einmal oder wählen Sie eine andere Zahlungsart.',
        },
      },
    },
  },
};

export const walletTranslationChunks: TranslationChunksConfig = { easyWallets: ['easyWallets'] };
