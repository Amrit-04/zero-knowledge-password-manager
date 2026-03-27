export const DEFAULT_KDF_PARAMS = {
  algorithm: "argon2id",
  memoryCost: 65536,
  timeCost: 3,
  parallelism: 1,
  length: 32,
};

export function generateSalt(bytes = 16) {
  const salt = crypto.getRandomValues(new Uint8Array(bytes));
  return bytesToBase64(salt);
}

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

async function deriveBaseKey(masterPassword) {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(masterPassword),
    "PBKDF2",
    false,
    ["deriveBits", "deriveKey"],
  );
}

async function argon2idKey(masterPassword, params) {
  if (!globalThis.argon2?.hash) {
    throw new Error("Argon2 runtime is not available");
  }

  const result = await globalThis.argon2.hash({
    pass: masterPassword,
    salt: base64ToBytes(params.salt),
    time: params.timeCost,
    mem: params.memoryCost,
    parallelism: params.parallelism,
    hashLength: params.length,
    type: globalThis.argon2.ArgonType.Argon2id,
  });

  return crypto.subtle.importKey("raw", result.hash, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

export async function deriveVaultKey(masterPassword, params) {
  if (params.algorithm !== "argon2id") {
    throw new Error("Unsupported KDF algorithm");
  }
  return argon2idKey(masterPassword, params);
}

export async function encryptVault(masterPassword, vault, existingParams) {
  const params = {
    ...DEFAULT_KDF_PARAMS,
    salt: existingParams?.salt ?? generateSalt(),
    ...existingParams,
  };

  const key = await deriveVaultKey(masterPassword, params);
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

export async function decryptVault(masterPassword, encryptedPayload) {
  const key = await deriveVaultKey(masterPassword, encryptedPayload.kdf);
  const plaintext = await crypto.subtle.decrypt(
    {
      name: "AES-GCM",
      iv: base64ToBytes(encryptedPayload.encryption.nonce),
    },
    key,
    base64ToBytes(encryptedPayload.encryption.ciphertext),
  );
  return JSON.parse(new TextDecoder().decode(plaintext));
}

export function emptyVault() {
  return { entries: [] };
}

export function wipeString(value) {
  return value ? "".padEnd(value.length, "0") : "";
}
