
import os
import hmac
import hashlib
import secrets
import base64
from datetime import datetime, timedelta

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from .database import get_db
from .models import User

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

SECRET_KEY = os.getenv(
    "RETAILAI_SECRET_KEY",
    "retailai-development-secret-change-before-deployment"
)


def hash_password(password):
    salt = secrets.token_hex(16)
    hashed = hashlib.pbkdf2_hmac(
        "sha256", password.encode(), salt.encode(), 200000
    ).hex()
    return f"{salt}${hashed}"


def verify_password(password, stored):
    try:
        salt, original_hash = stored.split("$")
        new_hash = hashlib.pbkdf2_hmac(
            "sha256", password.encode(), salt.encode(), 200000
        ).hex()
        return hmac.compare_digest(new_hash, original_hash)
    except Exception:
        return False


def create_token(user_id):
    expiry = int((datetime.utcnow() + timedelta(hours=12)).timestamp())
    payload = f"{user_id}:{expiry}".encode()
    encoded = base64.urlsafe_b64encode(payload).decode().rstrip("=")

    signature = hmac.new(
        SECRET_KEY.encode(), encoded.encode(), hashlib.sha256
    ).hexdigest()

    return f"{encoded}.{signature}"


def verify_token(token):
    try:
        encoded, signature = token.split(".")

        expected = hmac.new(
            SECRET_KEY.encode(), encoded.encode(), hashlib.sha256
        ).hexdigest()

        if not hmac.compare_digest(signature, expected):
            return None

        padded = encoded + "=" * (-len(encoded) % 4)
        payload = base64.urlsafe_b64decode(padded).decode()
        user_id, expiry = payload.split(":")

        if int(expiry) < int(datetime.utcnow().timestamp()):
            return None

        return int(user_id)

    except Exception:
        return None


class LoginRequest(BaseModel):
    username: str
    password: str


class AdminSetup(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    username: str = Field(min_length=3, max_length=50)
    password: str = Field(min_length=8)


class UserCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    username: str = Field(min_length=3, max_length=50)
    password: str = Field(min_length=8)
    role: str


@router.get("/status")
def auth_status(db: Session = Depends(get_db)):
    return {"needs_setup": db.query(User).count() == 0}


@router.post("/setup-admin")
def setup_admin(data: AdminSetup, db: Session = Depends(get_db)):
    if db.query(User).count() > 0:
        raise HTTPException(403, "Admin account already exists")

    existing = db.query(User).filter(
        User.username == data.username.strip()
    ).first()

    if existing:
        raise HTTPException(400, "Username already exists")

    user = User(
        full_name=data.full_name.strip(),
        username=data.username.strip(),
        password_hash=hash_password(data.password),
        role="Admin",
        is_active=1
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return {
        "access_token": create_token(user.id),
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "username": user.username,
            "role": user.role
        }
    }


@router.post("/login")
def login(data: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(
        User.username == data.username.strip()
    ).first()

    if not user or not verify_password(data.password, user.password_hash):
        raise HTTPException(401, "Invalid username or password")

    if not user.is_active:
        raise HTTPException(403, "This account has been deactivated")

    return {
        "access_token": create_token(user.id),
        "user": {
            "id": user.id,
            "full_name": user.full_name,
            "username": user.username,
            "role": user.role
        }
    }


@router.get("/me")
def get_current_user(request: Request):
    user = request.state.user
    return {
        "id": user.id,
        "full_name": user.full_name,
        "username": user.username,
        "role": user.role
    }


@router.get("/users")
def get_users(db: Session = Depends(get_db)):
    users = db.query(User).order_by(User.id).all()

    return [
        {
            "id": user.id,
            "full_name": user.full_name,
            "username": user.username,
            "role": user.role,
            "is_active": bool(user.is_active)
        }
        for user in users
    ]


@router.post("/users")
def create_user(data: UserCreate, db: Session = Depends(get_db)):
    if data.role not in ["Manager", "Staff"]:
        raise HTTPException(400, "Role must be Manager or Staff")

    username = data.username.strip()

    if db.query(User).filter(User.username == username).first():
        raise HTTPException(400, "Username already exists")

    user = User(
        full_name=data.full_name.strip(),
        username=username,
        password_hash=hash_password(data.password),
        role=data.role,
        is_active=1
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    return {"message": "User created successfully", "id": user.id}


@router.patch("/users/{user_id}/status")
def update_user_status(
    user_id: int,
    db: Session = Depends(get_db)
):
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(404, "User not found")

    if user.role == "Admin":
        raise HTTPException(400, "Admin account cannot be deactivated here")

    user.is_active = 0 if user.is_active else 1
    db.commit()

    return {
        "message": "User status updated",
        "is_active": bool(user.is_active)
    }
