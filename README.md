# Zero-Knowledge Password Manager

[![CI](https://github.com/Amrit-04/zero-knowledge-password-manager/actions/workflows/ci.yml/badge.svg)](https://github.com/Amrit-04/zero-knowledge-password-manager/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](./LICENSE)

Production-grade open-source password manager with a zero-knowledge architecture:

- Client-side encryption and decryption only
- FastAPI backend storing encrypted vault blobs only
- React web app
- Chrome extension (Manifest v3)
- Shared crypto contract for browser and backend interoperability

## Highlights

- Zero-knowledge vault sync with client-side-only encryption and decryption
- Argon2id-derived vault key and AES-256-GCM vault encryption
- FastAPI backend with JWT auth and encrypted blob persistence only
- React web app for register, login, unlock, add, edit, delete, and sync
- Chrome extension for login capture and autofill
- Docker Compose development stack

## Project Structure

```text
password-manager/
  backend/
  frontend/
  extension/
  shared/
    crypto/
  docker-compose.yml
  README.md
```

## Security Model

- The server never receives the master password.
- The master password derives a vault key client-side via Argon2id.
- Vault data is encrypted client-side using AES-256-GCM with a unique random nonce per encryption.
- The backend stores only:
  - user email
  - Argon2-hashed login password
  - encrypted vault blob
  - per-user vault salt

## Components

- `backend/`: FastAPI API, SQLAlchemy models, JWT auth, encrypted vault storage
- `frontend/`: React + Vite + Tailwind web UI
- `extension/`: Chrome extension for save/autofill/sync
- `shared/crypto/`: shared encrypted vault schema, browser crypto helpers, Python verification helpers

## Quick Start

### 1. Run with Docker

```bash
docker compose up --build
```

Services:

- Frontend: `http://localhost:5173`
- Backend API: `http://localhost:8000`
- PostgreSQL: `localhost:5432`

### 2. Load the Extension

1. Open Chrome and go to `chrome://extensions`
2. Enable Developer mode
3. Click `Load unpacked`
4. Select the `extension/` directory

## Environment

Backend environment variables are defined in `backend/.env.example`.

## Contributing and Security

- Contribution guide: [CONTRIBUTING.md](./CONTRIBUTING.md)
- Security reporting policy: [SECURITY.md](./SECURITY.md)

## Local Development

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

## API

### Auth

- `POST /auth/register`
- `POST /auth/login`

### Vault

- `GET /vault`
- `POST /vault`

`POST /vault` accepts the encrypted vault blob and replaces the stored vault.

## Vault Format

The vault is encrypted as a single JSON blob and stored as:

```json
{
  "version": 1,
  "kdf": {
    "algorithm": "argon2id",
    "salt": "<base64>",
    "memoryCost": 65536,
    "timeCost": 3,
    "parallelism": 1,
    "length": 32
  },
  "encryption": {
    "algorithm": "AES-256-GCM",
    "nonce": "<base64>",
    "ciphertext": "<base64>"
  },
  "updatedAt": "2026-03-27T00:00:00Z"
}
```

## Security Notes

- Login password hashing is separate from vault encryption.
- JWTs are used for API authentication only.
- Sensitive plaintext is never persisted or logged by the server.
- The frontend and extension auto-lock after inactivity.
- All cryptographic randomness uses secure platform RNGs.

## Production Notes

- Put the API behind HTTPS and a reverse proxy.
- Set secure cookie/CORS/origin policy for your deployment.
- Rotate JWT secrets and store them in a secrets manager.
- Consider CSP, SRI, and extension hardening before public deployment.

## Testing

This repository includes runnable application code and basic sanity checks can be performed by starting the stack and exercising registration, login, save, sync, unlock, and autofill flows manually.

CI currently verifies:

- backend dependency install and Python compile/import checks
- frontend dependency install and production build
- extension manifest sanity checks
