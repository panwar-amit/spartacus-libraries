import { TranslationChunksConfig, TranslationResources } from '@spartacus/core';

export const buyAgainTranslationChunks: TranslationChunksConfig = { groczyBuyAgain: ['groczyBuyAgain'] };

export const buyAgainTranslations: TranslationResources = {
  en: {
    groczyBuyAgain: {
      groczyBuyAgain: {
        intro: 'What you have bought before, with the prices of today.',
        none: 'Nothing here yet. After your first order you find its products here.',
        error: 'We could not load your products. Please try again.',
        forgotten: 'Forgotten something? You often buy this:',
        add: 'Add',
        soldOut: 'Sold out',
        inCart: '{{ quantity }} in your basket',
        all: 'Put everything into the basket again',
        allAdded: 'We are putting the products of this order into your basket. What is sold out stays out.',
      },
    },
  },
  hi: {
    groczyBuyAgain: {
      groczyBuyAgain: {
        intro: 'जो आप पहले खरीद चुके हैं, आज के दामों पर।',
        none: 'यहाँ अभी कुछ नहीं है। पहले ऑर्डर के बाद उसका सामान यहाँ मिलेगा।',
        error: 'आपका सामान लोड नहीं हो सका। कृपया फिर कोशिश करें।',
        forgotten: 'कुछ भूल गए? आप अक्सर यह खरीदते हैं:',
        add: 'जोड़ें',
        soldOut: 'खत्म हो गया',
        inCart: 'आपकी टोकरी में {{ quantity }}',
        all: 'सारा सामान फिर से टोकरी में डालें',
        allAdded: 'हम इस ऑर्डर का सामान आपकी टोकरी में डाल रहे हैं। जो खत्म हो गया है, वह नहीं डाला जाएगा।',
      },
    },
  },
};
