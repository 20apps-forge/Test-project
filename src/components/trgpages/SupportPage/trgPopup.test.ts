import assert from 'node:assert/strict';
import test from 'node:test';
import { resolveSupportTrgPopup, SUPPORT_TRG_POPUPS } from './trgPopup';

test('SupportPage trgPopup registry defines multiple distinct popups with safe fallback', () => {
  const popupIds = Object.keys(SUPPORT_TRG_POPUPS);
  assert.ok(popupIds.length >= 2);
  assert.equal(resolveSupportTrgPopup('support-notice').id, 'support-notice');
  assert.equal(resolveSupportTrgPopup('ticket-confirm').id, 'ticket-confirm');
  assert.equal(resolveSupportTrgPopup('unknown-id').id, 'support-notice');
  assert.equal(resolveSupportTrgPopup('constructor').id, 'support-notice');
});
