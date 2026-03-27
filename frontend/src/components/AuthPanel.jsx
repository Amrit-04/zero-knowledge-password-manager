import { useState } from "react";

export default function AuthPanel({ onAuthenticate }) {
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ email: "", loginPassword: "", masterPassword: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setLoading(true);
    try {
      await onAuthenticate(mode, form);
      setForm((prev) => ({ ...prev, loginPassword: "", masterPassword: "" }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-3xl border border-stone-800 bg-stone-900/90 p-8 shadow-2xl shadow-black/40">
      <div className="mb-8">
        <p className="text-sm uppercase tracking-[0.35em] text-amber-400">VaultLock</p>
        <h1 className="mt-3 text-4xl font-semibold text-stone-100">
          {mode === "login" ? "Welcome back" : "Create your vault"}
        </h1>
        <p className="mt-3 text-sm text-stone-400">
          Login password authenticates to the API. Master password derives the local vault key and never leaves the browser.
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit}>
        <label className="block">
          <span className="mb-2 block text-sm text-stone-300">Email</span>
          <input
            className="w-full rounded-2xl border border-stone-700 bg-stone-950 px-4 py-3 text-stone-100 outline-none ring-0 transition focus:border-amber-400"
            type="email"
            autoComplete="email"
            required
            value={form.email}
            onChange={(event) => setForm({ ...form, email: event.target.value })}
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm text-stone-300">Login password</span>
          <input
            className="w-full rounded-2xl border border-stone-700 bg-stone-950 px-4 py-3 text-stone-100 outline-none transition focus:border-amber-400"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            minLength={12}
            required
            value={form.loginPassword}
            onChange={(event) => setForm({ ...form, loginPassword: event.target.value })}
          />
        </label>
        <label className="block">
          <span className="mb-2 block text-sm text-stone-300">Master password</span>
          <input
            className="w-full rounded-2xl border border-stone-700 bg-stone-950 px-4 py-3 text-stone-100 outline-none transition focus:border-amber-400"
            type="password"
            autoComplete="new-password"
            minLength={12}
            required
            value={form.masterPassword}
            onChange={(event) => setForm({ ...form, masterPassword: event.target.value })}
          />
        </label>
        {error ? <p className="text-sm text-red-400">{error}</p> : null}
        <button
          className="w-full rounded-2xl bg-amber-400 px-4 py-3 font-semibold text-stone-950 transition hover:bg-amber-300 disabled:cursor-not-allowed disabled:opacity-70"
          disabled={loading}
          type="submit"
        >
          {loading ? "Working..." : mode === "login" ? "Login" : "Register"}
        </button>
      </form>

      <button
        className="mt-4 text-sm text-stone-400 underline decoration-stone-700 underline-offset-4 hover:text-stone-200"
        type="button"
        onClick={() => setMode(mode === "login" ? "register" : "login")}
      >
        {mode === "login" ? "Need an account? Register" : "Already have an account? Login"}
      </button>
    </div>
  );
}
