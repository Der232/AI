from __future__ import annotations

import csv
import random
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.metrics import accuracy_score, precision_recall_fscore_support
from sklearn.model_selection import train_test_split

from ..database import Base, SessionLocal, engine
from ..models import Disease, DiseaseMedicine, DiseaseSymptom, ModelVersion, Symptom


ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
MODEL_DIR = ROOT / "model_store"
DATASET_PATH = DATA_DIR / "symptom_disease.csv"
MODEL_PATH = MODEL_DIR / "active.joblib"
MINIMUM_ACCURACY = 0.80
MODEL_BUNDLE: dict | None = None


def _dataset_from_knowledge(db) -> tuple[list[str], list[str], np.ndarray]:
    symptoms = (
        db.query(Symptom)
        .filter(Symptom.is_active.is_(True))
        .order_by(Symptom.name)
        .all()
    )

    diseases = (
        db.query(Disease)
        .filter(Disease.is_active.is_(True))
        .order_by(Disease.name)
        .all()
    )

    feature_names = [symptom.name for symptom in symptoms]

    if not feature_names or not diseases:
        return feature_names, [], np.empty(
            (0, len(feature_names)), dtype=np.int8
        )

    symptom_index = {
        symptom.id: feature_names.index(symptom.name)
        for symptom in symptoms
    }

    rows: list[list[int]] = []
    labels: list[str] = []
    rng = random.Random(179223)

    for disease in diseases:
        mappings = (
            db.query(DiseaseSymptom)
            .filter(
                DiseaseSymptom.disease_id == disease.id,
                DiseaseSymptom.symptom.has(Symptom.is_active.is_(True)),
            )
            .all()
        )

        weights = {
            mapping.symptom_id: float(mapping.weight)
            for mapping in mappings
        }

        if not weights:
            continue

        for _ in range(240):
            row = [0] * len(feature_names)

            for symptom_id, column in symptom_index.items():
                probability = weights.get(symptom_id, 0.025)

                if rng.random() < probability:
                    row[column] = 1
                elif rng.random() < 0.045:
                    row[column] = 1

            rows.append(row)
            labels.append(disease.name)

    return feature_names, labels, np.asarray(rows, dtype=np.int8)


def _write_dataset(feature_names: list[str], labels: list[str], rows: np.ndarray) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    with DATASET_PATH.open("w", newline="", encoding="utf-8") as csv_file:
        writer = csv.writer(csv_file)
        writer.writerow([*feature_names, "disease"])
        for row, label in zip(rows, labels, strict=True):
            writer.writerow([*row.tolist(), label])


def train_model(db, *, require_threshold: bool = False) -> dict:
    global MODEL_BUNDLE

    feature_names, labels, rows = _dataset_from_knowledge(db)
    if len(labels) < 10 or len(set(labels)) < 2:
        raise ValueError("Add symptoms to at least two diseases before training.")
    _write_dataset(feature_names, labels, rows)
    x_train, x_test, y_train, y_test = train_test_split(
        rows, np.asarray(labels), test_size=0.2, random_state=42, stratify=labels
    )
    model = RandomForestClassifier(
        n_estimators=140,
        max_depth=14,
        min_samples_leaf=2,
        class_weight="balanced",
        random_state=42,
    )
    model.fit(x_train, y_train)
    predicted = model.predict(x_test)
    accuracy = float(accuracy_score(y_test, predicted))
    precision, recall, f1, _ = precision_recall_fscore_support(
        y_test, predicted, average="macro", zero_division=0
    )
    probabilities = model.predict_proba(x_test)
    top3_accuracy = float(np.mean([
        truth in model.classes_[np.argsort(row)[-3:]]
        for truth, row in zip(y_test, probabilities, strict=True)
    ]))
    metrics = {
        "accuracy": accuracy,
        "precision": float(precision),
        "recall": float(recall),
        "f1": float(f1),
        "top3_accuracy": top3_accuracy,
        "n_samples": len(labels),
    }
    version = f"rf-{datetime.now(timezone.utc).strftime('%Y%m%d-%H%M%S')}"
    if require_threshold and accuracy < MINIMUM_ACCURACY:
        return {"version": version, "activated": False, **metrics}

    MODEL_DIR.mkdir(parents=True, exist_ok=True)
    bundle = {"model": model, "feature_names": feature_names, "version": version}
    joblib.dump(bundle, MODEL_PATH)
    if accuracy >= MINIMUM_ACCURACY:
        db.query(ModelVersion).update({"is_active": False})
    version_row = ModelVersion(
        version=version,
        file_path=str(MODEL_PATH),
        accuracy=accuracy,
        precision=float(precision),
        recall=float(recall),
        f1=float(f1),
        top3_accuracy=top3_accuracy,
        is_active=accuracy >= MINIMUM_ACCURACY,
        n_samples=len(labels),
    )
    db.add(version_row)
    db.commit()
    if version_row.is_active:
        MODEL_BUNDLE = bundle
    return {"version": version, "activated": version_row.is_active, **metrics}


def load_model(db=None) -> bool:
    global MODEL_BUNDLE
    if MODEL_PATH.exists():
        try:
            MODEL_BUNDLE = joblib.load(MODEL_PATH)
            return True
        except (OSError, ValueError, EOFError):
            MODEL_BUNDLE = None
    if db is not None:
        active = db.query(ModelVersion).filter_by(is_active=True).order_by(ModelVersion.trained_at.desc()).first()
        if active and Path(active.file_path).exists():
            try:
                MODEL_BUNDLE = joblib.load(active.file_path)
                return True
            except (OSError, ValueError, EOFError):
                MODEL_BUNDLE = None
    return False


def predict(symptom_names: list[str], db) -> tuple[list[tuple[Disease, float]], bool]:
    diseases = (
    db.query(Disease)
    .filter(Disease.is_active.is_(True))
    .all()
)
    if not symptom_names or not diseases:
        return [], MODEL_BUNDLE is not None
    if MODEL_BUNDLE is not None:
        feature_names = MODEL_BUNDLE["feature_names"]
        vector = np.asarray([[int(name in symptom_names) for name in feature_names]], dtype=np.int8)
        model = MODEL_BUNDLE["model"]
        probabilities = model.predict_proba(vector)[0]
        disease_map = {disease.name: disease for disease in diseases}
        ranked = sorted(
            ((disease_map[label], float(probability)) for label, probability in zip(model.classes_, probabilities, strict=True) if label in disease_map),
            key=lambda pair: pair[1],
            reverse=True,
        )
        return ranked[:3], True

    matched = set(symptom_names)
    scores: list[tuple[Disease, float]] = []
    for disease in diseases:
        mappings = (
    db.query(DiseaseSymptom)
    .filter_by(disease_id=disease.id)
    .filter(DiseaseSymptom.symptom.has(Symptom.is_active.is_(True)))
    .all()
)
        score = sum(mapping.weight for mapping in mappings if mapping.symptom.name in matched)
        if score > 0:
            scores.append((disease, score))
    total = sum(score for _, score in scores) or 1
    return sorted(
        ((disease, score / total) for disease, score in scores),
        key=lambda pair: pair[1],
        reverse=True,
    )[:3], False


def current_metrics(db) -> dict:
    active = db.query(ModelVersion).filter_by(is_active=True).order_by(ModelVersion.trained_at.desc()).first()
    if active:
        return {
            "version": active.version,
            "model_type": "RandomForestClassifier",
            "accuracy": active.accuracy,
            "precision": active.precision,
            "recall": active.recall,
            "f1": active.f1,
            "top3_accuracy": active.top3_accuracy,
            "trained_at": active.trained_at,
            "is_limited_mode": False,
        }
    return {
        "version": "rule-based",
        "model_type": "Weighted symptom matcher",
        "accuracy": 0,
        "precision": 0,
        "recall": 0,
        "f1": 0,
        "top3_accuracy": 0,
        "trained_at": datetime.now(timezone.utc),
        "is_limited_mode": True,
    }


if __name__ == "__main__":
    Base.metadata.create_all(engine)
    with SessionLocal() as session:
        from ..seed_data import seed_core_data
        seed_core_data(session)
        print(train_model(session))
