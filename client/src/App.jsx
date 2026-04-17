import {
  Bus,
  CalendarDays,
  Car,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Film,
  Gift,
  GraduationCap,
  HeartPulse,
  HelpCircle,
  Home,
  Plane,
  Shield,
  ShoppingBag,
  ShoppingCart,
  Utensils,
  Zap
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import { DayPicker } from "react-day-picker";
const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";

function getMonthKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function formatCurrency(value) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0
  }).format(value || 0);
}

function formatDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return value;
  }
  return date.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
}

function parseMonthKey(value) {
  if (!value) {
    return null;
  }
  const [yearText, monthText] = value.split("-");
  const year = Number(yearText);
  const monthIndex = Number(monthText) - 1;
  if (!year || Number.isNaN(year) || monthIndex < 0 || monthIndex > 11) {
    return null;
  }
  return { year, monthIndex };
}

function formatInputDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseInputDate(value) {
  if (!value) {
    return undefined;
  }
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

function App({ token, user, onLogout }) {
  const location = useLocation();
  const isProfile = location.pathname.startsWith("/app/profile");
  const [month, setMonth] = useState(() => getMonthKey());
  const [categories, setCategories] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [summary, setSummary] = useState({ total: 0, breakdown: [] });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [profileNotice, setProfileNotice] = useState("");
  const [profileSection, setProfileSection] = useState("all");
  const [pendingDeleteId, setPendingDeleteId] = useState("");
  const [form, setForm] = useState({
    amount: "",
    categoryId: "",
    date: new Date().toISOString().slice(0, 10),
    note: ""
  });
  const [passwordForm, setPasswordForm] = useState({
    current: "",
    next: "",
    confirm: ""
  });
  const [lifetimeSummary, setLifetimeSummary] = useState({
    total: 0,
    firstDate: null,
    count: 0
  });
  const [lifetimeLoading, setLifetimeLoading] = useState(false);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [isDateOpen, setIsDateOpen] = useState(false);
  const [isMonthOpen, setIsMonthOpen] = useState(false);
  const [monthViewYear, setMonthViewYear] = useState(() => new Date().getFullYear());
  const categoryMenuRef = useRef(null);
  const datePickerRef = useRef(null);
  const monthPickerRef = useRef(null);
  const monthPopoverRef = useRef(null);
  const [monthPopoverStyle, setMonthPopoverStyle] = useState({
    top: 0,
    left: 0,
    width: 280
  });
  const inputClass =
    "mt-2 w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm text-slate-100 shadow-sm placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-400/70 focus:border-emerald-400/70 transition";
  const selectButtonClass =
    "mt-2 flex w-full items-center justify-between rounded-xl border-2 border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-slate-100 shadow-[inset_0_0_0_1px_rgba(15,23,42,0.6)] focus:outline-none focus:ring-2 focus:ring-emerald-400/70 focus:border-emerald-400/70 transition";
  const dateButtonClass =
    "flex w-full items-center justify-between rounded-xl border-2 border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-slate-100 shadow-[inset_0_0_0_1px_rgba(15,23,42,0.6)] focus:outline-none focus:ring-2 focus:ring-emerald-400/70 focus:border-emerald-400/70 transition";
  const monthButtonClass =
    "flex w-full items-center justify-between rounded-xl border-2 border-slate-700 bg-slate-950/80 px-4 py-2.5 text-sm text-slate-100 shadow-[inset_0_0_0_1px_rgba(15,23,42,0.6)] focus:outline-none focus:ring-2 focus:ring-emerald-400/70 focus:border-emerald-400/70 transition";
  const labelClass = "text-[11px] uppercase tracking-[0.3em] text-slate-400";
  const categoryIcons = {
    food: Utensils,
    groceries: ShoppingCart,
    entertainment: Film,
    subscriptions: CreditCard,
    transport: Bus,
    fuel: Car,
    utilities: Zap,
    rent: Home,
    health: HeartPulse,
    insurance: Shield,
    shopping: ShoppingBag,
    gifts: Gift,
    education: GraduationCap,
    travel: Plane,
    other: HelpCircle
  };

  const apiFetch = useCallback(async (path, options = {}) => {
    const headers = {
      ...(options.headers || {}),
      Authorization: `Bearer ${token}`
    };

    const response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers
    });

    if (response.status === 401) {
      onLogout?.();
      throw new Error("Session expired. Please log in again.");
    }

    return response;
  }, [onLogout, token]);

  function getCategoryIcon(name) {
    if (!name) {
      return HelpCircle;
    }
    const key = name.trim().toLowerCase();
    return categoryIcons[key] || HelpCircle;
  }

  useEffect(() => {
    function handleClickOutside(event) {
      if (categoryMenuRef.current && !categoryMenuRef.current.contains(event.target)) {
        setIsCategoryOpen(false);
      }
      if (datePickerRef.current && !datePickerRef.current.contains(event.target)) {
        setIsDateOpen(false);
      }
      if (
        monthPickerRef.current &&
        !monthPickerRef.current.contains(event.target) &&
        monthPopoverRef.current &&
        !monthPopoverRef.current.contains(event.target)
      ) {
        setIsMonthOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (!isMonthOpen || !monthPickerRef.current) {
      return;
    }

    const rect = monthPickerRef.current.getBoundingClientRect();
    const width = 280;
    const gutter = 16;
    const maxLeft = window.innerWidth - width - gutter;
    const left = Math.min(Math.max(rect.left, gutter), Math.max(gutter, maxLeft));
    const top = rect.bottom + 12;
    setMonthPopoverStyle({ top, left, width });
  }, [isMonthOpen]);

  const monthLabel = useMemo(() => {
    const [year, monthIndex] = month.split("-");
    const date = new Date(Number(year), Number(monthIndex) - 1, 1);
    return date.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  }, [month]);

  useEffect(() => {
    const parsed = parseMonthKey(month);
    if (parsed) {
      setMonthViewYear(parsed.year);
    }
  }, [month]);

  const selectedCategory = useMemo(
    () => categories.find((category) => category._id === form.categoryId) || null,
    [categories, form.categoryId]
  );
  const selectedDate = useMemo(() => parseInputDate(form.date), [form.date]);
  const dateLabel = selectedDate
    ? selectedDate.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      })
    : "Pick a date";
  const monthNames = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec"
  ];
  const parsedMonth = parseMonthKey(month);

  useEffect(() => {
    let active = true;
    async function loadCategories() {
      try {
        const response = await apiFetch("/api/categories");
        if (!response.ok) {
          throw new Error("Failed to load categories.");
        }

        const data = await response.json();
        if (active) {
          setCategories(Array.isArray(data) ? data : []);
        }
      } catch {
        if (active) {
          setError("Failed to load categories.");
        }
      }
    }

    loadCategories();
    return () => {
      active = false;
    };
  }, [apiFetch]);

  const fetchExpensesAndSummary = useCallback(async (targetMonth) => {
    setLoading(true);
    setError("");

    try {
      const [expenseRes, summaryRes] = await Promise.all([
        apiFetch(`/api/expenses?month=${targetMonth}`),
        apiFetch(`/api/expenses/summary?month=${targetMonth}`)
      ]);

      if (!expenseRes.ok || !summaryRes.ok) {
        throw new Error("Failed to load expenses.");
      }

      const expenseData = await expenseRes.json();
      const summaryData = await summaryRes.json();

      setExpenses(expenseData.expenses || []);
      setSummary({
        total: summaryData.total || 0,
        breakdown: summaryData.breakdown || []
      });
    } catch {
      setError("Failed to load expenses.");
    } finally {
      setLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    fetchExpensesAndSummary(month);
  }, [fetchExpensesAndSummary, month]);

  async function handleAddExpense(event) {
    event.preventDefault();
    setError("");

    const amountValue = Number(form.amount);
    if (Number.isNaN(amountValue) || amountValue <= 0) {
      setError("Enter a valid amount.");
      return;
    }

    if (!form.date) {
      setError("Select a date.");
      return;
    }

    try {
      const response = await apiFetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: amountValue,
          categoryId: form.categoryId || undefined,
          date: form.date,
          note: form.note
        })
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.message || "Failed to add expense.");
      }

      const targetMonth = getMonthKey(new Date(form.date));
      setForm((prev) => ({ ...prev, amount: "", note: "" }));
      if (targetMonth === month) {
        await fetchExpensesAndSummary(targetMonth);
      } else {
        setMonth(targetMonth);
      }
    } catch (err) {
      setError(err.message);
    }
  }

  const loadLifetimeSummary = useCallback(async () => {
    setLifetimeLoading(true);
    setProfileNotice("");

    try {
      const response = await apiFetch("/api/expenses/lifetime");
      if (!response.ok) {
        throw new Error("Failed to load lifetime expenses.");
      }

      const data = await response.json();
      setLifetimeSummary({
        total: data.total || 0,
        firstDate: data.firstDate || null,
        count: data.count || 0
      });
    } catch (err) {
      setProfileNotice(err.message);
    } finally {
      setLifetimeLoading(false);
    }
  }, [apiFetch]);

  useEffect(() => {
    if (isProfile) {
      loadLifetimeSummary();
    }
  }, [isProfile, loadLifetimeSummary]);

  function handleDeleteExpense(expenseId) {
    setPendingDeleteId(expenseId);
  }

  async function confirmDeleteExpense() {
    if (!pendingDeleteId) {
      return;
    }

    setError("");

    try {
      const response = await apiFetch(`/api/expenses/${pendingDeleteId}`, {
        method: "DELETE"
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.message || "Failed to delete expense.");
      }

      setPendingDeleteId("");
      await fetchExpensesAndSummary(month);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault();
    setProfileNotice("");

    if (!passwordForm.current || !passwordForm.next || !passwordForm.confirm) {
      setProfileNotice("Fill in all password fields.");
      return;
    }

    if (passwordForm.next.length < 6) {
      setProfileNotice("New password must be at least 6 characters.");
      return;
    }

    if (passwordForm.next !== passwordForm.confirm) {
      setProfileNotice("New password and confirmation do not match.");
      return;
    }

    try {
      const response = await apiFetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: passwordForm.current,
          newPassword: passwordForm.next
        })
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.message || "Failed to change password.");
      }

      setProfileNotice("Password updated.");
      setPasswordForm({ current: "", next: "", confirm: "" });
    } catch (err) {
      setProfileNotice(err.message);
    }
  }

  async function handleLogout() {
    try {
      await apiFetch("/api/auth/logout", { method: "POST" });
    } catch {
      // Ignore logout errors; fall through to client cleanup.
    } finally {
      onLogout?.();
    }
  }

  const averageSpend = expenses.length ? Math.round(summary.total / expenses.length) : 0;

  return (
    <div className="relative min-h-screen overflow-hidden bg-[#050a12] text-slate-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_10%_14%,rgba(16,185,129,0.22),transparent_34%),radial-gradient(circle_at_88%_16%,rgba(56,189,248,0.2),transparent_34%),radial-gradient(circle_at_50%_92%,rgba(244,114,182,0.16),transparent_42%)]" />
      <div className="pointer-events-none absolute inset-0 opacity-30 [background:linear-gradient(120deg,rgba(148,163,184,0.08)_1px,transparent_1px),linear-gradient(210deg,rgba(148,163,184,0.06)_1px,transparent_1px)] [background-size:28px_28px]" />

      <main className="relative mx-auto max-w-6xl px-5 py-8 sm:px-6 lg:px-8 lg:py-10">
        <header className="rounded-3xl border border-slate-700/70 bg-slate-950/60 p-6 shadow-[0_24px_70px_rgba(2,6,23,0.55)] backdrop-blur-xl">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2 text-xs uppercase tracking-[0.2em] text-slate-300">
                <span className="rounded-full border border-emerald-300/40 bg-emerald-400/10 px-3 py-1 text-emerald-100">
                  Expense Tracker
                </span>
                <span className="rounded-full border border-cyan-300/30 bg-cyan-900/35 px-3 py-1 text-cyan-100">
                  {user ? user.name : "Your account"}
                </span>
              </div>
              <h1 className="mt-4 font-display text-4xl leading-tight text-white sm:text-5xl">
                {isProfile ? "Profile and account controls" : "Monthly spending command center"}
              </h1>
              <p className="mt-3 max-w-xl text-sm text-slate-300 sm:text-base">
                {isProfile
                  ? "Review your lifetime expenditure, secure your account, and manage session access from one place."
                  : "Capture expenses instantly, monitor category balance, and keep every rupee visible through the month."}
              </p>
              <div className="mt-5 flex items-center gap-3 text-[11px] uppercase tracking-[0.22em] text-slate-400">
                <Link
                  to="/app"
                  className={
                    isProfile
                      ? "rounded-full border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-slate-400 hover:text-slate-100"
                      : "rounded-full border border-emerald-300/40 bg-emerald-400/10 px-3 py-1.5 text-emerald-200"
                  }
                >
                  Dashboard
                </Link>
                <Link
                  to="/app/profile"
                  className={
                    isProfile
                      ? "rounded-full border border-emerald-300/40 bg-emerald-400/10 px-3 py-1.5 text-emerald-200"
                      : "rounded-full border border-slate-700 bg-slate-900/70 px-3 py-1.5 text-slate-400 hover:text-slate-100"
                  }
                >
                  Profile
                </Link>
              </div>
            </div>

            <div className="w-full max-w-sm rounded-3xl border border-slate-700/80 bg-slate-900/70 p-5 shadow-2xl">
              <label className={labelClass} htmlFor="month">
                Month
              </label>
              <div className="relative mt-2" ref={monthPickerRef}>
                <button
                  id="month"
                  type="button"
                  className={monthButtonClass}
                  aria-haspopup="dialog"
                  aria-expanded={isMonthOpen}
                  onClick={() => setIsMonthOpen((prev) => !prev)}
                >
                  <span className="inline-flex items-center gap-2">
                    <CalendarDays className="h-4 w-4 text-slate-400" />
                    {monthLabel}
                  </span>
                  <span className="text-slate-400">▾</span>
                </button>
                {isMonthOpen
                  ? createPortal(
                      <div
                        ref={monthPopoverRef}
                        className="fixed z-[70] rounded-2xl border border-slate-700 bg-slate-950/95 p-3 shadow-2xl"
                        style={{
                          top: monthPopoverStyle.top,
                          left: monthPopoverStyle.left,
                          width: monthPopoverStyle.width
                        }}
                      >
                        <div className="flex items-center justify-between px-2">
                          <button
                            type="button"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
                            onClick={() => setMonthViewYear((prev) => prev - 1)}
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </button>
                          <span className="text-sm font-semibold text-slate-100">{monthViewYear}</span>
                          <button
                            type="button"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800"
                            onClick={() => setMonthViewYear((prev) => prev + 1)}
                          >
                            <ChevronRight className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="mt-3 grid grid-cols-3 gap-2">
                          {monthNames.map((label, index) => {
                            const isSelected =
                              parsedMonth &&
                              parsedMonth.year === monthViewYear &&
                              parsedMonth.monthIndex === index;

                            return (
                              <button
                                key={label}
                                type="button"
                                className={`rounded-xl px-3 py-2 text-sm transition ${
                                  isSelected
                                    ? "bg-emerald-500 text-slate-950"
                                    : "bg-slate-900/80 text-slate-200 hover:bg-slate-800"
                                }`}
                                onClick={() => {
                                  const nextMonth = `${monthViewYear}-${String(index + 1).padStart(2, "0")}`;
                                  setMonth(nextMonth);
                                  setIsMonthOpen(false);
                                }}
                              >
                                {label}
                              </button>
                            );
                          })}
                        </div>
                      </div>,
                      document.body
                    )
                  : null}
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-700/80 bg-slate-950/70 px-4 py-3">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-slate-400">Total spent</p>
                  <p className="mt-1 font-display text-2xl text-emerald-200">{formatCurrency(summary.total)}</p>
                </div>
                <div className="rounded-2xl border border-slate-700/80 bg-slate-950/70 px-4 py-3">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-slate-400">Entries</p>
                  <p className="mt-1 font-display text-2xl text-cyan-200">{expenses.length}</p>
                </div>
              </div>
            </div>
          </div>
        </header>

        {!isProfile ? (
          <section className="mt-8 grid gap-6 xl:grid-cols-[1.05fr_1.45fr_1fr]">
            <div className="rounded-3xl border border-slate-700/80 bg-slate-900/70 p-6 shadow-xl backdrop-blur-xl">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl text-slate-100">Add expense</h2>
                <span className="rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] uppercase tracking-[0.24em] text-emerald-200">
                  INR
                </span>
              </div>
              <form className="mt-6 grid gap-4" onSubmit={handleAddExpense}>
                <div>
                  <label className={labelClass} htmlFor="amount">
                    Amount
                  </label>
                  <input
                    id="amount"
                    name="amount"
                    type="number"
                    min="0"
                    step="1"
                    className={inputClass}
                    value={form.amount}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, amount: event.target.value }))
                    }
                    placeholder="e.g. 1200"
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="date">
                    Date
                  </label>
                  <div className="relative mt-2" ref={datePickerRef}>
                    <button
                      id="date"
                      type="button"
                      className={dateButtonClass}
                      aria-haspopup="dialog"
                      aria-expanded={isDateOpen}
                      onClick={() => setIsDateOpen((prev) => !prev)}
                    >
                      <span className="inline-flex items-center gap-2">
                        <CalendarDays className="h-4 w-4 text-slate-400" />
                        {dateLabel}
                      </span>
                      <span className="text-slate-400">▾</span>
                    </button>
                    {isDateOpen ? (
                      <div className="absolute bottom-full z-50 mb-3 w-[320px] rounded-2xl border border-slate-700 bg-slate-950/95 p-3 shadow-2xl">
                        <DayPicker
                          mode="single"
                          selected={selectedDate}
                          onSelect={(date) => {
                            if (date) {
                              setForm((prev) => ({
                                ...prev,
                                date: formatInputDate(date)
                              }));
                              setIsDateOpen(false);
                            }
                          }}
                          showOutsideDays
                          className="text-slate-100"
                          classNames={{
                            months: "space-y-4",
                            month: "space-y-3",
                            month_caption: "flex items-center justify-between px-2",
                            caption_label: "text-sm font-semibold text-slate-100",
                            nav: "flex items-center gap-2",
                            button_previous:
                              "h-8 w-8 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800",
                            button_next:
                              "h-8 w-8 rounded-lg border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800",
                            month_grid: "w-full border-collapse",
                            weekdays: "grid grid-cols-7",
                            weekday:
                              "py-1 text-center text-[11px] uppercase tracking-[0.2em] text-slate-500",
                            weeks: "grid gap-1",
                            week: "grid grid-cols-7",
                            day: "group flex justify-center",
                            day_button:
                              "h-9 w-9 rounded-lg text-sm text-slate-200 hover:bg-emerald-500/20 hover:text-emerald-100 group-[data-outside]:text-slate-600 group-[data-today]:ring-1 group-[data-today]:ring-emerald-400/70 aria-selected:bg-emerald-500 aria-selected:text-slate-950 aria-selected:hover:bg-emerald-400"
                          }}
                        />
                      </div>
                    ) : null}
                  </div>
                </div>

                <div>
                  <label className={labelClass} htmlFor="category">
                    Category
                  </label>
                  <div className="relative" ref={categoryMenuRef}>
                    <button
                      id="category"
                      type="button"
                      className={selectButtonClass}
                      aria-haspopup="listbox"
                      aria-expanded={isCategoryOpen}
                      onClick={() => setIsCategoryOpen((prev) => !prev)}
                    >
                      <span className="inline-flex items-center gap-2">
                        {(() => {
                          const CategoryIcon = getCategoryIcon(selectedCategory?.name);
                          return <CategoryIcon className="h-4 w-4 text-slate-300" />;
                        })()}
                        <span>{selectedCategory?.name || "Uncategorized"}</span>
                      </span>
                      <span className="text-slate-400">▾</span>
                    </button>
                    {isCategoryOpen ? (
                      <div className="absolute bottom-full z-20 mb-2 w-full rounded-2xl border border-slate-700 bg-slate-950/95 p-2 shadow-2xl">
                        <button
                          type="button"
                          className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-slate-200 hover:bg-slate-800/70"
                          onClick={() => {
                            setForm((prev) => ({ ...prev, categoryId: "" }));
                            setIsCategoryOpen(false);
                          }}
                        >
                          <HelpCircle className="h-4 w-4 text-slate-300" />
                          Uncategorized
                        </button>
                        <div className="my-2 h-px bg-slate-800" />
                        <div className="category-scroll max-h-56 overflow-y-auto pr-1">
                          {categories.map((category) => {
                            const CategoryIcon = getCategoryIcon(category.name);
                            return (
                              <button
                                key={category._id}
                                type="button"
                                className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm text-slate-200 hover:bg-slate-800/70"
                                onClick={() => {
                                  setForm((prev) => ({
                                    ...prev,
                                    categoryId: category._id
                                  }));
                                  setIsCategoryOpen(false);
                                }}
                              >
                                <CategoryIcon className="h-4 w-4 text-slate-300" />
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ background: category.color || "#C4B5A5" }}
                                />
                                {category.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>

                <div>
                  <label className={labelClass} htmlFor="note">
                    Note
                  </label>
                  <input
                    id="note"
                    name="note"
                    type="text"
                    placeholder="Optional note"
                    className={inputClass}
                    value={form.note}
                    onChange={(event) =>
                      setForm((prev) => ({ ...prev, note: event.target.value }))
                    }
                  />
                </div>

                <button
                  className="mt-2 rounded-full bg-gradient-to-r from-emerald-300 to-teal-300 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-400/25 transition hover:-translate-y-0.5 hover:shadow-emerald-300/45"
                  type="submit"
                >
                  Add expense
                </button>
              </form>
            </div>

            <div className="rounded-3xl border border-slate-700/80 bg-slate-900/70 p-6 shadow-xl backdrop-blur-xl">
              <div className="flex items-center justify-between gap-3">
                <h2 className="font-display text-2xl text-slate-100">Expenses</h2>
                <span className="rounded-full border border-slate-700 bg-slate-950/70 px-3 py-1 text-[11px] uppercase tracking-[0.24em] text-slate-300">
                  {expenses.length} entries
                </span>
              </div>
              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <div className="rounded-2xl border border-slate-700/70 bg-slate-950/60 px-4 py-3">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-slate-400">Average spend</p>
                  <p className="mt-1 font-display text-xl text-cyan-200">{formatCurrency(averageSpend)}</p>
                </div>
                <div className="rounded-2xl border border-slate-700/70 bg-slate-950/60 px-4 py-3">
                  <p className="text-[10px] uppercase tracking-[0.2em] text-slate-400">Month total</p>
                  <p className="mt-1 font-display text-xl text-emerald-200">{formatCurrency(summary.total)}</p>
                </div>
              </div>

              {loading ? (
                <p className="mt-6 rounded-2xl border border-slate-700/70 bg-slate-950/60 px-4 py-3 text-sm text-slate-300">
                  Loading expenses...
                </p>
              ) : expenses.length === 0 ? (
                <p className="mt-6 rounded-2xl border border-slate-700/70 bg-slate-950/60 px-4 py-3 text-sm text-slate-300">
                  No expenses for this month yet.
                </p>
              ) : (
                <ul className="mt-6 grid gap-3">
                  {expenses.map((expense) => {
                    const CategoryIcon = getCategoryIcon(expense.category?.name);
                    return (
                      <li
                        key={expense._id}
                        className="rounded-2xl border border-slate-700/70 bg-slate-950/65 px-4 py-3"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="text-sm font-semibold text-slate-100">{expense.note || "No note"}</p>
                            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                              <span>{formatDate(expense.date)}</span>
                              <span className="inline-flex items-center gap-2">
                                <CategoryIcon className="h-4 w-4 text-slate-300" />
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ background: expense.category?.color || "#C4B5A5" }}
                                />
                                {expense.category?.name || "Uncategorized"}
                              </span>
                            </div>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <span className="font-display text-lg text-slate-100">{formatCurrency(expense.amount)}</span>
                            <button
                              className="rounded-full border border-rose-400/40 px-3 py-1 text-[11px] uppercase tracking-[0.2em] text-rose-200 transition hover:bg-rose-500/15"
                              type="button"
                              onClick={() => handleDeleteExpense(expense._id)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="rounded-3xl border border-slate-700/80 bg-slate-900/70 p-6 shadow-xl backdrop-blur-xl">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-2xl text-slate-100">By category</h2>
                <span className="text-[11px] uppercase tracking-[0.25em] text-slate-400">{monthLabel}</span>
              </div>
              {summary.breakdown.length === 0 ? (
                <p className="mt-6 rounded-2xl border border-slate-700/70 bg-slate-950/60 px-4 py-3 text-sm text-slate-300">
                  Spend data appears once you add expenses.
                </p>
              ) : (
                <div className="mt-6 grid gap-3">
                  {summary.breakdown.map((item) => {
                    const percent = summary.total ? Math.round((item.total / summary.total) * 100) : 0;
                    const CategoryIcon = getCategoryIcon(item.category);

                    return (
                      <div key={item.category} className="rounded-2xl border border-slate-700/70 bg-slate-950/65 p-3">
                        <div className="flex items-center justify-between gap-3">
                          <p className="text-sm font-semibold text-slate-100">
                            <span className="inline-flex items-center gap-2">
                              <CategoryIcon className="h-4 w-4 text-slate-300" />
                              {item.category}
                            </span>
                          </p>
                          <span className="font-display text-base text-slate-100">{formatCurrency(item.total)}</span>
                        </div>
                        <div className="mt-2 h-2 rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-emerald-300 via-teal-300 to-cyan-300"
                            style={{ width: `${Math.max(percent, 8)}%` }}
                          />
                        </div>
                        <p className="mt-2 text-[11px] uppercase tracking-[0.2em] text-slate-400">{percent}% of total</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        ) : (
          <section className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="rounded-3xl border border-slate-700/80 bg-slate-900/70 p-6 shadow-xl backdrop-blur-xl">
              <h2 className="font-display text-2xl text-slate-100">Profile</h2>
              <p className="mt-2 text-sm text-slate-400">Manage account controls and lifetime expenditure visibility.</p>

              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                <button
                  type="button"
                  className={`rounded-2xl border px-4 py-3 text-xs font-semibold uppercase tracking-[0.25em] transition ${
                    profileSection === "all"
                      ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-200"
                      : "border-slate-700 bg-slate-900/70 text-slate-300 hover:text-slate-100"
                  }`}
                  onClick={() => {
                    setProfileSection("all");
                    loadLifetimeSummary();
                  }}
                >
                  See all expenses
                </button>
                <button
                  type="button"
                  className={`rounded-2xl border px-4 py-3 text-xs font-semibold uppercase tracking-[0.25em] transition ${
                    profileSection === "password"
                      ? "border-emerald-400/40 bg-emerald-500/20 text-emerald-200"
                      : "border-slate-700 bg-slate-900/70 text-slate-300 hover:text-slate-100"
                  }`}
                  onClick={() => setProfileSection("password")}
                >
                  Change password
                </button>
                <button
                  type="button"
                  className="rounded-2xl border border-rose-400/40 bg-rose-500/15 px-4 py-3 text-xs font-semibold uppercase tracking-[0.25em] text-rose-200 transition hover:-translate-y-0.5"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </div>

              {profileSection === "all" ? (
                <div className="mt-6 rounded-2xl border border-slate-700/70 bg-slate-950/60 p-5">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Lifetime expenses</p>
                  {lifetimeLoading ? (
                    <p className="mt-3 text-sm text-slate-300">Loading...</p>
                  ) : (
                    <>
                      <p className="mt-2 font-display text-4xl text-emerald-200">{formatCurrency(lifetimeSummary.total)}</p>
                      <p className="mt-1 text-sm text-slate-400">
                        {lifetimeSummary.count > 0 && lifetimeSummary.firstDate
                          ? `Since ${new Date(lifetimeSummary.firstDate).toLocaleDateString("en-IN", {
                              month: "long",
                              year: "numeric"
                            })}`
                          : "No expenses yet."}
                      </p>
                    </>
                  )}
                </div>
              ) : null}

              {profileSection === "password" ? (
                <div className="mt-6 rounded-2xl border border-slate-700/70 bg-slate-950/60 p-5">
                  <h3 className="font-display text-xl text-slate-100">Change password</h3>
                  <form className="mt-4 grid gap-4" onSubmit={handlePasswordSubmit}>
                    <div>
                      <label className={labelClass} htmlFor="current-password">
                        Current password
                      </label>
                      <input
                        id="current-password"
                        type="password"
                        className={inputClass}
                        value={passwordForm.current}
                        onChange={(event) =>
                          setPasswordForm((prev) => ({
                            ...prev,
                            current: event.target.value
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className={labelClass} htmlFor="new-password">
                        New password
                      </label>
                      <input
                        id="new-password"
                        type="password"
                        className={inputClass}
                        value={passwordForm.next}
                        onChange={(event) =>
                          setPasswordForm((prev) => ({
                            ...prev,
                            next: event.target.value
                          }))
                        }
                      />
                    </div>
                    <div>
                      <label className={labelClass} htmlFor="confirm-password">
                        Confirm password
                      </label>
                      <input
                        id="confirm-password"
                        type="password"
                        className={inputClass}
                        value={passwordForm.confirm}
                        onChange={(event) =>
                          setPasswordForm((prev) => ({
                            ...prev,
                            confirm: event.target.value
                          }))
                        }
                      />
                    </div>
                    <button
                      className="rounded-full bg-gradient-to-r from-emerald-300 to-teal-300 px-4 py-2 text-xs font-semibold uppercase tracking-[0.25em] text-slate-950 transition hover:-translate-y-0.5"
                      type="submit"
                    >
                      Update password
                    </button>
                  </form>
                </div>
              ) : null}
            </div>

            <div className="grid gap-6">
              <div className="rounded-3xl border border-slate-700/80 bg-slate-900/70 p-6 shadow-xl backdrop-blur-xl">
                <h2 className="font-display text-2xl text-slate-100">Account</h2>
                <p className="mt-2 text-sm text-slate-400">{user ? `Signed in as ${user.name}` : "Session details"}</p>
                <div className="mt-5 rounded-2xl border border-slate-700/70 bg-slate-950/60 p-4">
                  <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Current month</p>
                  <p className="mt-2 font-display text-3xl text-cyan-200">{formatCurrency(summary.total)}</p>
                  <p className="text-sm text-slate-400">{monthLabel}</p>
                </div>
              </div>

              <div className="rounded-3xl border border-slate-700/80 bg-slate-900/70 p-6 shadow-xl backdrop-blur-xl">
                <h3 className="font-display text-xl text-slate-100">Quick snapshot</h3>
                <div className="mt-4 grid gap-3">
                  <div className="rounded-2xl border border-slate-700/70 bg-slate-950/60 px-4 py-3">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">This month entries</p>
                    <p className="mt-1 font-display text-2xl text-emerald-200">{expenses.length}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-700/70 bg-slate-950/60 px-4 py-3">
                    <p className="text-[11px] uppercase tracking-[0.2em] text-slate-400">Average expense</p>
                    <p className="mt-1 font-display text-2xl text-cyan-200">{formatCurrency(averageSpend)}</p>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {error ? (
          <div className="mt-6 rounded-2xl border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
            {error}
          </div>
        ) : null}

        {profileNotice ? (
          <div className="mt-6 rounded-2xl border border-slate-700/70 bg-slate-900/70 px-4 py-3 text-sm text-slate-300">
            {profileNotice}
          </div>
        ) : null}
      </main>

      {pendingDeleteId ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4 backdrop-blur-sm">
          <div
            className="w-full max-w-sm rounded-3xl border border-slate-700/80 bg-slate-900/90 p-6 shadow-[0_18px_50px_rgba(2,6,23,0.7)]"
            role="dialog"
            aria-modal="true"
          >
            <h3 className="font-display text-xl text-slate-100">Delete this expense?</h3>
            <p className="mt-2 text-sm text-slate-400">This action cannot be undone.</p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                className="rounded-full border border-emerald-400/30 bg-slate-900 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-emerald-200"
                type="button"
                onClick={() => setPendingDeleteId("")}
              >
                Cancel
              </button>
              <button
                className="rounded-full bg-rose-500 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-950 shadow-lg shadow-rose-500/30"
                type="button"
                onClick={confirmDeleteExpense}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default App;
