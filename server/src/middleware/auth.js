const User = require("../models/User");

async function authenticate(req, res, next) {
	const header = req.headers.authorization || "";
	if (!header.startsWith("Bearer ")) {
		return res.status(401).json({ message: "Missing auth token." });
	}

	const token = header.slice(7).trim();
	if (!token) {
		return res.status(401).json({ message: "Missing auth token." });
	}

	try {
		const user = await User.findOne({
			sessionToken: token,
			sessionExpiresAt: { $gt: new Date() }
		}).select("userId name");

		if (!user) {
			return res.status(401).json({ message: "Invalid or expired session." });
		}

		req.user = user;
		req.authToken = token;
		return next();
	} catch (error) {
		return res.status(500).json({ message: "Failed to authenticate request." });
	}
}

module.exports = { authenticate };
