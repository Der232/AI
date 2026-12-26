import getpass
from sqlalchemy.orm import Session
from backend.database import engine
from backend.models import User
from backend.security import verify_password

username = input("Username (admin): ").strip()
password = getpass.getpass("Enter your password (hidden): ")

with Session(engine) as db:
    user = db.query(User).filter(User.username.ilike(username)).first()

    if user is None:
        print("Account not found.")
    else:
        print("Account active:", user.is_active)
        print("Password matches:", verify_password(password, user.password_hash))
