const state = {
  users: [],
  awards: [],
  rewards: [],
  orders: [],
  currentUserId: null,
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function fmtDate(iso) {
  return new Date(iso).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || "Ошибка запроса");
  }
  return res.json();
}

async function loadAll() {
  const [users, awards, rewards, orders] = await Promise.all([
    api("/api/users"),
    api("/api/awards"),
    api("/api/rewards"),
    api("/api/orders"),
  ]);

  state.users = users;
  state.awards = awards;
  state.rewards = rewards;
  state.orders = orders;

  if (!state.currentUserId || !users.some((u) => u.id === state.currentUserId)) {
    state.currentUserId = users.length ? users[0].id : null;
  }

  renderAll();
}

function currentUser() {
  return state.users.find((u) => u.id === state.currentUserId) || null;
}

function renderAll() {
  renderHeader();
  renderStats();
  renderGiveForm();
  renderRewards();
  renderLeaderboard();
  renderHistory();
}

function renderHeader() {
  const select = $("#currentUserSelect");
  const balance = $("#currentUserBalance");
  const me = currentUser();

  if (select) {
    select.innerHTML = state.users
      .map((u) => `<option value="${u.id}">${u.avatar} ${u.name}</option>`)
      .join("");
    if (me) select.value = me.id;
  }

  if (balance) balance.textContent = me ? `${me.balance} 🪙` : "0 🪙";
}

function renderStats() {
  const me = currentUser();
  const statBalance = $("#statBalance");
  const statRank = $("#statRank");
  const statGrants = $("#statGrants");

  const sorted = [...state.users].sort((a, b) => b.balance - a.balance);
  const rank = sorted.findIndex((u) => u.id === me?.id) + 1;
  const grants = state.awards.filter((a) => a.userId === me?.id).length;

  if (statBalance) statBalance.textContent = me ? `${me.balance} 🪙` : "0 🪙";
  if (statRank) statRank.textContent = rank > 0 ? `#${rank}` : "—";
  if (statGrants) statGrants.textContent = grants;
}

function renderGiveForm() {
  const fromSelect = $("#giveFrom");
  const toSelect = $("#giveTo");
  const amountInput = $("#giveAmount");
  const reasonInput = $("#giveReason");

  const options = state.users
    .map((u) => `<option value="${u.id}">${u.avatar} ${u.name} · ${u.balance} 🪙</option>`)
    .join("");

  if (fromSelect) fromSelect.innerHTML = options;
  if (toSelect) toSelect.innerHTML = options;

  const me = currentUser();
  if (fromSelect && me) fromSelect.value = me.id;
  if (toSelect && me) toSelect.selectedIndex = Math.min(1, state.users.length - 1);

  if (amountInput) {
    const from = state.users.find((u) => u.id === fromSelect?.value);
    amountInput.max = from ? from.balance : 0;
  }
  if (reasonInput && !reasonInput.value) {
    reasonInput.placeholder = "Например: помог с задачами к дедлайну";
  }
}

function renderRewards() {
  const grid = $("#rewardsGrid");
  if (!grid) return;

  const me = currentUser();
  const emojis = { merch: "🎽", rest: "🌴", perk: "🅿️" };

  grid.innerHTML = state.rewards
    .map((r) => {
      const canAfford = me && me.balance >= r.price;
      return `
      <article class="card reward-card">
        <div class="reward-thumb">${r.emoji || emojis[r.category] || "🎁"}</div>
        <div class="reward-body">
          <h4>${r.title}</h4>
          <p>${r.description || ""}</p>
          <div class="reward-footer">
            <span class="price">${r.price} 🪙</span>
            <button class="btn ${canAfford ? "primary" : "ghost"} buy-btn"
                    data-reward-id="${r.id}"
                    ${canAfford ? "" : "disabled"}>
              ${canAfford ? "Заказать" : "Мало баллов"}
            </button>
          </div>
        </div>
      </article>
    `;
    })
    .join("");

  $$(".buy-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      try {
        await api("/api/orders", {
          method: "POST",
          body: JSON.stringify({
            rewardId: btn.dataset.rewardId,
            userId: state.currentUserId,
          }),
        });
        await loadAll();
        showToast("Заказ оформлен");
      } catch (e) {
        showToast(e.message, true);
      }
    });
  });
}

function renderLeaderboard() {
  const list = $("#leaderboardList");
  if (!list) return;

  const sorted = [...state.users].sort((a, b) => b.balance - a.balance);

  list.innerHTML = sorted
    .map(
      (u, i) => `
      <div class="leader-row ${i === 0 ? "top" : ""}">
        <div class="leader-name">${i + 1}. ${u.avatar} ${u.name}</div>
        <div class="leader-balance">${u.balance} 🪙</div>
      </div>
    `
    )
    .join("");
}

function renderHistory() {
  const list = $("#historyList");
  if (!list) return;

  if (!state.awards.length) {
    list.innerHTML = `<p class="muted">Наград пока никто не выдавал.</p>`;
    return;
  }

  list.innerHTML = state.awards
    .slice()
    .reverse()
    .map((g) => {
      const from = state.users.find((u) => u.id === g.fromId);
      const to = state.users.find((u) => u.id === g.userId);
      return `
        <div class="history-row">
          <div class="history-main">
            <strong>${from?.name || "Кто-то"}</strong> → <strong>${to?.name || "Кто-то"}</strong>
            <span class="amount">+${g.amount} 🪙</span>
          </div>
          <div class="history-meta">
            ${g.reason ? `<span class="reason">«${g.reason}»</span>` : ""}
            <span class="date">${fmtDate(g.createdAt)}</span>
          </div>
        </div>
      `;
    })
    .join("");
}

function showToast(text, isError = false) {
  const el = $("#giveResult");
  if (!el) return;
  el.textContent = text;
  el.className = isError ? "result error" : "result ok";
  setTimeout(() => {
    el.textContent = "";
  }, 3000);
}

function switchTab(name) {
  $$(".tab").forEach((tab) => {
    tab.classList.toggle("hidden", tab.id !== `tab-${name}`);
  });
  $$(".nav-link").forEach((link) => {
    link.classList.toggle("active", link.dataset.tab === name);
  });
}

function setupEvents() {
  $$(".nav-link").forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault();
      switchTab(link.dataset.tab);
    });
  });

  const userSelect = $("#currentUserSelect");
  if (userSelect) {
    userSelect.addEventListener("change", () => {
      state.currentUserId = userSelect.value;
      renderAll();
    });
  }

  const fromSelect = $("#giveFrom");
  if (fromSelect) {
    fromSelect.addEventListener("change", () => {
      const from = state.users.find((u) => u.id === fromSelect.value);
      const amount = $("#giveAmount");
      if (amount && from) amount.max = from.balance;
    });
  }

  const giveSubmit = $("#giveSubmit");
  if (giveSubmit) {
    giveSubmit.addEventListener("click", async () => {
      const payload = {
        fromId: $("#giveFrom").value,
        userId: $("#giveTo").value,
        amount: Number($("#giveAmount").value),
        reason: $("#giveReason").value.trim(),
      };

      try {
        await api("/api/awards", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        await loadAll();
        showToast("Баллы начислены");
      } catch (e) {
        showToast(e.message, true);
      }
    });
  }
}

window.addEventListener("DOMContentLoaded", () => {
  setupEvents();
  loadAll().catch((e) => console.error(e));
});
