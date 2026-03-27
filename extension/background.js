self.importScripts("./vendor/argon2-bundled.min.js");

const API_URL = "http://localhost:8000";
const STORAGE_KEYS = {
  token: "pm_token",
  encryptedVault: "pm_encrypted_vault",
  sessionMasterPassword: "pm_master_password",
  sessionVault: "pm_session_vault",
  lastActivity: "pm_last_activity",
};
const AUTO_LOCK_MS = 5 * 60 * 1000;

function bytesToBase64(bytes) {
  let binary = "";
  bytes.forEach((b) => {
    binary += String.fromCharCode(b);
  });
  return btoa(binary);
}

function base64ToBytes(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(options.headers ?? {}),
    },
  });

  if (!response.ok) {
    const body = await response.json().catch(() => ({ detail: "Request failed" }));
    throw new Error(body.detail ?? "Request failed");
  }
  return response.json();
}

async function getVault(token) {
  return request("/vault", { headers: { Authorization: `Bearer ${token}` } });
}

async function saveVault(token, vault) {
  return request("/vault", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}` },
    body: JSON.stringify({ vault }),
  });
}

async function argon2idKey(masterPassword, params) {
  if (!self.argon2?.hash) {
    throw new Error("Argon2 runtime is not available");
  }

  const result = await self.argon2.hash({
    pass: masterPassword,
    salt: base64ToBytes(params.salt),
    time: params.timeCost,
    mem: params.memoryCost,
    parallelism: params.parallelism,
    hashLength: params.length,
    type: self.argon2.ArgonType.Argon2id,
  });

  return crypto.subtle.importKey("raw", result.hash, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

async function encryptVault(masterPassword, vault, existingParams) {
  const params = {
    algorithm: "argon2id",
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 1,
    length: 32,
    salt: existingParams?.salt ?? bytesToBase64(crypto.getRandomValues(new Uint8Array(16))),
    ...existingParams,
  };
  const key = await argon2idKey(masterPassword, params);
  const nonce = crypto.getRandomValues(new Uint8Array(12));
  const plaintext = new TextEncoder().encode(JSON.stringify(vault));
  const ciphertext = await crypto.subtle.encrypt({ name: "AES-GCM", iv: nonce }, key, plaintext);
  return {
    version: 1,
    kdf: params,
    encryption: {
      algorithm: "AES-256-GCM",
      nonce: bytesToBase64(nonce),
      ciphertext: bytesToBase64(new Uint8Array(ciphertext)),
    },
    updatedAt: new Date().toISOString(),
  };
}

async function decryptVault(masterPassword, encryptedPayload) {
  const key = await argon2idKey(masterPassword, encryptedPayload.kdf);
  const plaintext = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: base64ToBytes(encryptedPayload.encryption.nonce) },
    key,
    base64ToBytes(encryptedPayload.encryption.ciphertext),
  );
  return JSON.parse(new TextDecoder().decode(plaintext));
}

function emptyVault() {
  return { entries: [] };
}

function wipeString(value) {
  return value ? "".padEnd(value.length, "0") : "";
}

async function getStored(keys) {
  return chrome.storage.local.get(keys);
}

async function setStored(values) {
  await chrome.storage.local.set(values);
}

async function clearStored(keys) {
  await chrome.storage.local.remove(keys);
}

chrome.runtime.onInstalled.addListener(async () => {
  await setStored({ [STORAGE_KEYS.lastActivity]: Date.now() });
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  handleMessage(message)
    .then((result) => sendResponse({ ok: true, ...result }))
    .catch((error) => sendResponse({ ok: false, error: error.message }));
  return true;
});

async function handleMessage(message) {
  if (message.type === "unlock") {
    return unlockVault(message.masterPassword);
  }
  if (message.type === "sync") {
    return syncVault();
  }
  if (message.type === "save-captured-credential") {
    return saveCapturedCredential(message.payload);
  }
  if (message.type === "get-credentials-for-origin") {
    return getCredentialsForOrigin(message.origin);
  }
  if (message.type === "lock") {
    await lockVault();
    return {};
  }
  throw new Error("Unsupported action");
}

async function requireSession() {
  const stored = await getStored(Object.values(STORAGE_KEYS));
  if (!stored[STORAGE_KEYS.token]) {
    throw new Error("Not authenticated");
  }
  if (Date.now() - (stored[STORAGE_KEYS.lastActivity] ?? 0) > AUTO_LOCK_MS) {
    await lockVault();
    throw new Error("Vault locked due to inactivity");
  }
  await setStored({ [STORAGE_KEYS.lastActivity]: Date.now() });
  return stored;
}

async function unlockVault(masterPassword) {
  const stored = await requireSession();
  let decrypted = emptyVault();
  if (stored[STORAGE_KEYS.encryptedVault]) {
    decrypted = await decryptVault(masterPassword, stored[STORAGE_KEYS.encryptedVault]);
  } else {
    const remote = await getVault(stored[STORAGE_KEYS.token]);
    if (remote.vault) {
      decrypted = await decryptVault(masterPassword, remote.vault);
      await setStored({ [STORAGE_KEYS.encryptedVault]: remote.vault });
    }
  }

  await setStored({
    [STORAGE_KEYS.sessionMasterPassword]: masterPassword,
    [STORAGE_KEYS.sessionVault]: decrypted,
    [STORAGE_KEYS.lastActivity]: Date.now(),
  });

  return { vault: decrypted };
}

async function lockVault() {
  const stored = await getStored([STORAGE_KEYS.sessionMasterPassword]);
  const wiped = wipeString(stored[STORAGE_KEYS.sessionMasterPassword] ?? "");
  await setStored({ [STORAGE_KEYS.sessionMasterPassword]: wiped });
  await clearStored([STORAGE_KEYS.sessionMasterPassword, STORAGE_KEYS.sessionVault]);
}

async function syncVault() {
  const stored = await requireSession();
  if (!stored[STORAGE_KEYS.sessionMasterPassword] || !stored[STORAGE_KEYS.sessionVault]) {
    throw new Error("Unlock the vault first");
  }
  const encrypted = await encryptVault(
    stored[STORAGE_KEYS.sessionMasterPassword],
    stored[STORAGE_KEYS.sessionVault],
    stored[STORAGE_KEYS.encryptedVault]?.kdf,
  );
  const response = await saveVault(stored[STORAGE_KEYS.token], encrypted);
  await setStored({ [STORAGE_KEYS.encryptedVault]: response.vault });
  return { vault: response.vault };
}

async function saveCapturedCredential(payload) {
  const stored = await requireSession();
  if (!stored[STORAGE_KEYS.sessionMasterPassword]) {
    throw new Error("Unlock the vault in the extension first");
  }

  const nextVault = structuredClone(stored[STORAGE_KEYS.sessionVault] ?? emptyVault());
  const now = new Date().toISOString();
  nextVault.entries.unshift({
    id: crypto.randomUUID(),
    site: payload.site,
    url: payload.url,
    username: payload.username,
    password: payload.password,
    notes: "Captured by browser extension",
    createdAt: now,
    updatedAt: now,
  });

  await setStored({ [STORAGE_KEYS.sessionVault]: nextVault });
  return syncVault();
}

async function getCredentialsForOrigin(origin) {
  const stored = await requireSession();
  const vault = stored[STORAGE_KEYS.sessionVault];
  if (!vault) {
    throw new Error("Unlock the vault first");
  }

  const entries = vault.entries.filter((entry) => {
    try {
      return entry.url ? new URL(entry.url).origin === origin : false;
    } catch {
      return false;
    }
  });

  return { entries };
}
