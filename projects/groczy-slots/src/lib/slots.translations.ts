import { TranslationChunksConfig, TranslationResources } from '@spartacus/core';

export const slotsTranslationChunks: TranslationChunksConfig = { groczySlots: ['groczySlots'] };

export const slotsTranslations: TranslationResources = {
  en: {
    groczySlots: {
      groczySlots: {
        title: 'Delivery time',
        times: 'Times on this day',
        full: 'Fully booked',
        choose: 'Please choose a day and a time.',
        chosen: 'We come on {{ time }}. We hold this time for you for a while.',
        none: 'All times are booked. Please choose another kind of delivery, or try again later.',
        gone: 'This time is no longer free. Please choose another one.',
        chooseFirst: 'Please choose a delivery time first.',
        error: 'We could not save or load the delivery times. Please try again.',
      },
    },
  },
  hi: {
    groczySlots: {
      groczySlots: {
        title: 'डिलीवरी का समय',
        times: 'इस दिन के समय',
        full: 'पूरा बुक',
        choose: 'कृपया दिन और समय चुनें।',
        chosen: 'हम {{ time }} को आएँगे। यह समय कुछ देर तक आपके लिए सुरक्षित है।',
        none: 'सभी समय बुक हो चुके हैं। कृपया दूसरी तरह की डिलीवरी चुनें, या बाद में फिर कोशिश करें।',
        gone: 'यह समय अब खाली नहीं है। कृपया दूसरा समय चुनें।',
        chooseFirst: 'कृपया पहले डिलीवरी का समय चुनें।',
        error: 'डिलीवरी के समय सहेजे या लोड नहीं हो सके। कृपया फिर कोशिश करें।',
      },
    },
  },
};
