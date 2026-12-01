(function initCrests(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.FifaCrests = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createCrestsApi() {
  const SOURCE_ATTRIBUTION = 'FootyLogos.com';
  const PACKS_REFERENCE = 'footylogos.com/pt-br/packs';

  const CREST_ENTRIES = Object.freeze([
    ['flamengo', 'assets/crests/flamengo.svg', 'svg', 'pending'],
    ['palmeiras', 'assets/crests/palmeiras.svg', 'svg', 'pending'],
    ['corinthians', 'assets/crests/corinthians.svg', 'svg', 'pending'],
    ['sao-paulo', 'assets/crests/sao-paulo.svg', 'svg', 'pending'],
    ['santos', 'assets/crests/santos.svg', 'svg', 'pending'],
    ['gremio', 'assets/crests/gremio.svg', 'svg', 'pending'],
    ['internacional', 'assets/crests/internacional.svg', 'svg', 'pending'],
    ['fluminense', 'assets/crests/fluminense.svg', 'svg', 'pending'],
    ['botafogo', 'assets/crests/botafogo.svg', 'svg', 'pending'],
    ['atletico-mg', 'assets/crests/atletico-mg.svg', 'svg', 'pending'],
    ['cruzeiro', 'assets/crests/cruzeiro.svg', 'svg', 'pending'],
    ['bahia', 'assets/crests/bahia.svg', 'svg', 'pending'],
    ['real-madrid', 'assets/crests/real-madrid.svg', 'svg', 'pending'],
    ['barcelona', 'assets/crests/barcelona.svg', 'svg', 'pending'],
    ['atletico-madrid', 'assets/crests/atletico-madrid.svg', 'svg', 'pending'],
    ['manchester-city', 'assets/crests/manchester-city.svg', 'svg', 'pending'],
    ['liverpool', 'assets/crests/liverpool.svg', 'svg', 'pending'],
    ['arsenal', 'assets/crests/arsenal.svg', 'svg', 'pending'],
    ['chelsea', 'assets/crests/chelsea.svg', 'svg', 'pending'],
    ['manchester-united', 'assets/crests/manchester-united.svg', 'svg', 'pending'],
    ['bayern-munique', 'assets/crests/bayern-munique.svg', 'svg', 'pending'],
    ['borussia-dortmund', 'assets/crests/borussia-dortmund.svg', 'svg', 'pending'],
    ['psg', 'assets/crests/psg.svg', 'svg', 'pending'],
    ['marseille', 'assets/crests/marseille.svg', 'svg', 'pending'],
    ['inter-milao', 'assets/crests/inter-milao.svg', 'svg', 'pending'],
    ['milan', 'assets/crests/milan.svg', 'svg', 'pending'],
    ['juventus', 'assets/crests/juventus.svg', 'svg', 'pending'],
    ['napoli', 'assets/crests/napoli.svg', 'svg', 'pending'],
    ['benfica', 'assets/crests/benfica.svg', 'svg', 'pending'],
    ['porto', 'assets/crests/porto.svg', 'svg', 'pending'],
    ['brasil', 'assets/crests/brasil.svg', 'svg', 'pending'],
    ['argentina', 'assets/crests/argentina.svg', 'svg', 'pending'],
    ['franca', 'assets/crests/franca.svg', 'svg', 'pending'],
    ['espanha', 'assets/crests/espanha.svg', 'svg', 'pending'],
    ['alemanha', 'assets/crests/alemanha.svg', 'svg', 'pending'],
    ['inglaterra', 'assets/crests/inglaterra.svg', 'svg', 'pending'],
    ['portugal', 'assets/crests/portugal.svg', 'svg', 'pending'],
    ['italia', 'assets/crests/italia.svg', 'svg', 'pending'],
    ['holanda', 'assets/crests/holanda.svg', 'svg', 'pending'],
    ['belgica', 'assets/crests/belgica.svg', 'svg', 'pending'],
    ['croacia', 'assets/crests/croacia.svg', 'svg', 'pending'],
    ['uruguai', 'assets/crests/uruguai.svg', 'svg', 'pending'],
    ['colombia', 'assets/crests/colombia.svg', 'svg', 'pending'],
    ['mexico', 'assets/crests/mexico.svg', 'svg', 'pending'],
    ['estados-unidos', 'assets/crests/estados-unidos.svg', 'svg', 'pending'],
    ['japao', 'assets/crests/japao.svg', 'svg', 'pending'],
    ['coreia-do-sul', 'assets/crests/coreia-do-sul.svg', 'svg', 'pending'],
    ['marrocos', 'assets/crests/marrocos.svg', 'svg', 'pending'],
    ['senegal', 'assets/crests/senegal.svg', 'svg', 'pending'],
    ['nigeria', 'assets/crests/nigeria.svg', 'svg', 'pending'],
    ['gana', 'assets/crests/gana.svg', 'svg', 'pending'],
    ['australia', 'assets/crests/australia.svg', 'svg', 'pending'],
    ['dinamarca', 'assets/crests/dinamarca.svg', 'svg', 'pending'],
    ['suica', 'assets/crests/suica.svg', 'svg', 'pending'],
  ]);

  const CREST_MANIFEST = Object.freeze(
    CREST_ENTRIES.map(([teamId, file, format, status]) =>
      Object.freeze({
        teamId,
        file,
        format,
        status,
        attribution: SOURCE_ATTRIBUTION,
        source: PACKS_REFERENCE,
      }),
    ),
  );

  const byTeamId = new Map(CREST_MANIFEST.map((entry) => [entry.teamId, entry]));

  function getCrestByTeamId(teamId) {
    return byTeamId.get(teamId) || null;
  }

  function createFallbackBadge(team) {
    const badge = document.createElement('span');
    badge.className = 'team-badge';
    badge.textContent = team.initials;
    badge.style.background = `linear-gradient(135deg, ${team.colors[0]}, ${team.colors[1]})`;
    badge.setAttribute('aria-hidden', 'true');
    return badge;
  }

  function createTeamVisual(team) {
    const entry = getCrestByTeamId(team.id);
    if (!entry || entry.status !== 'available' || !entry.file) {
      return createFallbackBadge(team);
    }

    const wrapper = document.createElement('span');
    wrapper.className = 'team-crest';

    const img = document.createElement('img');
    img.src = entry.file;
    img.alt = `Escudo de ${team.name}`;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', () => {
      wrapper.replaceWith(createFallbackBadge(team));
    });

    wrapper.append(img);
    return wrapper;
  }

  return Object.freeze({
    SOURCE_ATTRIBUTION,
    PACKS_REFERENCE,
    CREST_MANIFEST,
    getCrestByTeamId,
    createFallbackBadge,
    createTeamVisual,
  });
});
