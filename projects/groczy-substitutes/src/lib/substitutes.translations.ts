import { TranslationChunksConfig, TranslationResources } from '@spartacus/core';

export const substitutesTranslationChunks: TranslationChunksConfig = { groczySubstitutes: ['groczySubstitutes'] };

export const substitutesTranslations: TranslationResources = {
  en: {
    groczySubstitutes: {
      groczySubstitutes: {
        title: 'Sold out. You could take this instead:',
        add: 'Add',
        replace: 'Replace',
        inCart: '{{ quantity }} in your basket',
        contains: 'Also contains:',
        allergensUnknown: 'We do not know its allergens. Please read the label.',
        allergens: {
          gluten: 'Gluten', milk: 'Milk', egg: 'Egg', fish: 'Fish', crustacean: 'Shellfish',
          peanut: 'Peanuts', nuts: 'Tree nuts', soy: 'Soya', sulphite: 'Sulphites',
        },
        replaced: 'Replaced. {{ quantity }} × {{ name }} is now in your basket.',
        failed: 'We could not replace the product. Please check your basket and try again.',
      },
    },
  },
  hi: {
    groczySubstitutes: {
      groczySubstitutes: {
        title: 'यह खत्म हो गया है। इसकी जगह आप यह ले सकते हैं:',
        add: 'जोड़ें',
        replace: 'बदलें',
        inCart: 'आपकी टोकरी में {{ quantity }}',
        contains: 'इसमें यह भी है:',
        allergensUnknown: 'इसकी एलर्जी की जानकारी हमारे पास नहीं है। कृपया लेबल पढ़ें।',
        allergens: {
          gluten: 'ग्लूटेन', milk: 'दूध', egg: 'अंडा', fish: 'मछली', crustacean: 'झींगा-केकड़ा',
          peanut: 'मूँगफली', nuts: 'मेवे', soy: 'सोया', sulphite: 'सल्फाइट',
        },
        replaced: 'बदल दिया गया। अब आपकी टोकरी में {{ quantity }} × {{ name }} है।',
        failed: 'सामान बदला नहीं जा सका। कृपया अपनी टोकरी देखें और फिर कोशिश करें।',
      },
    },
  },
};
