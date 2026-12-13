const path = require("path");
const fs = require("fs");
const os = require("os");
const test = require("node:test");
const assert = require("node:assert");

// Изолируем тесты во временной папке, чтобы не трогать боевую data/db.json
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "rewardhub-test-"));
process.env.REWARDHUB_DATA_DIR = tmpDir;

const store = require("../src/store");
const logic = require("../src/logic");

// Готовим тестовые данные
store.write({
  users: [
    { id: "user_alex", name: "Алексей", role: "manager", avatar: "👨‍💼" },
    { id: "user_masha", name: "Мария", role: "employee", avatar: "👩‍💻" },
    { id: "user_dmitry", name: "Дмитрий", role: "employee", avatar: "🧑‍🔧" },
    { id: "user_nastya", name: "Настя", role: "employee", avatar: "👩‍🎨" },
  ],
  awards: [],
  rewards: [
    { id: "reward_mug", title: "Кружка", price: 120 },
    { id: "reward_parking", title: "Парковка", price: 200 },
    { id: "reward_day", title: "Выходной", price: 500 },
  ],
  orders: [],
});

test("getBalance возвращает 0 для пользователя без наград", () => {
  assert.strictEqual(logic.getBalance("user_alex"), 0);
});

test("grantReward начисляет баллы пользователю", () => {
  const grant = logic.grantReward({
    fromId: "user_alex",
    userId: "user_masha",
    amount: 40,
    reason: "Помогла коллеге",
  });
  assert.ok(grant);
  assert.strictEqual(grant.amount, 40);
  assert.strictEqual(logic.getBalance("user_masha"), 40);
});

test("grantReward не даёт хвалить самого себя", () => {
  const result = logic.grantReward({
    fromId: "user_alex",
    userId: "user_alex",
    amount: 10,
    reason: "Себе",
  });
  assert.strictEqual(result, null);
});

test("grantReward возвращает null для несуществующих пользователей", () => {
  const result = logic.grantReward({
    fromId: "user_unknown",
    userId: "user_masha",
    amount: 10,
    reason: "Нет пользователя",
  });
  assert.strictEqual(result, null);
});

test("createOrder не даёт купить при недостаточном балансе", () => {
  const result = logic.createOrder("user_dmitry", "reward_day");
  assert.ok(result.error);
});

test("createOrder списывает баллы за покупку", () => {
  logic.grantReward({
    fromId: "user_alex",
    userId: "user_nastya",
    amount: 200,
    reason: "Тестовые баллы",
  });
  const result = logic.createOrder("user_nastya", "reward_parking");
  assert.ok(result.order);
  assert.strictEqual(logic.getBalance("user_nastya"), 0);
});