from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class RegisterRequest(BaseModel):
    email: EmailStr
    login_password: str = Field(min_length=12, max_length=256)


class LoginRequest(BaseModel):
    email: EmailStr
    login_password: str = Field(min_length=12, max_length=256)


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class KdfParams(BaseModel):
    algorithm: str
    salt: str = Field(min_length=16, max_length=512)
    memoryCost: int = Field(ge=8192, le=1048576)
    timeCost: int = Field(ge=1, le=10)
    parallelism: int = Field(ge=1, le=8)
    length: int = Field(ge=32, le=32)

    @field_validator("algorithm")
    @classmethod
    def validate_algorithm(cls, value: str) -> str:
        if value != "argon2id":
            raise ValueError("Unsupported KDF algorithm")
        return value


class EncryptionParams(BaseModel):
    algorithm: str
    nonce: str = Field(min_length=12, max_length=128)
    ciphertext: str = Field(min_length=16)

    @field_validator("algorithm")
    @classmethod
    def validate_algorithm(cls, value: str) -> str:
        if value != "AES-256-GCM":
            raise ValueError("Unsupported encryption algorithm")
        return value


class VaultPayload(BaseModel):
    version: int = Field(ge=1, le=1)
    kdf: KdfParams
    encryption: EncryptionParams
    updatedAt: datetime


class VaultResponse(BaseModel):
    vault: VaultPayload | None


class VaultSaveRequest(BaseModel):
    vault: VaultPayload


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: str
    email: EmailStr
