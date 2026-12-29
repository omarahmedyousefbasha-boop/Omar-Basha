import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ANTHEM_SECTIONS,
  buildHalawyAnthemTtsScript,
  hasPartnerAppMessageInUrl,
  isHalawySecretCode,
  isMessageFromPartnerApp,
  isRaremanSecretCode,
  isTamamDanceSecretCode,
  normalizeSecretCode,
  PARTNER_APP_ID,
  PARTNER_APP_URL,
} from './secretCodes';

test('normalizeSecretCode handles Arabic spacing, tatweel, and alef variants', () => {
  assert.equal(normalizeSecretCode('  حلاوي   الشحات  '), 'حلاوي الشحات');
  assert.equal(normalizeSecretCode('حلاوى الشحـات'), 'حلاوي الشحات');
  assert.equal(isHalawySecretCode('حلاوي الشحات'), true);
  assert.equal(isHalawySecretCode('حلاوى   الشحات'), true);
  assert.equal(isHalawySecretCode('كود غلط'), false);
});

test('isRaremanSecretCode matches Rareman case-insensitively with whitespace trimming', () => {
  assert.equal(isRaremanSecretCode('Rareman'), true);
  assert.equal(isRaremanSecretCode('  rareman '), true);
  assert.equal(isRaremanSecretCode('RAREMAN'), true);
  assert.equal(isRaremanSecretCode('rare man'), false);
});

test('isTamamDanceSecretCode matches تمام الرقص جمال and تمام ارقص جمال cleanly', () => {
  assert.equal(isTamamDanceSecretCode('تمام الرقص جمال'), true);
  assert.equal(isTamamDanceSecretCode('تمام ارقص جمال'), true);
  assert.equal(isTamamDanceSecretCode('تمام أرقص جمال'), true);
  assert.equal(isTamamDanceSecretCode('تمام رقص جمال'), true);
  assert.equal(isTamamDanceSecretCode('  تمام   ارقص  جمال '), true);
  assert.equal(isTamamDanceSecretCode('تمام الرقص'), false);
});

test('isMessageFromPartnerApp and hasPartnerAppMessageInUrl match the target AI Studio app safely', () => {
  assert.equal(isMessageFromPartnerApp(PARTNER_APP_URL), true);
  assert.equal(isMessageFromPartnerApp('روبيرتو كارلوس'), true);
  assert.equal(
    isMessageFromPartnerApp({ from: PARTNER_APP_URL, message: 'مرحبا' }),
    true,
  );
  assert.equal(
    isMessageFromPartnerApp({ text: 'gift', reward: 'roberto_carlos_127' }, PARTNER_APP_URL),
    true,
  );
  // Unrelated AI Studio or React DevTools/Vite messages must be ignored
  assert.equal(isMessageFromPartnerApp({ source: 'react-devtools-bridge' }, PARTNER_APP_URL), false);
  assert.equal(isMessageFromPartnerApp({ type: 'webpackOk' }), false);
  assert.equal(isMessageFromPartnerApp(null), false);

  assert.equal(hasPartnerAppMessageInUrl(`?from=${encodeURIComponent(PARTNER_APP_URL)}`, ''), true);
  assert.equal(hasPartnerAppMessageInUrl('', `#sender=${PARTNER_APP_ID}`), true);
  assert.equal(hasPartnerAppMessageInUrl('?code=roberto_carlos', ''), true);
  assert.equal(hasPartnerAppMessageInUrl('?roberto=1', ''), true);
  assert.equal(hasPartnerAppMessageInUrl('', '', PARTNER_APP_URL), true);
  // Normal game URLs or generic AI Studio root referrer must NOT trigger
  assert.equal(hasPartnerAppMessageInUrl('?mode=player', '', 'https://ai.studio/'), false);
});

test('anthem sections include both heroic and sad verses plus musical interlude', () => {
  assert.equal(ANTHEM_SECTIONS.length, 3);
  assert.equal(ANTHEM_SECTIONS[0].sectionType, 'heroic');
  assert.equal(ANTHEM_SECTIONS[1].sectionType, 'interlude');
  assert.equal(ANTHEM_SECTIONS[2].sectionType, 'sad');
  assert.ok(ANTHEM_SECTIONS[0].displayLyricAr.includes('عهد الأصدقاء'));
  assert.ok(ANTHEM_SECTIONS[2].displayLyricAr.includes('عدنا لماضينا'));
  assert.ok(buildHalawyAnthemTtsScript().includes('بلادي بلادي'));
});
