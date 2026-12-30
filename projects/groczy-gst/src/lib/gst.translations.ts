import { TranslationChunksConfig, TranslationResources } from '@spartacus/core';

export const gstTranslationChunks: TranslationChunksConfig = { groczyGst: ['groczyGst'] };

export const gstTranslations: TranslationResources = {
  en: {
    groczyGst: {
      groczyGst: {
        title: 'Includes {{ tax }} GST',
        rate: 'Rate',
        taxable: 'Before tax',
        tax: 'GST',
        cgst: 'Central GST (CGST)',
        sgst: 'State GST (SGST)',
        utgst: 'Union territory GST (UTGST)',
        igst: 'Integrated GST (IGST)',
        addressMissing: 'Your delivery address decides how it is divided between the centre and the states.',
      },
    },
  },
  hi: {
    groczyGst: {
      groczyGst: {
        title: '{{ tax }} जीएसटी शामिल है',
        rate: 'दर',
        taxable: 'कर से पहले',
        tax: 'जीएसटी',
        cgst: 'केंद्रीय जीएसटी (CGST)',
        sgst: 'राज्य जीएसटी (SGST)',
        utgst: 'केंद्र शासित प्रदेश जीएसटी (UTGST)',
        igst: 'एकीकृत जीएसटी (IGST)',
        addressMissing: 'केंद्र और राज्यों के बीच इसका बँटवारा आपके डिलीवरी पते से तय होता है।',
      },
    },
  },
};
