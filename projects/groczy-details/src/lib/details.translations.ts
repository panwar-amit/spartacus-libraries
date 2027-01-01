import { TranslationChunksConfig, TranslationResources } from '@spartacus/core';

export const detailsTranslationChunks: TranslationChunksConfig = { groczyDetails: ['groczyDetails'] };

export const detailsTranslations: TranslationResources = {
  en: {
    groczyDetails: {
      groczyDetails: {
        dietTitle: 'Diet',
        diet: { veg: 'Vegetarian', nonveg: 'Not vegetarian', vegan: 'Vegan' },
        allergensTitle: 'Allergens',
        allergens: {
          gluten: 'Gluten', milk: 'Milk', egg: 'Egg', fish: 'Fish', crustacean: 'Shellfish',
          peanut: 'Peanuts', nuts: 'Tree nuts', soy: 'Soya', sulphite: 'Sulphites',
        },
        allergensNone: 'None declared.',
        allergensUnknown: 'We have no information. Please read the label before you eat it.',
        readLabel: 'Please also read the label.',
        shelfLifeTitle: 'Keeps',
        shelfLife: 'At least {{ days }} days after delivery',
        shelfLifeOne: 'At least 1 day after delivery',
      },
    },
  },
  hi: {
    groczyDetails: {
      groczyDetails: {
        dietTitle: 'आहार',
        diet: { veg: 'शाकाहारी', nonveg: 'मांसाहारी', vegan: 'वीगन' },
        allergensTitle: 'एलर्जी की जानकारी',
        allergens: {
          gluten: 'ग्लूटेन', milk: 'दूध', egg: 'अंडा', fish: 'मछली', crustacean: 'झींगा-केकड़ा',
          peanut: 'मूँगफली', nuts: 'मेवे', soy: 'सोया', sulphite: 'सल्फाइट',
        },
        allergensNone: 'कोई घोषित नहीं।',
        allergensUnknown: 'हमारे पास जानकारी नहीं है। खाने से पहले लेबल ज़रूर पढ़ें।',
        readLabel: 'कृपया लेबल भी पढ़ें।',
        shelfLifeTitle: 'कब तक ठीक रहेगा',
        shelfLife: 'डिलीवरी के बाद कम से कम {{ days }} दिन',
        shelfLifeOne: 'डिलीवरी के बाद कम से कम 1 दिन',
      },
    },
  },
};
