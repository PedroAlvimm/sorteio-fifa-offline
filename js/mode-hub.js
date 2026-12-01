(function initModeHub(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ArenaModeHub = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createModeHubApi() {
  class ModeHubError extends Error {
    constructor(code, details = {}) {
      super(code);
      this.name = 'ModeHubError';
      this.code = code;
      this.details = details;
    }
  }

  function createModeHub({ modes, initialId }) {
    const orderedModes = Object.freeze((modes || []).map((mode) => Object.freeze({ ...mode })));
    const byId = new Map(orderedModes.map((mode) => [mode.id, mode]));
    if (!byId.has(initialId)) throw new ModeHubError('MODE_UNKNOWN', { modeId: initialId });

    let selectedId = initialId;
    const listeners = new Set();

    function current() { return selectedId; }

    function select(modeId) {
      if (!byId.has(modeId)) throw new ModeHubError('MODE_UNKNOWN', { modeId });
      if (modeId === selectedId) return selectedId;
      const previousId = selectedId;
      selectedId = modeId;
      for (const listener of listeners) listener(selectedId, previousId);
      return selectedId;
    }

    function step(delta) {
      const index = orderedModes.findIndex((mode) => mode.id === selectedId);
      const nextIndex = (index + Math.sign(delta || 0) + orderedModes.length) % orderedModes.length;
      return select(orderedModes[nextIndex].id);
    }

    function activate() { return byId.get(selectedId); }

    function subscribe(listener) {
      if (typeof listener !== 'function') throw new TypeError('O listener deve ser uma função.');
      listeners.add(listener);
      return () => listeners.delete(listener);
    }

    return Object.freeze({ current, select, step, activate, subscribe });
  }

  return Object.freeze({ ModeHubError, createModeHub });
});
