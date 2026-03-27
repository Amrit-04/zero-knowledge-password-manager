# Contributing

Thanks for contributing.

## Development Setup

1. Start the backend and database.
2. Start the frontend.
3. Load the unpacked extension in Chrome.
4. Verify the full encrypted-vault flow before submitting changes that touch auth, sync, or crypto.

## Ground Rules

- Never commit secrets, plaintext credentials, or sample master passwords.
- Do not weaken the zero-knowledge boundary.
- Do not replace Argon2id or AES-256-GCM with custom or fallback crypto.
- Keep backend changes limited to auth, storage, validation, and transport. Vault decryption must remain client-side.

## Before Opening a PR

- Run the backend compile check.
- Run the frontend production build.
- Manually test any affected flows.
- Document tradeoffs, especially for security-sensitive changes.
