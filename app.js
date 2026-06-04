const state = {
  stages: [],
  playerLevel: 33,
  sortKey: "totalExp",
  sortDirection: "desc",
};

const numberFormatter = new Intl.NumberFormat("zh-Hant", {
  maximumFractionDigits: 2,
});

const ratioFormatter = new Intl.NumberFormat("zh-Hant", {
  minimumFractionDigits: 4,
  maximumFractionDigits: 4,
});

const levelInput = document.querySelector("#playerLevel");
const summaryText = document.querySelector("#summaryText");
const stageRows = document.querySelector("#stageRows");
const sortButtons = Array.from(document.querySelectorAll("[data-sort]"));

function expRate(heroLevel, stageLevel) {
  const sameOrOver = heroLevel >= stageLevel;
  const firstScale = sameOrOver ? 2 : 5;
  const secondScale = sameOrOver ? 5 : 6;
  const minRate = sameOrOver ? 0.5 : 0.4;
  const k = Math.log(heroLevel + 1) / 10 + 1;
  const safeGap = Math.floor(k * firstScale);
  const softGap = Math.floor(k * secondScale);
  const gap = Math.abs(heroLevel - stageLevel);
  const over1 = Math.max(gap - safeGap, 0);
  const over2 = Math.max(gap - safeGap - softGap, 0);

  let rate;
  if (over1 === 0) {
    rate = 1;
  } else if (over2 === 0) {
    rate = 1 - (1 - minRate) * (over1 / softGap) ** 2;
  } else {
    const decayBase = Math.max(heroLevel / 3, 3);
    rate = minRate * (0.01 / minRate) ** (over2 / decayBase);
  }

  return Math.max(rate, 0.01);
}

function rowModel(stage) {
  const rate = expRate(state.playerLevel, stage.stageLevel);
  const totalExp = stage.totalExp * rate;
  const expPerHp = stage.totalHp > 0 ? totalExp / stage.totalHp : 0;

  return {
    ...stage,
    waves: stage.waveAmount * stage.waveMonsterAmount,
    rate,
    totalExp,
    expPerHp,
  };
}

function compareRows(a, b) {
  const key = state.sortKey;
  const direction = state.sortDirection === "asc" ? 1 : -1;
  const aValue = a[key];
  const bValue = b[key];

  if (typeof aValue === "string") {
    return aValue.localeCompare(String(bValue), "zh-Hant") * direction;
  }

  if (aValue !== bValue) {
    return (aValue - bValue) * direction;
  }

  return a.stageKey - b.stageKey;
}

function setSort(key) {
  if (state.sortKey === key) {
    state.sortDirection = state.sortDirection === "asc" ? "desc" : "asc";
  } else {
    state.sortKey = key;
    state.sortDirection = key === "stage" ? "asc" : "desc";
  }
  render();
}

function renderSortIndicators() {
  sortButtons.forEach((button) => {
    const indicator = button.querySelector("span");
    const active = button.dataset.sort === state.sortKey;
    button.setAttribute("aria-sort", active ? state.sortDirection : "none");
    indicator.textContent = active ? (state.sortDirection === "asc" ? "↑" : "↓") : "";
  });
}

function renderSummary(rows) {
  if (!rows.length) {
    summaryText.textContent = "無關卡資料";
    return;
  }

  const best = rows[0];
  summaryText.textContent = `Lv.${state.playerLevel}，${rows.length} 關卡，最高：${best.stage} / ${numberFormatter.format(best.totalExp)} EXP`;
}

function renderTable(rows) {
  if (!rows.length) {
    stageRows.innerHTML = `<tr class="empty-row"><td colspan="6">無關卡資料</td></tr>`;
    return;
  }

  stageRows.innerHTML = rows
    .map(
      (row) => `
        <tr>
          <td class="stage-name">${row.stage}</td>
          <td class="numeric level">${row.stageLevel}</td>
          <td class="numeric">${row.waveAmount} × ${row.waveMonsterAmount}</td>
          <td class="numeric">${numberFormatter.format(row.totalHp)}</td>
          <td class="numeric exp">${numberFormatter.format(row.totalExp)}</td>
          <td class="numeric">${ratioFormatter.format(row.expPerHp)}</td>
        </tr>
      `,
    )
    .join("");
}

function render() {
  const rows = state.stages.map(rowModel).sort(compareRows);
  renderSortIndicators();
  renderSummary(rows);
  renderTable(rows);
}

function setPlayerLevel(value) {
  const parsed = Number.parseInt(value, 10);
  state.playerLevel = Number.isFinite(parsed) ? Math.max(1, Math.min(parsed, 200)) : 1;
  levelInput.value = state.playerLevel;
  render();
}

async function loadStages() {
  const response = await fetch("./data/stages.json");
  if (!response.ok) {
    throw new Error(`HTTP ${response.status}`);
  }
  const data = await response.json();
  state.stages = Array.isArray(data.stages) ? data.stages : [];
  render();
}

sortButtons.forEach((button) => {
  button.addEventListener("click", () => setSort(button.dataset.sort));
});

levelInput.addEventListener("change", () => setPlayerLevel(levelInput.value));
levelInput.addEventListener("input", () => {
  const parsed = Number.parseInt(levelInput.value, 10);
  if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 200) {
    state.playerLevel = parsed;
    render();
  }
});

loadStages().catch((error) => {
  summaryText.textContent = `資料讀取失敗：${error.message}`;
  stageRows.innerHTML = `<tr class="empty-row"><td colspan="6">資料讀取失敗</td></tr>`;
});
