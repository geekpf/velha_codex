const boardEl = document.getElementById('board');
const gameModeEl = document.getElementById('gameMode');
const difficultyEl = document.getElementById('difficulty');
const boardSizeEl = document.getElementById('boardSize');
const timerToggleEl = document.getElementById('timerToggle');
const themeSelectEl = document.getElementById('themeSelect');
const newMatchBtn = document.getElementById('newMatchBtn');
const resetScoreBtn = document.getElementById('resetScoreBtn');
const undoBtn = document.getElementById('undoBtn');
const hintBtn = document.getElementById('hintBtn');
const turnPill = document.getElementById('turnPill');
const announcementEl = document.getElementById('announcement');
const scoreXEl = document.getElementById('scoreX');
const scoreOEl = document.getElementById('scoreO');
const scoreDrawEl = document.getElementById('scoreDraw');
const timerWrap = document.getElementById('timerWrap');
const timerText = document.getElementById('timerText');
const timerProgress = document.getElementById('timerProgress');
const difficultyField = document.getElementById('difficultyField');

const TIME_LIMIT = 10;

const state = {
  board: [],
  currentPlayer: 'X',
  gameOver: false,
  mode: 'pvp',
  difficulty: 'easy',
  size: 3,
  timerEnabled: false,
  timer: TIME_LIMIT,
  timerInterval: null,
  score: { X: 0, O: 0, draw: 0 },
  history: []
};

function createBoard() {
  state.board = Array(state.size * state.size).fill('');
  state.currentPlayer = 'X';
  state.gameOver = false;
  state.history = [];
  renderBoard();
  updateStatus('Nova partida iniciada!');
  setupTimer();

  if (state.mode === 'ai' && state.currentPlayer === 'O') {
    playAITurn();
  }
}

function renderBoard() {
  boardEl.innerHTML = '';
  boardEl.style.gridTemplateColumns = `repeat(${state.size}, 1fr)`;

  state.board.forEach((value, index) => {
    const btn = document.createElement('button');
    btn.className = 'cell';
    btn.type = 'button';
    btn.textContent = value;
    btn.addEventListener('click', () => handleMove(index));
    boardEl.appendChild(btn);
  });

  turnPill.textContent = state.gameOver ? 'Partida encerrada' : `Vez de ${state.currentPlayer}`;
}

function handleMove(index) {
  if (state.gameOver || state.board[index]) return;
  if (state.mode === 'ai' && state.currentPlayer === 'O') return;

  makeMove(index, state.currentPlayer);

  if (!state.gameOver && state.mode === 'ai' && state.currentPlayer === 'O') {
    setTimeout(playAITurn, 350);
  }
}

function makeMove(index, player) {
  state.board[index] = player;
  state.history.push({ index, player });
  renderBoard();

  const winnerData = checkWinner(state.board, state.size);
  if (winnerData) {
    endGame(`${player} venceu!`, winnerData.combo);
    state.score[player] += 1;
    updateScore();
    return;
  }

  if (state.board.every(Boolean)) {
    state.gameOver = true;
    state.score.draw += 1;
    updateScore();
    updateStatus('Empate! Ninguém levou essa.');
    turnPill.textContent = 'Empate';
    clearTimer();
    return;
  }

  state.currentPlayer = player === 'X' ? 'O' : 'X';
  turnPill.textContent = `Vez de ${state.currentPlayer}`;
  updateStatus(`Jogador ${state.currentPlayer}, sua vez.`);

  if (state.timerEnabled) {
    resetTimer();
  }
}

function endGame(message, combo) {
  state.gameOver = true;
  updateStatus(message);
  turnPill.textContent = message;
  clearTimer();

  if (combo) {
    combo.forEach((idx) => {
      const cell = boardEl.children[idx];
      if (cell) cell.classList.add('win');
    });
  }
}

function checkWinner(board, size) {
  const combos = [];

  for (let row = 0; row < size; row++) {
    combos.push(Array.from({ length: size }, (_, col) => row * size + col));
  }

  for (let col = 0; col < size; col++) {
    combos.push(Array.from({ length: size }, (_, row) => row * size + col));
  }

  combos.push(Array.from({ length: size }, (_, i) => i * size + i));
  combos.push(Array.from({ length: size }, (_, i) => i * size + (size - 1 - i)));

  for (const combo of combos) {
    const [first] = combo;
    if (!board[first]) continue;
    if (combo.every((idx) => board[idx] === board[first])) {
      return { winner: board[first], combo };
    }
  }

  return null;
}

function getAvailableMoves(board) {
  return board.map((v, i) => (v ? null : i)).filter((i) => i !== null);
}

function playAITurn() {
  if (state.gameOver) return;

  const available = getAvailableMoves(state.board);
  if (!available.length) return;

  let move;
  if (state.difficulty === 'easy') {
    move = available[Math.floor(Math.random() * available.length)];
  } else if (state.difficulty === 'medium') {
    move = findWinningMove('O') ?? (Math.random() > 0.4 ? findSmartMove() : null);
    move = move ?? available[Math.floor(Math.random() * available.length)];
  } else {
    move = findWinningMove('O') ?? findWinningMove('X') ?? findSmartMove();
    move = move ?? available[Math.floor(Math.random() * available.length)];
  }

  makeMove(move, 'O');
}

function findWinningMove(player) {
  const available = getAvailableMoves(state.board);

  for (const idx of available) {
    const temp = [...state.board];
    temp[idx] = player;
    const result = checkWinner(temp, state.size);
    if (result?.winner === player) return idx;
  }

  return null;
}

function findSmartMove() {
  const center = Math.floor((state.size * state.size) / 2);
  if (state.size % 2 === 1 && !state.board[center]) return center;

  const corners = [0, state.size - 1, state.size * (state.size - 1), state.size * state.size - 1]
    .filter((idx) => !state.board[idx]);

  if (corners.length) {
    return corners[Math.floor(Math.random() * corners.length)];
  }

  return getAvailableMoves(state.board)[0] ?? null;
}

function updateStatus(message) {
  announcementEl.textContent = message;
}

function updateScore() {
  scoreXEl.textContent = String(state.score.X);
  scoreOEl.textContent = String(state.score.O);
  scoreDrawEl.textContent = String(state.score.draw);
}

function resetScore() {
  state.score = { X: 0, O: 0, draw: 0 };
  updateScore();
  updateStatus('Placar zerado. Bora de novo!');
}

function undoMove() {
  if (!state.history.length || state.gameOver) return;

  if (state.mode === 'ai') {
    const last = state.history.pop();
    if (last) state.board[last.index] = '';
    const prev = state.history.pop();
    if (prev) state.board[prev.index] = '';
  } else {
    const last = state.history.pop();
    if (last) {
      state.board[last.index] = '';
      state.currentPlayer = last.player;
    }
  }

  updateStatus('Última jogada desfeita.');
  state.gameOver = false;
  renderBoard();
  if (state.timerEnabled) resetTimer();
}

function showHint() {
  if (state.gameOver) return;
  const suggestion = findWinningMove(state.currentPlayer) ?? findSmartMove();
  if (suggestion === null || suggestion === undefined) return;

  const cell = boardEl.children[suggestion];
  if (!cell) return;
  cell.animate(
    [
      { transform: 'scale(1)', boxShadow: '0 0 0 rgba(255,255,255,0)' },
      { transform: 'scale(1.04)', boxShadow: '0 0 20px rgba(255,255,255,0.35)' },
      { transform: 'scale(1)', boxShadow: '0 0 0 rgba(255,255,255,0)' }
    ],
    { duration: 700, iterations: 2 }
  );
  updateStatus(`Dica: tente a casa ${suggestion + 1}.`);
}

function setupTimer() {
  timerWrap.style.display = state.timerEnabled ? 'grid' : 'none';
  if (!state.timerEnabled) {
    clearTimer();
    return;
  }
  resetTimer();
}

function resetTimer() {
  clearTimer();
  state.timer = TIME_LIMIT;
  timerText.textContent = `${state.timer}s`;
  timerProgress.style.width = '100%';

  state.timerInterval = setInterval(() => {
    state.timer -= 1;
    timerText.textContent = `${state.timer}s`;
    timerProgress.style.width = `${(state.timer / TIME_LIMIT) * 100}%`;

    if (state.timer <= 0) {
      clearTimer();
      const loser = state.currentPlayer;
      const winner = loser === 'X' ? 'O' : 'X';
      state.score[winner] += 1;
      updateScore();
      endGame(`Tempo esgotado! ${winner} venceu.`, null);
    }
  }, 1000);
}

function clearTimer() {
  if (state.timerInterval) {
    clearInterval(state.timerInterval);
    state.timerInterval = null;
  }
}

function applyTheme(theme) {
  document.body.classList.remove('theme-sunset', 'theme-forest');
  if (theme === 'sunset') document.body.classList.add('theme-sunset');
  if (theme === 'forest') document.body.classList.add('theme-forest');
}

function bindEvents() {
  newMatchBtn.addEventListener('click', createBoard);
  resetScoreBtn.addEventListener('click', resetScore);
  undoBtn.addEventListener('click', undoMove);
  hintBtn.addEventListener('click', showHint);

  gameModeEl.addEventListener('change', (e) => {
    state.mode = e.target.value;
    difficultyField.style.display = state.mode === 'ai' ? 'grid' : 'none';
    createBoard();
  });

  difficultyEl.addEventListener('change', (e) => {
    state.difficulty = e.target.value;
    updateStatus(`Dificuldade alterada para ${state.difficulty}.`);
  });

  boardSizeEl.addEventListener('change', (e) => {
    state.size = Number(e.target.value);
    createBoard();
  });

  timerToggleEl.addEventListener('change', (e) => {
    state.timerEnabled = e.target.checked;
    setupTimer();
  });

  themeSelectEl.addEventListener('change', (e) => {
    applyTheme(e.target.value);
  });
}

bindEvents();
createBoard();
updateScore();
