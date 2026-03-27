import { useState } from "react";

export default function UnlockPanel({ onUnlock, onLogout, loading }) {
  const [masterPassword, setMasterPassword] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    try {
      await onUnlock(masterPassword);
      setMasterPassword("");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md rounded-3xl border border-stone-800 bg-stone-900/90 p-8 shadow-2xl shadow-black/40">
      <p className="text-sm uppercase tracking-[0.35em] text-amber-400">Vault Locked</p>
      <h2 className="mt-3 text-3xl font-semibold text-stone-100">Unlock locally</h2>
      <p className="mt-3 text-sm text-stone-400">Your encrypted vault has been synced. Enter the master password to decrypt it in-browser.</p>
      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        <input
          className="w-full rounded-2xl border border-stone-700 bg-stone-950 px-4 py-3 text-stone-100 outline-none transition focus:border-amber-400"
          type="password"
          minLength={12}
          required
          value={masterPassword}
          onChange={(event) => setMasterPassword(event.target.value)}
        />
        {error ? <p className="text-sm text-red-400">{error}</p> : null}
        <button
          className="w-full rounded-2xl bg-amber-400 px-4 py-3 font-semibold text-stone-950 transition hover:bg-amber-300 disabled:opacity-70"
          disabled={loading}
          type="submit"
        >
          {loading ? "Unlocking..." : "Unlock vault"}
        </button>
      </form>
      <button className="mt-4 text-sm text-stone-400 hover:text-stone-200" type="button" onClick={onLogout}>
        Sign out
      </button>
    </div>
  );
}
