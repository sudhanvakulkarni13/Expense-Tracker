const Category = require("./models/Category");
const defaultCategories = require("./constants/defaultCategories");

async function ensureCategoryIndexes() {
  const indexList = await Category.collection.indexes();
  const legacyNameIndex = indexList.find((index) => index.name === "name_1" && index.unique);

  if (legacyNameIndex) {
    await Category.collection.dropIndex("name_1").catch(() => undefined);
  }

  await Category.collection
    .createIndex({ owner: 1, name: 1 }, { unique: true })
    .catch(() => undefined);
}

async function ensureDefaultCategoriesForUser(ownerId) {
  await ensureCategoryIndexes();

  const existing = await Category.find({ owner: ownerId }, "name");
  const existingNames = new Set(existing.map((item) => item.name.toLowerCase()));

  const toInsert = defaultCategories
    .filter((category) => !existingNames.has(category.name.toLowerCase()))
    .map((category) => ({ ...category, isDefault: true, owner: ownerId }));

  if (toInsert.length > 0) {
    await Category.insertMany(toInsert);
  }
}

module.exports = { ensureDefaultCategoriesForUser };
