import { assistantTranslations } from './shopping-assistant.translations';

/** All keys with the names in {{ }}, for example "done.added quantity name". */
function keys(texts: object, path = ''): string[] {
  return Object.entries(texts).flatMap(([key, value]) =>
    typeof value === 'string' ? [[path + key, ...[...value.matchAll(/{{(\w+)}}/g)].map((m) => m[1]).sort()].join(' ')] : keys(value, `${path}${key}.`),
  );
}

describe('assistantTranslations', () => {
  for (const language of ['de', 'hi']) {
    it(`has the same texts in ${language} as in English`, () => {
      expect(keys(assistantTranslations[language])).toEqual(keys(assistantTranslations['en']));
    });
  }
});
