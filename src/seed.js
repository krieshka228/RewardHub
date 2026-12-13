const store = require("./store");

function seed() {
  const data = store.read();
  if (data.users.length === 0) {
    data.users = [
      { id: "user_alex", name: "Алексей", role: "manager", avatar: "👨‍💼" },
      { id: "user_masha", name: "Мария", role: "employee", avatar: "👩‍💻" },
      { id: "user_dmitry", name: "Дмитрий", role: "employee", avatar: "🧑‍🔧" },
      { id: "user_nastya", name: "Настя", role: "employee", avatar: "👩‍🎨" },
    ];
  }

  if (data.rewards.length === 0) {
    data.rewards = [
      { id: "reward_hoodie", title: "Худи RewardHub", description: "Корпоративное худи", price: 300, category: "merch" },
      { id: "reward_mug", title: "Кружка", description: "Керамическая кружка с логотипом", price: 120, category: "merch" },
      { id: "reward_day", title: "Дополнительный выходной", description: "Один день отпуска без счёта", price: 500, category: "rest" },
      { id: "reward_parking", title: "Место на парковке", description: "Приоритетное место на месяц", price: 200, category: "perk" },
    ];
  }

  store.write(data);
  console.log("Демо-данные созданы");
}

module.exports = { seed };
