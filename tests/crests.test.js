const test = require('node:test');
const assert = require('node:assert/strict');
const { TEAMS } = require('../js/teams.js');
const {
  SOURCE_ATTRIBUTION,
  CREST_MANIFEST,
  getCrestByTeamId,
} = require('../js/crests.js');

test('crest manifest covers all catalog teams with valid local paths and attribution', () => {
  assert.equal(SOURCE_ATTRIBUTION, 'FootyLogos.com');
  assert.equal(CREST_MANIFEST.length, TEAMS.length);

  const seen = new Set();
  for (const entry of CREST_MANIFEST) {
    assert.ok(!seen.has(entry.teamId), `teamId duplicado: ${entry.teamId}`);
    seen.add(entry.teamId);
    assert.equal(entry.attribution, 'FootyLogos.com');
    assert.doesNotMatch(entry.file, /^https?:/i);
    assert.match(entry.file, /^assets\/crests\/[a-z0-9-]+\.(svg|png)$/);
    assert.ok(['svg', 'png'].includes(entry.format));
    assert.ok(['available', 'pending'].includes(entry.status));
  }

  for (const team of TEAMS) {
    const manifestEntry = getCrestByTeamId(team.id);
    assert.ok(manifestEntry, `escudo ausente no manifesto para: ${team.id}`);
  }
});
