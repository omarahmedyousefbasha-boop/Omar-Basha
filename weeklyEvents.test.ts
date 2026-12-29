import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getActiveWeeklyEvent,
  WEEKLY_LEGENDARY_EVENTS,
} from './weeklyEvents';

test('weekly legendary schedule activates Week 1 guaranteed power shot on launch week and rotates cleanly across all 4 weeks', () => {
  const week1Ms = Date.UTC(2026, 11, 11, 12, 0, 0);
  const week2Ms = Date.UTC(2026, 11, 19, 12, 0, 0);
  const week3Ms = Date.UTC(2026, 11, 26, 12, 0, 0);
  const week4Ms = Date.UTC(2027, 0, 2, 12, 0, 0);

  assert.equal(getActiveWeeklyEvent(week1Ms).id, 'guaranteed_power_shot');
  assert.equal(getActiveWeeklyEvent(week2Ms).id, 'ertugrul_curve_shot');
  assert.equal(getActiveWeeklyEvent(week3Ms).id, 'invisible_phase_dribble');
  assert.equal(getActiveWeeklyEvent(week4Ms).id, 'gk_helpless');
  assert.equal(WEEKLY_LEGENDARY_EVENTS.length, 4);
});
