const fs = require("fs");
const path = require("path");

const DATA_DIR = process.env.REWARDHUB_DATA_DIR
  ? path.resolve(process.env.REWARDHUB_DATA_DIR)
  : path.join(__dirname, "..", "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

const SEED = {
  users: [],
  awards: [],
  rewards: [],
  orders: [],
};

function ensureData() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(SEED, null, 2), "utf-8");
  }
}

function read() {
  ensureData();
  const raw = fs.readFileSync(DB_FILE, "utf-8");
  try {
    return JSON.parse(raw);
  } catch (e) {
    return { ...SEED };
  }
}

function write(data) {
  ensureData();
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
}

function update(mutator) {
  const data = read();
  mutator(data);
  write(data);
  return data;
}

module.exports = { read, write, update, DB_FILE, DATA_DIR };
