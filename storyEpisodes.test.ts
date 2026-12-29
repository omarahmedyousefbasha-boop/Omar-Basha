import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CHARACTER_POSE_TITLES,
  getMatchEpisode,
  getStageAllEpisodes,
  pickRandomPose,
} from './storyEpisodes';
import { LiveEventSpeaker } from './types';

test('pickRandomPose maps RNG outputs evenly onto poses 1..6', () => {
  const samples = [0, 0.17, 0.34, 0.51, 0.68, 0.99];
  const poses = samples.map((v) => pickRandomPose(() => v));
  assert.deepEqual(poses, [1, 2, 3, 4, 5, 6]);
});

test('getMatchEpisode includes all 5 speakers with speaker-matched random poses', () => {
  const sequence = [0.05, 0.25, 0.45, 0.72, 0.95];
  let idx = 0;
  const deterministicRng = () => {
    const val = sequence[idx % sequence.length];
    idx += 1;
    return val;
  };

  const ep = getMatchEpisode('zamalek', 3, 'عمر', deterministicRng);
  const speakers = ep.beats.map((b) => b.character);
  assert.deepEqual(speakers, ['marwan', 'salah', 'omar', 'yahya', 'ziad']);

  // Verify each speaker got the randomized pose 1..6 and its matching character pose label
  assert.deepEqual(
    ep.beats.map((b) => b.pose),
    [1, 2, 3, 5, 6],
  );
  for (const beat of ep.beats) {
    assert.equal(
      beat.poseTitleAr,
      CHARACTER_POSE_TITLES[beat.character as LiveEventSpeaker][beat.pose],
    );
  }
});

test('getStageAllEpisodes generates distinct per-match stories across 10 matches', () => {
  const eps = getStageAllEpisodes('barcelona', 10, 'عمر', () => 0.5);
  assert.equal(eps.length, 10);
  assert.notEqual(eps[0].summaryAr, eps[4].summaryAr);
  assert.notEqual(eps[4].summaryAr, eps[9].summaryAr);
  for (const ep of eps) {
    assert.equal(ep.beats.length, 5);
  }
});
