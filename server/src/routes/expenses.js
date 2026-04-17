const express = require("express");
const Category = require("../models/Category");
const Expense = require("../models/Expense");
const { getMonthRange } = require("../utils/date");

const router = express.Router();

router.get("/summary", async (req, res) => {
  try {
    const { start, end, monthKey } = getMonthRange(req.query.month);

    const breakdown = await Expense.aggregate([
      {
        $match: {
          owner: req.user._id,
          date: { $gte: start, $lt: end }
        }
      },
      {
        $lookup: {
          from: "categories",
          localField: "category",
          foreignField: "_id",
          as: "category"
        }
      },
      { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: { $ifNull: ["$category.name", "Uncategorized"] },
          total: { $sum: "$amount" }
        }
      },
      { $project: { _id: 0, category: "$_id", total: 1 } },
      { $sort: { total: -1, category: 1 } }
    ]);

    const total = breakdown.reduce((sum, item) => sum + item.total, 0);

    res.json({ month: monthKey, total, breakdown });
  } catch (error) {
    res.status(400).json({ message: error.message || "Failed to load summary." });
  }
});

router.get("/lifetime", async (req, res) => {
  try {
    const result = await Expense.aggregate([
      { $match: { owner: req.user._id } },
      {
        $group: {
          _id: null,
          total: { $sum: "$amount" },
          firstDate: { $min: "$date" },
          count: { $sum: 1 }
        }
      }
    ]);

    const summary = result[0] || { total: 0, firstDate: null, count: 0 };
    res.json({
      total: summary.total || 0,
      firstDate: summary.firstDate || null,
      count: summary.count || 0
    });
  } catch (error) {
    res.status(500).json({ message: "Failed to load lifetime summary." });
  }
});

router.get("/", async (req, res) => {
  try {
    const { start, end, monthKey } = getMonthRange(req.query.month);
    const expenses = await Expense.find({
      owner: req.user._id,
      date: { $gte: start, $lt: end }
    })
      .populate("category", "name color")
      .sort({ date: -1 });

    res.json({ month: monthKey, expenses });
  } catch (error) {
    res.status(400).json({ message: error.message || "Failed to load expenses." });
  }
});

router.post("/", async (req, res) => {
  const { amount, categoryId, date, note } = req.body;

  const amountValue = Number(amount);
  if (Number.isNaN(amountValue) || amountValue <= 0) {
    return res.status(400).json({ message: "Amount must be greater than 0." });
  }

  if (!date) {
    return res.status(400).json({ message: "Date is required." });
  }

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) {
    return res.status(400).json({ message: "Invalid date." });
  }

  try {
    let resolvedCategoryId;

    if (categoryId) {
      const category = await Category.findOne({
        _id: categoryId,
        owner: req.user._id
      }).select("_id");

      if (!category) {
        return res.status(400).json({ message: "Invalid category." });
      }

      resolvedCategoryId = category._id;
    }

    const expense = await Expense.create({
      owner: req.user._id,
      amount: amountValue,
      category: resolvedCategoryId,
      date: parsedDate,
      note: note ? note.trim() : undefined
    });

    const populated = await expense.populate("category", "name color");

    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: "Failed to create expense." });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const deleted = await Expense.findOneAndDelete({
      _id: req.params.id,
      owner: req.user._id
    });
    if (!deleted) {
      return res.status(404).json({ message: "Expense not found." });
    }

    res.json({ message: "Expense deleted." });
  } catch (error) {
    res.status(400).json({ message: "Failed to delete expense." });
  }
});

module.exports = router;
