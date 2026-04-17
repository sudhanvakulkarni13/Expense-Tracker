const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
	{
		userId: { type: String, required: true, unique: true, trim: true, lowercase: true },
		name: { type: String, required: true, trim: true },
		passwordHash: { type: String, required: true },
		sessionToken: { type: String, index: true },
		sessionExpiresAt: { type: Date }
	},
	{ timestamps: true }
);

module.exports = mongoose.model("User", userSchema);
