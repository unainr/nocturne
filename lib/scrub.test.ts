import test from 'node:test';
import assert from 'node:assert/strict';
import {
  TOTAL_FRAMES,
  NOCTURNE_WARDROBE_ITEMS,
  WARDROBE_CATEGORIES,
  getFrameSrc,
  progressToFrameIndex,
  frameIndexToTimecode,
  computeCoverRect,
  buildPriorityLoadOrder,
  findNearestReadyFrame,
  getActiveChapterIndex,
  validateInquiryForm,
  filterWardrobeItems,
} from './scrub';

test('getFrameSrc formats 1-based 4-digit WebP paths and clamps bounds', () => {
  assert.equal(getFrameSrc(0), '/assets/frames/frame_0001.webp');
  assert.equal(getFrameSrc(143), '/assets/frames/frame_0144.webp');
  assert.equal(getFrameSrc(-5), '/assets/frames/frame_0001.webp');
  assert.equal(getFrameSrc(999), '/assets/frames/frame_0144.webp');
});

test('progressToFrameIndex maps [0, 1] linearly and handles invalid inputs safely', () => {
  assert.equal(progressToFrameIndex(0), 0);
  assert.equal(progressToFrameIndex(1), TOTAL_FRAMES - 1);
  assert.equal(progressToFrameIndex(0.5), 72);
  assert.equal(progressToFrameIndex(-0.2), 0);
  assert.equal(progressToFrameIndex(1.5), TOTAL_FRAMES - 1);
  assert.equal(progressToFrameIndex(Number.NaN), 0);
});

test('frameIndexToTimecode formats 24fps tabular timecodes', () => {
  assert.equal(frameIndexToTimecode(0), '00:00:00');
  assert.equal(frameIndexToTimecode(24), '00:01:00');
  assert.equal(frameIndexToTimecode(29), '00:01:05');
  assert.equal(frameIndexToTimecode(143), '00:05:23');
});

test('computeCoverRect fills destination viewport while preserving 16:9 aspect ratio', () => {
  const desktop = computeCoverRect(1280, 720, 1440, 900);
  assert.ok(Math.abs(desktop.dh - 900) < 0.01);
  assert.ok(desktop.dw >= 1440);
  assert.ok(desktop.dx <= 0);

  const mobile = computeCoverRect(1280, 720, 390, 844);
  assert.ok(Math.abs(mobile.dh - 844) < 0.01);
  assert.ok(mobile.dw > 1400);
  assert.ok(mobile.dx < -500);
});

test('buildPriorityLoadOrder yields every frame exactly once starting with keyframes', () => {
  const order = buildPriorityLoadOrder(144);
  assert.equal(order.length, 144);
  assert.equal(new Set(order).size, 144);
  assert.equal(order[0], 0);
  assert.equal(order[1], 143);
});

test('findNearestReadyFrame falls back to closest decoded frame', () => {
  const ready = [true, false, false, false, true, false];
  assert.equal(findNearestReadyFrame(ready, 0), 0);
  assert.equal(findNearestReadyFrame(ready, 1), 0);
  assert.equal(findNearestReadyFrame(ready, 3), 4);
  assert.equal(findNearestReadyFrame(ready, 5), 4);
});

test('getActiveChapterIndex tracks scroll thresholds accurately', () => {
  assert.equal(getActiveChapterIndex(0), 0);
  assert.equal(getActiveChapterIndex(0.35), 0);
  assert.equal(getActiveChapterIndex(0.36), 1);
  assert.equal(getActiveChapterIndex(0.71), 1);
  assert.equal(getActiveChapterIndex(0.72), 2);
  assert.equal(getActiveChapterIndex(1), 2);
});

test('validateInquiryForm rejects invalid inputs and accepts valid submissions', () => {
  const invalid = validateInquiryForm({ name: 'A', email: 'bad', brief: 'short' });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.name);
  assert.ok(invalid.errors.email);
  assert.ok(invalid.errors.brief);

  const valid = validateInquiryForm({
    name: 'Elena Vance',
    email: 'elena@atelier.film',
    brief: 'Requesting private 35mm print screening for winter exhibition.',
  });
  assert.equal(valid.valid, true);
  assert.deepEqual(valid.errors, {});
});

test('NOCTURNE_WARDROBE_ITEMS has 12 unique pieces and filterWardrobeItems filters cleanly', () => {
  assert.equal(NOCTURNE_WARDROBE_ITEMS.length, 12);
  const ids = new Set(NOCTURNE_WARDROBE_ITEMS.map((item) => item.id));
  assert.equal(ids.size, NOCTURNE_WARDROBE_ITEMS.length);
  for (const item of NOCTURNE_WARDROBE_ITEMS) {
    assert.ok(item.name.length > 0);
    assert.ok(item.color.startsWith('#'));
    assert.ok(item.details.length >= 2);
  }

  assert.equal(filterWardrobeItems(NOCTURNE_WARDROBE_ITEMS, 'all').length, 12);
  for (const cat of WARDROBE_CATEGORIES) {
    if (cat.id !== 'all') {
      const subset = filterWardrobeItems(NOCTURNE_WARDROBE_ITEMS, cat.id);
      assert.ok(subset.length >= 3);
      assert.ok(subset.every((g) => g.category === cat.id));
    }
  }
});

