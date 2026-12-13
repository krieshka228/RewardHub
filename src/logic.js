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
  const awards = data.awards.filter((g) => g.userId === userId);
  const spent = data.orders
    .filter((o) => o.userId === userId)
    .reduce((sum, o) => sum + o.price, 0);
  return awards.reduce((sum, g) => sum + g.amount, 0) - spent;
}

function listUsers() {
  return store.read().users.map((u) => ({
    ...u,
    balance: getBalance(u.id),
  }));
}

function createUser({ name, role, avatar }) {
  const user = {
    id: newId("user"),
    name: String(name).trim(),
    role: role === "manager" ? "manager" : "employee",
    avatar: avatar || "🙂",
    createdAt: new Date().toISOString(),
  };
  store.update((data) => data.users.push(user));
  return user;
}

function grantReward({ fromId, userId, amount, reason }) {
  const from = getUser(fromId);
  const user = getUser(userId);
  if (!from || !user) return null;
  if (fromId === userId) return null;

  const award = {
    id: newId("award"),
    fromId,
    userId,
    amount,
    reason: reason || "",
    createdAt: new Date().toISOString(),
  };
  store.update((data) => data.awards.push(award));
  return award;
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

function listOrders() {
  const data = store.read();
  return data.orders
    .map((order) => {
      const user = data.users.find((u) => u.id === order.userId);
      const reward = data.rewards.find((r) => r.id === order.rewardId);
      return {
        ...order,
        userName: user ? user.name : "Неизвестный сотрудник",
        rewardTitle: reward ? reward.title : "Неизвестная награда",
      };
    })
    .reverse();
}

module.exports = {
  newId,
  getUser,
  getBalance,
  listUsers,
  createUser,
  grantReward,
  createOrder,
  listOrders,
};
