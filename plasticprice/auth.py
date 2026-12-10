"""
JP authentication: register, login (JWT) and current-user lookup.

Needs two things:
  1. pip install PyJWT            (already added to requirements.txt)
  2. JWT_SECRET environment variable (set it in Render; any long random string)
"""
import hashlib
import hmac
import os
import re
import secrets
import time

import jwt
from fastapi import APIRouter, Header, HTTPException
from pydantic import BaseModel

from database import get_connection

router = APIRouter(prefix="/auth", tags=["auth"])

JWT_ALGORITHM = "HS256"
TOKEN_LIFETIME_SECONDS = 7 * 24 * 3600
EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


class Credentials(BaseModel):
    email: str
    password: str


def _secret() -> str:
    secret = os.environ.get("JWT_SECRET")
    if not secret:
        raise HTTPException(status_code=500, detail="Server is missing JWT_SECRET.")
    return secret


def _hash_password(password: str, salt: bytes | None = None) -> str:
    salt = salt or secrets.token_bytes(16)
    digest = hashlib.scrypt(password.encode(), salt=salt, n=2**14, r=8, p=1)
    return f"{salt.hex()}${digest.hex()}"


def _verify_password(password: str, stored: str) -> bool:
    salt_hex, digest_hex = stored.split("$")
    check = _hash_password(password, bytes.fromhex(salt_hex)).split("$")[1]
    return hmac.compare_digest(check, digest_hex)


def _ensure_table(cur) -> None:
    cur.execute(
        """
        CREATE TABLE IF NOT EXISTS users (
            id SERIAL PRIMARY KEY,
            email TEXT UNIQUE NOT NULL,
            password_hash TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT NOW()
        )
        """
    )


def _make_token(user_id: int, email: str) -> str:
    now = int(time.time())
    payload = {"sub": str(user_id), "email": email, "iat": now, "exp": now + TOKEN_LIFETIME_SECONDS}
    return jwt.encode(payload, _secret(), algorithm=JWT_ALGORITHM)


def _clean(creds: Credentials) -> tuple[str, str]:
    email = creds.email.strip().lower()
    if not EMAIL_RE.match(email):
        raise HTTPException(status_code=422, detail="Enter a valid email address.")
    return email, creds.password


@router.post("/register")
def register(creds: Credentials):
    email, password = _clean(creds)
    if len(password) < 8:
        raise HTTPException(status_code=422, detail="Password must be at least 8 characters.")
    conn = get_connection()
    try:
        with conn, conn.cursor() as cur:
            _ensure_table(cur)
            cur.execute("SELECT 1 FROM users WHERE email = %s", (email,))
            if cur.fetchone():
                raise HTTPException(status_code=409, detail="An account with this email already exists.")
            cur.execute(
                "INSERT INTO users (email, password_hash) VALUES (%s, %s) RETURNING id",
                (email, _hash_password(password)),
            )
            user_id = cur.fetchone()[0]
    finally:
        conn.close()
    return {"access_token": _make_token(user_id, email), "user": {"email": email}}


@router.post("/login")
def login(creds: Credentials):
    email, password = _clean(creds)
    conn = get_connection()
    try:
        with conn, conn.cursor() as cur:
            _ensure_table(cur)
            cur.execute("SELECT id, password_hash FROM users WHERE email = %s", (email,))
            row = cur.fetchone()
    finally:
        conn.close()
    if not row or not _verify_password(password, row[1]):
        raise HTTPException(status_code=401, detail="Wrong email or password.")
    return {"access_token": _make_token(row[0], email), "user": {"email": email}}


@router.get("/me")
def me(authorization: str = Header(default="")):
    token = authorization.removeprefix("Bearer ").strip()
    try:
        data = jwt.decode(token, _secret(), algorithms=[JWT_ALGORITHM])
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Log in again.")
    return {"user": {"email": data["email"]}}
