const express = require("express");
const path = require("path");
const store = require("./store");
const logic = require("./logic");

const router = express.Router();

router.get("/api/health", (req, res) => {
  res.json({ ok: true, service: "rewardhub" });
});

router.get("/api/users", (req, res) => {
  res.json(logic.listUsers());
});

router.get("/api/users/:id", (req, res) => {
  const user = logic.getUser(req.params.id);
  if (!user) return res.status(404).json({ error: "Пользователь не найден" });
  res.json({ ...user, balance: logic.getBalance(user.id) });
});

router.post("/api/users", (req, res) => {
  const { name, role, avatar } = req.body || {};
  if (!name || !String(name).trim()) {
    return res.status(400).json({ error: "Укажите имя" });
  }
  const user = {
    id: logic.newId("user"),
    name: String(name).trim(),
    role: role || "employee",
    avatar: avatar || "🙂",
    createdAt: new Date().toISOString(),
  };
  store.update((data) => data.users.push(user));
  res.status(201).json(user);
});

router.get("/api/rewards", (req, res) => {
  res.json(store.read().rewards);
});

router.post("/api/rewards", (req, res) => {
  const { title, description, price, category } = req.body || {};
  if (!title) return res.status(400).json({ error: "Укажите название награды" });
  const reward = {
    id: logic.newId("reward"),
    title,
    description: description || "",
    price: Number(price) || 0,
    category: category || "merch",
    createdAt: new Date().toISOString(),
  };
  store.update((data) => data.rewards.push(reward));
  res.status(201).json(reward);
});

router.get("/api/awards", (req, res) => {
  res.json(store.read().awards);
});

router.post("/api/awards", (req, res) => {
  const { fromId, userId, amount, reason } = req.body || {};
  if (!fromId || !userId) {
    return res.status(400).json({ error: "Нужно указать, кто и кому выдаёт награду" });
  }
  const amountValue = Number(amount);
  if (!amountValue || amountValue <= 0) {
    return res.status(400).json({ error: "Количество баллов должно быть больше нуля" });
  }
  const grant = logic.grantReward({
    fromId,
    userId,
    amount: amountValue,
    reason,
  });
  if (!grant) return res.status(404).json({ error: "Пользователь не найден" });
  res.status(201).json(grant);
});

router.get("/api/orders", (req, res) => {
  res.json(store.read().orders);
});

router.post("/api/orders", (req, res) => {
  const { userId, rewardId } = req.body || {};
  if (!userId || !rewardId) {
    return res.status(400).json({ error: "Нужно указать сотрудника и награду" });
  }
  const result = logic.createOrder(userId, rewardId);
  if (!result) return res.status(404).json({ error: "Пользователь или награда не найдены" });
  if (result.error) return res.status(400).json({ error: result.error });
  res.status(201).json(result.order);
});

router.get("/api/leaderboard", (req, res) => {
  const users = logic.listUsers();
  users.sort((a, b) => b.balance - a.balance);
  res.json(users.slice(0, 10).map((u, i) => ({ ...u, position: i + 1 })));
});

module.exports = router;
