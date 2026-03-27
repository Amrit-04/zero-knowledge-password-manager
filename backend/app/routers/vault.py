import json

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from ..database import get_db
from ..deps import get_current_user
from ..models import User
from ..schemas import VaultPayload, VaultResponse, VaultSaveRequest


router = APIRouter(prefix="/vault", tags=["vault"])


@router.get("", response_model=VaultResponse)
def get_vault(current_user: User = Depends(get_current_user)) -> VaultResponse:
    vault = None
    if current_user.vault_blob:
        vault = VaultPayload.model_validate_json(current_user.vault_blob)
    return VaultResponse(vault=vault)


@router.post("", response_model=VaultResponse)
def save_vault(
    payload: VaultSaveRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> VaultResponse:
    current_user.vault_blob = json.dumps(payload.vault.model_dump(mode="json"))
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return VaultResponse(vault=payload.vault)
