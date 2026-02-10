const GRID_SIZE = 4;
const START_TILES = 2;
const HIGH_SCORE_KEY = "2048-high-scores";
const MAX_HIGH_SCORES = 5;

const boardEl = document.getElementById("board");
const gridEl = document.getElementById("grid");
const tilesEl = document.getElementById("tiles");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const overlayEl = document.getElementById("overlay");
const overlayTitleEl = document.getElementById("overlayTitle");
const overlayTextEl = document.getElementById("overlayText");
const highScoresEl = document.getElementById("highScores");
const newGameBtn = document.getElementById("newGame");
const tryAgainBtn = document.getElementById("tryAgain");

let grid = [];
let score = 0;
let best = 0;
let isGameOver = false;
let wonOnce = false;

const directionMap = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
};

function initGrid() {
  grid = Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => 0)
  );
}

function buildGridCells() {
  gridEl.innerHTML = "";
  for (let i = 0; i < GRID_SIZE * GRID_SIZE; i += 1) {
    const cell = document.createElement("div");
    cell.className = "grid-cell";
    gridEl.appendChild(cell);
  }
}

function getEmptyCells() {
  const empties = [];
  for (let r = 0; r < GRID_SIZE; r += 1) {
    for (let c = 0; c < GRID_SIZE; c += 1) {
      if (grid[r][c] === 0) {
        empties.push([r, c]);
      }
    }
  }
  return empties;
}

function addRandomTile() {
  const empties = getEmptyCells();
  if (empties.length === 0) return;
  const [row, col] = empties[Math.floor(Math.random() * empties.length)];
  grid[row][col] = Math.random() < 0.9 ? 2 : 4;
}

function slideRow(row) {
  const filtered = row.filter((value) => value !== 0);
  const merged = [];
  let gained = 0;

  for (let i = 0; i < filtered.length; i += 1) {
    if (filtered[i] === filtered[i + 1]) {
      const nextValue = filtered[i] * 2;
      merged.push(nextValue);
      gained += nextValue;
      i += 1;
    } else {
      merged.push(filtered[i]);
    }
  }

  while (merged.length < GRID_SIZE) {
    merged.push(0);
  }

  return { row: merged, gained };
}

function moveLeft() {
  let moved = false;
  let gainedTotal = 0;

  const nextGrid = grid.map((row) => {
    const { row: slid, gained } = slideRow(row);
    gainedTotal += gained;
    if (!moved && row.some((value, index) => value !== slid[index])) {
      moved = true;
    }
    return slid;
  });

  return { nextGrid, moved, gained: gainedTotal };
}

function moveRight() {
  let moved = false;
  let gainedTotal = 0;

  const nextGrid = grid.map((row) => {
    const reversed = [...row].reverse();
    const { row: slid, gained } = slideRow(reversed);
    const restored = slid.reverse();
    gainedTotal += gained;
    if (!moved && row.some((value, index) => value !== restored[index])) {
      moved = true;
    }
    return restored;
  });

  return { nextGrid, moved, gained: gainedTotal };
}

function moveUp() {
  let moved = false;
  let gainedTotal = 0;
  const nextGrid = Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => 0)
  );

  for (let c = 0; c < GRID_SIZE; c += 1) {
    const column = grid.map((row) => row[c]);
    const { row: slid, gained } = slideRow(column);
    gainedTotal += gained;
    for (let r = 0; r < GRID_SIZE; r += 1) {
      nextGrid[r][c] = slid[r];
      if (!moved && grid[r][c] !== slid[r]) {
        moved = true;
      }
    }
  }

  return { nextGrid, moved, gained: gainedTotal };
}

function moveDown() {
  let moved = false;
  let gainedTotal = 0;
  const nextGrid = Array.from({ length: GRID_SIZE }, () =>
    Array.from({ length: GRID_SIZE }, () => 0)
  );

  for (let c = 0; c < GRID_SIZE; c += 1) {
    const column = grid.map((row) => row[c]).reverse();
    const { row: slid, gained } = slideRow(column);
    const restored = slid.reverse();
    gainedTotal += gained;
    for (let r = 0; r < GRID_SIZE; r += 1) {
      nextGrid[r][c] = restored[r];
      if (!moved && grid[r][c] !== restored[r]) {
        moved = true;
      }
    }
  }

  return { nextGrid, moved, gained: gainedTotal };
}

function hasMovesAvailable() {
  if (getEmptyCells().length > 0) return true;

  for (let r = 0; r < GRID_SIZE; r += 1) {
    for (let c = 0; c < GRID_SIZE; c += 1) {
      const current = grid[r][c];
      if (r < GRID_SIZE - 1 && current === grid[r + 1][c]) return true;
      if (c < GRID_SIZE - 1 && current === grid[r][c + 1]) return true;
    }
  }

  return false;
}

function checkWin() {
  return grid.some((row) => row.some((value) => value >= 2048));
}

function updateScore(nextScore) {
  score = nextScore;
  scoreEl.textContent = score.toString();
  if (score > best) {
    best = score;
    bestEl.textContent = best.toString();
  }
}

function renderTiles() {
  tilesEl.innerHTML = "";
  grid.forEach((row, r) => {
    row.forEach((value, c) => {
      if (value === 0) return;
      const tile = document.createElement("div");
      tile.className = `tile tile-${value}`;
      tile.style.gridRowStart = (r + 1).toString();
      tile.style.gridColumnStart = (c + 1).toString();
      tile.textContent = value.toString();
      tilesEl.appendChild(tile);
    });
  });
}

function renderHighScores() {
  const scores = getHighScores();
  highScoresEl.innerHTML = "";
  if (scores.length === 0) {
    const item = document.createElement("li");
    item.textContent = "No runs yet. Play to set the pace.";
    highScoresEl.appendChild(item);
    return;
  }

  scores.forEach((entry) => {
    const item = document.createElement("li");
    const scoreSpan = document.createElement("span");
    const dateSpan = document.createElement("span");
    scoreSpan.textContent = entry.score.toString();
    dateSpan.textContent = entry.date;
    item.appendChild(scoreSpan);
    item.appendChild(dateSpan);
    highScoresEl.appendChild(item);
  });
}

function getHighScores() {
  const stored = localStorage.getItem(HIGH_SCORE_KEY);
  if (!stored) return [];
  try {
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function saveHighScore(currentScore) {
  const scores = getHighScores();
  const entry = {
    score: currentScore,
    date: new Date().toLocaleDateString(),
  };
  scores.push(entry);
  scores.sort((a, b) => b.score - a.score);
  const trimmed = scores.slice(0, MAX_HIGH_SCORES);
  localStorage.setItem(HIGH_SCORE_KEY, JSON.stringify(trimmed));
  renderHighScores();
}

function showOverlay(title, text) {
  overlayTitleEl.textContent = title;
  overlayTextEl.textContent = text;
  overlayEl.hidden = false;
}

function hideOverlay() {
  overlayEl.hidden = true;
}

function applyMove(direction) {
  if (isGameOver) return;

  let result = null;
  if (direction === "left") result = moveLeft();
  if (direction === "right") result = moveRight();
  if (direction === "up") result = moveUp();
  if (direction === "down") result = moveDown();
  if (!result || !result.moved) return;

  grid = result.nextGrid;
  updateScore(score + result.gained);
  addRandomTile();
  renderTiles();

  if (!wonOnce && checkWin()) {
    wonOnce = true;
    showOverlay("You Win!", "Keep going to push your score higher.");
  }

  if (!hasMovesAvailable()) {
    isGameOver = true;
    saveHighScore(score);
    showOverlay("Game Over", "Try again and beat your high score.");
  }
}

function handleKeyPress(event) {
  const direction = directionMap[event.key];
  if (!direction) return;
  event.preventDefault();
  hideOverlay();
  applyMove(direction);
}

function addTouchControls() {
  let startX = 0;
  let startY = 0;

  boardEl.addEventListener("touchstart", (event) => {
    if (event.touches.length !== 1) return;
    const touch = event.touches[0];
    startX = touch.clientX;
    startY = touch.clientY;
  });

  boardEl.addEventListener("touchend", (event) => {
    const touch = event.changedTouches[0];
    const deltaX = touch.clientX - startX;
    const deltaY = touch.clientY - startY;
    const threshold = 30;

    if (Math.abs(deltaX) < threshold && Math.abs(deltaY) < threshold) return;

    hideOverlay();
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      applyMove(deltaX > 0 ? "right" : "left");
    } else {
      applyMove(deltaY > 0 ? "down" : "up");
    }
  });
}

function startGame() {
  initGrid();
  score = 0;
  isGameOver = false;
  wonOnce = false;
  hideOverlay();
  updateScore(score);

  const scores = getHighScores();
  best = scores.length ? scores[0].score : 0;
  bestEl.textContent = best.toString();

  for (let i = 0; i < START_TILES; i += 1) {
    addRandomTile();
  }

  renderTiles();
  renderHighScores();
}

function init() {
  buildGridCells();
  startGame();
  document.addEventListener("keydown", handleKeyPress);
  newGameBtn.addEventListener("click", startGame);
  tryAgainBtn.addEventListener("click", startGame);
  addTouchControls();
}

init();
