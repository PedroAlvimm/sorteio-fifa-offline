(function initNavigation(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.ArenaNavigation = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createNavigationApi() {
  class NavigationError extends Error {
    constructor(code, details = {}) {
      super(code);
      this.name = 'NavigationError';
      this.code = code;
      this.details = details;
    }
  }

  function createNavigation({ pageIds, initialPage }) {
    const knownPages = Object.freeze([...new Set(pageIds || [])]);
    const knownPageSet = new Set(knownPages);
    if (!knownPageSet.has(initialPage)) {
      throw new NavigationError('PAGE_UNKNOWN', { pageId: initialPage });
    }
    let activePage = initialPage;
    let flowOrigin = null;
    const listeners = new Set();

    function current() {
      return activePage;
    }

    function goTo(pageId) {
      if (!knownPageSet.has(pageId)) {
        throw new NavigationError('PAGE_UNKNOWN', { pageId });
      }
      if (pageId === activePage) return activePage;
      const previousPage = activePage;
      activePage = pageId;
      for (const listener of listeners) listener(activePage, previousPage);
      return activePage;
    }

    function subscribe(listener) {
      if (typeof listener !== 'function') throw new TypeError('O listener deve ser uma função.');
      listeners.add(listener);
      return function unsubscribe() { listeners.delete(listener); };
    }

    function beginFlow(originPage = activePage) {
      if (!knownPageSet.has(originPage)) {
        throw new NavigationError('PAGE_UNKNOWN', { pageId: originPage });
      }
      flowOrigin = originPage;
      return flowOrigin;
    }

    function endFlow() {
      if (flowOrigin === null) return activePage;
      const destination = flowOrigin;
      flowOrigin = null;
      return goTo(destination);
    }

    return Object.freeze({ current, goTo, subscribe, beginFlow, endFlow });
  }

  return Object.freeze({ NavigationError, createNavigation });
});
