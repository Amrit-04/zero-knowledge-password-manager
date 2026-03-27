import { useEffect, useState } from "react";
import { getVault, login, register, saveVault } from "./api";
import AuthPanel from "./components/AuthPanel";
import UnlockPanel from "./components/UnlockPanel";
import VaultView from "./components/VaultView";
import { useAutoLock } from "./hooks/useAutoLock";
import { decryptVault, emptyVault, encryptVault, wipeString } from "./lib/crypto";

const TOKEN_KEY = "pm_token";
const ENCRYPTED_VAULT_KEY = "pm_encrypted_vault";

export default function App() {
  const [token, setToken] = useState(localStorage.getItem(TOKEN_KEY) ?? "");
  const [encryptedVault, setEncryptedVault] = useState(() => {
    const raw = localStorage.getItem(ENCRYPTED_VAULT_KEY);
    return raw ? JSON.parse(raw) : null;
  });
  const [vault, setVault] = useState(null);
  const [masterPassword, setMasterPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);

  useAutoLock(() => {
    if (vault) {
      lockVault();
    }
  }, 5 * 60 * 1000, Boolean(vault));

  useEffect(() => {
    if (!token) {
      return;
    }

    let ignore = false;
    setLoading(true);
    getVault(token)
      .then((response) => {
        if (ignore) {
          return;
        }
        setEncryptedVault(response.vault);
        if (response.vault) {
          localStorage.setItem(ENCRYPTED_VAULT_KEY, JSON.stringify(response.vault));
        } else {
          localStorage.removeItem(ENCRYPTED_VAULT_KEY);
        }
      })
      .catch(() => {
        logout();
      })
      .finally(() => {
        if (!ignore) {
          setLoading(false);
        }
      });

    return () => {
      ignore = true;
    };
  }, [token]);

  async function authenticate(mode, form) {
    const action = mode === "login" ? login : register;
    const response = await action(form.email, form.loginPassword);
    localStorage.setItem(TOKEN_KEY, response.access_token);
    setToken(response.access_token);
    setMasterPassword(form.masterPassword);
  }

  async function unlock(master) {
    setLoading(true);
    try {
      if (!encryptedVault) {
        const freshVault = emptyVault();
        setVault(freshVault);
        setMasterPassword(master);
        return;
      }

      const decrypted = await decryptVault(master, encryptedVault);
      setVault(decrypted);
      setMasterPassword(master);
    } catch {
      throw new Error("Unable to decrypt vault. Check the master password.");
    } finally {
      setLoading(false);
    }
  }

  function lockVault() {
    setVault(null);
    setMasterPassword((current) => wipeString(current));
    setMasterPassword("");
  }

  function logout() {
    lockVault();
    setToken("");
    setEncryptedVault(null);
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ENCRYPTED_VAULT_KEY);
  }

  async function syncVault(nextVault = vault) {
    if (!token || !masterPassword || !nextVault) {
      return;
    }

    setSyncing(true);
    try {
      const encrypted = await encryptVault(masterPassword, nextVault, encryptedVault?.kdf);
      const response = await saveVault(token, encrypted);
      setEncryptedVault(response.vault);
      localStorage.setItem(ENCRYPTED_VAULT_KEY, JSON.stringify(response.vault));
    } finally {
      setSyncing(false);
    }
  }

  async function handleSaveEntry(entry) {
    const now = new Date().toISOString();
    const existing = entry.id ? vault.entries.find((item) => item.id === entry.id) : null;
    const nextEntry = {
      id: existing?.id ?? crypto.randomUUID(),
      site: entry.site.trim(),
      url: entry.url.trim(),
      username: entry.username.trim(),
      password: entry.password,
      notes: entry.notes.trim(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    const nextVault = existing
      ? {
          entries: vault.entries.map((item) => (item.id === existing.id ? nextEntry : item)),
        }
      : {
          entries: [nextEntry, ...vault.entries],
        };
    setVault(nextVault);
    await syncVault(nextVault);
  }

  async function handleDeleteEntry(id) {
    const nextVault = {
      entries: vault.entries.filter((entry) => entry.id !== id),
    };
    setVault(nextVault);
    await syncVault(nextVault);
  }

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(245,158,11,0.2),_transparent_35%),linear-gradient(180deg,_#0c0a09,_#09090b)] text-stone-100">
      {!token ? (
        <div className="flex min-h-screen items-center px-4 py-12">
          <AuthPanel onAuthenticate={authenticate} />
        </div>
      ) : !vault ? (
        <div className="flex min-h-screen items-center px-4 py-12">
          <UnlockPanel onUnlock={unlock} onLogout={logout} loading={loading} />
        </div>
      ) : (
        <VaultView vault={vault} onSaveEntry={handleSaveEntry} onDeleteEntry={handleDeleteEntry} onLock={lockVault} onSyncing={() => syncVault()} syncing={syncing} />
      )}
    </main>
  );
}
