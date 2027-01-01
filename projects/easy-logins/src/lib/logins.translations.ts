import { TranslationChunksConfig, TranslationResources } from '@spartacus/core';

export const problemTexts = {
  WRONG_PASSWORD: 'The password is not correct. Please try again.',
  NO_EMAIL: 'We need your e-mail address for an account. Please allow it, or register in the shop.',
  EMAIL_NOT_VERIFIED: 'Your e-mail address has not been confirmed there yet. Please confirm it first, or register in the shop.',
  NO_ACCOUNT: 'There is no account for you in this shop yet. Please ask your company or our customer service.',
  TOO_MANY: 'That were too many logins. Please wait some minutes and try again.',
  EXPIRED: 'This page was open for too long. Please load it again and log in.',
  NOT_AVAILABLE: 'This login does not work at the moment. Please try again later, or use your password.',
  REFUSED: 'The login did not work. Please try again.',
};

export const loginTranslations: TranslationResources = {
  en: {
    easyLogins: {
      easyLogins: {
        or: 'or',
        connect: 'Connect {{name}} with your account',
        connectNote: 'There is already an account for {{email}}. Enter its password once. After that you can log in with {{name}}.',
        password: 'Password of your account',
        connectNow: 'Connect and sign in',
        back: 'Back',
        forgot: 'Forgot password?',
        problem: problemTexts,
      },
    },
  },
  de: {
    easyLogins: {
      easyLogins: {
        or: 'oder',
        connect: '{{name}} mit Ihrem Konto verbinden',
        connectNote: 'Für {{email}} gibt es schon ein Konto. Geben Sie einmal das Passwort ein. Danach können Sie sich mit {{name}} anmelden.',
        password: 'Passwort Ihres Kontos',
        connectNow: 'Verbinden und anmelden',
        back: 'Zurück',
        forgot: 'Passwort vergessen?',
        problem: {
          WRONG_PASSWORD: 'Das Passwort stimmt nicht. Bitte versuchen Sie es noch einmal.',
          NO_EMAIL: 'Für ein Konto brauchen wir Ihre E-Mail-Adresse. Bitte geben Sie sie frei oder registrieren Sie sich im Shop.',
          EMAIL_NOT_VERIFIED: 'Ihre E-Mail-Adresse ist dort noch nicht bestätigt. Bitte bestätigen Sie sie zuerst oder registrieren Sie sich im Shop.',
          NO_ACCOUNT: 'Für Sie gibt es in diesem Shop noch kein Konto. Bitte fragen Sie Ihre Firma oder unseren Kundenservice.',
          TOO_MANY: 'Das waren zu viele Anmeldungen. Bitte warten Sie einige Minuten und versuchen Sie es noch einmal.',
          EXPIRED: 'Diese Seite war zu lange offen. Bitte laden Sie sie neu und melden Sie sich an.',
          NOT_AVAILABLE: 'Diese Anmeldung geht im Moment nicht. Bitte versuchen Sie es später oder nutzen Sie Ihr Passwort.',
          REFUSED: 'Die Anmeldung hat nicht geklappt. Bitte versuchen Sie es noch einmal.',
        },
      },
    },
  },
  hi: {
    easyLogins: {
      easyLogins: {
        or: 'या',
        connect: '{{name}} को अपने खाते से जोड़ें',
        connectNote: '{{email}} के लिए खाता पहले से है। उसका पासवर्ड एक बार डालें। इसके बाद आप {{name}} से साइन इन कर सकते हैं।',
        password: 'आपके खाते का पासवर्ड',
        connectNow: 'जोड़ें और साइन इन करें',
        back: 'वापस',
        forgot: 'पासवर्ड भूल गए?',
        problem: {
          WRONG_PASSWORD: 'पासवर्ड सही नहीं है। कृपया फिर कोशिश करें।',
          NO_EMAIL: 'खाते के लिए हमें आपका ईमेल पता चाहिए। कृपया उसकी अनुमति दें, या दुकान में पंजीकरण करें।',
          EMAIL_NOT_VERIFIED: 'आपके ईमेल पते की वहाँ अभी पुष्टि नहीं हुई है। कृपया पहले उसकी पुष्टि करें, या दुकान में पंजीकरण करें।',
          NO_ACCOUNT: 'इस दुकान में आपका खाता अभी नहीं है। कृपया अपनी कंपनी या हमारी ग्राहक सेवा से पूछें।',
          TOO_MANY: 'बहुत बार साइन इन किया गया। कृपया कुछ मिनट रुककर फिर कोशिश करें।',
          EXPIRED: 'यह पेज बहुत देर से खुला है। कृपया इसे फिर से लोड करके साइन इन करें।',
          NOT_AVAILABLE: 'यह साइन इन अभी काम नहीं कर रहा है। कृपया बाद में कोशिश करें, या अपना पासवर्ड इस्तेमाल करें।',
          REFUSED: 'साइन इन नहीं हो पाया। कृपया फिर कोशिश करें।',
        },
      },
    },
  },
};

export const loginTranslationChunks: TranslationChunksConfig = { easyLogins: ['easyLogins'] };
