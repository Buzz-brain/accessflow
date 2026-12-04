import assert from 'node:assert/strict';
import test from 'node:test';
import { selectSpeechVoice } from '../src/services/feedback/speechVoice.ts';

test('uses no hardcoded language when no voices are available', () => {
  assert.deepEqual(selectSpeechVoice([]), {});
});

test('prefers an available Nigerian English voice', () => {
  assert.deepEqual(
    selectSpeechVoice([
      { identifier: 'us', language: 'en-US' },
      { identifier: 'ng', language: 'en-NG' },
      { identifier: 'gb', language: 'en-GB' }
    ]),
    { voice: 'ng', language: 'en-NG' }
  );
});

test('falls back to other English voices and then any voice', () => {
  assert.deepEqual(
    selectSpeechVoice([
      { identifier: 'fr', language: 'fr-FR' },
      { identifier: 'gb', language: 'en-GB' }
    ]),
    { voice: 'gb', language: 'en-GB' }
  );
  assert.deepEqual(selectSpeechVoice([{ identifier: 'fr', language: 'fr-FR' }]), {
    voice: 'fr',
    language: 'fr-FR'
  });
});

test('ignores voices without identifiers', () => {
  assert.deepEqual(selectSpeechVoice([{ language: 'en-NG' }]), {});
});
