(function initTeams(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.FifaTeams = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function createTeamsApi() {
  const records = [
    ['flamengo', 'Flamengo', 'clube', 'Brasil', 'elite', '#d71920', '#111111', 'FLA'],
    ['palmeiras', 'Palmeiras', 'clube', 'Brasil', 'elite', '#0b7a3e', '#f5f5f5', 'PAL'],
    ['corinthians', 'Corinthians', 'clube', 'Brasil', 'competitivo', '#f5f5f5', '#161616', 'COR'],
    ['sao-paulo', 'São Paulo', 'clube', 'Brasil', 'competitivo', '#e32636', '#f5f5f5', 'SAO'],
    ['santos', 'Santos', 'clube', 'Brasil', 'desafio', '#f4f4f4', '#171717', 'SAN'],
    ['gremio', 'Grêmio', 'clube', 'Brasil', 'competitivo', '#41a3dc', '#151515', 'GRE'],
    ['internacional', 'Internacional', 'clube', 'Brasil', 'competitivo', '#d71920', '#f4f4f4', 'INT'],
    ['fluminense', 'Fluminense', 'clube', 'Brasil', 'competitivo', '#8b1b3f', '#176b45', 'FLU'],
    ['botafogo', 'Botafogo', 'clube', 'Brasil', 'competitivo', '#1b1b1b', '#f4f4f4', 'BOT'],
    ['atletico-mg', 'Atlético Mineiro', 'clube', 'Brasil', 'competitivo', '#1b1b1b', '#f5f5f5', 'CAM'],
    ['cruzeiro', 'Cruzeiro', 'clube', 'Brasil', 'competitivo', '#1d4b9b', '#f5f5f5', 'CRU'],
    ['bahia', 'Bahia', 'clube', 'Brasil', 'desafio', '#2366af', '#d82935', 'BAH'],
    ['real-madrid', 'Real Madrid', 'clube', 'Espanha', 'elite', '#f5f5f5', '#c8a84e', 'RMA'],
    ['barcelona', 'Barcelona', 'clube', 'Espanha', 'elite', '#204c9b', '#a71930', 'BAR'],
    ['atletico-madrid', 'Atlético de Madrid', 'clube', 'Espanha', 'competitivo', '#d51f2b', '#f5f5f5', 'ATM'],
    ['manchester-city', 'Manchester City', 'clube', 'Inglaterra', 'elite', '#6cabdd', '#f5f5f5', 'MCI'],
    ['liverpool', 'Liverpool', 'clube', 'Inglaterra', 'elite', '#c8102e', '#f5f5f5', 'LIV'],
    ['arsenal', 'Arsenal', 'clube', 'Inglaterra', 'elite', '#db0007', '#f5f5f5', 'ARS'],
    ['chelsea', 'Chelsea', 'clube', 'Inglaterra', 'competitivo', '#034694', '#f5f5f5', 'CHE'],
    ['manchester-united', 'Manchester United', 'clube', 'Inglaterra', 'competitivo', '#da291c', '#f8d348', 'MUN'],
    ['bayern-munique', 'Bayern de Munique', 'clube', 'Alemanha', 'elite', '#dc052d', '#0066b2', 'BAY'],
    ['borussia-dortmund', 'Borussia Dortmund', 'clube', 'Alemanha', 'competitivo', '#fdeb19', '#171717', 'BVB'],
    ['psg', 'Paris Saint-Germain', 'clube', 'França', 'elite', '#004170', '#da291c', 'PSG'],
    ['marseille', 'Olympique de Marseille', 'clube', 'França', 'desafio', '#2faee0', '#f5f5f5', 'OM'],
    ['inter-milao', 'Inter de Milão', 'clube', 'Itália', 'elite', '#00529f', '#111111', 'IM'],
    ['milan', 'Milan', 'clube', 'Itália', 'competitivo', '#fb090b', '#111111', 'MIL'],
    ['juventus', 'Juventus', 'clube', 'Itália', 'competitivo', '#f5f5f5', '#171717', 'JUV'],
    ['napoli', 'Napoli', 'clube', 'Itália', 'competitivo', '#12a0d7', '#f5f5f5', 'NAP'],
    ['benfica', 'Benfica', 'clube', 'Portugal', 'competitivo', '#e60012', '#f5c242', 'BEN'],
    ['porto', 'Porto', 'clube', 'Portugal', 'competitivo', '#00428c', '#f5f5f5', 'POR'],
    ['brasil', 'Brasil', 'selecao', 'Brasil', 'elite', '#ffdf00', '#009c3b', 'BRA'],
    ['argentina', 'Argentina', 'selecao', 'Argentina', 'elite', '#74acdf', '#f5f5f5', 'ARG'],
    ['franca', 'França', 'selecao', 'França', 'elite', '#002654', '#ed2939', 'FRA'],
    ['espanha', 'Espanha', 'selecao', 'Espanha', 'elite', '#aa151b', '#f1bf00', 'ESP'],
    ['alemanha', 'Alemanha', 'selecao', 'Alemanha', 'elite', '#171717', '#dd0000', 'ALE'],
    ['inglaterra', 'Inglaterra', 'selecao', 'Inglaterra', 'elite', '#f5f5f5', '#cf081f', 'ING'],
    ['portugal', 'Portugal', 'selecao', 'Portugal', 'elite', '#046a38', '#da291c', 'POR'],
    ['italia', 'Itália', 'selecao', 'Itália', 'competitivo', '#008c45', '#f4f5f0', 'ITA'],
    ['holanda', 'Holanda', 'selecao', 'Holanda', 'competitivo', '#f36c21', '#f5f5f5', 'HOL'],
    ['belgica', 'Bélgica', 'selecao', 'Bélgica', 'competitivo', '#ef3340', '#fdda24', 'BEL'],
    ['croacia', 'Croácia', 'selecao', 'Croácia', 'competitivo', '#ff0000', '#f5f5f5', 'CRO'],
    ['uruguai', 'Uruguai', 'selecao', 'Uruguai', 'competitivo', '#5cbfeb', '#f5f5f5', 'URU'],
    ['colombia', 'Colômbia', 'selecao', 'Colômbia', 'competitivo', '#fcd116', '#003893', 'COL'],
    ['mexico', 'México', 'selecao', 'México', 'competitivo', '#006847', '#ce1126', 'MEX'],
    ['estados-unidos', 'Estados Unidos', 'selecao', 'Estados Unidos', 'desafio', '#3c3b6e', '#b22234', 'EUA'],
    ['japao', 'Japão', 'selecao', 'Japão', 'competitivo', '#f5f5f5', '#bc002d', 'JPN'],
    ['coreia-do-sul', 'Coreia do Sul', 'selecao', 'Coreia do Sul', 'desafio', '#f5f5f5', '#cd2e3a', 'COR'],
    ['marrocos', 'Marrocos', 'selecao', 'Marrocos', 'competitivo', '#c1272d', '#006233', 'MAR'],
    ['senegal', 'Senegal', 'selecao', 'Senegal', 'competitivo', '#00853f', '#fdef42', 'SEN'],
    ['nigeria', 'Nigéria', 'selecao', 'Nigéria', 'desafio', '#008751', '#f5f5f5', 'NIG'],
    ['gana', 'Gana', 'selecao', 'Gana', 'desafio', '#ce1126', '#fcd116', 'GAN'],
    ['australia', 'Austrália', 'selecao', 'Austrália', 'desafio', '#ffcd00', '#00843d', 'AUS'],
    ['dinamarca', 'Dinamarca', 'selecao', 'Dinamarca', 'competitivo', '#c60c30', '#f5f5f5', 'DIN'],
    ['suica', 'Suíça', 'selecao', 'Suíça', 'competitivo', '#d52b1e', '#f5f5f5', 'SUI'],
  ];

  const TEAMS = Object.freeze(
    records.map(([id, name, category, country, tier, colorA, colorB, initials]) =>
      Object.freeze({
        id,
        name,
        category,
        country,
        tier,
        colors: Object.freeze([colorA, colorB]),
        initials,
      }),
    ),
  );
  const byId = new Map(TEAMS.map((team) => [team.id, team]));

  function getTeamById(id) {
    return byId.get(id) || null;
  }

  return Object.freeze({ TEAMS, getTeamById });
});

