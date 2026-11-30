import assert from 'node:assert/strict';
import test from 'node:test';
import { createTheme } from '../src/theme/tokens.ts';

const colorKeys = [
  'primary',
  'primaryDark',
  'primaryLight',
  'accentSurface',
  'background',
  'surface',
  'surfaceElevated',
  'surfaceMuted',
  'text',
  'textSecondary',
  'textOnPrimary',
  'border',
  'success',
  'successSurface',
  'warning',
  'warningSurface',
  'error',
  'errorSurface',
  'info',
  'infoSurface',
  'overlay',
  'skeleton'
] as const;

test('high-contrast themes define every semantic colour token', () => {
  for (const mode of ['light', 'dark'] as const) {
    const theme = createTheme(mode, true, 1);
    assert.equal(theme.highContrast, true);
    for (const key of colorKeys) {
      assert.ok(theme.colors[key], `${mode} high-contrast token ${key} is missing`);
    }
  }
});

test('text scale grows typography layout tolerances through layout scale', () => {
  const normal = createTheme('light', false, 1);
  const large = createTheme('light', false, 2);

  assert.equal(normal.layoutScale, 1);
  assert.equal(large.layoutScale, 1.5);
  assert.ok(large.spacing.md > normal.spacing.md);
  assert.equal(large.textScale, 2);
});
