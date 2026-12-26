from __future__ import annotations

import re

from rapidfuzz import fuzz, process
from sqlalchemy.orm import Session

from .models import (
    AppSetting,
    Disease,
    DiseaseMedicine,
    DrugInteraction,
    InventoryItem,
    Medicine,
    PharmacyProfile,
    Symptom,
)


DISCLAIMER = "This tool provides general information only and is not a substitute for professional medical advice, diagnosis or treatment."
STOP_WORDS = {"have", "has", "had", "feel", "feeling", "with", "and", "the", "a", "an", "i", "am", "my", "of", "for", "to", "is", "are", "been", "some", "very"}


def parse_symptoms(db: Session, text: str) -> tuple[list[Symptom], list[str]]:
    vocabulary = (
    db.query(Symptom)
    .filter(Symptom.is_active.is_(True))
    .all()
)
    source = text.lower().replace("’", "'")
    padded = f" {re.sub(r'[^a-z0-9]+', ' ', source).strip()} "
    recognized: dict[str, Symptom] = {}
    aliases: list[tuple[str, Symptom]] = []

    for symptom in vocabulary:
        terms = [symptom.name, *(symptom.synonyms or [])]
        for term in terms:
            alias = re.sub(r"[^a-z0-9]+", " ", term.lower()).strip()
            if alias:
                aliases.append((alias, symptom))
                if f" {alias} " in padded:
                    recognized[symptom.id] = symptom

    # Fuzzy matching is a fallback for misspellings; exact phrases always win.
    if not recognized:
        tokens = padded.strip().split()
        windows = [" ".join(tokens[start:end]) for start in range(len(tokens)) for end in range(start + 1, min(start + 4, len(tokens) + 1))]
        alias_lookup = {alias: symptom for alias, symptom in aliases}
        for window in windows:
            best = process.extractOne(window, list(alias_lookup), scorer=fuzz.ratio, score_cutoff=84)
            if best:
                symptom = alias_lookup[best[0]]
                recognized[symptom.id] = symptom

    matched_names = [symptom.name.lower() for symptom in recognized.values()]
    words = [word for word in re.findall(r"[a-z]{4,}", source) if word not in STOP_WORDS]
    canonical_terms = {
        word
        for alias, _ in aliases
        for word in alias.split()
    }
    unrecognized = []
    for word in words:
        if word in canonical_terms or word in unrecognized:
            continue
        if any(fuzz.ratio(word, alias) >= 86 for alias in canonical_terms if len(alias) >= 4):
            continue
        unrecognized.append(word)
    return list(recognized.values()), unrecognized[:8]


def emergency_symptoms(symptoms: list[Symptom]) -> list[str]:
    return [symptom.name for symptom in symptoms if symptom.emergency_level == 2]


def emergency_number(db: Session) -> str:
    setting = db.get(AppSetting, "emergency_number")
    return str(setting.value) if setting else "907"


def check_interactions(db: Session, medicine_ids: list[str]) -> list[dict]:
    unique_ids = list(dict.fromkeys(medicine_ids))
    if len(unique_ids) < 2:
        return []
    medicines = {item.id: item for item in db.query(Medicine).filter(Medicine.id.in_(unique_ids)).all()}
    findings: list[dict] = []
    for index, first_id in enumerate(unique_ids):
        for second_id in unique_ids[index + 1:]:
            a_id, b_id = sorted((first_id, second_id))
            row = db.query(DrugInteraction).filter_by(medicine_a_id=a_id, medicine_b_id=b_id).first()
            if row and first_id in medicines and second_id in medicines:
                findings.append({
                    "a": medicines[first_id].generic_name,
                    "b": medicines[second_id].generic_name,
                    "severity": row.severity,
                    "description": row.description,
                    "management": row.management,
                })
    return findings


def check_named_interactions(db: Session, names: list[str]) -> list[dict]:
    lowered = {name.strip().lower() for name in names if name.strip()}
    medicines = db.query(Medicine).all()
    selected = [
        medicine for medicine in medicines
        if medicine.generic_name.lower() in lowered
        or any(brand.lower() in lowered for brand in (medicine.brand_names or []))
    ]
    return check_interactions(db, [medicine.id for medicine in selected])


def safe_medicine_recommendations(
    db: Session,
    disease: Disease,
    *,
    allergies: list[str],
    pregnant: bool,
    age_group: str,
    current_medications: list[str],
) -> tuple[list[dict], list[dict], list[str]]:
    mappings = (
        db.query(DiseaseMedicine)
        .filter(
            DiseaseMedicine.disease_id == disease.id,
            DiseaseMedicine.review_status == "approved",
        )
        .order_by(DiseaseMedicine.priority.asc())
        .all()
    )
    allergies_text = [item.strip().lower() for item in allergies if item.strip()]
    current = [item.strip() for item in current_medications if item.strip()]
    selected: list[tuple[Medicine, str]] = []
    safety_notes: list[str] = []
    interaction_findings: list[dict] = []
    ranked = {"A": 0, "B": 1, "C": 2}
    mappings.sort(key=lambda item: (item.priority, ranked.get(item.evidence_level, 3)))

    for mapping in mappings:
        medicine = mapping.medicine
        if medicine.medicine_type not in {"OTC", "HOME_REMEDY"}:
            safety_notes.append(f"{medicine.generic_name} is not an over-the-counter option; consult a clinician.")
            continue
        contraindications = [item.lower() for item in (medicine.contraindications or [])]
        medicine_names = [medicine.generic_name.lower(), *(item.lower() for item in (medicine.brand_names or []))]
        allergy_conflict = any(
            allergy in medicine_name or medicine_name in allergy
            or any(
                term != "pregnancy" and (term in allergy or allergy in term)
                for term in contraindications
            )
            for allergy in allergies_text
            for medicine_name in medicine_names
        )
        if allergy_conflict:
            safety_notes.append(f"{medicine.generic_name} was excluded because of a possible allergy or contraindication.")
            continue
        if pregnant and any("pregnancy" in item for item in contraindications):
            safety_notes.append(f"{medicine.generic_name} was excluded because pregnancy safety needs clinician review.")
            continue

        candidate_names = [medicine.generic_name, *current, *(item.generic_name for item, _ in selected)]
        findings = check_named_interactions(db, candidate_names)
        related = [
            item for item in findings
            if medicine.generic_name.lower() in {item["a"].lower(), item["b"].lower()}
        ]
        major = [item for item in related if item["severity"] == "major"]
        if major:
            interaction_findings.extend(related)
            safety_notes.append(f"{medicine.generic_name} was withheld because a major interaction is known or may be present.")
            continue
        interaction_findings.extend(related)
        selected.append((medicine, mapping.evidence_level))
        if len(selected) >= 3:
            break

    result = []
    for medicine, evidence in selected:
        dosage = medicine.dosage_elderly if age_group == "elderly" and medicine.dosage_elderly else medicine.dosage_adult
        result.append({
            "name": medicine.generic_name,
            "form": medicine.form,
            "dosage": dosage,
            "usage": medicine.usage_instructions,
            "precautions": medicine.precautions,
            "side_effects": medicine.side_effects or [],
            "evidence_level": evidence,
        })
    unique_findings = {
        tuple(sorted((item["a"].lower(), item["b"].lower()))): item
        for item in interaction_findings
    }
    nearby = []
    if selected:
        pharmacy_rows = (
            db.query(PharmacyProfile, Medicine, InventoryItem)
            .join(InventoryItem, InventoryItem.pharmacy_id == PharmacyProfile.id)
            .join(Medicine, Medicine.id == InventoryItem.medicine_id)
            .filter(
                PharmacyProfile.status == "approved",
                InventoryItem.quantity > 0,
                Medicine.id.in_([medicine.id for medicine, _ in selected]),
            )
            .all()
        )
        for pharmacy, medicine, _item in pharmacy_rows:
            if any(medicine.generic_name == result_item["name"] for result_item in result) and not any(existing["name"] == pharmacy.pharmacy_name for existing in nearby):
                nearby.append({"name": pharmacy.pharmacy_name, "area": pharmacy.area, "phone": pharmacy.phone})
    if not result:
        safety_notes.append("No safe OTC option was found in this prototype's knowledge base.")
    return result, list(unique_findings.values()), safety_notes


def diagnosis_description(disease: Disease) -> dict:
    return {
        "disease": disease.name,
        "probability": 0.0,
        "description": disease.description,
        "severity": disease.severity_level,
        "requires_doctor": disease.requires_doctor,
        "home_care_advice": disease.home_care_advice,
    }
