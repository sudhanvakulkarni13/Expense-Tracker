function getMonthRange(month) {
  let year;
  let monthIndex;

  if (month) {
    const match = /^([0-9]{4})-([0-9]{2})$/.exec(month);
    if (!match) {
      throw new Error("Invalid month format. Use YYYY-MM.");
    }
    year = Number(match[1]);
    monthIndex = Number(match[2]) - 1;
    if (monthIndex < 0 || monthIndex > 11) {
      throw new Error("Invalid month value. Use 01-12.");
    }
  } else {
    const now = new Date();
    year = now.getFullYear();
    monthIndex = now.getMonth();
  }

  const start = new Date(year, monthIndex, 1);
  const end = new Date(year, monthIndex + 1, 1);
  const monthKey = `${year}-${String(monthIndex + 1).padStart(2, "0")}`;

  return { start, end, monthKey };
}

module.exports = { getMonthRange };
