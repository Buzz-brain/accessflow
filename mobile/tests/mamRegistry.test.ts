import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ACCESSIBILITY_PROFILES,
  ACCESSIBILITY_PROFILE_OPTIONS,
  getCriteriaForDimension,
  getCriteriaForScreen,
  getMamCriterion,
  getMamDimension,
  getTouchHitSlop,
  isSimplifiedGuidance,
  MAM_CRITERIA,
  MAM_DIMENSIONS,
  profilePatchForMode
} from '../src/features/accessibility/mam/mamAccessibilityRegistry.ts';

test('MAM registry contains five dimensions and twenty-five criteria', () => {
  assert.deepEqual(
    MAM_DIMENSIONS.map((dimension) => dimension.code),
    ['P', 'O', 'C', 'S', 'A']
  );
  assert.equal(MAM_CRITERIA.length, 25);

  for (const code of ['P', 'O', 'C', 'S', 'A'] as const) {
    assert.equal(getCriteriaForDimension(code).length, 5);
  }
});

test('MAM criteria use backend codes and do not contain scoring fields', () => {
  const codes = MAM_CRITERIA.map((criterion) => criterion.code);
  assert.ok(codes.includes('P01'));
  assert.ok(codes.includes('O05'));
  assert.ok(codes.includes('C03'));
  assert.ok(codes.includes('S03'));
  assert.ok(codes.includes('A05'));

  for (const criterion of MAM_CRITERIA) {
    const keys = Object.keys(criterion);
    assert.equal(keys.includes('weight'), false);
    assert.equal(keys.includes('score'), false);
    assert.equal(keys.includes('rating'), false);
  }
});

test('MAM lookups return runtime mappings', () => {
  assert.equal(getMamDimension('S')?.name, 'Security');
  assert.equal(getMamCriterion('s03')?.dimensionCode, 'S');
  assert.equal(getMamCriterion('missing'), undefined);

  const transferCriteria = getCriteriaForScreen('transfer').map((criterion) => criterion.code);
  assert.ok(transferCriteria.includes('C03'));
  assert.ok(transferCriteria.includes('S03'));
  assert.ok(transferCriteria.includes('O01'));
});

test('accessibility profiles cover all supported modes', () => {
  const modes = ACCESSIBILITY_PROFILE_OPTIONS.map((option) => option.value);
  assert.deepEqual(modes, ['balanced', 'voice_first', 'vibration_first', 'high_contrast', 'simplified', 'custom']);

  for (const mode of modes) {
    assert.ok(ACCESSIBILITY_PROFILES[mode]);
    assert.equal(profilePatchForMode(mode).preferredAccessibilityMode, mode);
  }

  assert.deepEqual(profilePatchForMode('custom'), { preferredAccessibilityMode: 'custom' });
});

test('touch sensitivity maps to hit slop and simplified guidance is derived from preferences', () => {
  assert.equal(getTouchHitSlop('low'), 12);
  assert.equal(getTouchHitSlop('medium'), 6);
  assert.equal(getTouchHitSlop('high'), 2);

  assert.equal(
    isSimplifiedGuidance({ simplifiedNavigation: true, preferredAccessibilityMode: 'balanced' } as never),
    true
  );
  assert.equal(
    isSimplifiedGuidance({ simplifiedNavigation: false, preferredAccessibilityMode: 'simplified' } as never),
    false
  );
  assert.equal(
    isSimplifiedGuidance({ simplifiedNavigation: false, preferredAccessibilityMode: 'balanced' } as never),
    false
  );
});
