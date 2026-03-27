const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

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

export async function register(email, loginPassword) {
  return request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ email, login_password: loginPassword }),
  });
}

export async function login(email, loginPassword) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, login_password: loginPassword }),
  });
}

export async function getVault(token) {
  return request("/vault", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export async function saveVault(token, vault) {
  return request("/vault", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ vault }),
  });
}
