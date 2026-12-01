(function initApp() {
  'use strict';
  const teams = window.FifaTeams.TEAMS;
  const ids = teams.map(({ id }) => id);
  let state = window.FifaStorage.loadState(window.localStorage, ids).state;
  let saveTimer;
  const $ = (id) => document.getElementById(id);
  const enabled = () => new Set(state.enabledIds);
  const selected = () => new Set(state.selectedIds);
  const save = (delayed = false) => {
    clearTimeout(saveTimer);
    const commit = () => window.FifaStorage.saveState(window.localStorage, state);
    if (delayed) saveTimer = setTimeout(commit, 250); else commit();
  };
  const filtered = () => teams.filter((team) =>
    (state.category === 'todos' || team.category === state.category) &&
    (state.country === 'todos' || team.country === state.country) &&
    (state.tier === 'todos' || team.tier === state.tier) &&
    team.name.toLocaleLowerCase('pt-BR').includes(state.search.toLocaleLowerCase('pt-BR')));

  function renderPlayers() {
    $('lista-jogadores').replaceChildren(...state.players.map((player, index) => {
      const row = document.createElement('div'); row.className = 'player-row'; row.dataset.playerId = player.id;
      const label = document.createElement('label'); label.textContent = `Jogador ${index + 1}`;
      const input = document.createElement('input'); input.value = player.name; input.dataset.playerName = player.id;
      input.addEventListener('input', () => { player.name = input.value; save(true); }); label.append(input);
      const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = 'Remover'; remove.disabled = state.players.length <= 2;
      remove.addEventListener('click', () => { state.players = state.players.filter(({ id }) => id !== player.id); save(); renderPlayers(); renderSummary(); });
      row.append(label, remove); return row;
    }));
  }
  function renderCountries() {
    const current = state.country;
    const countries = [...new Set(teams.filter((t) => state.category === 'todos' || t.category === state.category).map((t) => t.country))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    $('filtro-pais').replaceChildren(new Option('Todos', 'todos'), ...countries.map((v) => new Option(v, v)));
    state.country = countries.includes(current) ? current : 'todos'; $('filtro-pais').value = state.country;
  }
  function renderTeams() {
    const enabledIds = enabled(); const selectedIds = selected(); const visible = filtered();
    $('grade-times').replaceChildren(...visible.map((team) => {
      const card = document.createElement('article'); card.className = 'team-card'; card.dataset.disabled = String(!enabledIds.has(team.id));
      const badge = document.createElement('span'); badge.className = 'team-badge'; badge.textContent = team.initials; badge.style.background = `linear-gradient(135deg, ${team.colors[0]}, ${team.colors[1]})`;
      const name = document.createElement('strong'); name.textContent = team.name;
      const enable = document.createElement('button'); enable.type = 'button'; enable.textContent = enabledIds.has(team.id) ? 'Habilitado' : 'Desabilitado'; enable.setAttribute('aria-pressed', enabledIds.has(team.id));
      const select = document.createElement('button'); select.type = 'button'; select.textContent = selectedIds.has(team.id) ? 'Selecionado' : 'Selecionar'; select.disabled = !enabledIds.has(team.id); select.setAttribute('aria-pressed', selectedIds.has(team.id));
      enable.addEventListener('click', () => { const set = enabled(); const sel = selected(); if (set.has(team.id)) { set.delete(team.id); sel.delete(team.id); } else set.add(team.id); state.enabledIds = [...set]; state.selectedIds = [...sel]; save(); renderTeams(); });
      select.addEventListener('click', () => { const set = selected(); set.has(team.id) ? set.delete(team.id) : set.add(team.id); state.selectedIds = [...set]; save(); renderTeams(); });
      card.append(badge, name, enable, select); return card;
    }));
    $('times-vazio').hidden = visible.length > 0; $('estado-times').textContent = `${visible.length} times visíveis.`; renderSummary();
  }
  function renderSummary() { const required = state.players.length * state.teamsPerPlayer; $('contagem-times').textContent = `${state.enabledIds.length} habilitados • ${state.selectedIds.length} selecionados • ${required} necessários`; }
  function changeFilter(key, value) { state[key] = value; if (key === 'category') renderCountries(); save(key === 'search'); renderTeams(); }
  $('adicionar-jogador').addEventListener('click', () => { state.players.push({ id: `player-${Date.now()}`, name: `Jogador ${state.players.length + 1}` }); save(); renderPlayers(); renderSummary(); });
  $('filtro-categoria').onchange = (e) => changeFilter('category', e.target.value); $('filtro-busca').oninput = (e) => changeFilter('search', e.target.value); $('filtro-pais').onchange = (e) => changeFilter('country', e.target.value); $('filtro-nivel').onchange = (e) => changeFilter('tier', e.target.value);
  document.querySelector('.bulk-actions').addEventListener('click', (event) => { const action = event.target.dataset.bulk; if (!action) return; const vis = filtered().map(({ id }) => id); const en = enabled(); const sel = selected(); for (const id of vis) { if (action === 'enable') en.add(id); if (action === 'disable') { en.delete(id); sel.delete(id); } if (action === 'select' && en.has(id)) sel.add(id); if (action === 'unselect') sel.delete(id); if (action === 'invert' && en.has(id)) sel.has(id) ? sel.delete(id) : sel.add(id); } state.enabledIds = [...en]; state.selectedIds = [...sel]; save(); renderTeams(); });
  $('restaurar-times').onclick = () => { state = window.FifaStorage.resetTeamState(state, ids); save(); renderTeams(); };
  $('times-por-jogador').onchange = (e) => { state.teamsPerPlayer = Number(e.target.value); save(); renderSummary(); };
  $('iniciar-sorteio').onclick = () => { $('mensagem-validacao').textContent = 'Configuração pronta. A revelação completa será conectada na próxima etapa.'; };
  $('filtro-categoria').value = state.category; $('filtro-busca').value = state.search; $('filtro-nivel').value = state.tier; $('times-por-jogador').value = state.teamsPerPlayer;
  renderPlayers(); renderCountries(); renderTeams();
})();
