const test = require('node:test');
const assert = require('node:assert/strict');

const {
  buildWheelSegments,
  computeStopAngle,
  createWheelSequence,
} = require('../js/wheel.js');

function team(id) {
  return { id, name: `Time ${id}`, initials: id.toUpperCase(), colors: ['#112233', '#445566'] };
}

function createScheduler() {
  let nextId = 1;
  const jobs = new Map();

  return {
    setTimeout(callback) {
      const id = nextId;
      nextId += 1;
      jobs.set(id, callback);
      return id;
    },
    clearTimeout(id) {
      jobs.delete(id);
    },
    flushNext() {
      const entry = jobs.entries().next().value;
      if (!entry) return false;
      const [id, callback] = entry;
      jobs.delete(id);
      callback();
      return true;
    },
    flushAll() {
      while (this.flushNext()) {}
    },
  };
}

test('buildWheelSegments limits and deduplicates a large pool while retaining the winner', () => {
  const pool = Array.from({ length: 24 }, (_, index) => team(String(index + 1)));
  const winner = pool[21];
  const segments = buildWheelSegments([...pool, pool[0], pool[1]], winner);

  assert.equal(segments.length, 16);
  assert.equal(new Set(segments.map(({ id }) => id)).size, segments.length);
  assert.ok(segments.some(({ id }) => id === winner.id));
});

test('computeStopAngle places the winning segment center under the top pointer', () => {
  const segments = [team('a'), team('b'), team('c'), team('d')];

  assert.equal(computeStopAngle(segments, 'a', 3), 1035);
  assert.equal(computeStopAngle(segments, 'c', 3), 855);
  assert.throws(() => computeStopAngle(segments, 'missing', 3), /vencedor/i);
});

test('skip reveals every predetermined result in order and completes exactly once', () => {
  const drawOrder = [
    { playerIndex: 0, slotIndex: 0, team: team('a') },
    { playerIndex: 1, slotIndex: 0, team: team('b') },
    { playerIndex: 0, slotIndex: 1, team: team('c') },
  ];
  const scheduler = createScheduler();
  const steps = [];
  const completions = [];
  const sequence = createWheelSequence({
    drawOrder,
    onStep: (step, meta) => steps.push({ step, meta }),
    onComplete: (result) => completions.push(result),
    timing: scheduler,
  });

  sequence.start();
  sequence.skip();
  sequence.skip();
  scheduler.flushAll();

  assert.deepEqual(steps.map(({ step }) => step), drawOrder);
  assert.deepEqual(steps.map(({ meta }) => meta.skipped), [true, true, true]);
  assert.equal(completions.length, 1);
  assert.equal(completions[0], drawOrder);
  assert.deepEqual(sequence.getStatus(), { state: 'complete', index: 3, total: 3 });
});

test('reduced motion reveals the full sequence without scheduling long waits', () => {
  const drawOrder = [
    { playerIndex: 0, slotIndex: 0, team: team('a') },
    { playerIndex: 1, slotIndex: 0, team: team('b') },
  ];
  const scheduler = createScheduler();
  const steps = [];
  let completed = 0;
  const sequence = createWheelSequence({
    drawOrder,
    reducedMotion: true,
    onStep: (step) => steps.push(step),
    onComplete: () => { completed += 1; },
    timing: scheduler,
  });

  sequence.start();

  assert.deepEqual(steps, drawOrder);
  assert.equal(completed, 1);
  assert.equal(scheduler.flushNext(), false);
});

test('cancel clears pending work and prevents later callbacks', () => {
  const scheduler = createScheduler();
  const calls = [];
  const sequence = createWheelSequence({
    drawOrder: [{ playerIndex: 0, slotIndex: 0, team: team('a') }],
    onStep: () => calls.push('step'),
    onComplete: () => calls.push('complete'),
    timing: scheduler,
  });

  sequence.start();
  sequence.cancel();
  scheduler.flushAll();

  assert.deepEqual(calls, []);
  assert.deepEqual(sequence.getStatus(), { state: 'cancelled', index: 0, total: 1 });
});
