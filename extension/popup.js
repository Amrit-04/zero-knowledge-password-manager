import { login, getVault } from "./api.js";
import { STORAGE_KEYS, clearStored, getStored, setStored } from "./state.js";

const authView = document.getElementById("auth-view");
const unlockView = document.getElementById("unlock-view");
const vaultView = document.getElementById("vault-view");
const message = document.getElementById("message");
const authForm = document.getElementById("auth-form");
const unlockForm = document.getElementById("unlock-form");
const syncButton = document.getElementById("sync-button");
const lockButton = document.getElementById("lock-button");
const vaultStatus = document.getElementById("vault-status");

function setMessage(value, isError = true) {
  message.style.color = isError ? "#fca5a5" : "#86efac";
  message.textContent = value;
}

function render(view) {
  authView.classList.toggle("hidden", view !== "auth");
  unlockView.classList.toggle("hidden", view !== "unlock");
  vaultView.classList.toggle("hidden", view !== "vault");
}

async function bootstrap() {
  const stored = await getStored([STORAGE_KEYS.token, STORAGE_KEYS.sessionVault]);
  if (!stored[STORAGE_KEYS.token]) {
    render("auth");
    return;
  }
  render(stored[STORAGE_KEYS.sessionVault] ? "vault" : "unlock");
}

authForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setMessage("", false);
  try {
    const email = document.getElementById("email").value;
    const loginPassword = document.getElementById("login-password").value;
    const response = await login(email, loginPassword);
    const vaultResponse = await getVault(response.access_token);
    await setStored({
      [STORAGE_KEYS.token]: response.access_token,
      [STORAGE_KEYS.encryptedVault]: vaultResponse.vault ?? null,
      [STORAGE_KEYS.lastActivity]: Date.now(),
    });
    render("unlock");
    setMessage("Authenticated. Unlock the vault locally.", false);
  } catch (error) {
    setMessage(error.message);
  }
});

unlockForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  setMessage("", false);
  try {
    const masterPassword = document.getElementById("master-password").value;
    const response = await chrome.runtime.sendMessage({ type: "unlock", masterPassword });
    if (!response.ok) {
      throw new Error(response.error);
    }
    vaultStatus.textContent = `Autofill ready. ${response.vault.entries.length} entr${response.vault.entries.length === 1 ? "y" : "ies"} loaded.`;
    render("vault");
    setMessage("Vault unlocked for this session.", false);
  } catch (error) {
    setMessage(error.message);
  }
});

syncButton.addEventListener("click", async () => {
  try {
    const response = await chrome.runtime.sendMessage({ type: "sync" });
    if (!response.ok) {
      throw new Error(response.error);
    }
    setMessage("Encrypted vault synced.", false);
  } catch (error) {
    setMessage(error.message);
  }
});

lockButton.addEventListener("click", async () => {
  await chrome.runtime.sendMessage({ type: "lock" });
  render("unlock");
  setMessage("Vault locked.", false);
});

chrome.storage.onChanged.addListener(async (changes, areaName) => {
  if (areaName !== "local") {
    return;
  }

  if (changes[STORAGE_KEYS.sessionVault]) {
    const current = (await getStored([STORAGE_KEYS.sessionVault]))[STORAGE_KEYS.sessionVault];
    if (current) {
      vaultStatus.textContent = `Autofill ready. ${current.entries.length} entr${current.entries.length === 1 ? "y" : "ies"} loaded.`;
      render("vault");
    } else {
      render("unlock");
    }
  }
});

bootstrap();
