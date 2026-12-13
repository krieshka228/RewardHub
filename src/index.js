const path = require("path");
const express = require("express");
const router = require("./routes");
const { seed } = require("./seed");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static(path.join(__dirname, "..", "public")));

app.use("/", router);

seed();

app.listen(PORT, () => {
  console.log(`RewardHub запущен: http://localhost:${PORT}`);
});
