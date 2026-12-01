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

  function createTeamVisual(team) {
    if (window.FifaCrests && typeof window.FifaCrests.createTeamVisual === 'function') {
      return window.FifaCrests.createTeamVisual(team);
    }
    const badge = document.createElement('span');
    badge.className = 'team-badge';
    badge.textContent = team.initials;
    badge.style.background = `linear-gradient(135deg, ${team.colors[0]}, ${team.colors[1]})`;
    return badge;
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

  function renderResults(assignments) {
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
        renderResults(assignments);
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
  $('voltar-config').onclick = () => {
    $('resultados-sorteio').hidden = true;
    $('iniciar-sorteio').focus();
  };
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

  $('filtro-categoria').value = state.category;
  $('filtro-busca').value = state.search;
  $('filtro-nivel').value = state.tier;
  $('times-por-jogador').value = state.teamsPerPlayer;

  renderPlayers();
  renderCountries();
  renderTeams();
  renderHistory();
})();
