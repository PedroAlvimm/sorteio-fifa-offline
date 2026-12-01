(function initCrests(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.FifaCrests = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createCrestsApi() {
  const SOURCE_ATTRIBUTION = 'FootyLogos.com';
  const PACKS_REFERENCE = 'footylogos.com/pt-br/packs';

  const CREST_ENTRIES = Object.freeze([
    ['flamengo', 'assets/crests/flamengo.svg', 'svg', 'available'],
    ['palmeiras', 'assets/crests/palmeiras.svg', 'svg', 'available'],
    ['corinthians', 'assets/crests/corinthians.svg', 'svg', 'available'],
    ['sao-paulo', 'assets/crests/sao-paulo.svg', 'svg', 'available'],
    ['santos', 'assets/crests/santos.svg', 'svg', 'available'],
    ['gremio', 'assets/crests/gremio.svg', 'svg', 'available'],
    ['internacional', 'assets/crests/internacional.svg', 'svg', 'available'],
    ['fluminense', 'assets/crests/fluminense.svg', 'svg', 'available'],
    ['botafogo', 'assets/crests/botafogo.svg', 'svg', 'available'],
    ['atletico-mg', 'assets/crests/atletico-mg.svg', 'svg', 'available'],
    ['cruzeiro', 'assets/crests/cruzeiro.svg', 'svg', 'available'],
    ['bahia', 'assets/crests/bahia.svg', 'svg', 'available'],
    ['real-madrid', 'assets/crests/real-madrid.svg', 'svg', 'available'],
    ['barcelona', 'assets/crests/barcelona.svg', 'svg', 'available'],
    ['atletico-madrid', 'assets/crests/atletico-madrid.svg', 'svg', 'available'],
    ['manchester-city', 'assets/crests/manchester-city.svg', 'svg', 'available'],
    ['liverpool', 'assets/crests/liverpool.svg', 'svg', 'available'],
    ['arsenal', 'assets/crests/arsenal.svg', 'svg', 'available'],
    ['chelsea', 'assets/crests/chelsea.svg', 'svg', 'available'],
    ['manchester-united', 'assets/crests/manchester-united.svg', 'svg', 'available'],
    ['bayern-munique', 'assets/crests/bayern-munique.svg', 'svg', 'available'],
    ['borussia-dortmund', 'assets/crests/borussia-dortmund.svg', 'svg', 'available'],
    ['psg', 'assets/crests/psg.svg', 'svg', 'available'],
    ['marseille', 'assets/crests/marseille.svg', 'svg', 'available'],
    ['inter-milao', 'assets/crests/inter-milao.svg', 'svg', 'available'],
    ['milan', 'assets/crests/milan.svg', 'svg', 'available'],
    ['juventus', 'assets/crests/juventus.svg', 'svg', 'available'],
    ['napoli', 'assets/crests/napoli.svg', 'svg', 'available'],
    ['benfica', 'assets/crests/benfica.svg', 'svg', 'available'],
    ['porto', 'assets/crests/porto.svg', 'svg', 'available'],
    ['brasil', 'assets/crests/brasil.svg', 'svg', 'available'],
    ['argentina', 'assets/crests/argentina.svg', 'svg', 'available'],
    ['franca', 'assets/crests/franca.svg', 'svg', 'available'],
    ['espanha', 'assets/crests/espanha.svg', 'svg', 'available'],
    ['alemanha', 'assets/crests/alemanha.svg', 'svg', 'available'],
    ['inglaterra', 'assets/crests/inglaterra.svg', 'svg', 'available'],
    ['portugal', 'assets/crests/portugal.svg', 'svg', 'available'],
    ['italia', 'assets/crests/italia.svg', 'svg', 'available'],
    ['holanda', 'assets/crests/holanda.svg', 'svg', 'available'],
    ['belgica', 'assets/crests/belgica.svg', 'svg', 'available'],
    ['croacia', 'assets/crests/croacia.svg', 'svg', 'available'],
    ['uruguai', 'assets/crests/uruguai.svg', 'svg', 'available'],
    ['colombia', 'assets/crests/colombia.svg', 'svg', 'available'],
    ['mexico', 'assets/crests/mexico.svg', 'svg', 'available'],
    ['estados-unidos', 'assets/crests/estados-unidos.svg', 'svg', 'available'],
    ['japao', 'assets/crests/japao.svg', 'svg', 'available'],
    ['coreia-do-sul', 'assets/crests/coreia-do-sul.svg', 'svg', 'available'],
    ['marrocos', 'assets/crests/marrocos.svg', 'svg', 'available'],
    ['senegal', 'assets/crests/senegal.svg', 'svg', 'available'],
    ['nigeria', 'assets/crests/nigeria.svg', 'svg', 'available'],
    ['gana', 'assets/crests/gana.svg', 'svg', 'available'],
    ['australia', 'assets/crests/australia.svg', 'svg', 'available'],
    ['dinamarca', 'assets/crests/dinamarca.svg', 'svg', 'available'],
    ['suica', 'assets/crests/suica.svg', 'svg', 'available'],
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

  function hashString(str) {
    let h = 0;
    for (let i = 0; i < str.length; i += 1) {
      h = (h * 31 + str.charCodeAt(i)) >>> 0;
    }
    return h;
  }

  function createFallbackBadge(team, size = 'md') {
    const wrapper = document.createElement('span');
    wrapper.className = `team-crest team-crest--${size}`;
    wrapper.setAttribute('aria-hidden', 'true');

    const [c1, c2] = team.colors;
    const h = hashString(team.id);
    const patternType = h % 4;
    const isNational = team.category === 'selecao';
    const clipId = `crest-clip-${team.id}-${size}-${h % 997}`;
    const shieldPath = isNational
      ? 'M32 4 L56 13 V33 C56 48 45 57 32 61 C19 57 8 48 8 33 V13 Z'
      : 'M12 6 H52 V32 C52 46 43 56 32 61 C21 56 12 46 12 32 Z';

    let patternSvg = '';
    if (patternType === 0) {
      patternSvg = `
        <rect x="8" y="4" width="16" height="58" fill="${c1}"/>
        <rect x="24" y="4" width="16" height="58" fill="${c2}"/>
        <rect x="40" y="4" width="16" height="58" fill="${c1}"/>
      `;
    } else if (patternType === 1) {
      patternSvg = `
        <rect x="0" y="0" width="64" height="64" fill="${c1}"/>
        <polygon points="0,48 48,0 64,0 64,16 16,64 0,64" fill="${c2}" opacity="0.92"/>
      `;
    } else if (patternType === 2) {
      patternSvg = `
        <rect x="0" y="0" width="64" height="32" fill="${c1}"/>
        <rect x="0" y="32" width="64" height="32" fill="${c2}"/>
      `;
    } else {
      patternSvg = `
        <rect x="0" y="0" width="32" height="32" fill="${c1}"/>
        <rect x="32" y="0" width="32" height="32" fill="${c2}"/>
        <rect x="0" y="32" width="32" height="32" fill="${c2}"/>
        <rect x="32" y="32" width="32" height="32" fill="${c1}"/>
      `;
    }

    const starsSvg =
      team.tier === 'elite'
        ? '<polygon points="32,10 33.4,13.5 37,13.8 34.2,16.1 35.1,19.6 32,17.7 28.9,19.6 29.8,16.1 27,13.8 30.6,13.5" fill="#f5d376"/>'
        : '';

    wrapper.innerHTML = `
      <svg class="crest-svg" viewBox="0 0 64 64" role="img" aria-label="Escudo de ${team.name}">
        <defs>
          <clipPath id="${clipId}">
            <path d="${shieldPath}"/>
          </clipPath>
          <linearGradient id="${clipId}-gloss" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.28"/>
            <stop offset="48%" stop-color="#ffffff" stop-opacity="0.04"/>
            <stop offset="100%" stop-color="#000000" stop-opacity="0.32"/>
          </linearGradient>
        </defs>
        <g clip-path="url(#${clipId})">
          ${patternSvg}
          <rect x="0" y="0" width="64" height="64" fill="url(#${clipId}-gloss)"/>
          <rect x="8" y="25" width="48" height="16" fill="#070a10" fill-opacity="0.72"/>
        </g>
        <path d="${shieldPath}" fill="none" stroke="#e5b84b" stroke-width="2.6"/>
        ${starsSvg}
        <text x="32" y="36.5" text-anchor="middle" fill="#ffffff" font-size="11.5" font-weight="900" letter-spacing="0.6" font-family="system-ui, sans-serif">${team.initials}</text>
      </svg>
    `;
    return wrapper;
  }

  function createTeamVisual(team, size = 'md') {
    const entry = getCrestByTeamId(team.id);
    if (!entry || entry.status !== 'available' || !entry.file) {
      return createFallbackBadge(team, size);
    }

    const wrapper = document.createElement('span');
    wrapper.className = `team-crest team-crest--${size}`;

    const img = document.createElement('img');
    img.src = entry.file;
    img.alt = `Escudo de ${team.name}`;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.addEventListener('error', () => {
      wrapper.replaceWith(createFallbackBadge(team, size));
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
