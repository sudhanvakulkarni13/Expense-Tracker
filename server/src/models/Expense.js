const mongoose = require("mongoose");

const expenseSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    amount: { type: Number, required: true, min: 0 },
    category: { type: mongoose.Schema.Types.ObjectId, ref: "Category" },
    date: { type: Date, required: true },
    note: { type: String, trim: true }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Expense", expenseSchema);
