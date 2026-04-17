const express = require("express");
const cors = require("cors");

const authRouter = require("./routes/auth");
const expensesRouter = require("./routes/expenses");
const categoriesRouter = require("./routes/categories");
const { authenticate } = require("./middleware/auth");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/expenses", authenticate, expensesRouter);
app.use("/api/categories", authenticate, categoriesRouter);

module.exports = app;
