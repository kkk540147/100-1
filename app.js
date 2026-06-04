const INITIAL_MONEY = 100;
const TARGET_WINS = 3;
const MIN_BID = 1;

const state = {
  mode: "cpu",
  moneyA: INITIAL_MONEY,
  moneyB: INITIAL_MONEY,
  winsA: 0,
  winsB: 0,
  round: 1,
  currentBid: 1,
  pendingA: null,
  history: [],
  twoPlayerTurn: "A",
};

const el = {};
[
  "screenTitle", "screenGame", "screenResult", "ruleButton", "ruleDialog", "closeRuleButton",
  "startCpuButton", "startTwoButton", "resetStatsButton", "statGames", "statWins", "statBest",
  "playerALabel", "playerBLabel", "moneyA", "moneyB", "winsA", "winsB", "roundNumber",
  "messageCard", "turnLabel", "bidDisplay", "bidRange", "submitBidButton", "historyList",
  "backTitleButton", "playAgainButton", "resultTitleButton", "resultTitle", "resultText", "resultPrize"
].forEach(id => el[id] = document.getElementById(id));

function yen(value) {
  return `${value}万円`;
}

function loadStats() {
  const raw = localStorage.getItem("shoumousen_stats_v1");
  if (!raw) return { games: 0, cpuWins: 0, bestPrize: 0 };
  try {
    return { games: 0, cpuWins: 0, bestPrize: 0, ...JSON.parse(raw) };
  } catch {
    return { games: 0, cpuWins: 0, bestPrize: 0 };
  }
}

function saveStats(stats) {
  localStorage.setItem("shoumousen_stats_v1", JSON.stringify(stats));
}

function renderStats() {
  const stats = loadStats();
  el.statGames.textContent = stats.games;
  el.statWins.textContent = stats.cpuWins;
  el.statBest.textContent = yen(stats.bestPrize);
}

function showScreen(name) {
  [el.screenTitle, el.screenGame, el.screenResult].forEach(screen => screen.classList.remove("active"));
  el[name].classList.add("active");
  window.scrollTo({ top: 0, behavior: "instant" });
}

function resetGame(mode) {
  state.mode = mode;
  state.moneyA = INITIAL_MONEY;
  state.moneyB = INITIAL_MONEY;
  state.winsA = 0;
  state.winsB = 0;
  state.round = 1;
  state.currentBid = 1;
  state.pendingA = null;
  state.history = [];
  state.twoPlayerTurn = "A";
  el.playerALabel.textContent = mode === "cpu" ? "あなた" : "プレイヤーA";
  el.playerBLabel.textContent = mode === "cpu" ? "AI" : "プレイヤーB";
  el.messageCard.textContent = "金額を決めてください。";
  updateBidLimits();
  renderGame();
  showScreen("screenGame");
}

function updateBidLimits() {
  const activeMoney = getActiveMoney();
  const max = Math.max(MIN_BID, activeMoney);
  el.bidRange.min = MIN_BID;
  el.bidRange.max = max;
  if (state.currentBid > max) state.currentBid = max;
  if (state.currentBid < MIN_BID) state.currentBid = MIN_BID;
  el.bidRange.value = state.currentBid;
  el.bidDisplay.textContent = yen(state.currentBid);
}

function getActiveMoney() {
  if (state.mode === "cpu") return state.moneyA;
  return state.twoPlayerTurn === "A" ? state.moneyA : state.moneyB;
}

function renderGame() {
  el.moneyA.textContent = yen(state.moneyA);
  el.moneyB.textContent = yen(state.moneyB);
  el.winsA.textContent = `${state.winsA}勝`;
  el.winsB.textContent = `${state.winsB}勝`;
  el.roundNumber.textContent = state.round;
  el.bidDisplay.textContent = yen(state.currentBid);

  if (state.mode === "cpu") {
    el.turnLabel.textContent = "あなたの提示額";
    el.submitBidButton.textContent = "この金額で勝負";
  } else if (state.twoPlayerTurn === "A") {
    el.turnLabel.textContent = "プレイヤーAの提示額";
    el.submitBidButton.textContent = "Aの金額を伏せる";
  } else {
    el.turnLabel.textContent = "プレイヤーBの提示額";
    el.submitBidButton.textContent = "Bの金額で勝負";
  }

  el.historyList.innerHTML = state.history.length
    ? state.history.map(item => `<div class="history-item">${item}</div>`).join("")
    : `<div class="history-item">まだ履歴はありません。</div>`;
}

function chooseAiBid() {
  const myMoney = state.moneyB;
  const oppMoney = state.moneyA;
  const needWin = TARGET_WINS - state.winsB;
  const oppNeed = TARGET_WINS - state.winsA;

  let base;
  if (oppNeed === 1) {
    base = Math.min(myMoney, Math.max(12, Math.round(oppMoney * 0.28)));
  } else if (needWin === 1) {
    base = Math.min(myMoney, Math.max(8, Math.round(myMoney * 0.22)));
  } else {
    const recentA = state.history.slice(-2).join(" ");
    const aggressive = /あなた/.test(recentA) && /勝利/.test(recentA);
    base = aggressive ? Math.round(myMoney * 0.18) : Math.round(myMoney * (0.10 + Math.random() * 0.12));
  }

  const noise = Math.floor(Math.random() * 9) - 4;
  return clamp(base + noise, MIN_BID, myMoney);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function submitBid() {
  const bid = Number(el.bidRange.value);
  if (state.mode === "cpu") {
    resolveRound(bid, chooseAiBid());
    return;
  }

  if (state.twoPlayerTurn === "A") {
    state.pendingA = clamp(bid, MIN_BID, state.moneyA);
    state.twoPlayerTurn = "B";
    state.currentBid = Math.min(MIN_BID, state.moneyB);
    el.messageCard.textContent = "プレイヤーAの金額を伏せました。プレイヤーBに渡してください。";
    updateBidLimits();
    renderGame();
  } else {
    const bidB = clamp(bid, MIN_BID, state.moneyB);
    resolveRound(state.pendingA, bidB);
    state.pendingA = null;
    state.twoPlayerTurn = "A";
  }
}

function resolveRound(bidA, bidB) {
  let result;
  if (bidA > bidB) {
    state.winsA += 1;
    result = `${state.mode === "cpu" ? "あなた" : "A"}の勝利`;
  } else if (bidA < bidB) {
    state.winsB += 1;
    result = `${state.mode === "cpu" ? "AI" : "B"}の勝利`;
  } else {
    result = "引き分け";
  }

  state.moneyA = Math.max(0, state.moneyA - bidA);
  state.moneyB = Math.max(0, state.moneyB - bidB);
  state.history.unshift(
    `R${state.round}：A ${yen(bidA)} / B ${yen(bidB)} → ${result}`
  );

  el.messageCard.textContent = `A ${yen(bidA)}、B ${yen(bidB)}。${result}です。`;
  state.round += 1;

  if (state.winsA >= TARGET_WINS || state.winsB >= TARGET_WINS || (state.moneyA < MIN_BID && state.moneyB < MIN_BID)) {
    finishGame();
    return;
  }

  state.currentBid = MIN_BID;
  updateBidLimits();
  renderGame();
}

function finishGame() {
  const aWon = state.winsA > state.winsB;
  const winnerLabel = aWon ? (state.mode === "cpu" ? "あなた" : "プレイヤーA") : (state.mode === "cpu" ? "AI" : "プレイヤーB");
  const prize = aWon ? state.moneyA : state.moneyB;

  el.resultTitle.textContent = `${winnerLabel}の勝利`;
  el.resultText.textContent = `最終勝数 A ${state.winsA}勝 / B ${state.winsB}勝`;
  el.resultPrize.textContent = yen(prize);

  const stats = loadStats();
  stats.games += 1;
  if (state.mode === "cpu" && aWon) stats.cpuWins += 1;
  if (prize > stats.bestPrize) stats.bestPrize = prize;
  saveStats(stats);
  renderStats();
  showScreen("screenResult");
}

function setBid(value) {
  state.currentBid = clamp(Number(value), MIN_BID, getActiveMoney());
  el.bidRange.value = state.currentBid;
  el.bidDisplay.textContent = yen(state.currentBid);
}

function registerEvents() {
  el.startCpuButton.addEventListener("click", () => resetGame("cpu"));
  el.startTwoButton.addEventListener("click", () => resetGame("two"));
  el.resetStatsButton.addEventListener("click", () => {
    saveStats({ games: 0, cpuWins: 0, bestPrize: 0 });
    renderStats();
  });

  el.ruleButton.addEventListener("click", () => el.ruleDialog.showModal());
  el.closeRuleButton.addEventListener("click", () => el.ruleDialog.close());

  el.bidRange.addEventListener("input", e => setBid(e.target.value));
  document.querySelectorAll(".quick").forEach(button => {
    button.addEventListener("click", () => {
      const raw = Number(button.dataset.bid);
      const bid = raw === 100 ? getActiveMoney() : raw;
      setBid(bid);
    });
  });

  el.submitBidButton.addEventListener("click", submitBid);
  el.backTitleButton.addEventListener("click", () => {
    renderStats();
    showScreen("screenTitle");
  });
  el.playAgainButton.addEventListener("click", () => resetGame(state.mode));
  el.resultTitleButton.addEventListener("click", () => {
    renderStats();
    showScreen("screenTitle");
  });
}

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

registerEvents();
renderStats();
