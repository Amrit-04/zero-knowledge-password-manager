export const STORAGE_KEYS = {
  token: "pm_token",
  encryptedVault: "pm_encrypted_vault",
  sessionMasterPassword: "pm_master_password",
  sessionVault: "pm_session_vault",
  lastActivity: "pm_last_activity",
};

export async function getStored(keys) {
  return chrome.storage.local.get(keys);
}

export async function setStored(values) {
  await chrome.storage.local.set(values);
}

export async function clearStored(keys) {
  await chrome.storage.local.remove(keys);
}
