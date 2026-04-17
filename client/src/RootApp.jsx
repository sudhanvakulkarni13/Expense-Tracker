import { ArrowRight, ChartPie, ShieldCheck, Wallet } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useNavigate } from "react-router-dom";

import Dashboard from "./App";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:5000";
const SESSION_STORAGE_KEY = "expense_tracker_session";

function readSession() {
	const raw = localStorage.getItem(SESSION_STORAGE_KEY);
	if (!raw) {
		return null;
	}

	try {
		const parsed = JSON.parse(raw);
		if (!parsed?.token || !parsed?.user) {
			return null;
		}
		return parsed;
	} catch {
		return null;
	}
}

function writeSession(token, user) {
	localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify({ token, user }));
}

function clearSession() {
	localStorage.removeItem(SESSION_STORAGE_KEY);
}

function LandingPage() {
	return (
		<div className="relative min-h-screen overflow-hidden bg-[#040912] text-slate-100">
			<div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_12%_10%,rgba(20,184,166,0.28),transparent_34%),radial-gradient(circle_at_86%_12%,rgba(14,165,233,0.24),transparent_36%)]" />
			<div className="pointer-events-none absolute inset-0 opacity-25 [background:linear-gradient(120deg,rgba(148,163,184,0.1)_1px,transparent_1px),linear-gradient(210deg,rgba(148,163,184,0.06)_1px,transparent_1px)] [background-size:34px_34px]" />

			<main className="relative mx-auto flex min-h-screen w-full max-w-5xl flex-col px-6 py-8 lg:px-8">
				<header className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
					<div className="inline-flex items-center gap-2 rounded-full border border-emerald-300/35 bg-emerald-400/10 px-3 py-1 text-[11px] uppercase tracking-[0.25em] text-emerald-100">
						<Wallet className="h-3.5 w-3.5" />
						Expense Tracker
					</div>
					<div className="flex items-center gap-2">
						<Link
							to="/login"
							className="rounded-full border border-cyan-200/30 bg-cyan-950/30 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-cyan-100 transition hover:bg-cyan-900/45"
						>
							Log in
						</Link>
						<Link
							to="/signup"
							className="rounded-full bg-gradient-to-r from-emerald-300 to-teal-300 px-4 py-2 text-xs font-semibold uppercase tracking-[0.2em] text-slate-950 transition hover:-translate-y-0.5"
						>
							Join now
						</Link>
					</div>
				</header>

				<section className="mx-auto flex flex-1 w-full max-w-3xl flex-col items-center justify-center py-12 text-center">
					<p className="text-xs uppercase tracking-[0.34em] text-cyan-100/80">
						INR-first expense tracking
					</p>
					<h1 className="mt-5 font-display text-4xl leading-tight text-white sm:text-5xl">
						Simple way to track spending,
						<span className="block bg-gradient-to-r from-emerald-200 via-teal-200 to-cyan-100 bg-clip-text text-transparent">
							month after month.
						</span>
					</h1>
					<p className="mt-5 max-w-2xl text-base text-slate-300 sm:text-lg">
						Log expenses quickly, view category trends, and keep your personal finances clear.
					</p>

					<div className="mt-8 flex flex-wrap justify-center gap-3">
						<Link
							to="/signup"
							className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-emerald-300 to-teal-300 px-6 py-3 text-sm font-semibold text-slate-950 shadow-[0_12px_36px_rgba(16,185,129,0.28)] transition hover:-translate-y-0.5"
						>
							Create account
							<ArrowRight className="h-4 w-4" />
						</Link>
						<Link
							to="/login"
							className="inline-flex items-center rounded-full border border-cyan-300/35 bg-cyan-900/25 px-6 py-3 text-sm font-semibold text-cyan-100 transition hover:bg-cyan-800/30"
						>
							Sign in
						</Link>
					</div>

					<div className="mt-10 grid w-full gap-4 sm:grid-cols-3">
						<article className="rounded-2xl border border-slate-700/70 bg-slate-950/60 p-4 text-left backdrop-blur-md">
							<Wallet className="h-5 w-5 text-emerald-300" />
							<h2 className="mt-3 text-sm font-semibold text-slate-100">Quick logging</h2>
							<p className="mt-1 text-xs text-slate-300">Capture expenses in seconds.</p>
						</article>
						<article className="rounded-2xl border border-slate-700/70 bg-slate-950/60 p-4 text-left backdrop-blur-md">
							<ChartPie className="h-5 w-5 text-cyan-300" />
							<h2 className="mt-3 text-sm font-semibold text-slate-100">Clear trends</h2>
							<p className="mt-1 text-xs text-slate-300">Understand category-wise spending.</p>
						</article>
						<article className="rounded-2xl border border-slate-700/70 bg-slate-950/60 p-4 text-left backdrop-blur-md">
							<ShieldCheck className="h-5 w-5 text-teal-300" />
							<h2 className="mt-3 text-sm font-semibold text-slate-100">Private account</h2>
							<p className="mt-1 text-xs text-slate-300">Your data stays tied to your login.</p>
						</article>
					</div>
				</section>
			</main>
		</div>
	);
}

function AuthPage({ mode, onSubmitAuth }) {
	const navigate = useNavigate();
	const [error, setError] = useState("");
	const [busy, setBusy] = useState(false);
	const [form, setForm] = useState({ userId: "", name: "", password: "" });

	const isSignup = mode === "signup";

	async function handleSubmit(event) {
		event.preventDefault();
		setError("");

		if (!form.userId.trim()) {
			setError("User ID is required.");
			return;
		}

		if (isSignup && !form.name.trim()) {
			setError("Name is required.");
			return;
		}

		if (form.password.length < 6) {
			setError("Password must be at least 6 characters.");
			return;
		}

		setBusy(true);
		try {
			await onSubmitAuth(mode, {
				userId: form.userId.trim(),
				name: form.name.trim(),
				password: form.password
			});
			navigate("/app", { replace: true });
		} catch (authError) {
			setError(authError.message || "Authentication failed.");
		} finally {
			setBusy(false);
		}
	}

	return (
		<div className="relative min-h-screen overflow-hidden bg-[#060c14] text-slate-100">
			<div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_78%_16%,rgba(14,165,233,0.22),transparent_42%),radial-gradient(circle_at_16%_85%,rgba(20,184,166,0.22),transparent_45%),radial-gradient(circle_at_35%_35%,rgba(244,114,182,0.15),transparent_35%)]" />

			<main className="relative mx-auto grid min-h-screen w-full max-w-5xl items-center gap-10 px-6 py-12 lg:grid-cols-[0.9fr_1.1fr] lg:px-8">
				<section className="hidden lg:block">
					<p className="text-xs uppercase tracking-[0.3em] text-cyan-200/75">
						{isSignup ? "New account setup" : "Secure sign in"}
					</p>
					<h2 className="mt-4 font-display text-5xl leading-tight text-white">
						{isSignup ? "Start tracking like a pro." : "Your money cockpit awaits."}
					</h2>
					<p className="mt-5 max-w-sm text-base text-slate-300">
						{isSignup
							? "Create your ID once and keep every monthly trend in one elegant dashboard."
							: "Sign in to continue adding expenses, reviewing trends, and managing your account."}
					</p>
					<div className="mt-8 grid gap-3">
						<div className="rounded-2xl border border-slate-700/70 bg-slate-950/55 px-4 py-3 text-sm text-slate-200">
							Private account access
						</div>
						<div className="rounded-2xl border border-slate-700/70 bg-slate-950/55 px-4 py-3 text-sm text-slate-200">
							INR-focused monthly insights
						</div>
						<div className="rounded-2xl border border-slate-700/70 bg-slate-950/55 px-4 py-3 text-sm text-slate-200">
							Fast category-based logging
						</div>
					</div>
				</section>

				<div className="w-full rounded-3xl border border-slate-700/70 bg-slate-950/70 p-8 shadow-[0_24px_60px_rgba(2,6,23,0.6)] backdrop-blur-xl">
					<p className="text-xs uppercase tracking-[0.3em] text-cyan-200/80">
						{isSignup ? "Sign up" : "Log in"}
					</p>
					<h1 className="mt-3 text-3xl font-display text-slate-100">
						{isSignup ? "Create your account" : "Welcome back"}
					</h1>
					<p className="mt-3 text-sm text-slate-300">
						Use your personal user ID and password to access your workspace.
					</p>

					<form className="mt-8 grid gap-4" onSubmit={handleSubmit}>
						<div>
							<label className="text-[11px] uppercase tracking-[0.25em] text-slate-400" htmlFor="user-id">
								User ID
							</label>
							<input
								id="user-id"
								type="text"
								value={form.userId}
								onChange={(event) =>
									setForm((prev) => ({ ...prev, userId: event.target.value }))
								}
								className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition focus:border-emerald-400/70 focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
								placeholder="e.g. your_user_id"
							/>
						</div>

						{isSignup ? (
							<div>
								<label className="text-[11px] uppercase tracking-[0.25em] text-slate-400" htmlFor="name">
									Name
								</label>
								<input
									id="name"
									type="text"
									value={form.name}
									onChange={(event) =>
										setForm((prev) => ({ ...prev, name: event.target.value }))
									}
									className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition focus:border-emerald-400/70 focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
									placeholder="Your display name"
								/>
							</div>
						) : null}

						<div>
							<label className="text-[11px] uppercase tracking-[0.25em] text-slate-400" htmlFor="password">
								Password
							</label>
							<input
								id="password"
								type="password"
								value={form.password}
								onChange={(event) =>
									setForm((prev) => ({ ...prev, password: event.target.value }))
								}
								className="mt-2 w-full rounded-2xl border border-slate-700 bg-slate-900/80 px-4 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition focus:border-emerald-400/70 focus:outline-none focus:ring-2 focus:ring-emerald-400/70"
								placeholder="At least 6 characters"
							/>
						</div>

						{error ? (
							<div className="rounded-2xl border border-rose-400/50 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
								{error}
							</div>
						) : null}

						<button
							type="submit"
							disabled={busy}
							className="rounded-full bg-gradient-to-r from-emerald-300 to-teal-300 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-emerald-400/25 transition hover:-translate-y-0.5 hover:shadow-emerald-300/45 disabled:cursor-not-allowed disabled:opacity-70"
						>
							{busy ? "Please wait..." : isSignup ? "Create Account" : "Log In"}
						</button>
					</form>

					<p className="mt-6 text-sm text-slate-400">
						{isSignup ? "Already have an account?" : "New here?"}{" "}
						<Link
							to={isSignup ? "/login" : "/signup"}
							className="font-semibold text-emerald-300 hover:text-emerald-200"
						>
							{isSignup ? "Log in" : "Create account"}
						</Link>
					</p>

					<Link
						to="/"
						className="mt-5 inline-flex text-sm font-semibold text-cyan-300 hover:text-cyan-200"
					>
						Back to landing
					</Link>
				</div>
			</main>
		</div>
	);
}

function ProtectedRoute({ token, children }) {
	if (!token) {
		return <Navigate to="/login" replace />;
	}

	return children;
}

function PublicOnlyRoute({ token, children }) {
	if (token) {
		return <Navigate to="/app" replace />;
	}

	return children;
}

function RootApp() {
	const [session, setSession] = useState(() => readSession());
	const [isHydrating, setIsHydrating] = useState(true);

	useEffect(() => {
		const stored = readSession();

		if (!stored?.token) {
			setSession(null);
			setIsHydrating(false);
			return;
		}

		let active = true;

		async function restoreSession() {
			try {
				const response = await fetch(`${API_BASE}/api/auth/me`, {
					headers: {
						Authorization: `Bearer ${stored.token}`
					}
				});

				if (!response.ok) {
					throw new Error("Session expired.");
				}

				const data = await response.json();
				if (!active) {
					return;
				}

				const nextSession = {
					token: stored.token,
					user: data.user
				};

				writeSession(nextSession.token, nextSession.user);
				setSession(nextSession);
			} catch {
				if (active) {
					clearSession();
					setSession(null);
				}
			} finally {
				if (active) {
					setIsHydrating(false);
				}
			}
		}

		restoreSession();

		return () => {
			active = false;
		};
	}, []);

	async function handleSubmitAuth(mode, formData) {
		const path = mode === "signup" ? "/api/auth/signup" : "/api/auth/login";
		const payload =
			mode === "signup"
				? {
						userId: formData.userId,
						name: formData.name,
						password: formData.password
					}
				: {
						userId: formData.userId,
						password: formData.password
					};

		const response = await fetch(`${API_BASE}${path}`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(payload)
		});

		const responseBody = await response.json().catch(() => ({}));
		if (!response.ok || !responseBody?.token || !responseBody?.user) {
			throw new Error(responseBody.message || "Authentication failed.");
		}

		writeSession(responseBody.token, responseBody.user);
		setSession({ token: responseBody.token, user: responseBody.user });
	}

	async function handleLogout() {
		if (session?.token) {
			await fetch(`${API_BASE}/api/auth/logout`, {
				method: "POST",
				headers: {
					Authorization: `Bearer ${session.token}`
				}
			}).catch(() => undefined);
		}

		clearSession();
		setSession(null);
	}

	if (isHydrating) {
		return (
			<div className="grid min-h-screen place-items-center bg-[#060c14] text-slate-200">
				<div className="rounded-2xl border border-slate-700/80 bg-slate-900/70 px-5 py-4 text-sm tracking-[0.18em]">
					Restoring your session...
				</div>
			</div>
		);
	}

	return (
		<Routes>
			<Route path="/" element={<LandingPage />} />
			<Route
				path="/login"
				element={
					<PublicOnlyRoute token={session?.token}>
						<AuthPage mode="login" onSubmitAuth={handleSubmitAuth} />
					</PublicOnlyRoute>
				}
			/>
			<Route
				path="/signup"
				element={
					<PublicOnlyRoute token={session?.token}>
						<AuthPage mode="signup" onSubmitAuth={handleSubmitAuth} />
					</PublicOnlyRoute>
				}
			/>
			<Route
				path="/app/*"
				element={
					<ProtectedRoute token={session?.token}>
						<Dashboard token={session?.token} user={session?.user} onLogout={handleLogout} />
					</ProtectedRoute>
				}
			/>
			<Route path="*" element={<Navigate to="/" replace />} />
		</Routes>
	);
}

export default RootApp;
