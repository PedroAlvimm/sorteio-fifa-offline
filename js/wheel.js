(function initWheel(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.FifaWheel = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createWheelApi() {
  function buildWheelSegments(pool, winner, maxSegments = 16) {
    if (!winner || !winner.id) throw new TypeError('O vencedor da roleta é obrigatório.');
    if (!Number.isInteger(maxSegments) || maxSegments < 1) {
      throw new RangeError('O limite de segmentos deve ser um inteiro positivo.');
    }

    const unique = [];
    const seen = new Set();
    for (const candidate of Array.isArray(pool) ? pool : []) {
      if (!candidate || !candidate.id || seen.has(candidate.id)) continue;
      seen.add(candidate.id);
      unique.push(candidate);
    }

    const winnerIndex = unique.findIndex(({ id }) => id === winner.id);
    if (winnerIndex === -1) unique.push(winner);
    if (unique.length <= maxSegments) return unique;

    const visible = unique.slice(0, maxSegments);
    if (!visible.some(({ id }) => id === winner.id)) visible[maxSegments - 1] = winner;
    return visible;
  }

  function computeStopAngle(segments, winnerId, extraTurns = 4) {
    if (!Array.isArray(segments) || segments.length === 0) {
      throw new TypeError('A roleta precisa de segmentos.');
    }
    const winnerIndex = segments.findIndex(({ id }) => id === winnerId);
    if (winnerIndex === -1) throw new RangeError('O vencedor não está nos segmentos da roleta.');
    const turns = Number.isFinite(extraTurns) ? Math.max(0, extraTurns) : 0;
    const segmentAngle = 360 / segments.length;
    const winnerCenter = (winnerIndex + 0.5) * segmentAngle;
    return turns * 360 - winnerCenter;
  }

  function createWheelSequence(options = {}) {
    const drawOrder = Array.isArray(options.drawOrder) ? options.drawOrder : [];
    const reducedMotion = Boolean(options.reducedMotion);
    const onStep = typeof options.onStep === 'function' ? options.onStep : function noop() {};
    const onComplete = typeof options.onComplete === 'function' ? options.onComplete : function noop() {};
    const timing = options.timing || globalThis;
    const stepDelay = Number.isFinite(options.stepDelay) ? Math.max(0, options.stepDelay) : 2200;
    let state = 'idle';
    let index = 0;
    let timerId = null;
    let completed = false;

    function status() {
      return { state, index, total: drawOrder.length };
    }

    function finish() {
      if (completed || state === 'cancelled') return;
      completed = true;
      state = 'complete';
      onComplete(drawOrder);
    }

    function reveal(skipped) {
      if (state !== 'running') return;
      if (index >= drawOrder.length) {
        finish();
        return;
      }
      const currentIndex = index;
      index += 1;
      onStep(drawOrder[currentIndex], {
        index: currentIndex,
        total: drawOrder.length,
        skipped,
      });
      if (index >= drawOrder.length) finish();
    }

    function scheduleNext() {
      timerId = timing.setTimeout(function scheduledReveal() {
        timerId = null;
        reveal(false);
        if (state === 'running') scheduleNext();
      }, stepDelay);
    }

    function start() {
      if (state !== 'idle') return status();
      state = 'running';
      if (reducedMotion) {
        while (state === 'running' && index < drawOrder.length) reveal(false);
        if (state === 'running') finish();
      } else if (drawOrder.length === 0) {
        finish();
      } else {
        scheduleNext();
      }
      return status();
    }

    function skip() {
      if (state === 'idle') state = 'running';
      if (state !== 'running') return status();
      if (timerId !== null) {
        timing.clearTimeout(timerId);
        timerId = null;
      }
      while (state === 'running' && index < drawOrder.length) reveal(true);
      if (state === 'running') finish();
      return status();
    }

    function cancel() {
      if (state === 'complete' || state === 'cancelled') return status();
      if (timerId !== null) timing.clearTimeout(timerId);
      timerId = null;
      state = 'cancelled';
      return status();
    }

    return Object.freeze({ start, skip, cancel, getStatus: status });
  }

  return Object.freeze({ buildWheelSegments, computeStopAngle, createWheelSequence });
});
