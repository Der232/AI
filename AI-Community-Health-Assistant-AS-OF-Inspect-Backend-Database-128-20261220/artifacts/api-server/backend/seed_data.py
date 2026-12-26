from __future__ import annotations

import os
import re

from sqlalchemy.orm import Session

from .models import (
    AppSetting,
    Disease,
    DiseaseMedicine,
    DiseaseSymptom,
    DrugInteraction,
    InventoryItem,
    Medicine,
    PharmacyProfile,
    Symptom,
    User,
)
from .security import hash_password


SYMPTOMS = [
    ("fever", "general", ["high temperature", "hot", "feverish"], 0),
    ("chills", "general", ["shivering", "shivers"], 0),
    ("headache", "neurological", ["head pain", "migraine"], 0),
    ("sweating", "general", ["sweats"], 0),
    ("vomiting", "digestive", ["throwing up", "being sick"], 0),
    ("cough", "respiratory", ["coughing"], 0),
    ("sneezing", "respiratory", ["sneeze"], 0),
    ("sore throat", "respiratory", ["throat pain"], 0),
    ("runny nose", "respiratory", ["nasal discharge"], 0),
    ("body aches", "musculoskeletal", ["body pain", "aches"], 0),
    ("fatigue", "general", ["tiredness", "weakness"], 0),
    ("nausea", "digestive", ["queasy", "feeling sick"], 0),
    ("diarrhea", "digestive", ["loose stool", "loose stools"], 0),
    ("abdominal cramps", "digestive", ["stomach cramps", "stomach pain"], 0),
    ("loss of appetite", "digestive", ["poor appetite"], 0),
    ("muscle pain", "musculoskeletal", ["muscle aches"], 0),
    ("nasal congestion", "respiratory", ["blocked nose", "stuffy nose"], 0),
    ("shortness of breath", "respiratory", ["difficulty breathing", "breathlessness"], 2),
    ("chest pain", "cardiovascular", ["chest pressure", "pain in chest"], 2),
    ("loss of consciousness", "neurological", ["fainted", "unconscious"], 2),
    ("severe bleeding", "general", ["heavy bleeding", "uncontrolled bleeding"], 2),
    ("seizure", "neurological", ["convulsion", "fit"], 2),
    ("confusion", "neurological", ["disorientation", "very confused"], 1),
    ("stiff neck with fever", "neurological", ["neck stiffness with fever"], 1),
    ("rash", "dermatological", ["skin rash"], 0),
    ("dizziness", "neurological", ["lightheaded"], 0),
    ("painful urination", "urinary", ["pain when urinating", "burning urination"], 0),
    ("frequent urination", "urinary", ["urinating often"], 0),
    ("dehydration", "general", ["very thirsty", "dry mouth"], 1),
    ("joint pain", "musculoskeletal", ["painful joints"], 0),
    ("itchy eyes", "general", ["itching eyes"], 0),
]

DISEASES = [
    {
        "name": "Malaria",
        "category": "infectious",
        "severity": 3,
        "requires_doctor": True,
        "duration": "Varies; prompt testing is important.",
        "description": "Fever with chills can have many causes. Malaria is one possibility in areas where it occurs and needs a test and clinician assessment.",
        "home": "Rest, drink safe fluids, and seek testing promptly. Do not self-treat with antimalarial medicines.",
        "when": "Seek a clinic promptly for fever, especially if symptoms are severe, worsening, or recurring.",
        "symptoms": {"fever": .9, "chills": .85, "headache": .7, "sweating": .8, "vomiting": .6, "fatigue": .45},
        "medicines": [("Paracetamol", 1, "C"), ("Oral rehydration salts", 2, "B")],
    },
    {
        "name": "Common Cold",
        "category": "respiratory",
        "severity": 1,
        "requires_doctor": False,
        "duration": "Often improves over several days.",
        "description": "A mild viral respiratory illness is one possibility when a runny nose, sneezing, or sore throat are present.",
        "home": "Rest, drink fluids, and consider saline for nasal comfort.",
        "when": "Seek care for breathing difficulty, high or persistent fever, dehydration, or worsening symptoms.",
        "symptoms": {"cough": .65, "sneezing": .8, "sore throat": .65, "runny nose": .85, "nasal congestion": .7, "fever": .25, "fatigue": .3},
        "medicines": [("Saline nasal spray", 1, "B"), ("Cetirizine", 2, "B"), ("Paracetamol", 3, "A")],
    },
    {
        "name": "Influenza",
        "category": "respiratory",
        "severity": 2,
        "requires_doctor": False,
        "duration": "May last several days.",
        "description": "Influenza-like illness can cause sudden fever, aches, tiredness, and cough; testing may be needed.",
        "home": "Rest, drink fluids, and avoid close contact with others while feverish.",
        "when": "Seek care for shortness of breath, chest pain, confusion, dehydration, or worsening symptoms.",
        "symptoms": {"fever": .8, "body aches": .8, "fatigue": .75, "headache": .55, "cough": .65, "sore throat": .35, "chills": .55},
        "medicines": [("Paracetamol", 1, "A"), ("Oral rehydration salts", 2, "B")],
    },
    {
        "name": "Typhoid Fever",
        "category": "infectious",
        "severity": 3,
        "requires_doctor": True,
        "duration": "Needs professional assessment and treatment.",
        "description": "A prolonged fever with digestive symptoms needs clinical assessment; this tool cannot confirm typhoid.",
        "home": "Drink safe fluids and arrange a clinician visit. Do not start antibiotics without a clinician.",
        "when": "See a clinician promptly for persistent fever, abdominal pain, or worsening illness.",
        "symptoms": {"fever": .85, "headache": .6, "abdominal cramps": .6, "diarrhea": .45, "loss of appetite": .65, "fatigue": .55},
        "medicines": [("Oral rehydration salts", 1, "B"), ("Paracetamol", 2, "C")],
    },
    {
        "name": "Gastroenteritis",
        "category": "digestive",
        "severity": 2,
        "requires_doctor": False,
        "duration": "Often improves within a few days.",
        "description": "Stomach and bowel irritation can cause vomiting, diarrhea, and cramps. Many different causes are possible.",
        "home": "Take small, frequent sips of safe fluids. Oral rehydration solution can help replace fluid losses.",
        "when": "Seek care for blood in stool, severe pain, persistent vomiting, dehydration, or symptoms that are not improving.",
        "symptoms": {"nausea": .75, "vomiting": .75, "diarrhea": .85, "abdominal cramps": .7, "dehydration": .5, "fever": .25},
        "medicines": [("Oral rehydration salts", 1, "A"), ("Paracetamol", 2, "C")],
    },
    {
        "name": "Allergic Rhinitis",
        "category": "respiratory",
        "severity": 1,
        "requires_doctor": False,
        "duration": "Can recur with exposure to triggers.",
        "description": "Allergy-related nasal symptoms are one possible explanation for sneezing, congestion, and itchy eyes.",
        "home": "Avoid known triggers when practical and consider saline nasal care.",
        "when": "Get urgent help for swelling of the lips or tongue, wheezing, or trouble breathing.",
        "symptoms": {"sneezing": .8, "runny nose": .7, "nasal congestion": .65, "itchy eyes": .75},
        "medicines": [("Cetirizine", 1, "B"), ("Saline nasal spray", 2, "B")],
    },
    {
        "name": "Tension Headache",
        "category": "neurological",
        "severity": 1,
        "requires_doctor": False,
        "duration": "Varies.",
        "description": "A tension-type headache is one possible cause of a mild, familiar headache.",
        "home": "Rest, drink water, and take a break from activities that worsen discomfort.",
        "when": "Seek urgent help for a sudden severe headache, confusion, fainting, stiff neck with fever, or new weakness.",
        "symptoms": {"headache": .8, "muscle pain": .45, "fatigue": .35},
        "medicines": [("Paracetamol", 1, "C")],
    },
    {
        "name": "Urinary Tract Infection",
        "category": "urinary",
        "severity": 2,
        "requires_doctor": True,
        "duration": "Needs clinical assessment.",
        "description": "Painful or frequent urination can have several causes and should be assessed by a clinician.",
        "home": "Drink fluids as tolerated and arrange professional assessment. Do not use leftover antibiotics.",
        "when": "Seek prompt care for fever, back pain, pregnancy, or worsening symptoms.",
        "symptoms": {"painful urination": .85, "frequent urination": .75, "fever": .3},
        "medicines": [("Oral rehydration salts", 1, "C")],
    },
]

MEDICINES = [
    {
        "name": "Paracetamol", "type": "OTC", "form": "tablet",
        "adult": "Follow the package label; do not exceed the labelled daily maximum.",
        "elderly": "Ask a pharmacist or clinician about an appropriate dose.",
        "usage": "Use only as directed on the product label.",
        "contra": ["liver disease", "paracetamol allergy", "acetaminophen allergy", "alcohol misuse"],
        "side": ["Nausea (uncommon)"],
        "precautions": "Do not combine with other products containing paracetamol/acetaminophen. Medical content is provisional; confirm the label with a pharmacist.",
    },
    {
        "name": "Cetirizine", "type": "OTC", "form": "tablet",
        "adult": "Follow the package label.",
        "elderly": "Ask a clinician or pharmacist before use.",
        "usage": "Use only as directed on the product label.",
        "contra": ["cetirizine allergy"],
        "side": ["Drowsiness", "Dry mouth"],
        "precautions": "May cause drowsiness. Avoid driving if affected and ask a pharmacist about other medicines.",
    },
    {
        "name": "Oral rehydration salts", "type": "OTC", "form": "sachets",
        "adult": "Mix exactly as directed on the sachet.",
        "elderly": "Mix exactly as directed on the sachet.",
        "usage": "Use safe water and follow the packet instructions.",
        "contra": [],
        "side": [],
        "precautions": "Incorrect mixing can be harmful. Seek care for severe dehydration or persistent vomiting.",
    },
    {
        "name": "Saline nasal spray", "type": "HOME_REMEDY", "form": "spray",
        "adult": "Follow the package label.",
        "elderly": "Follow the package label.",
        "usage": "Use only as directed on the product label.",
        "contra": ["saline allergy"],
        "side": [],
        "precautions": "Use a clean product and do not share it with others.",
    },
    {
        "name": "Ibuprofen", "type": "OTC", "form": "tablet",
        "adult": "Follow the package label; use the lowest labelled dose for the shortest time.",
        "elderly": "Ask a pharmacist or clinician before use.",
        "usage": "Use only as directed on the product label, with food if the label advises.",
        "contra": ["pregnancy", "stomach ulcer", "kidney disease", "nsaid allergy"],
        "side": ["Stomach upset"],
        "precautions": "Avoid combining with other NSAIDs. Ask a clinician or pharmacist if you have a chronic condition or take blood thinners.",
    },
    {
        "name": "Naproxen", "type": "OTC", "form": "tablet",
        "adult": "Follow the package label.",
        "elderly": "Ask a pharmacist or clinician before use.",
        "usage": "Use only as directed on the product label.",
        "contra": ["pregnancy", "stomach ulcer", "kidney disease", "nsaid allergy"],
        "side": ["Stomach upset"],
        "precautions": "Do not combine with ibuprofen or other NSAIDs unless a clinician tells you to.",
    },
    {
        "name": "Diclofenac", "type": "OTC", "form": "gel",
        "adult": "Follow the package label.",
        "elderly": "Ask a pharmacist or clinician before use.",
        "usage": "Apply only as directed and avoid broken skin.",
        "contra": ["pregnancy", "nsaid allergy", "broken skin"],
        "side": ["Skin irritation"],
        "precautions": "Do not use with other NSAIDs without professional advice.",
    },
    {
        "name": "Artemether-lumefantrine", "type": "PRESCRIPTION_ONLY", "form": "tablet",
        "adult": "Prescription only; clinician-directed dose.",
        "elderly": "Prescription only; clinician-directed dose.",
        "usage": "Requires testing and a clinician's prescription.",
        "contra": [],
        "side": [],
        "precautions": "Never recommend without clinician assessment.",
    },
    {
        "name": "Amoxicillin", "type": "PRESCRIPTION_ONLY", "form": "capsule",
        "adult": "Prescription only; clinician-directed dose.",
        "elderly": "Prescription only; clinician-directed dose.",
        "usage": "Use only when prescribed by a qualified clinician.",
        "contra": ["penicillin allergy"],
        "side": [],
        "precautions": "Never use leftover antibiotics or share prescriptions.",
    },
]


def slug(value: str) -> str:
    return re.sub(r"[^A-Z0-9]+", "_", value.upper()).strip("_")


def seed_core_data(db: Session) -> None:
    existing_symptoms = {item.name.lower(): item for item in db.query(Symptom).all()}
    for index, (name, category, synonyms, emergency_level) in enumerate(SYMPTOMS, start=1):
        if name.lower() not in existing_symptoms:
            symptom = Symptom(code=f"SYM_{index:03d}", name=name, category=category, synonyms=synonyms, emergency_level=emergency_level)
            db.add(symptom)
    existing_medicines = {item.generic_name.lower(): item for item in db.query(Medicine).all()}
    for index, data in enumerate(MEDICINES, start=1):
        if data["name"].lower() not in existing_medicines:
            db.add(Medicine(
                code=f"MED_{index:03d}",
                generic_name=data["name"],
                medicine_type=data["type"],
                form=data["form"],
                dosage_adult=data["adult"],
                dosage_elderly=data["elderly"],
                usage_instructions=data["usage"],
                contraindications=data["contra"],
                side_effects=data["side"],
                precautions=data["precautions"],
            ))
    db.flush()

    symptom_map = {item.name.lower(): item for item in db.query(Symptom).all()}
    medicine_map = {item.generic_name.lower(): item for item in db.query(Medicine).all()}
    for index, data in enumerate(DISEASES, start=1):
        disease = db.query(Disease).filter_by(name=data["name"]).first()
        if disease is None:
            disease = Disease(
                code=f"DIS_{index:03d}",
                name=data["name"],
                category=data["category"],
                severity_level=data["severity"],
                requires_doctor=data["requires_doctor"],
                typical_duration=data["duration"],
                description=data["description"],
                home_care_advice=data["home"],
                when_to_see_doctor=data["when"],
            )
            db.add(disease)
            db.flush()
        for symptom_name, weight in data["symptoms"].items():
            symptom = symptom_map.get(symptom_name.lower())
            if symptom and not db.query(DiseaseSymptom).filter_by(disease_id=disease.id, symptom_id=symptom.id).first():
                db.add(DiseaseSymptom(disease_id=disease.id, symptom_id=symptom.id, weight=weight, is_typical=True))
        for medicine_name, priority, evidence in data["medicines"]:
            medicine = medicine_map.get(medicine_name.lower())
            if medicine and not db.query(DiseaseMedicine).filter_by(disease_id=disease.id, medicine_id=medicine.id).first():
                db.add(DiseaseMedicine(
                    disease_id=disease.id,
                    medicine_id=medicine.id,
                    priority=priority,
                    evidence_level=evidence,
                    review_status="pending",
                    evidence_source="",
                    clinical_rationale="",
                    review_notes="",
                    reviewed_by_doctor_profile_id=None,
                    reviewed_at=None,
                ))

    db.flush()
    ibuprofen = medicine_map["ibuprofen"]
    naproxen = medicine_map["naproxen"]
    diclofenac = medicine_map["diclofenac"]
    interactions = [
        (ibuprofen.id, naproxen.id, "major", "Using two NSAIDs together can increase the risk of stomach bleeding and kidney problems.", "Do not combine; ask a pharmacist or clinician."),
        (ibuprofen.id, diclofenac.id, "major", "Combining NSAIDs can increase the risk of serious stomach and kidney side effects.", "Do not combine unless specifically advised by a clinician."),
        (naproxen.id, diclofenac.id, "major", "Combining NSAIDs can increase the risk of serious stomach and kidney side effects.", "Do not combine unless specifically advised by a clinician."),
    ]
    for medicine_a_id, medicine_b_id, severity, description, management in interactions:
        first, second = sorted([medicine_a_id, medicine_b_id])
        if not db.query(DrugInteraction).filter_by(medicine_a_id=first, medicine_b_id=second).first():
            db.add(DrugInteraction(
                medicine_a_id=first, medicine_b_id=second, severity=severity,
                description=description, management=management,
            ))

    settings = {
        "app_name": "AI Community Health Assistant",
        "emergency_number": os.getenv("EMERGENCY_NUMBER", "907"),
        "confidence_threshold": 0.5,
        "max_symptoms": 10,
        "disclaimer_text": "This tool provides general information only and is not a substitute for professional medical advice, diagnosis or treatment.",
        "log_retention_days": 30,
    }
    for key, value in settings.items():
        if db.get(AppSetting, key) is None:
            db.add(AppSetting(key=key, value=value))

    admin_password = os.getenv("ADMIN_PASSWORD")
    if admin_password and not db.query(User).filter_by(username="admin").first():
        db.add(User(username="admin", password_hash=hash_password(admin_password), role="admin", full_name="System administrator"))

    demo_password = os.getenv("DEMO_PASSWORD")
    if demo_password:
        patient = db.query(User).filter_by(username="demo-patient").first()
        if patient is None:
            patient = User(username="demo-patient", password_hash=hash_password(demo_password), role="patient", full_name="Demo Patient", area="Adama")
            db.add(patient)
        pharmacist = db.query(User).filter_by(username="demo-pharmacist").first()
        if pharmacist is None:
            pharmacist = User(username="demo-pharmacist", password_hash=hash_password(demo_password), role="pharmacist", full_name="Demo Pharmacist", area="Adama")
            db.add(pharmacist)
            db.flush()
            profile = PharmacyProfile(
                user_id=pharmacist.id,
                pharmacy_name="Adama Community Pharmacy",
                license_number="DEMO-LICENSE-001",
                area="Adama",
                address="Adama, Ethiopia",
                phone="",
                status="approved",
            )
            db.add(profile)
            db.flush()
            for medicine in list(medicine_map.values())[:7]:
                db.add(InventoryItem(pharmacy_id=profile.id, medicine_id=medicine.id, quantity=15, low_stock_threshold=5))
        pending = db.query(User).filter_by(username="pending-pharmacist").first()
        if pending is None:
            pending = User(username="pending-pharmacist", password_hash=hash_password(demo_password), role="pharmacist", full_name="Pending Pharmacist", area="Adama")
            db.add(pending)
            db.flush()
            db.add(PharmacyProfile(
                user_id=pending.id,
                pharmacy_name="New Community Pharmacy",
                license_number="DEMO-LICENSE-002",
                area="Adama",
                status="pending",
            ))
    db.commit()
