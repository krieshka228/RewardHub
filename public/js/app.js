const state = {
  users: [],
  awards: [],
  rewards: [],
  orders: [],
  currentUserId: null,
};

const $ = (sel) => document.querySelector(sel);
const $$ = (sel) => Array.from(document.querySelectorAll(sel));

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[ch]);
}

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
  renderTeam();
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
      .map((u) => `<option value="${esc(u.id)}">${esc(u.avatar)} ${esc(u.name)}</option>`)
      .join("");
    if (me) select.value = me.id;
  }

  if (balance) balance.textContent = me ? `${me.balance} 🪙` : "0 🪙";
}

function renderStats() {
  const me = currentUser();
  const sorted = [...state.users].sort((a, b) => b.balance - a.balance);
  const rank = sorted.findIndex((u) => u.id === me?.id) + 1;
  const awards = state.awards.filter((a) => a.userId === me?.id).length;

  const balanceEl = $("#statBalance");
  const rankEl = $("#statRank");
  const grantsEl = $("#statGrants");

  if (balanceEl) balanceEl.textContent = me ? `${me.balance} 🪙` : "0 🪙";
  if (rankEl) rankEl.textContent = rank > 0 ? `#${rank}` : "—";
  if (grantsEl) grantsEl.textContent = awards;
}

function renderGiveForm() {
  const fromSelect = $("#giveFrom");
  const toSelect = $("#giveTo");
  const amountInput = $("#giveAmount");
  const me = currentUser();

  const options = state.users
    .map((u) => `<option value="${esc(u.id)}">${esc(u.avatar)} ${esc(u.name)} · ${u.balance} 🪙</option>`)
    .join("");

  if (fromSelect) {
    const previous = fromSelect.value || me?.id;
    fromSelect.innerHTML = options;
    fromSelect.value = previous || me?.id || "";
  }
  if (toSelect) {
    const other = state.users.find((u) => u.id !== fromSelect?.value);
    toSelect.innerHTML = options;
    if (toSelect.value && state.users.some((u) => u.id === toSelect.value)) {
      // keep selected recipient
    } else if (other) {
      toSelect.value = other.id;
    }
  }

  if (fromSelect && me) {
    const fromUser = state.users.find((u) => u.id === fromSelect.value);
    if (amountInput) amountInput.max = fromUser ? fromUser.balance || 500 : 500;
  }
}

function renderTeam() {
  const list = $("#teamList");
  if (!list) return;

  list.innerHTML = state.users
    .map((u) => `
      <article class="card user-card">
        <div class="user-avatar">${esc(u.avatar)}</div>
        <div class="user-info">
          <strong>${esc(u.name)}</strong>
          <span class="muted">${u.role === "manager" ? "Руководитель" : "Сотрудник"} · ${u.balance} 🪙</span>
        </div>
      </article>
    `)
    .join("");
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
        <div class="reward-thumb">${esc(r.emoji || emojis[r.category] || "🎁")}</div>
        <div class="reward-body">
          <h4>${esc(r.title)}</h4>
          <p>${esc(r.description)}</p>
          <div class="reward-footer">
            <span class="price">${r.price} 🪙</span>
            <button class="btn ${canAfford ? "primary" : "ghost"} buy-btn"
                    data-reward-id="${esc(r.id)}"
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
        showToast("Заказ оформлен", false, "orderResult");
      } catch (e) {
        showToast(e.message, true, "orderResult");
      }
    });
  });
}

function renderLeaderboard() {
  const list = $("#leaderboardList");
  if (!list) return;

  const sorted = [...state.users].sort((a, b) => b.balance - a.balance);

  list.innerHTML = sorted
    .map((u, i) => `
      <div class="leader-row ${i === 0 ? "top" : ""}">
        <div class="leader-name">${i + 1}. ${esc(u.avatar)} ${esc(u.name)}</div>
        <div class="leader-balance">${u.balance} 🪙</div>
      </div>
    `)
    .join("");
}

function renderHistory() {
  const list = $("#historyList");
  if (!list) return;

  const awardItems = state.awards.map((a) => {
    const from = state.users.find((u) => u.id === a.fromId);
    const to = state.users.find((u) => u.id === a.userId);
    return {
      type: "award",
      date: a.createdAt,
      html: `
        <div class="history-row">
          <div class="history-main">
            <span class="badge award">Похвала</span>
            <strong>${esc(from?.name || "Кто-то")}</strong> →
            <strong>${esc(to?.name || "Кто-то")}</strong>
            <span class="amount">+${a.amount} 🪙</span>
          </div>
          <div class="history-meta">
            ${a.reason ? `<span class="reason">«${esc(a.reason)}»</span>` : ""}
            <span class="date">${fmtDate(a.createdAt)}</span>
          </div>
        </div>
      `,
    };
  });

  const orderItems = state.orders.map((o) => ({
    type: "order",
    date: o.createdAt,
    html: `
      <div class="history-row">
        <div class="history-main">
          <span class="badge order">Заказ</span>
          <strong>${esc(o.userName || "Кто-то")}</strong>
          купил <strong>${esc(o.rewardTitle || "награду")}</strong>
          <span class="amount spent">−${o.price} 🪙</span>
        </div>
        <div class="history-meta">
          <span class="date">${fmtDate(o.createdAt)}</span>
        </div>
      </div>
    `,
  }));

  const all = [...awardItems, ...orderItems]
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  if (!all.length) {
    list.innerHTML = `<p class="muted">Пока никто не хвалил и ничего не покупал.</p>`;
    return;
  }

  list.innerHTML = all.map((item) => item.html).join("");
}

function showToast(text, isError = false, elementId = "giveResult") {
  const el = document.getElementById(elementId);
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

  const giveSubmit = $("#giveSubmit");
  if (giveSubmit) {
    giveSubmit.addEventListener("click", async () => {
      const payload = {
        fromId: $("#giveFrom").value,
        userId: $("#giveTo").value,
        amount: Number($("#giveAmount").value),
        reason: $("#giveReason").value.trim(),
      };

      if (payload.fromId === payload.userId) {
        showToast("Нельзя хвалить самого себя", true);
        return;
      }

      try {
        await api("/api/awards", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        await loadAll();
        showToast("Похвала отправлена");
      } catch (e) {
        showToast(e.message, true);
      }
    });
  }

  const addUserSubmit = $("#addUserSubmit");
  if (addUserSubmit) {
    addUserSubmit.addEventListener("click", async () => {
      const payload = {
        name: $("#newUserName").value.trim(),
        role: $("#newUserRole").value,
        avatar: $("#newUserAvatar").value.trim() || "🙂",
      };

      try {
        await api("/api/users", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        $("#newUserName").value = "";
        $("#newUserAvatar").value = "";
        await loadAll();
        showToast("Сотрудник добавлен", false, "addUserResult");
      } catch (e) {
        showToast(e.message, true, "addUserResult");
      }
    });
  }
}

window.addEventListener("DOMContentLoaded", () => {
  setupEvents();
  loadAll().catch((e) => console.error(e));
});
