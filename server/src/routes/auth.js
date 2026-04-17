const crypto = require("crypto");
const express = require("express");

const User = require("../models/User");
const { ensureDefaultCategoriesForUser } = require("../seed");
const { authenticate } = require("../middleware/auth");
const { hashPassword, verifyPassword } = require("../utils/password");

const router = express.Router();
let userIndexMigrationPromise;

function issueSession() {
	const sessionDays = Number(process.env.SESSION_TTL_DAYS || 7);
	const ttlDays = Number.isNaN(sessionDays) || sessionDays <= 0 ? 7 : sessionDays;
	const token = crypto.randomBytes(32).toString("hex");
	const sessionExpiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000);
	return { token, sessionExpiresAt };
}

function ensureUserIndexes() {
	if (!userIndexMigrationPromise) {
		userIndexMigrationPromise = (async () => {
			const indexList = await User.collection.indexes();
			const legacyIndexes = ["googleId_1", "email_1"];

			for (const indexName of legacyIndexes) {
				if (indexList.some((index) => index.name === indexName)) {
					await User.collection.dropIndex(indexName).catch(() => undefined);
				}
			}

			await User.collection.createIndex({ userId: 1 }, { unique: true }).catch(() => undefined);
			await User.collection.createIndex({ sessionToken: 1 }).catch(() => undefined);
		})();
	}

	return userIndexMigrationPromise;
}

function toPublicUser(user) {
	return {
		id: user._id,
		userId: user.userId,
		name: user.name
	};
}

router.post("/signup", async (req, res) => {
	const userId = String(req.body.userId || "").trim().toLowerCase();
	const name = String(req.body.name || "").trim();
	const password = String(req.body.password || "");

	if (!userId) {
		return res.status(400).json({ message: "User ID is required." });
	}

	if (!name) {
		return res.status(400).json({ message: "Name is required." });
	}

	if (password.length < 6) {
		return res.status(400).json({ message: "Password must be at least 6 characters." });
	}

	try {
		await ensureUserIndexes();

		const existing = await User.findOne({ userId }).select("_id");
		if (existing) {
			return res.status(409).json({ message: "User ID already exists." });
		}

		const { token, sessionExpiresAt } = issueSession();
		const user = await User.create({
			userId,
			name,
			passwordHash: hashPassword(password),
			sessionToken: token,
			sessionExpiresAt
		});

		await ensureDefaultCategoriesForUser(user._id);

		return res.status(201).json({ token, user: toPublicUser(user) });
	} catch (error) {
		console.error("Signup error:", error.message);
		return res.status(500).json({ message: "Failed to create account." });
	}
});

router.post("/login", async (req, res) => {
	const userId = String(req.body.userId || "").trim().toLowerCase();
	const password = String(req.body.password || "");

	if (!userId || !password) {
		return res.status(400).json({ message: "User ID and password are required." });
	}

	try {
		await ensureUserIndexes();

		const user = await User.findOne({ userId });
		if (!user || !verifyPassword(password, user.passwordHash)) {
			return res.status(401).json({ message: "Invalid credentials." });
		}

		const { token, sessionExpiresAt } = issueSession();
		user.sessionToken = token;
		user.sessionExpiresAt = sessionExpiresAt;
		await user.save();

		return res.json({ token, user: toPublicUser(user) });
	} catch (error) {
		console.error("Login error:", error.message);
		return res.status(500).json({ message: "Failed to log in." });
	}
});

router.get("/me", authenticate, async (req, res) => {
	return res.json({ user: toPublicUser(req.user) });
});

router.post("/change-password", authenticate, async (req, res) => {
	const currentPassword = String(req.body.currentPassword || "");
	const newPassword = String(req.body.newPassword || "");

	if (!currentPassword || !newPassword) {
		return res.status(400).json({ message: "Current and new password are required." });
	}

	if (newPassword.length < 6) {
		return res.status(400).json({ message: "Password must be at least 6 characters." });
	}

	try {
		const user = await User.findById(req.user._id).select("passwordHash");
		if (!user || !verifyPassword(currentPassword, user.passwordHash)) {
			return res.status(401).json({ message: "Current password is incorrect." });
		}

		user.passwordHash = hashPassword(newPassword);
		await user.save();

		return res.json({ message: "Password updated." });
	} catch (error) {
		console.error("Change password error:", error.message);
		return res.status(500).json({ message: "Failed to change password." });
	}
});

router.post("/logout", authenticate, async (req, res) => {
	try {
		await User.updateOne(
			{ _id: req.user._id },
			{ $unset: { sessionToken: 1, sessionExpiresAt: 1 } }
		);
		return res.json({ message: "Logged out." });
	} catch (error) {
		return res.status(500).json({ message: "Failed to log out." });
	}
});

module.exports = router;
