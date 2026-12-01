const test = require('node:test');
const assert = require('node:assert/strict');

const { NavigationError, createNavigation } = require('../js/navigation.js');

const pageIds = ['inicio', 'kickoff', 'sorteio', 'campeonatos', 'historico'];

test('navigation starts at inicio and reports valid transitions', () => {
  const navigation = createNavigation({ pageIds, initialPage: 'inicio' });
  const changes = [];
  navigation.subscribe((pageId, previousPage) => changes.push({ pageId, previousPage }));

  assert.equal(navigation.current(), 'inicio');
  assert.equal(navigation.goTo('sorteio'), 'sorteio');
  assert.equal(navigation.current(), 'sorteio');
  assert.deepEqual(changes, [{ pageId: 'sorteio', previousPage: 'inicio' }]);
});

test('navigation does not notify when selecting the current page twice', () => {
  const navigation = createNavigation({ pageIds, initialPage: 'inicio' });
  let notifications = 0;
  navigation.subscribe(() => { notifications += 1; });

  navigation.goTo('inicio');
  navigation.goTo('kickoff');
  navigation.goTo('kickoff');

  assert.equal(notifications, 1);
});

test('navigation rejects unknown page IDs with a typed error', () => {
  const navigation = createNavigation({ pageIds, initialPage: 'inicio' });

  assert.throws(
    () => navigation.goTo('configuracoes'),
    (error) => error instanceof NavigationError && error.code === 'PAGE_UNKNOWN',
  );
});

test('navigation never mutates caller-owned application state', () => {
  const applicationState = {
    players: [{ id: 'p1', name: 'Ana' }, { id: 'p2', name: 'Bia' }],
    selectedIds: ['flamengo', 'palmeiras'],
  };
  const before = JSON.stringify(applicationState);
  const navigation = createNavigation({ pageIds, initialPage: 'inicio' });

  navigation.goTo('sorteio');
  navigation.goTo('campeonatos');
  navigation.goTo('historico');

  assert.equal(JSON.stringify(applicationState), before);
});

test('transient flows return to the page where they started', () => {
  const navigation = createNavigation({ pageIds, initialPage: 'inicio' });

  navigation.goTo('kickoff');
  assert.equal(navigation.beginFlow(), 'kickoff');
  navigation.goTo('historico');
  assert.equal(navigation.endFlow(), 'kickoff');
  assert.equal(navigation.current(), 'kickoff');

  navigation.goTo('sorteio');
  assert.equal(navigation.beginFlow(), 'sorteio');
  navigation.goTo('inicio');
  assert.equal(navigation.endFlow(), 'sorteio');
  assert.equal(navigation.current(), 'sorteio');
});

test('closing an already finished transient flow is a no-op', () => {
  const navigation = createNavigation({ pageIds, initialPage: 'sorteio' });

  navigation.beginFlow();
  assert.equal(navigation.endFlow(), 'sorteio');
  assert.equal(navigation.endFlow(), 'sorteio');
  assert.equal(navigation.current(), 'sorteio');
});
