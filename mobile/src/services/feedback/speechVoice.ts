export interface AvailableSpeechVoice {
  identifier?: string | null;
  language?: string | null;
}

export interface SelectedSpeechVoice {
  voice?: string;
  language?: string;
}

const normalizeLanguage = (language?: string | null) => (language ?? '').toLowerCase();

export function selectSpeechVoice(voices: AvailableSpeechVoice[]): SelectedSpeechVoice {
  const available = voices.filter((voice) => Boolean(voice.identifier));
  if (available.length === 0) return {};

  const preferred = ['en-ng', 'en-gb', 'en-us'];
  for (const language of preferred) {
    const match = available.find((voice) => normalizeLanguage(voice.language) === language);
    if (match?.identifier) return { voice: match.identifier, language: match.language ?? undefined };
  }

  const english = available.find((voice) => normalizeLanguage(voice.language).startsWith('en'));
  if (english?.identifier) return { voice: english.identifier, language: english.language ?? undefined };

  const fallback = available[0];
  return fallback?.identifier ? { voice: fallback.identifier, language: fallback.language ?? undefined } : {};
}
