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
  const user = logic.createUser({ name, role, avatar });
  res.status(201).json(user);
});

router.get("/api/rewards", (req, res) => {
  res.json(store.read().rewards);
});

router.post("/api/rewards", (req, res) => {
  const { title, description, price, category, emoji } = req.body || {};
  if (!title || !String(title).trim()) {
    return res.status(400).json({ error: "Укажите название награды" });
  }
  const priceValue = Number(price);
  if (!priceValue || priceValue <= 0) {
    return res.status(400).json({ error: "Цена должна быть больше нуля" });
  }
  const reward = {
    id: logic.newId("reward"),
    title: String(title).trim(),
    description: description || "",
    price: priceValue,
    category: category || "merch",
    emoji: emoji || "",
    createdAt: new Date().toISOString(),
  };
  store.update((data) => data.rewards.push(reward));
  res.status(201).json(reward);
});

router.get("/api/awards", (req, res) => {
  res.json(store.read().awards.slice().reverse());
});

router.post("/api/awards", (req, res) => {
  const { fromId, userId, amount, reason } = req.body || {};
  if (!fromId || !userId) {
    return res.status(400).json({ error: "Укажите, кто и кому выдаёт баллы" });
  }
  if (fromId === userId) {
    return res.status(400).json({ error: "Нельзя хвалить самого себя" });
  }
  const amountValue = Number(amount);
  if (!amountValue || amountValue <= 0) {
    return res.status(400).json({ error: "Количество баллов должно быть больше нуля" });
  }
  if (amountValue > 500) {
    return res.status(400).json({ error: "За раз можно выдать максимум 500 баллов" });
  }
  const award = logic.grantReward({
    fromId,
    userId,
    amount: amountValue,
    reason,
  });
  if (!award) return res.status(404).json({ error: "Пользователь не найден" });
  res.status(201).json(award);
});

router.get("/api/orders", (req, res) => {
  res.json(logic.listOrders());
});

router.post("/api/orders", (req, res) => {
  const { userId, rewardId } = req.body || {};
  if (!userId || !rewardId) {
    return res.status(400).json({ error: "Укажите сотрудника и награду" });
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
