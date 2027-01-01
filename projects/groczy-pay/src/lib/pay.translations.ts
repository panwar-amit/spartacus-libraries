import { TranslationChunksConfig, TranslationResources } from '@spartacus/core';

export const payTranslationChunks: TranslationChunksConfig = { groczyPay: ['groczyPay'] };

export const payTranslations: TranslationResources = {
  en: {
    groczyPay: {
      groczyPay: {
        title: 'Pay online',
        note: 'You pay {{ amount }}. When the money has arrived, your order is placed.',
        with: 'Pay with {{ name }}',
        openApp: 'Open Google Pay',
        qr: 'QR code for the payment',
        scan: 'Scan this code with Google Pay on your phone and pay {{ amount }}.',
        waiting: 'We are waiting for your payment. Please leave this page open and do not change your cart.',
        other: 'Pay in another way',
        orCard: 'Or pay by card:',
        terms: 'Please accept the terms and conditions first.',
        failed: 'The payment did not work. Please try again or choose another way.',
        payingBack: 'Your payment arrived, but your cart had changed and could not be ordered. We are sending all of the money back.',
        late: 'We do not know yet if your payment arrived. If it did, we place your order and write you an e-mail. Please do not pay again.',
        changed: 'Something in your cart or your delivery time changed. Please check it and try again.',
        notAvailable: 'This way to pay does not work at the moment. Please try again or choose another one.',
      },
    },
  },
  hi: {
    groczyPay: {
      groczyPay: {
        title: 'ऑनलाइन भुगतान',
        note: 'आपको {{ amount }} का भुगतान करना है। पैसे मिलते ही आपका ऑर्डर हो जाएगा।',
        with: '{{ name }} से भुगतान करें',
        openApp: 'Google Pay खोलें',
        qr: 'भुगतान के लिए QR कोड',
        scan: 'अपने फ़ोन पर Google Pay से यह कोड स्कैन करें और {{ amount }} का भुगतान करें।',
        waiting: 'हम आपके भुगतान की प्रतीक्षा कर रहे हैं। कृपया यह पेज खुला रखें और कार्ट न बदलें।',
        other: 'किसी और तरीके से भुगतान करें',
        orCard: 'या कार्ड से भुगतान करें:',
        terms: 'कृपया पहले नियम और शर्तें स्वीकार करें।',
        failed: 'भुगतान नहीं हो सका। कृपया फिर कोशिश करें या दूसरा तरीका चुनें।',
        payingBack: 'आपका भुगतान मिल गया, लेकिन कार्ट बदल जाने से ऑर्डर नहीं हो सका। हम पूरे पैसे वापस भेज रहे हैं।',
        late: 'अभी पता नहीं है कि आपका भुगतान मिला या नहीं। मिलने पर हम आपका ऑर्डर कर देंगे और आपको ई-मेल भेजेंगे। कृपया दोबारा भुगतान न करें।',
        changed: 'आपके कार्ट या डिलीवरी के समय में कुछ बदल गया है। कृपया जाँचें और फिर कोशिश करें।',
        notAvailable: 'भुगतान का यह तरीका अभी काम नहीं कर रहा है। कृपया फिर कोशिश करें या दूसरा तरीका चुनें।',
      },
    },
  },
};
