import { localeOf, pickVoice } from './assistant-voices';

const voice = (name: string, lang: string) => ({ name, lang }) as SpeechSynthesisVoice;
const mac = [
  voice('Rishi', 'en-IN'),
  voice('Albert', 'en-US'),
  voice('Daniel', 'en-GB'),
  voice('Flo (English (United States))', 'en-US'),
  voice('Samantha', 'en-US'),
  voice('Eddy (German (Germany))', 'de-DE'),
  voice('Anna', 'de-DE'),
  voice('Amélie', 'fr-CA'),
  voice('Thomas', 'fr-FR'),
];

describe('pickVoice', () => {
  const name = (voices: SpeechSynthesisVoice[], locale: string) => pickVoice(voices, locale)?.name;

  it('takes a female voice of the language and never a robotic one', () => {
    expect(name(mac, 'en-US')).toBe('Samantha');
    expect(name(mac, 'de-DE')).toBe('Anna');
    expect(name(mac, 'fr-FR')).toBe('Amélie');
  });

  it('takes the most natural one of the region', () => {
    const more = [...mac, voice('Google US English', 'en-US'), voice('Google UK English Male', 'en-GB'), voice('Google UK English Female', 'en-GB')];
    expect(name(more, 'en-US')).toBe('Google US English');
    expect(name(more, 'en-GB')).toBe('Google UK English Female');
    expect(name([...more, voice('Ava (Premium)', 'en-US')], 'en-US')).toBe('Ava (Premium)');
    expect(name([...more, voice('Microsoft Guy Online (Natural)', 'en-US'), voice('Microsoft Aria Online (Natural)', 'en_US')], 'en-US')).toBe(
      'Microsoft Aria Online (Natural)',
    );
  });

  it('has an Indian voice for English in India, a female one if there is one', () => {
    expect(name(mac, 'en-IN')).toBe('Rishi');
    expect(name([...mac, voice('Google US English', 'en-US'), voice('Tara', 'en-IN')], 'en-IN')).toBe('Tara');
    expect(name([voice('Samantha', 'en-US')], 'en-IN')).toBe('Samantha');
  });

  it('has a female voice for Hindi', () => {
    const hindi = [voice('Google Hindi Male', 'hi-IN'), voice('Lekha', 'hi-IN')];
    expect(name([...mac, ...hindi], 'hi-IN')).toBe('Lekha');
    expect(name([...hindi, voice('Google हिन्दी', 'hi-IN')], 'hi-IN')).toBe('Google हिन्दी');
  });

  it('leaves the choice to the browser if no voice fits', () => {
    expect(name(mac, 'ja-JP')).toBeUndefined();
    expect(name([voice('Fred', 'en-US')], 'en-US')).toBeUndefined();
  });
});

describe('localeOf', () => {
  const india = ['en-IN', 'hi-IN'];

  it('finds a Hindi answer on an English page, also with English names in it', () => {
    expect(localeOf('चावल का भाव ₹69 प्रति किलो है।', india)).toBe('hi-IN');
    expect(localeOf('मैंने Sona Masoori Rice 5 kg आपके कार्ट में डाल दिया है।', india)).toBe('hi-IN');
  });

  it('finds an English answer on a Hindi page', () => {
    expect(localeOf('Atta (आटा) is whole wheat flour. The bag of 5 kg is cheaper.', ['hi-IN', 'en-IN'])).toBe('en-IN');
  });

  it('stays with the page if the letters do not tell', () => {
    expect(localeOf('₹345.00', ['hi-IN', 'en-IN'])).toBe('hi-IN');
    expect(localeOf('Guten Tag', ['de-DE', 'en-US'])).toBe('de-DE');
    expect(localeOf('नमस्ते', ['en-US'])).toBe('en-US');
    expect(localeOf('カメラを見せて', ['en-US', 'ja-JP'])).toBe('ja-JP');
  });
});
