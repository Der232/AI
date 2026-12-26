from __future__ import annotations

import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from backend.database import Base, SessionLocal, engine
from backend.ml.train import train_model
from backend.seed_data import seed_core_data


def main() -> None:
    if not os.getenv("ADMIN_PASSWORD"):
        raise SystemExit("Set ADMIN_PASSWORD before running the seed script.")
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_core_data(db)
        metrics = train_model(db)
    print(
        f"Seed complete. Synthetic training rows: {metrics['n_samples']}; "
        f"model activated: {metrics['activated']}."
    )
    if not os.getenv("DEMO_PASSWORD"):
        print("Set DEMO_PASSWORD and run this script again to create demo patient and pharmacist accounts.")


if __name__ == "__main__":
    main()
