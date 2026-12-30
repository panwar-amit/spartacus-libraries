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
};

export const loginTranslationChunks: TranslationChunksConfig = { easyLogins: ['easyLogins'] };
