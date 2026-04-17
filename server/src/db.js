const mongoose = require("mongoose");

async function connectDB(uri) {
  if (!uri) {
    throw new Error("MONGO_URI is not set.");
  }

  return mongoose.connect(uri, { autoIndex: true });
}

module.exports = connectDB;
