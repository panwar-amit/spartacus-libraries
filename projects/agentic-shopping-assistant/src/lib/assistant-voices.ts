/**
 * Browsers do not say whether a voice is female or natural, only its name. These are the female voices of Apple, Microsoft
 * and Google for the languages of the shop. A name that is missing here is only used if there is nothing better.
 */
const FEMALE = new RegExp(
  '\\b(' +
    [
      'Female|Samantha|Ava|Allison|Zoe|Joelle|Noelle|Nicky|Susan|Kate|Serena|Stephanie|Martha|Karen|Catherine|Moira|Tessa|Tara|Isha|Veena', // Apple, English
      'Anna|Petra|Helena|Audrey|Aurelie|Aurélie|Marie|Amelie|Amélie|Kyoko|Tingting|Ting-Ting|Lili|Lilian|Meijia|Lekha', // Apple, others
      'Aria|Jenny|Emma|Michelle|Sonia|Libby|Natasha|Neerja|Zira|Hazel', // Microsoft, English
      'Katja|Amala|Seraphina|Hedda|Denise|Eloise|Vivienne|Hortense|Julie|Sylvie|Nanami|Haruka|Ayumi|Xiaoxiao|Xiaoyi|Huihui|Yaoyao|HsiaoChen|Swara|Kalpana', // Microsoft, others
    ].join('|') +
    ')\\b|^Google (US English|Deutsch|français|日本語|普通话|國語|हिन्दी)',
  'i',
);
/** Fun voices and old synthetic ones, which nobody wants to listen to in a shop. */
const ROBOTIC =
  /^(Albert|Bad News|Bahh|Bells|Boing|Bubbles|Cellos|Eddy|Flo|Fred|Good News|Grandma|Grandpa|Jester|Junior|Kathy|Organ|Ralph|Reed|Rocko|Sandy|Shelley|Superstar|Trinoids|Whisper|Wobble|Zarvox)\b/;

/** English in India sounds so different that a voice from there comes first, even if no female one is on the device. */
const OWN_SOUND = ['en-in'];

/** The nicest female voice for a language and region, for example de-AT. Undefined: the browser shall choose. */
export function pickVoice(voices: SpeechSynthesisVoice[], locale: string): SpeechSynthesisVoice | undefined {
  const wanted = locale.toLowerCase();
  const rate = (v: SpeechSynthesisVoice) =>
    (FEMALE.test(v.name) ? 100 : 0) +
    (tag(v) === wanted ? (OWN_SOUND.includes(wanted) ? 200 : 50) : 0) +
    (/natural|neural/i.test(v.name) ? 40 : /premium/i.test(v.name) ? 35 : /enhanced/i.test(v.name) ? 30 : /^Google/.test(v.name) ? 25 : 0);
  return voices
    .filter((v) => tag(v).split('-')[0] === wanted.split('-')[0] && !ROBOTIC.test(v.name))
    .sort((a, b) => rate(b) - rate(a))[0];
}

/** Which letters a language uses, where the name of its script is not that of its letters. */
const LETTERS: Record<string, string[]> = { Jpan: ['Hira', 'Kana', 'Hani'], Hans: ['Hani'], Hant: ['Hani'], Kore: ['Hang'] };

/**
 * The language of a text among those of the shop, seen from its letters. If they do not tell, it is the first one.
 * An English voice cannot read Hindi letters, but a Hindi voice can read English names of products: a fifth of Hindi is enough.
 */
export function localeOf(text: string, locales: string[]): string {
  const all = text.match(/[\p{L}\p{M}]/gu)?.length ?? 0;
  const scripts = locales.map((locale) => {
    const script = new Intl.Locale(locale).maximize().script ?? 'Latn';
    const letters = (LETTERS[script] ?? [script]).map((s) => `\\p{Script=${s}}`).join('');
    return { locale, latin: script === 'Latn', share: (text.match(new RegExp(`[${letters}]`, 'gu'))?.length ?? 0) / (all || 1) };
  });
  const others = scripts.filter((s) => !s.latin && s.share >= 0.2).sort((a, b) => b.share - a.share);
  return (others[0] ?? scripts.find((s) => s.latin && s.share > 0) ?? scripts[0]).locale;
}

/** Android writes en_US. */
function tag(voice: SpeechSynthesisVoice): string {
  return voice.lang.replace('_', '-').toLowerCase();
}
