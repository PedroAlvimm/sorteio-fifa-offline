const test = require('node:test');
const assert = require('node:assert/strict');

const { TEAMS, getTeamById } = require('../js/teams.js');

test('catalog provides at least 48 valid predefined teams with unique IDs', () => {
  assert.ok(TEAMS.length >= 48);
  assert.equal(new Set(TEAMS.map((team) => team.id)).size, TEAMS.length);

  for (const team of TEAMS) {
    assert.match(team.id, /^[a-z0-9-]+$/);
    assert.ok(team.name.length > 1);
    assert.ok(['clube', 'selecao'].includes(team.category));
    assert.ok(team.country.length > 1);
    assert.ok(['elite', 'competitivo', 'desafio'].includes(team.tier));
    assert.equal(team.colors.length, 2);
    assert.ok(team.colors.every((color) => /^#[0-9a-f]{6}$/i.test(color)));
    assert.match(team.initials, /^[A-Z0-9]{1,3}$/);
    assert.equal(getTeamById(team.id), team);
  }
});

test('catalog represents Brazilian clubs, international clubs, and national teams', () => {
  const hasBrazilianClub = TEAMS.some(
    (team) => team.category === 'clube' && team.country === 'Brasil',
  );
  const hasInternationalClub = TEAMS.some(
    (team) => team.category === 'clube' && team.country !== 'Brasil',
  );
  const hasNationalTeam = TEAMS.some((team) => team.category === 'selecao');

  assert.equal(hasBrazilianClub, true);
  assert.equal(hasInternationalClub, true);
  assert.equal(hasNationalTeam, true);
});

