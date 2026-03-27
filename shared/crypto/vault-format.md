# Shared Vault Format

The browser clients encrypt the entire vault as one JSON blob.

Plaintext vault shape:

```json
{
  "entries": [
    {
      "id": "uuid",
      "site": "example.com",
      "url": "https://example.com/login",
      "username": "user@example.com",
      "password": "secret",
      "notes": "",
      "createdAt": "2026-03-27T00:00:00.000Z",
      "updatedAt": "2026-03-27T00:00:00.000Z"
    }
  ]
}
```

Encrypted vault payload shape is defined in `schema.json`.
