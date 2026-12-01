(function initApp() {
  'use strict';
  const teams = window.FifaTeams.TEAMS;
  const ids = teams.map(({ id }) => id);
  let state = window.FifaStorage.loadState(window.localStorage, ids).state;
  let saveTimer;
  let activeSequence = null;
  let audioContext = null;

  const $ = (id) => document.getElementById(id);
  const enabled = () => new Set(state.enabledIds);
  const selected = () => new Set(state.selectedIds);
  const CATEGORY_LABELS = { clube: 'Clube', selecao: 'Seleção' };
  const TIER_LABELS = { elite: 'Elite', competitivo: 'Competitivo', desafio: 'Desafio' };

  const save = (delayed = false) => {
    clearTimeout(saveTimer);
    const commit = () => window.FifaStorage.saveState(window.localStorage, state);
    if (delayed) saveTimer = setTimeout(commit, 250);
    else commit();
  };

  const filtered = () =>
    teams.filter(
      (team) =>
        (state.category === 'todos' || team.category === state.category) &&
        (state.country === 'todos' || team.country === state.country) &&
        (state.tier === 'todos' || team.tier === state.tier) &&
        team.name.toLocaleLowerCase('pt-BR').includes(state.search.toLocaleLowerCase('pt-BR')),
    );

  function createTeamVisual(team, size = 'md') {
    if (window.FifaCrests && typeof window.FifaCrests.createTeamVisual === 'function') {
      return window.FifaCrests.createTeamVisual(team, size);
    }
    const badge = document.createElement('span');
    badge.className = 'team-badge';
    badge.textContent = team.initials;
    badge.style.background = `linear-gradient(135deg, ${team.colors[0]}, ${team.colors[1]})`;
    return badge;
  }

  function getTeamRatings(team) {
    let seed = 0;
    for (let i = 0; i < team.id.length; i += 1) seed = (seed * 31 + team.id.charCodeAt(i)) % 97;
    const base = team.tier === 'elite' ? 83 : team.tier === 'competitivo' ? 77 : 71;
    const atq = Math.min(92, base + (seed % 6));
    const mei = Math.min(91, base + ((seed >> 2) % 6));
    const def = Math.min(90, base + ((seed >> 3) % 6));
    const stars = team.tier === 'elite' ? (seed % 2 === 0 ? 5 : 4.5) : team.tier === 'competitivo' ? 4 : 3.5;
    return { atq, mei, def, stars };
  }

  function renderStarsText(stars) {
    const full = Math.floor(stars);
    const half = stars % 1 >= 0.5 ? 1 : 0;
    const empty = 5 - full - half;
    return `${'★'.repeat(full)}${half ? '½' : ''}${'☆'.repeat(empty)}`;
  }

  const fifaCountries = [
    'Todos',
    ...[...new Set(teams.map((t) => t.country))].sort((a, b) => a.localeCompare(b, 'pt-BR')),
  ];

  const fifaState = {
    activeSide: 'away',
    home: { country: 'Brasil', teamId: 'santos', ready: false },
    away: { country: 'Brasil', teamId: 'palmeiras', ready: false },
  };

  function getFifaPool(country) {
    return country === 'Todos' ? teams : teams.filter((t) => t.country === country);
  }

  function setFifaActiveSide(side) {
    fifaState.activeSide = side;
    $('fifa-panel-home').dataset.active = String(side === 'home');
    $('fifa-panel-away').dataset.active = String(side === 'away');
    $('fifa-active-indicator').textContent = `Painel ativo: ${side === 'home' ? 'CASA' : 'FORA'}`;
  }

  function renderFifaSide(side) {
    const slot = fifaState[side];
    const pool = getFifaPool(slot.country);
    const team = pool.find((t) => t.id === slot.teamId) || pool[0] || teams[0];
    slot.teamId = team.id;

    const panel = $(`fifa-panel-${side}`);
    panel.dataset.ready = String(slot.ready);
    panel.dataset.active = String(fifaState.activeSide === side);
    $(`fifa-${side}-player`).textContent =
      (state.players[side === 'home' ? 0 : 1] && state.players[side === 'home' ? 0 : 1].name) ||
      (side === 'home' ? 'Jogador 1' : 'Jogador 2');
    $(`fifa-${side}-country`).textContent = slot.country;
    $(`fifa-${side}-crest`).replaceChildren(createTeamVisual(team, 'xl'));
    $(`fifa-${side}-name`).textContent = team.name;

    const ratings = getTeamRatings(team);
    const starsEl = $(`fifa-${side}-stars`);
    starsEl.textContent = renderStarsText(ratings.stars);
    starsEl.setAttribute('aria-label', `${ratings.stars} de 5 estrelas`);

    const statsEl = $(`fifa-${side}-stats`);
    statsEl.replaceChildren(
      ...[
        ['ATA', ratings.atq],
        ['MEI', ratings.mei],
        ['DEF', ratings.def],
      ].map(([label, val]) => {
        const box = document.createElement('div');
        box.className = 'fifa-stat';
        const l = document.createElement('span');
        l.className = 'fifa-stat__label';
        l.textContent = label;
        const v = document.createElement('strong');
        v.className = 'fifa-stat__val';
        v.textContent = String(val);
        box.append(l, v);
        return box;
      }),
    );

    const readyBtn = $(`fifa-${side}-ready`);
    readyBtn.setAttribute('aria-pressed', String(slot.ready));
    readyBtn.textContent = slot.ready ? 'PRONTO ✓' : 'PRONTO';
  }

  function updateFifaStatus() {
    if (fifaState.home.ready && fifaState.away.ready) {
      const h = window.FifaTeams.getTeamById(fifaState.home.teamId);
      const a = window.FifaTeams.getTeamById(fifaState.away.teamId);
      $('fifa-status').textContent = `Confronto confirmado: ${h.name} × ${a.name}! Bom jogo!`;
    } else {
      $('fifa-status').textContent =
        'Use as setas para navegar pelos países e times ou clique em Sortear Casa × Fora.';
    }
  }

  function stepFifaControl(side, control, dir) {
    const slot = fifaState[side];
    slot.ready = false;
    if (control === 'country') {
      const idx = fifaCountries.indexOf(slot.country);
      const nextIdx = (idx + dir + fifaCountries.length) % fifaCountries.length;
      slot.country = fifaCountries[nextIdx];
      const pool = getFifaPool(slot.country);
      slot.teamId = pool[0].id;
    } else {
      const pool = getFifaPool(slot.country);
      const idx = Math.max(0, pool.findIndex((t) => t.id === slot.teamId));
      const nextIdx = (idx + dir + pool.length) % pool.length;
      slot.teamId = pool[nextIdx].id;
    }
    renderFifaSide(side);
    updateFifaStatus();
  }

  function animateFifaRandom(sides) {
    const pool = window.FifaDraw.getEligibleTeams(teams, state.enabledIds, state.selectedIds);
    const source = pool.length >= 2 ? pool : teams;
    let ticks = 0;
    const maxTicks = 10;
    const timer = setInterval(() => {
      ticks += 1;
      for (const side of sides) {
        const pick = source[Math.floor(Math.random() * source.length)];
        fifaState[side].country = pick.country;
        fifaState[side].teamId = pick.id;
        fifaState[side].ready = false;
        renderFifaSide(side);
      }
      if (ticks >= maxTicks) {
        clearInterval(timer);
        if (sides.length === 2 && fifaState.home.teamId === fifaState.away.teamId && source.length > 1) {
          const alt = source.find((t) => t.id !== fifaState.home.teamId);
          fifaState.away.country = alt.country;
          fifaState.away.teamId = alt.id;
          renderFifaSide('away');
        }
        updateFifaStatus();
      }
    }, 65);
  }

  function playTone(frequency, durationMs, gainValue = 0.04) {
    if (!$('roleta-som').checked) return;
    try {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtor) return;
      if (!audioContext) audioContext = new AudioCtor();
      if (audioContext.state === 'suspended') audioContext.resume();
      const osc = audioContext.createOscillator();
      const gain = audioContext.createGain();
      osc.type = 'triangle';
      osc.frequency.value = frequency;
      gain.gain.value = gainValue;
      osc.connect(gain);
      gain.connect(audioContext.destination);
      osc.start();
      osc.stop(audioContext.currentTime + durationMs / 1000);
    } catch (_error) {
      // Fail silently when Web Audio API is unavailable
    }
  }

  function renderPlayers() {
    $('lista-jogadores').replaceChildren(
      ...state.players.map((player, index) => {
        const row = document.createElement('div');
        row.className = 'player-row';
        row.dataset.playerId = player.id;
        const label = document.createElement('label');
        label.textContent = `Jogador ${index + 1}`;
        const input = document.createElement('input');
        input.value = player.name;
        input.dataset.playerName = player.id;
        input.addEventListener('input', () => {
          player.name = input.value;
          save(true);
        });
        label.append(input);
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.textContent = 'Remover';
        remove.disabled = state.players.length <= 2;
        remove.addEventListener('click', () => {
          state.players = state.players.filter(({ id }) => id !== player.id);
          save();
          renderPlayers();
          renderSummary();
        });
        row.append(label, remove);
        return row;
      }),
    );
  }

  function renderCountries() {
    const current = state.country;
    const countries = [
      ...new Set(
        teams
          .filter((t) => state.category === 'todos' || t.category === state.category)
          .map((t) => t.country),
      ),
    ].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    $('filtro-pais').replaceChildren(
      new Option('Todos', 'todos'),
      ...countries.map((v) => new Option(v, v)),
    );
    state.country = countries.includes(current) ? current : 'todos';
    $('filtro-pais').value = state.country;
  }

  function renderTeams() {
    const enabledIds = enabled();
    const selectedIds = selected();
    const visible = filtered();
    $('grade-times').replaceChildren(
      ...visible.map((team) => {
        const card = document.createElement('article');
        card.className = 'team-card';
        card.dataset.disabled = String(!enabledIds.has(team.id));
        const visual = createTeamVisual(team);
        const name = document.createElement('strong');
        name.textContent = team.name;
        const enable = document.createElement('button');
        enable.type = 'button';
        enable.textContent = enabledIds.has(team.id) ? 'Habilitado' : 'Desabilitado';
        enable.setAttribute('aria-pressed', String(enabledIds.has(team.id)));
        const select = document.createElement('button');
        select.type = 'button';
        select.textContent = selectedIds.has(team.id) ? 'Selecionado' : 'Selecionar';
        select.disabled = !enabledIds.has(team.id);
        select.setAttribute('aria-pressed', String(selectedIds.has(team.id)));
        enable.addEventListener('click', () => {
          const set = enabled();
          const sel = selected();
          if (set.has(team.id)) {
            set.delete(team.id);
            sel.delete(team.id);
          } else {
            set.add(team.id);
          }
          state.enabledIds = [...set];
          state.selectedIds = [...sel];
          save();
          renderTeams();
        });
        select.addEventListener('click', () => {
          const set = selected();
          if (set.has(team.id)) set.delete(team.id);
          else set.add(team.id);
          state.selectedIds = [...set];
          save();
          renderTeams();
        });
        card.append(visual, name, enable, select);
        return card;
      }),
    );
    $('times-vazio').hidden = visible.length > 0;
    $('estado-times').textContent = `${visible.length} times visíveis.`;
    renderSummary();
  }

  function renderSummary() {
    const required = state.players.length * state.teamsPerPlayer;
    $('contagem-times').textContent =
      `${state.enabledIds.length} habilitados • ${state.selectedIds.length} selecionados • ${required} necessários`;
  }

  function renderWheelSvg(segments) {
    const svg = $('roleta-svg');
    const ns = 'http://www.w3.org/2000/svg';
    svg.querySelectorAll('.wheel__slice, .wheel__slice-label').forEach((el) => el.remove());
    const hub = svg.querySelector('.wheel__hub');
    const cx = 160;
    const cy = 160;
    const r = 148;
    const step = 360 / segments.length;

    segments.forEach((team, idx) => {
      const startDeg = idx * step - 90;
      const endDeg = (idx + 1) * step - 90;
      const startRad = (startDeg * Math.PI) / 180;
      const endRad = (endDeg * Math.PI) / 180;
      const x1 = cx + r * Math.cos(startRad);
      const y1 = cy + r * Math.sin(startRad);
      const x2 = cx + r * Math.cos(endRad);
      const y2 = cy + r * Math.sin(endRad);
      const largeArc = step > 180 ? 1 : 0;

      const path = document.createElementNS(ns, 'path');
      path.setAttribute('class', 'wheel__slice');
      path.setAttribute(
        'd',
        `M ${cx} ${cy} L ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${x2.toFixed(2)} ${y2.toFixed(2)} Z`,
      );
      path.setAttribute('fill', team.colors[0]);
      path.setAttribute('stroke', '#0b1018');
      path.setAttribute('stroke-width', '2');
      svg.insertBefore(path, hub);

      const midRad = (((startDeg + endDeg) / 2) * Math.PI) / 180;
      const lx = cx + r * 0.68 * Math.cos(midRad);
      const ly = cy + r * 0.68 * Math.sin(midRad);
      const label = document.createElementNS(ns, 'text');
      label.setAttribute('class', 'wheel__slice-label');
      label.setAttribute('x', lx.toFixed(2));
      label.setAttribute('y', ly.toFixed(2));
      label.textContent = team.initials;
      svg.insertBefore(label, hub);
    });
  }

  function openResult(assignments, originPage) {
    navigation.beginFlow(originPage);
    $('lista-resultados').replaceChildren(
      ...assignments.map((entry) => {
        const card = document.createElement('article');
        card.className = 'result-card';
        const heading = document.createElement('h3');
        heading.textContent = entry.player;
        const list = document.createElement('div');
        list.className = 'result-teams';
        for (const team of entry.teams) {
          const item = document.createElement('div');
          item.className = 'result-team';
          const visual = createTeamVisual(team);
          const info = document.createElement('div');
          const strong = document.createElement('strong');
          strong.textContent = team.name;
          const meta = document.createElement('small');
          meta.textContent = `${CATEGORY_LABELS[team.category] || team.category} • ${team.country} • ${TIER_LABELS[team.tier] || team.tier}`;
          info.append(strong, meta);
          item.append(visual, info);
          list.append(item);
        }
        card.append(heading, list);
        return card;
      }),
    );
    $('resultados-sorteio').hidden = false;
    $('resultados-sorteio').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function closeResult() {
    $('resultados-sorteio').hidden = true;
    const destination = navigation.endFlow();
    const focusTarget = destination === 'sorteio' ? $('iniciar-sorteio') : document.querySelector(`[data-app-page="${destination}"] h1, [data-app-page="${destination}"] h2`);
    if (focusTarget) focusTarget.focus({ preventScroll: true });
  }

  function renderHistory() {
    const history = [...(state.quickDrawHistory || [])].reverse();
    $('historico-vazio').hidden = history.length > 0;
    $('lista-historico').replaceChildren(
      ...history.map((entry) => {
        const li = document.createElement('li');
        li.className = 'history-item';
        const meta = document.createElement('div');
        meta.className = 'history-item__meta';
        const date = entry.createdAt ? new Date(entry.createdAt).toLocaleString('pt-BR') : 'Agora';
        meta.textContent = `${date} • ${entry.teamsPerPlayer || 1} time(s) por jogador`;
        const summary = document.createElement('p');
        summary.className = 'history-item__summary';
        summary.textContent = (entry.assignments || [])
          .map((a) => `${a.player}: ${(a.teams || []).map((t) => t.name).join(', ')}`)
          .join(' | ');
        li.append(meta, summary);
        return li;
      }),
    );
  }

  function mapValidationError(error) {
    const inputs = $('lista-jogadores').querySelectorAll('input');
    switch (error.code) {
      case 'PLAYERS_MIN':
        return { message: 'Adicione pelo menos 2 jogadores.', target: $('adicionar-jogador') };
      case 'PLAYER_EMPTY':
        return {
          message: 'Preencha o nome de todos os jogadores.',
          target: inputs[error.details.index] || inputs[0],
        };
      case 'PLAYER_DUPLICATE':
        return {
          message: 'Os nomes dos jogadores não podem se repetir.',
          target: inputs[error.details.duplicateIndex] || inputs[0],
        };
      case 'TEAMS_PER_PLAYER':
        return { message: 'Escolha entre 1 e 3 times por jogador.', target: $('times-por-jogador') };
      case 'TEAMS_INSUFFICIENT':
        return {
          message: `Selecione pelo menos ${error.details.required} times habilitados (faltam ${error.details.missing}).`,
          target: $('restaurar-times'),
        };
      default:
        return { message: 'Verifique a configuração antes de sortear.', target: $('iniciar-sorteio') };
    }
  }

  function startDraw() {
    const originPage = navigation.current();
    $('mensagem-validacao').textContent = '';
    const eligible = window.FifaDraw.getEligibleTeams(teams, state.enabledIds, state.selectedIds);
    let drawResult;
    try {
      drawResult = window.FifaDraw.allocateTeams({
        players: state.players.map((p) => p.name),
        teams: eligible,
        teamsPerPlayer: state.teamsPerPlayer,
      });
    } catch (error) {
      if (error instanceof window.FifaDraw.DrawValidationError) {
        const mapped = mapValidationError(error);
        $('mensagem-validacao').textContent = mapped.message;
        if (mapped.target) mapped.target.focus();
        return;
      }
      throw error;
    }

    const { assignments, drawOrder } = drawResult;
    const dialog = $('roleta-dialogo');
    const svg = $('roleta-svg');
    const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    dialog.hidden = false;
    $('pular-roleta').focus();

    let spinCount = 0;
    const prepareStepVisual = (step, stepIndex) => {
      const playerName = assignments[step.playerIndex].player;
      $('roleta-jogador').textContent = playerName;
      $('roleta-progresso').textContent = `Sorteio ${stepIndex + 1} de ${drawOrder.length}`;
      const segments = window.FifaWheel.buildWheelSegments(eligible, step.team, 16);
      renderWheelSvg(segments);
      const angle = window.FifaWheel.computeStopAngle(segments, step.team.id, 4 + spinCount * 4);
      spinCount += 1;
      svg.style.setProperty('--wheel-angle', `${angle}deg`);
      playTone(440, 80, 0.03);
    };

    if (drawOrder.length > 0 && !reducedMotion) {
      prepareStepVisual(drawOrder[0], 0);
      $('roleta-resultado').textContent = 'Girando a roleta…';
    }

    if (activeSequence) activeSequence.cancel();
    activeSequence = window.FifaWheel.createWheelSequence({
      drawOrder,
      reducedMotion,
      stepDelay: 2200,
      onStep(step, meta) {
        const playerName = assignments[step.playerIndex].player;
        $('roleta-jogador').textContent = playerName;
        $('roleta-progresso').textContent = `Sorteio ${meta.index + 1} de ${meta.total}`;
        $('roleta-resultado').textContent = `${playerName} recebeu ${step.team.name}!`;
        playTone(660, 140, 0.05);
        const nextStep = drawOrder[meta.index + 1];
        if (nextStep && !meta.skipped && !reducedMotion) {
          prepareStepVisual(nextStep, meta.index + 1);
        }
      },
      onComplete() {
        activeSequence = null;
        dialog.hidden = true;
        state = window.FifaStorage.appendQuickDrawHistory(state, {
          id: `draw-${Date.now()}`,
          createdAt: new Date().toISOString(),
          teamsPerPlayer: state.teamsPerPlayer,
          assignments,
        });
        save();
        openResult(assignments, originPage);
        renderHistory();
      },
    });

    activeSequence.start();
  }

  function changeFilter(key, value) {
    state[key] = value;
    if (key === 'category') renderCountries();
    save(key === 'search');
    renderTeams();
  }

  $('adicionar-jogador').addEventListener('click', () => {
    state.players.push({ id: `player-${Date.now()}`, name: `Jogador ${state.players.length + 1}` });
    save();
    renderPlayers();
    renderSummary();
  });

  $('filtro-categoria').onchange = (e) => changeFilter('category', e.target.value);
  $('filtro-busca').oninput = (e) => changeFilter('search', e.target.value);
  $('filtro-pais').onchange = (e) => changeFilter('country', e.target.value);
  $('filtro-nivel').onchange = (e) => changeFilter('tier', e.target.value);

  document.querySelector('.bulk-actions').addEventListener('click', (event) => {
    const action = event.target.dataset.bulk;
    if (!action) return;
    const vis = filtered().map(({ id }) => id);
    const en = enabled();
    const sel = selected();
    for (const id of vis) {
      if (action === 'enable') en.add(id);
      if (action === 'disable') {
        en.delete(id);
        sel.delete(id);
      }
      if (action === 'select' && en.has(id)) sel.add(id);
      if (action === 'unselect') sel.delete(id);
      if (action === 'invert' && en.has(id)) {
        if (sel.has(id)) sel.delete(id);
        else sel.add(id);
      }
    }
    state.enabledIds = [...en];
    state.selectedIds = [...sel];
    save();
    renderTeams();
  });

  $('restaurar-times').onclick = () => {
    state = window.FifaStorage.resetTeamState(state, ids);
    save();
    renderTeams();
  };

  $('times-por-jogador').onchange = (e) => {
    state.teamsPerPlayer = Number(e.target.value);
    save();
    renderSummary();
  };

  $('iniciar-sorteio').onclick = startDraw;
  $('sortear-novamente').onclick = startDraw;
  $('voltar-config').onclick = closeResult;
  $('pular-roleta').onclick = () => {
    if (activeSequence) activeSequence.skip();
  };

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && activeSequence && !$('roleta-dialogo').hidden) {
      activeSequence.cancel();
      activeSequence = null;
      $('roleta-dialogo').hidden = true;
      $('iniciar-sorteio').focus();
    }
  });

  let tournament = window.FifaStorage.loadTournament(window.localStorage).tournament;

  function saveTournament() {
    window.FifaStorage.saveTournament(window.localStorage, tournament);
  }

  let draftTimer = null;

  function getTeamOverall(team) {
    const r = getTeamRatings(team);
    return (r.atq + r.mei + r.def) / 3;
  }

  function getTournamentPool() {
    const cat = $('torneio-categoria').value;
    const tier = $('torneio-nivel').value;
    const byCat = teams.filter((t) => t.category === cat);

    if (tier === 'elite') {
      const sortedBest = [...byCat].sort((a, b) => getTeamOverall(b) - getTeamOverall(a));
      const topVal = $('torneio-top-qtd').value;
      if (topVal === 'all') return sortedBest.filter((t) => t.tier === 'elite');
      return sortedBest.slice(0, Math.min(Number(topVal) || 15, sortedBest.length));
    }

    return byCat.filter((t) => tier === 'todos' || t.tier === tier);
  }

  function renderTournamentPlayerInputs() {
    const count = Number($('torneio-qtd-jogadores').value) || 4;
    const tier = $('torneio-nivel').value;
    $('torneio-top-wrap').hidden = tier !== 'elite';

    const container = $('torneio-jogadores-inputs');
    const existing = [...container.querySelectorAll('input')].map((i) => i.value);
    const inputs = [];
    for (let i = 0; i < count; i += 1) {
      const inp = document.createElement('input');
      inp.type = 'text';
      inp.value =
        existing[i] ||
        (state.players[i] && state.players[i].name) ||
        `Jogador ${i + 1}`;
      inp.placeholder = `Jogador ${i + 1}`;
      inp.setAttribute('aria-label', `Nome do jogador ${i + 1}`);
      inputs.push(inp);
    }
    container.replaceChildren(...inputs);
    const pool = getTournamentPool();
    $('torneio-pote-info').textContent = `${pool.length} times selecionados no pote`;
  }

  function renderTournamentSetup(format) {
    const quantity = $('torneio-qtd-jogadores');
    quantity.disabled = format === 'best-of-three';
    if (format === 'best-of-three') quantity.value = '2';
    if (format === 'king-of-hill' && Number(quantity.value) < 3) quantity.value = '3';
    if (format === 'group-knockout' && ![4, 8, 12, 16].includes(Number(quantity.value))) quantity.value = '4';
    $('torneio-pontos-wrap').hidden = !['round-robin-1', 'round-robin-2', 'group-knockout'].includes(format);
    $('torneio-meta-wrap').hidden = format !== 'king-of-hill';
    renderTournamentPlayerInputs();
  }

  function renderGroupKnockout(tournament) {
    const panel = $('torneio-grupos');
    panel.hidden = false;
    panel.replaceChildren(...tournament.groups.map((group) => {
      const section = document.createElement('section');
      section.className = 'group-table-card';
      const title = document.createElement('h4');
      title.textContent = `Grupo ${group.id}`;
      const table = document.createElement('ol');
      const standings = window.FifaTournament.calculateGroupStandings(tournament, group.id);
      table.replaceChildren(...standings.map((row) => {
        const item = document.createElement('li');
        item.textContent = `${row.position}. ${row.name} — ${row.points} pts`;
        return item;
      }));
      section.append(title, table);
      return section;
    }));
  }

  function renderBestOfThree(tournament) {
    const panel = $('torneio-serie');
    panel.hidden = false;
    const names = new Map(tournament.players.map((player) => [player.id, player.name]));
    panel.textContent = tournament.players
      .map((player) => `${player.name}: ${tournament.seriesWins[player.id] || 0} vitória(s)`)
      .join(' · ');
    if (tournament.championId) panel.textContent += ` · Série vencida por ${names.get(tournament.championId)}`;
  }

  function renderKingOfHill(tournament) {
    const panel = $('torneio-rei');
    panel.hidden = false;
    const names = new Map(tournament.players.map((player) => [player.id, player.name]));
    const queue = tournament.queue.map((id) => names.get(id)).join(' → ');
    panel.textContent = `Rei atual: ${names.get(tournament.currentKingId)} · Meta: ${tournament.targetWins} · Fila: ${queue || 'encerrada'}`;
  }

  function renderTournament() {
    const hasActive = Boolean(tournament);
    $('torneio-setup').hidden = hasActive;
    $('torneio-ban-stage').hidden = true;
    $('torneio-draft-stage').hidden = true;
    $('torneio-ativo').hidden = !hasActive;
    $('torneio-novo-btn').hidden = !hasActive;
    if (!hasActive) {
      renderTournamentPlayerInputs();
      return;
    }

    const playerMap = new Map(tournament.players.map((p) => [p.id, p]));
    const formatLabels = {
      knockout: 'Mata-mata',
      'group-knockout': 'Grupos + Mata-mata',
      'best-of-three': 'Melhor de 3',
      'king-of-hill': 'Rei da Mesa',
    };
    $('torneio-nome-ativo').textContent = `${tournament.name} • ${formatLabels[tournament.format] || (tournament.legs === 2 ? 'Pontos corridos (Ida e volta)' : 'Pontos corridos (Turno único)')}`;

    const champEl = $('torneio-campeao');
    if (tournament.championId) {
      const p = playerMap.get(tournament.championId);
      champEl.textContent = `Campeão: ${p ? p.name : ''}`;
      champEl.hidden = false;
    } else if (
      tournament.format === 'round-robin' &&
      tournament.matches.every((m) => m.status === 'completed')
    ) {
      const standings = window.FifaTournament.calculateStandings(tournament);
      champEl.textContent = `Campeão: ${standings[0]?.name || ''}`;
      champEl.hidden = false;
    } else {
      champEl.hidden = true;
    }

    $('torneio-grupos').hidden = true;
    $('torneio-serie').hidden = true;
    $('torneio-rei').hidden = true;
    if (tournament.format === 'group-knockout') renderGroupKnockout(tournament);
    else if (tournament.format === 'best-of-three') renderBestOfThree(tournament);
    else if (tournament.format === 'king-of-hill') renderKingOfHill(tournament);

    if (tournament.format === 'round-robin') {
      const standings = window.FifaTournament.calculateStandings(tournament);
      $('torneio-tabela-wrap').hidden = false;
      $('torneio-tabela-corpo').replaceChildren(
        ...standings.map((row) => {
          const tr = document.createElement('tr');
          const posTd = document.createElement('td');
          posTd.textContent = String(row.position);
          tr.append(posTd);

          const playerTd = document.createElement('td');
          const cell = document.createElement('div');
          cell.className = 'standings-player-cell';
          const pObj = playerMap.get(row.playerId);
          const pTeam = pObj && pObj.teamId ? window.FifaTeams.getTeamById(pObj.teamId) : null;
          if (pTeam) cell.append(createTeamVisual(pTeam, 'md'));
          const textWrap = document.createElement('div');
          const strong = document.createElement('strong');
          strong.textContent = row.name;
          const small = document.createElement('small');
          small.textContent = pTeam ? pTeam.name : 'Time por partida';
          textWrap.append(strong, small);
          cell.append(textWrap);
          playerTd.append(cell);
          tr.append(playerTd);

          for (const val of [
            row.played,
            row.wins,
            row.draws,
            row.losses,
            row.goalsFor,
            row.goalsAgainst,
            row.goalDifference,
            row.points,
          ]) {
            const td = document.createElement('td');
            td.textContent = String(val);
            tr.append(td);
          }
          return tr;
        }),
      );
    } else {
      $('torneio-tabela-wrap').hidden = true;
    }

    const visibleMatches = tournament.format === 'best-of-three'
      ? tournament.matches.filter((match) => match.status !== 'cancelled')
      : tournament.matches;
    const displayMatches = tournament.format === 'group-knockout' && tournament.knockout
      ? [...visibleMatches, ...tournament.knockout.matches]
      : visibleMatches;
    $('torneio-partidas').replaceChildren(
      ...displayMatches.map((m) => {
        const card = document.createElement('article');
        card.className = 'match-card';
        const head = document.createElement('div');
        head.className = 'match-card__head';
        const phase = document.createElement('span');
        phase.textContent = m.phase;
        const status = document.createElement('span');
        status.textContent =
          m.status === 'completed' ? 'Encerrada' : m.status === 'bye' ? 'Avanço automático (Folga)' : 'Pendente';
        head.append(phase, status);

        const homeP = m.homePlayerId ? playerMap.get(m.homePlayerId) : null;
        const awayP = m.awayPlayerId ? playerMap.get(m.awayPlayerId) : null;
        const homeName = homeP ? homeP.name : 'A definir';
        const awayName = awayP ? awayP.name : 'A definir';
        const homeTeamId = m.homeTeamId || (homeP && homeP.teamId) || null;
        const awayTeamId = m.awayTeamId || (awayP && awayP.teamId) || null;
        const homeTeam = homeTeamId ? window.FifaTeams.getTeamById(homeTeamId) : null;
        const awayTeam = awayTeamId ? window.FifaTeams.getTeamById(awayTeamId) : null;

        const teamsRow = document.createElement('div');
        teamsRow.className = 'match-card__teams';

        const homeBox = document.createElement('div');
        homeBox.className = 'match-side';
        if (homeTeam) homeBox.append(createTeamVisual(homeTeam, 'md'));
        const homeInfo = document.createElement('div');
        const hStrong = document.createElement('strong');
        hStrong.textContent = homeName;
        const hSmall = document.createElement('small');
        hSmall.textContent = homeTeam ? homeTeam.name : 'Time não sorteado';
        homeInfo.append(hStrong, hSmall);
        homeBox.append(homeInfo);

        const vs = document.createElement('span');
        vs.className = 'fifa-center-vs';
        vs.textContent = '×';

        const awayBox = document.createElement('div');
        awayBox.className = 'match-side match-side--away';
        const awayInfo = document.createElement('div');
        const aStrong = document.createElement('strong');
        aStrong.textContent = awayName;
        const aSmall = document.createElement('small');
        aSmall.textContent = awayTeam ? awayTeam.name : 'Time não sorteado';
        awayInfo.append(aStrong, aSmall);
        awayBox.append(awayInfo);
        if (awayTeam) awayBox.append(createTeamVisual(awayTeam, 'md'));

        teamsRow.append(homeBox, vs, awayBox);
        card.append(head, teamsRow);

        if (m.status !== 'bye' && m.homePlayerId && m.awayPlayerId) {
          const actions = document.createElement('div');
          actions.className = 'match-score-row';

          const drawBtn = document.createElement('button');
          drawBtn.type = 'button';
          drawBtn.textContent = 'Sortear novo time';
          drawBtn.disabled = m.status === 'completed';
          drawBtn.onclick = () => {
            const pool = tournament.potTeamIds
              ? tournament.potTeamIds.map((id) => window.FifaTeams.getTeamById(id)).filter(Boolean)
              : teams;
            const source = pool.length >= 2 ? pool : teams;
            const shuffled = window.FifaDraw.shuffle(source);
            m.homeTeamId = shuffled[0].id;
            m.awayTeamId = shuffled[1].id;
            saveTournament();
            renderTournament();
          };

          const hsInput = document.createElement('input');
          hsInput.type = 'number';
          hsInput.min = '0';
          hsInput.value = m.homeScore !== null ? String(m.homeScore) : '';
          hsInput.placeholder = '0';
          hsInput.setAttribute('aria-label', `Gols de ${homeName}`);

          const xSpan = document.createElement('span');
          xSpan.textContent = '×';

          const asInput = document.createElement('input');
          asInput.type = 'number';
          asInput.min = '0';
          asInput.value = m.awayScore !== null ? String(m.awayScore) : '';
          asInput.placeholder = '0';
          asInput.setAttribute('aria-label', `Gols de ${awayName}`);

          let penSelect = null;
          const decisiveMatch = tournament.format === 'knockout' || tournament.format === 'best-of-three' || tournament.format === 'king-of-hill' || (tournament.format === 'group-knockout' && m.id.startsWith('ko-'));
          if (decisiveMatch) {
            penSelect = document.createElement('select');
            penSelect.setAttribute('aria-label', 'Vencedor nos pênaltis');
            penSelect.append(
              new Option('Pênaltis (se empate)', ''),
              new Option(`Pênaltis: ${homeName}`, m.homePlayerId),
              new Option(`Pênaltis: ${awayName}`, m.awayPlayerId),
            );
            penSelect.value = m.penaltyWinnerId || '';
          }

          const saveBtn = document.createElement('button');
          saveBtn.type = 'button';
          saveBtn.textContent = 'Salvar placar';
          const editable = window.FifaTournament.canEditMatch(tournament, m.id);
          hsInput.disabled = !editable;
          asInput.disabled = !editable;
          drawBtn.disabled = drawBtn.disabled || !editable;
          if (penSelect) penSelect.disabled = !editable;
          saveBtn.disabled = !editable;
          saveBtn.onclick = () => {
            const hs = hsInput.value === '' ? 0 : Number(hsInput.value);
            const as = asInput.value === '' ? 0 : Number(asInput.value);
            try {
              window.FifaTournament.recordMatchScore(tournament, m.id, {
                homeScore: hs,
                awayScore: as,
                penaltyWinnerId: penSelect ? penSelect.value || null : null,
              });
              saveTournament();
              renderTournament();
            } catch (err) {
              alert(err.message);
            }
          };

          actions.append(drawBtn, hsInput, xSpan, asInput);
          if (penSelect) actions.append(penSelect);
          actions.append(saveBtn);
          if (!editable) {
            const locked = document.createElement('small');
            locked.className = 'match-lock-note';
            locked.textContent = 'Resultado bloqueado porque uma partida posterior já foi concluída.';
            actions.append(locked);
          }
          card.append(actions);
        }

        return card;
      }),
    );
  }

  function runVisualTournamentDraft(pendingTournament, potTeams) {
    $('torneio-setup').hidden = true;
    $('torneio-ban-stage').hidden = true;
    $('torneio-ativo').hidden = true;
    $('torneio-draft-stage').hidden = false;
    $('draft-revealed-list').replaceChildren();

    const playersList = pendingTournament.players;
    let pIndex = 0;
    let cancelled = false;

    const finishDraft = () => {
      cancelled = true;
      if (draftTimer) clearTimeout(draftTimer);
      draftTimer = null;
      tournament = pendingTournament;
      saveTournament();
      renderTournament();
    };

    $('draft-pular-btn').onclick = finishDraft;

    const revealNext = () => {
      if (cancelled) return;
      if (pIndex >= playersList.length) {
        draftTimer = setTimeout(finishDraft, 850);
        return;
      }
      const player = playersList[pIndex];
      const finalTeam = window.FifaTeams.getTeamById(player.teamId);
      const slotCard = $('draft-slot-card');
      $('draft-jogador-atual').textContent = `Sorteando para ${player.name} (${pIndex + 1}/${playersList.length})`;

      const delays = [45, 50, 55, 65, 80, 100, 130, 175, 230, 310];
      let step = 0;

      const tick = () => {
        if (cancelled) return;
        const isFinal = step >= delays.length;
        const sample = isFinal ? finalTeam : potTeams[Math.floor(Math.random() * potTeams.length)];
        slotCard.classList.remove('is-spinning', 'is-revealed');
        void slotCard.offsetWidth;
        slotCard.classList.add(isFinal ? 'is-revealed' : 'is-spinning');

        $('draft-slot-crest').replaceChildren(createTeamVisual(sample, 'xl'));
        $('draft-slot-name').textContent = sample.name;
        $('draft-slot-meta').textContent = `${CATEGORY_LABELS[sample.category] || sample.category} • ${sample.country}`;

        if (isFinal) {
          const chip = document.createElement('div');
          chip.className = 'draft-chip';
          chip.append(createTeamVisual(finalTeam, 'md'));
          const lbl = document.createElement('span');
          lbl.textContent = `${player.name}: ${finalTeam.name}`;
          chip.append(lbl);
          $('draft-revealed-list').append(chip);
          pIndex += 1;
          draftTimer = setTimeout(revealNext, 700);
        } else {
          const wait = delays[step];
          step += 1;
          draftTimer = setTimeout(tick, wait);
        }
      };

      tick();
    };

    revealNext();
  }

  function runBanPhase({ normalizedNames, potTeams, bansPerPlayer, onComplete }) {
    $('torneio-setup').hidden = true;
    $('torneio-ban-stage').hidden = false;
    const bannedIds = new Set();
    const totalBans = normalizedNames.length * bansPerPlayer;
    let banIndex = 0;

    const proceed = () => {
      const remaining = potTeams.filter((t) => !bannedIds.has(t.id));
      onComplete(remaining);
    };

    $('ban-pular-btn').onclick = proceed;

    const renderBans = () => {
      if (banIndex >= totalBans) {
        proceed();
        return;
      }
      const playerIdx = banIndex % normalizedNames.length;
      const roundNum = Math.floor(banIndex / normalizedNames.length) + 1;
      $('ban-jogador-atual').textContent = `Vez de ${normalizedNames[playerIdx]} banir 1 time`;
      $('ban-progresso').textContent = `Banimento ${banIndex + 1} de ${totalBans} (Rodada ${roundNum}/${bansPerPlayer})`;

      $('ban-grid').replaceChildren(
        ...potTeams.map((team) => {
          const isBanned = bannedIds.has(team.id);
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'ban-card';
          btn.dataset.banned = String(isBanned);
          btn.disabled = isBanned;
          btn.append(createTeamVisual(team, 'md'));
          const strong = document.createElement('strong');
          strong.textContent = team.name;
          const small = document.createElement('small');
          small.textContent = team.country;
          btn.append(strong, small);
          if (isBanned) {
            const badge = document.createElement('span');
            badge.className = 'ban-badge';
            badge.textContent = 'BANIDO';
            btn.append(badge);
          }
          btn.onclick = () => {
            bannedIds.add(team.id);
            banIndex += 1;
            renderBans();
          };
          return btn;
        }),
      );
    };

    renderBans();
  }

  $('torneio-qtd-jogadores').onchange = renderTournamentPlayerInputs;
  $('torneio-formato').onchange = () => renderTournamentSetup($('torneio-formato').value);
  $('torneio-categoria').onchange = renderTournamentPlayerInputs;
  $('torneio-nivel').onchange = renderTournamentPlayerInputs;
  $('torneio-top-qtd').onchange = renderTournamentPlayerInputs;

  const pageIds = ['inicio', 'kickoff', 'sorteio', 'campeonatos', 'historico'];
  const navigation = window.ArenaNavigation.createNavigation({ pageIds, initialPage: 'inicio' });
  let focusPageAfterNavigation = false;
  const homeModes = [
    { id: 'kickoff', destination: 'kickoff', title: 'Kick-Off', description: 'Escolha os dois clubes e comece uma partida sem sorteio.', meta: ['2 jogadores', 'Partida rápida', 'Escolha manual'] },
    { id: 'quick-draw', destination: 'sorteio', title: 'Sorteio Rápido', description: 'Distribua times pela roleta e deixe cada confronto começar no acaso.', meta: ['2–16 jogadores', 'Roleta', '1–3 times por pessoa'] },
    { id: 'round-robin', destination: 'campeonatos', preset: 'round-robin-1', title: 'Pontos Corridos', description: 'Todos se enfrentam e cada ponto pesa até a última rodada.', meta: ['2–16 jogadores', 'Tabela completa', 'Turno ou ida e volta'] },
    { id: 'knockout', destination: 'campeonatos', preset: 'knockout', title: 'Mata-mata', description: 'Perdeu, saiu. Avance pela chave até levantar a taça.', meta: ['2–16 jogadores', 'Eliminação direta', 'Pênaltis'] },
    { id: 'group-knockout', destination: 'campeonatos', preset: 'group-knockout', title: 'Grupos + Mata-mata', description: 'Sobreviva à fase de grupos e decida o título na chave final.', meta: ['4, 8, 12 ou 16', 'Duas fases', 'Classificação + chave'] },
    { id: 'best-of-three', destination: 'campeonatos', preset: 'best-of-three', title: 'Melhor de 3', description: 'Uma rivalidade direta: o primeiro a vencer duas partidas leva a série.', meta: ['2 jogadores', 'Até 3 jogos', 'Primeiro a 2 vitórias'] },
    { id: 'king-of-hill', destination: 'campeonatos', preset: 'king-of-hill', title: 'Rei da Mesa', description: 'O vencedor permanece. A fila gira até surgir o dono da arena.', meta: ['3–16 jogadores', 'Fila dinâmica', 'Meta de vitórias'] },
  ];
  const modeHub = window.ArenaModeHub.createModeHub({ modes: homeModes, initialId: 'kickoff' });
  const pendingTournamentPreset = window.ArenaTournamentPresets.createPendingPresetState();

  function renderHomeMode(modeId) {
    const mode = homeModes.find((entry) => entry.id === modeId);
    const modeIndex = homeModes.findIndex((entry) => entry.id === modeId);
    if (!mode) return;
    $('home-mode-preview').className = `home-mode-preview home-mode-preview--${mode.id}`;
    $('home-mode-index').textContent = `${String(modeIndex + 1).padStart(2, '0')} / ${String(homeModes.length).padStart(2, '0')}`;
    $('home-mode-title').textContent = mode.title;
    $('home-mode-description').textContent = mode.description;
    $('home-mode-meta').replaceChildren(...mode.meta.map((text) => {
      const item = document.createElement('span');
      item.textContent = text;
      return item;
    }));
    document.querySelectorAll('[data-mode-id]').forEach((option) => {
      const selected = option.dataset.modeId === mode.id;
      option.setAttribute('aria-selected', String(selected));
      option.tabIndex = selected ? 0 : -1;
    });
  }

  function activateHomeMode() {
    pendingTournamentPreset.clear();
    $('torneio-active-choice').hidden = true;
    const mode = modeHub.activate();
    const decision = window.ArenaTournamentPresets.resolvePresetActivation({
      modeId: mode.id,
      hasActiveTournament: Boolean(tournament),
    });
    if (decision.action === 'apply-preset') {
      $('torneio-formato').value = decision.preset;
      renderTournamentSetup(decision.preset);
    } else if (decision.action === 'resume-active') {
      pendingTournamentPreset.set(mode.preset);
      $('torneio-active-choice').hidden = false;
    }
    focusPageAfterNavigation = true;
    const previousPage = navigation.current();
    navigation.goTo(decision.destination);
    if (navigation.current() === previousPage) focusPageAfterNavigation = false;
  }

  modeHub.subscribe((modeId) => renderHomeMode(modeId));
  document.querySelectorAll('[data-mode-id]').forEach((option) => {
    option.addEventListener('click', () => modeHub.select(option.dataset.modeId));
    option.addEventListener('dblclick', activateHomeMode);
    option.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        const selected = modeHub.step(event.key === 'ArrowRight' ? 1 : -1);
        document.querySelector(`[data-mode-id="${selected}"]`)?.focus();
      } else if (event.key === 'Enter') {
        event.preventDefault();
        activateHomeMode();
      }
    });
  });
  $('home-mode-play').onclick = activateHomeMode;
  $('torneio-continuar-btn').onclick = () => {
    $('torneio-active-choice').hidden = true;
    pendingTournamentPreset.clear();
  };
  $('torneio-substituir-btn').onclick = () => {
    const preset = pendingTournamentPreset.current();
    if (!preset) return;
    if (!window.confirm('Encerrar o campeonato atual e criar um novo neste modo?')) return;
    pendingTournamentPreset.clear();
    tournament = null;
    saveTournament();
    $('torneio-active-choice').hidden = true;
    $('torneio-formato').value = preset;
    renderTournamentSetup(preset);
    renderTournament();
  };
  renderHomeMode(modeHub.current());

  function renderPage(pageId) {
    document.querySelectorAll('[data-app-page]').forEach((page) => {
      page.hidden = page.dataset.appPage !== pageId;
    });
    document.querySelectorAll('.site-header [data-page-target]').forEach((control) => {
      if (control.dataset.pageTarget === pageId) control.setAttribute('aria-current', 'page');
      else control.removeAttribute('aria-current');
    });
    if (pageId === 'kickoff') {
      renderFifaSide('home');
      renderFifaSide('away');
    } else if (pageId === 'historico') {
      renderHistory();
    }
    if (focusPageAfterNavigation) {
      const page = document.querySelector(`[data-app-page="${pageId}"]`);
      const headingId = page?.getAttribute('aria-labelledby');
      const heading = headingId ? document.getElementById(headingId) : null;
      if (heading) {
        heading.setAttribute('tabindex', '-1');
        heading.focus();
      }
      focusPageAfterNavigation = false;
    }
  }

  navigation.subscribe((pageId) => renderPage(pageId));
  document.querySelectorAll('[data-page-target]').forEach((control) => {
    control.addEventListener('click', () => {
      pendingTournamentPreset.clear();
      $('torneio-active-choice').hidden = true;
      focusPageAfterNavigation = true;
      const previousPage = navigation.current();
      navigation.goTo(control.dataset.pageTarget);
      if (navigation.current() === previousPage) {
        focusPageAfterNavigation = false;
      }
    });
  });
  renderPage(navigation.current());

  $('torneio-criar-btn').onclick = () => {
    $('torneio-erro').textContent = '';
    const rawNames = [...$('torneio-jogadores-inputs').querySelectorAll('input')].map((i) => i.value);
    let normalizedNames;
    try {
      normalizedNames = window.FifaDraw.validatePlayers(rawNames);
    } catch (_err) {
      $('torneio-erro').textContent = 'Preencha todos os nomes dos jogadores sem repetições (mínimo 2).';
      return;
    }

    const requestedFormat = $('torneio-formato').value;
    if (requestedFormat === 'best-of-three' && normalizedNames.length !== 2) {
      $('torneio-erro').textContent = 'Melhor de 3 exige exatamente 2 jogadores.';
      return;
    }
    if (requestedFormat === 'group-knockout' && ![4, 8, 12, 16].includes(normalizedNames.length)) {
      $('torneio-erro').textContent = 'Grupos + Mata-mata aceita 4, 8, 12 ou 16 jogadores.';
      return;
    }
    if (requestedFormat === 'king-of-hill' && (normalizedNames.length < 3 || normalizedNames.length > 16)) {
      $('torneio-erro').textContent = 'Rei da Mesa exige de 3 a 16 jogadores.';
      return;
    }

    const potTeams = getTournamentPool();
    const bansPerPlayer = Number($('torneio-bans-por-jogador').value) || 0;
    const minNeeded = normalizedNames.length + normalizedNames.length * bansPerPlayer;
    if (potTeams.length < minNeeded) {
      $('torneio-erro').textContent = `O pote atual tem ${potTeams.length} times, mas são necessários pelo menos ${minNeeded} (${normalizedNames.length} jogadores + ${normalizedNames.length * bansPerPlayer} banimentos). Aumente o pote ou reduza os banimentos.`;
      return;
    }

    const launchWithPool = (finalPool) => {
      const drawnForPlayers = window.FifaDraw.shuffle(finalPool);
      const playersCopy = normalizedNames.map((name, idx) => ({
        id: `tp-${idx + 1}`,
        name,
        teamId: drawnForPlayers[idx].id,
      }));

      const name = $('torneio-nome').value.trim() || 'Copa Arena Draft';
      const fmt = $('torneio-formato').value;
      const pointRules = {
        win: Number($('torneio-pts-v').value) || 0,
        draw: Number($('torneio-pts-e').value) || 0,
        loss: Number($('torneio-pts-d').value) || 0,
      };

      let created;
      if (fmt === 'knockout') created = window.FifaTournament.createKnockout({ players: playersCopy });
      else if (fmt === 'group-knockout') created = window.FifaTournament.createGroupKnockout({ players: playersCopy, pointRules });
      else if (fmt === 'best-of-three') created = window.FifaTournament.createBestOfThree({ players: playersCopy });
      else if (fmt === 'king-of-hill') created = window.FifaTournament.createKingOfHill({ players: playersCopy, targetWins: Number($('torneio-meta-vitorias').value) });
      else created = window.FifaTournament.createRoundRobin({ players: playersCopy, legs: fmt === 'round-robin-2' ? 2 : 1 });

      const pendingTournament = {
        ...created,
        name,
        players: playersCopy,
        pointRules,
        potTeamIds: finalPool.map((t) => t.id),
      };

      runVisualTournamentDraft(pendingTournament, finalPool);
    };

    if (bansPerPlayer > 0) {
      runBanPhase({ normalizedNames, potTeams, bansPerPlayer, onComplete: launchWithPool });
    } else {
      launchWithPool(potTeams);
    }
  };

  $('torneio-novo-btn').onclick = () => {
    tournament = null;
    saveTournament();
    renderTournament();
  };

  $('fifa-stage').addEventListener('click', (event) => {
    const arrow = event.target.closest('.fifa-arrow');
    if (arrow) {
      setFifaActiveSide(arrow.dataset.side);
      stepFifaControl(arrow.dataset.side, arrow.dataset.control, Number(arrow.dataset.dir));
      return;
    }
    const rnd = event.target.closest('.fifa-center-btn');
    if (rnd && rnd.dataset.side) {
      setFifaActiveSide(rnd.dataset.side);
      animateFifaRandom([rnd.dataset.side]);
      return;
    }
    const ready = event.target.closest('.fifa-ready-btn');
    if (ready) {
      const side = ready.dataset.side;
      setFifaActiveSide(side);
      fifaState[side].ready = !fifaState[side].ready;
      renderFifaSide(side);
      updateFifaStatus();
      return;
    }
    const panel = event.target.closest('.fifa-panel');
    if (panel && panel.dataset.side) {
      setFifaActiveSide(panel.dataset.side);
    }
  });

  document.addEventListener('keydown', (event) => {
    if ($('fifa-stage').hidden || !$('roleta-dialogo').hidden) return;
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      stepFifaControl(fifaState.activeSide, 'team', -1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      stepFifaControl(fifaState.activeSide, 'team', 1);
    } else if (event.key === 'x' || event.key === 'X') {
      animateFifaRandom([fifaState.activeSide]);
    } else if (event.key === 'Enter' && document.activeElement?.tagName !== 'BUTTON') {
      const side = fifaState.activeSide;
      fifaState[side].ready = !fifaState[side].ready;
      renderFifaSide(side);
      updateFifaStatus();
    }
  });

  $('fifa-sortear-ambos').onclick = () => animateFifaRandom(['home', 'away']);
  $('fifa-trocar-lados').onclick = () => {
    const prevHome = { ...fifaState.home, ready: false };
    fifaState.home = { ...fifaState.away, ready: false };
    fifaState.away = prevHome;
    renderFifaSide('home');
    renderFifaSide('away');
    updateFifaStatus();
  };

  $('filtro-categoria').value = state.category;
  $('filtro-busca').value = state.search;
  $('filtro-nivel').value = state.tier;
  $('times-por-jogador').value = state.teamsPerPlayer;

  renderPlayers();
  renderCountries();
  renderTeams();
  renderTournament();
  renderHistory();
  renderFifaSide('home');
  renderFifaSide('away');
  updateFifaStatus();
})();
