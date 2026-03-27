import { useState } from "react";

const emptyEntry = {
  site: "",
  url: "",
  username: "",
  password: "",
  notes: "",
};

export default function VaultView({ vault, onSaveEntry, onDeleteEntry, onLock, onSyncing, syncing }) {
  const [draft, setDraft] = useState(emptyEntry);
  const [editingId, setEditingId] = useState("");
  const [editDraft, setEditDraft] = useState(emptyEntry);

  async function handleSubmit(event) {
    event.preventDefault();
    await onSaveEntry(draft);
    setDraft(emptyEntry);
  }

  async function handleEditSubmit(event) {
    event.preventDefault();
    await onSaveEntry({ ...editDraft, id: editingId });
    setEditingId("");
    setEditDraft(emptyEntry);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-8 flex flex-col gap-4 rounded-3xl border border-stone-800 bg-stone-900/90 p-8 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm uppercase tracking-[0.35em] text-amber-400">Unlocked</p>
          <h1 className="mt-3 text-4xl font-semibold text-stone-100">Your encrypted vault</h1>
          <p className="mt-3 max-w-2xl text-sm text-stone-400">Entries are decrypted only in-memory in this browser session and re-encrypted as one vault blob before sync.</p>
        </div>
        <div className="flex gap-3">
          <button className="rounded-2xl border border-stone-700 px-4 py-3 text-stone-200 transition hover:border-stone-500" type="button" onClick={onSyncing} disabled={syncing}>
            {syncing ? "Syncing..." : "Sync now"}
          </button>
          <button className="rounded-2xl bg-stone-100 px-4 py-3 font-medium text-stone-950 transition hover:bg-white" type="button" onClick={onLock}>
            Lock vault
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[380px,1fr]">
        <form className="rounded-3xl border border-stone-800 bg-stone-900/90 p-6" onSubmit={handleSubmit}>
          <h2 className="text-xl font-semibold text-stone-100">Add credential</h2>
          <div className="mt-5 space-y-4">
            {["site", "url", "username", "password"].map((field) => (
              <label className="block" key={field}>
                <span className="mb-2 block text-sm capitalize text-stone-300">{field}</span>
                <input
                  className="w-full rounded-2xl border border-stone-700 bg-stone-950 px-4 py-3 text-stone-100 outline-none transition focus:border-amber-400"
                  type={field === "password" ? "password" : "text"}
                  required={field !== "url"}
                  value={draft[field]}
                  onChange={(event) => setDraft({ ...draft, [field]: event.target.value })}
                />
              </label>
            ))}
            <label className="block">
              <span className="mb-2 block text-sm text-stone-300">Notes</span>
              <textarea
                className="min-h-28 w-full rounded-2xl border border-stone-700 bg-stone-950 px-4 py-3 text-stone-100 outline-none transition focus:border-amber-400"
                value={draft.notes}
                onChange={(event) => setDraft({ ...draft, notes: event.target.value })}
              />
            </label>
          </div>
          <button className="mt-5 w-full rounded-2xl bg-amber-400 px-4 py-3 font-semibold text-stone-950 transition hover:bg-amber-300" type="submit">
            Save entry
          </button>
        </form>

        <div className="space-y-4">
          {vault.entries.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-stone-700 bg-stone-900/70 p-10 text-center text-stone-400">
              Your vault is empty. Add your first credential or use the extension to capture a login.
            </div>
          ) : null}

          {vault.entries.map((entry) => (
            <article key={entry.id} className="rounded-3xl border border-stone-800 bg-stone-900/90 p-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                <div>
                  <h3 className="text-2xl font-semibold text-stone-100">{entry.site}</h3>
                  <p className="mt-1 text-sm text-stone-400">{entry.url || "No URL set"}</p>
                </div>
                <div className="flex gap-3">
                  <button
                    className="rounded-2xl border border-stone-700 px-4 py-2 text-sm text-stone-200 transition hover:border-stone-500"
                    type="button"
                    onClick={() => {
                      setEditingId(entry.id);
                      setEditDraft({
                        site: entry.site,
                        url: entry.url,
                        username: entry.username,
                        password: entry.password,
                        notes: entry.notes,
                      });
                    }}
                  >
                    Edit
                  </button>
                  <button className="rounded-2xl border border-red-500/40 px-4 py-2 text-sm text-red-300 transition hover:border-red-400 hover:text-red-200" type="button" onClick={() => onDeleteEntry(entry.id)}>
                    Delete
                  </button>
                </div>
              </div>
              {editingId === entry.id ? (
                <form className="mt-5 grid gap-4 rounded-2xl border border-stone-800 bg-stone-950/80 p-4 md:grid-cols-2" onSubmit={handleEditSubmit}>
                  {["site", "url", "username", "password"].map((field) => (
                    <label className="block" key={field}>
                      <span className="mb-2 block text-sm capitalize text-stone-300">{field}</span>
                      <input
                        className="w-full rounded-2xl border border-stone-700 bg-stone-950 px-4 py-3 text-stone-100 outline-none transition focus:border-amber-400"
                        type={field === "password" ? "password" : "text"}
                        required={field !== "url"}
                        value={editDraft[field]}
                        onChange={(event) => setEditDraft({ ...editDraft, [field]: event.target.value })}
                      />
                    </label>
                  ))}
                  <label className="block md:col-span-2">
                    <span className="mb-2 block text-sm text-stone-300">Notes</span>
                    <textarea
                      className="min-h-28 w-full rounded-2xl border border-stone-700 bg-stone-950 px-4 py-3 text-stone-100 outline-none transition focus:border-amber-400"
                      value={editDraft.notes}
                      onChange={(event) => setEditDraft({ ...editDraft, notes: event.target.value })}
                    />
                  </label>
                  <div className="flex gap-3 md:col-span-2">
                    <button className="rounded-2xl bg-amber-400 px-4 py-3 font-semibold text-stone-950 transition hover:bg-amber-300" type="submit">
                      Update entry
                    </button>
                    <button
                      className="rounded-2xl border border-stone-700 px-4 py-3 text-stone-200 transition hover:border-stone-500"
                      type="button"
                      onClick={() => {
                        setEditingId("");
                        setEditDraft(emptyEntry);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : null}
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <Field label="Username" value={entry.username} />
                <Field label="Password" value={entry.password} concealed />
                <Field label="Created" value={new Date(entry.createdAt).toLocaleString()} />
                <Field label="Updated" value={new Date(entry.updatedAt).toLocaleString()} />
              </div>
              {entry.notes ? <Field className="mt-4" label="Notes" value={entry.notes} /> : null}
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

function Field({ label, value, concealed = false, className = "" }) {
  return (
    <div className={className}>
      <p className="text-xs uppercase tracking-[0.2em] text-stone-500">{label}</p>
      <p className="mt-2 break-all rounded-2xl border border-stone-800 bg-stone-950 px-4 py-3 text-stone-100">
        {concealed ? "•".repeat(Math.max(8, value.length)) : value}
      </p>
    </div>
  );
}
