function findLoginForm() {
  return Array.from(document.forms).find((form) => {
    const passwordField = form.querySelector('input[type="password"]');
    const usernameField = form.querySelector('input[type="email"], input[type="text"], input[autocomplete="username"]');
    return passwordField && usernameField;
  });
}

function attachCaptureHandler() {
  const form = findLoginForm();
  if (!form || form.dataset.vaultlockBound === "true") {
    return;
  }

  form.dataset.vaultlockBound = "true";
  form.addEventListener("submit", async () => {
    const usernameField = form.querySelector('input[type="email"], input[type="text"], input[autocomplete="username"]');
    const passwordField = form.querySelector('input[type="password"]');
    if (!usernameField || !passwordField || !usernameField.value || !passwordField.value) {
      return;
    }

    chrome.runtime.sendMessage({
      type: "save-captured-credential",
      payload: {
        site: location.hostname,
        url: location.href,
        username: usernameField.value,
        password: passwordField.value,
      },
    });
  });
}

async function autofill() {
  const response = await chrome.runtime.sendMessage({
    type: "get-credentials-for-origin",
    origin: location.origin,
  }).catch(() => null);

  if (!response?.ok || !response.entries?.length) {
    return;
  }

  const [entry] = response.entries;
  const usernameField = document.querySelector('input[type="email"], input[type="text"], input[autocomplete="username"]');
  const passwordField = document.querySelector('input[type="password"]');
  if (usernameField) {
    usernameField.value = entry.username;
    usernameField.dispatchEvent(new Event("input", { bubbles: true }));
  }
  if (passwordField) {
    passwordField.value = entry.password;
    passwordField.dispatchEvent(new Event("input", { bubbles: true }));
  }
}

attachCaptureHandler();
autofill();

const observer = new MutationObserver(() => {
  attachCaptureHandler();
});

observer.observe(document.documentElement, { childList: true, subtree: true });
