"""
Reference helpers for backend-side validation and interoperability.

The backend does not derive vault keys or decrypt vault data during normal
operation. These utilities exist only as a reference implementation for the
shared crypto contract and for future offline tooling/tests.
"""

import base64
import json
import os
from typing import Any

from argon2.low_level import Type, hash_secret_raw
from cryptography.hazmat.primitives.ciphers.aead import AESGCM


def random_salt(size: int = 16) -> str:
    return base64.b64encode(os.urandom(size)).decode("utf-8")


def derive_vault_key(master_password: str, salt_b64: str, memory_cost: int, time_cost: int, parallelism: int) -> bytes:
    salt = base64.b64decode(salt_b64)
    return hash_secret_raw(
        secret=master_password.encode("utf-8"),
        salt=salt,
        time_cost=time_cost,
        memory_cost=memory_cost,
        parallelism=parallelism,
        hash_len=32,
        type=Type.ID,
    )


def encrypt_vault(vault: dict[str, Any], key: bytes) -> dict[str, str]:
    nonce = os.urandom(12)
    aesgcm = AESGCM(key)
    plaintext = json.dumps(vault, separators=(",", ":")).encode("utf-8")
    ciphertext = aesgcm.encrypt(nonce, plaintext, None)
    return {
        "nonce": base64.b64encode(nonce).decode("utf-8"),
        "ciphertext": base64.b64encode(ciphertext).decode("utf-8"),
    }


def decrypt_vault(ciphertext_b64: str, nonce_b64: str, key: bytes) -> dict[str, Any]:
    aesgcm = AESGCM(key)
    plaintext = aesgcm.decrypt(base64.b64decode(nonce_b64), base64.b64decode(ciphertext_b64), None)
    return json.loads(plaintext.decode("utf-8"))
