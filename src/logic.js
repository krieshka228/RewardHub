const store = require("./store");

let counter = 0;
function newId(prefix) {
  counter += 1;
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}`;
}

function getUser(id) {
  return store.read().users.find((u) => u.id === id);
}

function getBalance(userId) {
  const user = getUser(userId);
  if (!user) return 0;
  const data = store.read();
  const grants = data.awards.filter((g) => g.userId === userId);
  const spent = data.orders
    .filter((o) => o.userId === userId)
    .reduce((sum, o) => sum + o.price, 0);
  return grants.reduce((sum, g) => sum + g.amount, 0) - spent;
}

function listUsers() {
  const data = store.read();
  return data.users.map((u) => ({
    ...u,
    balance: getBalance(u.id),
  }));
}

function grantReward({ fromId, userId, amount, reason }) {
  const from = getUser(fromId);
  const user = getUser(userId);
  if (!from || !user) return null;
  const grant = {
    id: newId("grant"),
    fromId,
    userId,
    amount,
    reason: reason || "",
    createdAt: new Date().toISOString(),
  };
  store.update((data) => data.awards.push(grant));
  return grant;
}

function createOrder(userId, rewardId) {
  const user = getUser(userId);
  const reward = store.read().rewards.find((r) => r.id === rewardId);
  if (!user || !reward) return null;
  const balance = getBalance(userId);
  if (balance < reward.price) return { error: "Недостаточно баллов" };
  const order = {
    id: newId("order"),
    userId,
    rewardId,
    price: reward.price,
    createdAt: new Date().toISOString(),
  };
  store.update((data) => data.orders.push(order));
  return { order };
}

module.exports = { newId, getUser, getBalance, listUsers, grantReward, createOrder };
