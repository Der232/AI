from __future__ import annotations

import os
from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from pwdlib import PasswordHash
from sqlalchemy.orm import Session

from .database import get_db
from .models import DoctorProfile, PharmacyProfile, User


ALGORITHM = "HS256"
TOKEN_SCHEME = HTTPBearer(auto_error=False)
password_hash = PasswordHash.recommended()
secret_key = os.getenv("SESSION_SECRET") or os.getenv("JWT_SECRET")
if not secret_key:
    if os.getenv("NODE_ENV") == "production":
        raise RuntimeError("SESSION_SECRET must be configured in production.")
    secret_key = "development-only-change-before-production"


def hash_password(password: str) -> str:
    return password_hash.hash(password)


def verify_password(password: str, hashed: str) -> bool:
    try:
        return password_hash.verify(password, hashed)
    except (ValueError, TypeError):
        return False


def create_access_token(user: User) -> str:
    lifetime = timedelta(hours=8) if user.role == "admin" else timedelta(days=7)
    expires = datetime.now(timezone.utc) + lifetime
    return jwt.encode(
        {"sub": user.id, "role": user.role, "exp": expires},
        secret_key,
        algorithm=ALGORITHM,
    )


def current_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(TOKEN_SCHEME)],
    db: Annotated[Session, Depends(get_db)],
) -> User:
    if credentials is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Sign in to continue.")
    try:
        payload = jwt.decode(credentials.credentials, secret_key, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
    except JWTError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Your session has expired. Sign in again.") from exc
    user = db.get(User, user_id) if user_id else None
    if user is None or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Account is unavailable.")
    return user


def optional_user(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(TOKEN_SCHEME)],
    db: Annotated[Session, Depends(get_db)],
) -> User | None:
    if credentials is None:
        return None
    try:
        payload = jwt.decode(credentials.credentials, secret_key, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
    except JWTError:
        return None
    user = db.get(User, user_id) if user_id else None
    return user if user and user.is_active else None


def require_role(*roles: str):
    def dependency(user: Annotated[User, Depends(current_user)]) -> User:
        if user.role not in roles:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You do not have permission to do this.")
        return user
    return dependency


def approved_pharmacy(
    user: Annotated[User, Depends(require_role("pharmacist"))],
    db: Annotated[Session, Depends(get_db)],
) -> tuple[User, PharmacyProfile]:
    profile = db.query(PharmacyProfile).filter_by(user_id=user.id).first()
    if profile is None or profile.status != "approved":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Your pharmacy account is awaiting admin approval.")
    return user, profile


def approved_doctor(
    user: Annotated[User, Depends(require_role("doctor"))],
    db: Annotated[Session, Depends(get_db)],
) -> tuple[User, DoctorProfile]:
    profile = db.query(DoctorProfile).filter_by(user_id=user.id).first()
    if profile is None or profile.status != "approved":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your doctor account is awaiting admin approval.",
        )
    return user, profile

