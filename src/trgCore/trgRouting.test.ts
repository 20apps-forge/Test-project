import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTIVE_TRG_PAGE_ID,
  resolveTargetByTrigger,
  resolveTargetPage,
  TRG_PAGE_LIST,
} from './trgRouting';

test('resolveTargetPage returns requested support variant and falls back safely', () => {
  const privacy = resolveTargetPage('support-privacy');
  assert.equal(privacy.id, 'support-privacy');
  assert.equal(privacy.category, 'Privacy & Safety');

  const fallback = resolveTargetPage('non-existent-id');
  assert.equal(fallback.id, ACTIVE_TRG_PAGE_ID);
  assert.ok(TRG_PAGE_LIST.length >= 3);
});

test('resolveTargetByTrigger maps entry triggers to specific support pages', () => {
  assert.equal(resolveTargetByTrigger('privacy-support'), 'support-privacy');
  assert.equal(resolveTargetByTrigger('account-help'), 'support-account');
  assert.equal(resolveTargetByTrigger('instagram-support'), ACTIVE_TRG_PAGE_ID);
  assert.equal(resolveTargetByTrigger(undefined), ACTIVE_TRG_PAGE_ID);
});
