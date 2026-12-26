from __future__ import annotations

import asyncio
import os
import time
from collections import defaultdict, deque
from datetime import datetime, timedelta, timezone
from typing import Annotated
from uuid import uuid4

from fastapi import Depends, FastAPI, HTTPException, Query, Request, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import func
from sqlalchemy.orm import Session

from .database import Base, SessionLocal, engine, get_db
from .ml.train import current_metrics, load_model, predict, train_model
from .models import (
    Appointment,
    AppSetting,
    AuditLog,
    Consultation,
    ConsultationLog,
    Disease,
    DiseaseMedicine,
    DiseaseSymptom,
    DoctorProfile,
    DoctorPatientAssignment,
    DoctorCareRecommendation,
    DoctorClinicalNote,
    DoctorReferral,
    DoctorReferralStatusHistory,
    IssuedPrescription,
    EmergencyAlert,
    InventoryItem,
    Medicine,
    ModelVersion,
    PharmacyProfile,
    PrescriptionCheck,
    StockMovement,
    Symptom,
    User,
    utcnow,
)
from .schemas import (
    AppointmentActionInput,
    AppointmentCreate,
    AppointmentRescheduleInput,
    AppointmentRescheduleResponseInput,
    AppointmentView,
    DoctorDirectoryView,
    AdminMedicineInput,
    AdminDiseaseCreate,
    AdminDiseaseMedicineCreate,
    AdminDiseaseMedicineUpdate,
    AdminDiseaseMedicineView,
    DoctorDiseaseMedicineReviewInput,
    AdminDiseaseSymptomInput,
    AdminDiseaseSymptomView,
    AdminDiseaseUpdate,
    AdminDiseaseView,
    AdminSymptomCreate,
    AdminSymptomUpdate,
    AdminSymptomView,
    AdminUserUpdate,
    AdminUserView,
    AnalyticsView,
    AuthResult,
    ConsultationSummary,
    AdminEmergencyPatientHistoryView,
    DiagnoseInput,
    DiagnoseResult,
    DoctorProfileUpdateInput,
    DoctorApplicationHistoryEventView,
    DoctorProfileView,
    DoctorPatientRequestInput,
    PatientDoctorResponseInput,
    DoctorPatientView,
    PatientDoctorRequestView,
    DoctorCareRecommendationInput,
    DoctorCareRecommendationView,
    DoctorClinicalNoteCreateInput,
    DoctorClinicalNoteUpdateInput,
    DoctorClinicalNoteView,
    PatientSharedClinicalNoteView,
    PatientReferralView,
    PatientCareRecommendationView,
    DoctorReferralCreateInput,
    DoctorReferralView,
    DoctorReferralStatusInput,
    DoctorReferralStatusHistoryView,
    PrescriptionMedicationInput,
    IssuePrescriptionInput,
    DoctorIssuedPrescriptionView,
    PatientIssuedPrescriptionView,
    EmergencyAlertView,
    FeedbackInput,
    FeedbackResult,
    HealthStatus,
    InteractionCheckInput,
    InteractionView,
    InventoryInput,
    InventoryView,
    KnowledgeInput,
    KnowledgeRecordView,
    ChangePasswordInput,
    LoginInput,
    ModelMetricsView,
    ParseSymptomsInput,
    ParseSymptomsResult,
    PharmacyMedicineView,
    PharmacyProfileInput,
    PharmacyProfileView,
    PrescriptionCheckView,
    PrescriptionInput,
    RegisterInput,
    StockMovementInput,
    StockMovementView,
    SymptomView,
    UserView,
)
from .security import (
    approved_doctor,
    approved_pharmacy,
    create_access_token,
    current_user,
    hash_password,
    optional_user,
    require_role,
    verify_password,
)
from .seed_data import seed_core_data
from .services import (
    DISCLAIMER,
    check_interactions,
    check_named_interactions,
    diagnosis_description,
    emergency_number,
    emergency_symptoms,
    parse_symptoms,
    safe_medicine_recommendations,
)


app = FastAPI(
    title="AI Community Health Assistant API",
    description="Safety-first general health information for adults. Not a diagnostic service.",
    version="1.0.0",
    openapi_url="/api/openapi.json",
    docs_url="/api/docs",
)
origins = [item.strip() for item in os.getenv("CORS_ORIGINS", "*").split(",") if item.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=origins != ["*"],
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

_rate_hits: dict[str, deque[float]] = defaultdict(deque)
_rate_window_seconds = 60
_threshold = 0.5


def enforce_rate_limit(key: str, limit: int) -> None:
    now = time.monotonic()
    hits = _rate_hits[key]
    while hits and hits[0] < now - _rate_window_seconds:
        hits.popleft()
    if len(hits) >= limit:
        raise HTTPException(status_code=429, detail="Too many requests. Please wait a moment and try again.")
    hits.append(now)


def user_status(user: User) -> str:
    if not user.is_active:
        return "rejected"

    if user.role == "pharmacist":
        profile = user.pharmacy_profile
    elif user.role == "doctor":
        profile = user.doctor_profile
    else:
        return "active"

    if profile is None or profile.status == "pending":
        return "pending"

    return "rejected" if profile.status == "rejected" else "active"


def public_user(user: User) -> UserView:
    return UserView(
        id=user.id,
        username=user.username,
        full_name=user.full_name,
        role=user.role,
        area=user.area,
        status=user_status(user),
    )


def make_audit(db: Session, user: User, action: str, entity: str, entity_id: str | None = None, metadata: dict | None = None) -> None:
    db.add(AuditLog(user_id=user.id, action=action, entity=entity, entity_id=entity_id, metadata_json=metadata or {}))


def profile_view(profile: PharmacyProfile) -> PharmacyProfileView:
    return PharmacyProfileView(
        id=profile.id,
        user_id=profile.user_id,
        pharmacy_name=profile.pharmacy_name,
        license_number=profile.license_number,
        area=profile.area,
        address=profile.address or "",
        phone=profile.phone or "",
        status=profile.status,
    )


def doctor_profile_view(profile: DoctorProfile) -> DoctorProfileView:
    user = profile.user
    return DoctorProfileView(
        id=profile.id,
        user_id=profile.user_id,
        username=user.username,
        full_name=user.full_name,
        medical_license_number=profile.medical_license_number,
        specialty=profile.specialty,
        area=profile.area,
        phone=profile.phone or "",
        status=profile.status,
        account_active=user.is_active,
        registered_at=user.created_at,
    )

def inventory_view(item: InventoryItem) -> InventoryView:
    return InventoryView(
        id=item.id,
        medicine_id=item.medicine_id,
        medicine_name=item.medicine.generic_name,
        form=item.medicine.form,
        quantity=item.quantity,
        low_stock_threshold=item.low_stock_threshold,
        unit_price=item.unit_price,
        low_stock=item.quantity <= item.low_stock_threshold,
        updated_at=item.updated_at,
    )


def rate_bucket(request: Request, scope: str) -> str:
    return f"{scope}:{request.client.host if request.client else 'unknown'}"


@app.on_event("startup")
def startup() -> None:
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_core_data(db)
        loaded = load_model(db)
        if not loaded:
            try:
                train_model(db)
                load_model(db)
            except (ValueError, OSError):
                # Weighted symptom matching remains available if model training fails.
                pass


@app.on_event("shutdown")
async def shutdown() -> None:
    engine.dispose()


async def retention_worker() -> None:
    while True:
        with SessionLocal() as db:
            setting = db.get(AppSetting, "log_retention_days")
            retention_days = int(setting.value) if setting else 30
            cutoff = utcnow() - timedelta(days=retention_days)
            db.query(ConsultationLog).filter(ConsultationLog.timestamp < cutoff).delete(synchronize_session=False)
            db.commit()
        await asyncio.sleep(24 * 60 * 60)


@app.on_event("startup")
async def start_retention_worker() -> None:
    app.state.retention_task = asyncio.create_task(retention_worker())


@app.on_event("shutdown")
async def stop_retention_worker() -> None:
    task = getattr(app.state, "retention_task", None)
    if task:
        task.cancel()
        try:
            await task
        except asyncio.CancelledError:
            pass


@app.get("/api/healthz", response_model=HealthStatus)
def health_check() -> dict:
    with SessionLocal() as db:
        return {"status": "ok", "model_loaded": load_model(db)}


@app.post("/api/auth/register", response_model=AuthResult, status_code=status.HTTP_201_CREATED)
def register(data: RegisterInput, request: Request, db: Annotated[Session, Depends(get_db)]) -> AuthResult:
    enforce_rate_limit(rate_bucket(request, "auth"), 10)
    username = data.username.strip()
    if db.query(User).filter(func.lower(User.username) == username.lower()).first():
        raise HTTPException(status_code=409, detail="That username is already in use.")
    if data.role == "pharmacist" and not all([data.pharmacy_name, data.license_number, data.area, data.phone]):
        raise HTTPException(status_code=422, detail="Pharmacist registration requires pharmacy name, license number, area, and phone.")
    if data.role == "doctor" and not all([data.medical_license_number, data.specialty, data.area, data.phone]):
        raise HTTPException(status_code=422, detail="Doctor registration requires medical license number, specialty, area, and phone.")
    user = User(
        username=username,
        password_hash=hash_password(data.password),
        role=data.role,
        full_name=data.full_name.strip() if data.full_name else None,
        area=data.area.strip() if data.area else None,
    )
    db.add(user)
    db.flush()
    if data.role == "pharmacist":
        db.add(PharmacyProfile(
            user_id=user.id,
            pharmacy_name=data.pharmacy_name.strip(),
            license_number=data.license_number.strip(),
            area=data.area.strip(),
            phone=data.phone.strip(),
            status="pending",
        ))
    elif data.role == "doctor":
        db.add(DoctorProfile(
            user_id=user.id,
            medical_license_number=data.medical_license_number.strip(),
            specialty=data.specialty.strip(),
            area=data.area.strip(),
            phone=data.phone.strip(),
            status="pending",
        ))
    db.commit()
    db.refresh(user)
    return AuthResult(access_token=create_access_token(user), user=public_user(user))


@app.post("/api/auth/login", response_model=AuthResult)
def login(data: LoginInput, request: Request, db: Annotated[Session, Depends(get_db)]) -> AuthResult:
    enforce_rate_limit(rate_bucket(request, "auth"), 10)
    user = db.query(User).filter(func.lower(User.username) == data.username.strip().lower()).first()
    if user is None or not verify_password(data.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Username or password is incorrect.")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="This account has been deactivated.")
    return AuthResult(access_token=create_access_token(user), user=public_user(user))


@app.get("/api/auth/me", response_model=UserView)
def get_current_user(user: Annotated[User, Depends(current_user)]) -> UserView:
    return public_user(user)



@app.post("/api/auth/change-password")
def change_admin_password(
    data: ChangePasswordInput,
    request: Request,
    user: Annotated[User, Depends(current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> dict[str, str]:
    enforce_rate_limit(rate_bucket(request, "auth"), 10)

    if not verify_password(data.current_password, user.password_hash):
        raise HTTPException(
            status_code=400,
            detail="Current password is incorrect.",
        )

    if verify_password(data.new_password, user.password_hash):
        raise HTTPException(
            status_code=400,
            detail="New password must be different from the current password.",
        )

    user.password_hash = hash_password(data.new_password)
    make_audit(db, user, "auth.password_change", "user", user.id)
    db.commit()

    return {"message": "Password updated successfully."}

@app.get("/api/symptoms", response_model=list[SymptomView])
def get_symptoms(
    db: Annotated[Session, Depends(get_db)],
    q: str | None = None,
) -> list[SymptomView]:
    query = db.query(Symptom).filter(Symptom.is_active.is_(True))

    if q:
        needle = f"%{q.strip().lower()}%"
        query = query.filter(func.lower(Symptom.name).like(needle))

    symptoms = query.order_by(Symptom.name).limit(100).all()

    return [SymptomView.model_validate(symptom) for symptom in symptoms]



@app.post("/api/symptoms/parse", response_model=ParseSymptomsResult)
def parse_symptom_text(data: ParseSymptomsInput, db: Annotated[Session, Depends(get_db)]) -> ParseSymptomsResult:
    symptoms, unrecognized = parse_symptoms(db, data.text[:500])
    return ParseSymptomsResult(
        symptoms=[SymptomView.model_validate(symptom) for symptom in symptoms],
        unrecognized=unrecognized,
        emergency=bool(emergency_symptoms(symptoms)),
    )


@app.post("/api/consultations/diagnose", response_model=DiagnoseResult)
def diagnose(
    data: DiagnoseInput,
    request: Request,
    db: Annotated[Session, Depends(get_db)],
    user: Annotated[User | None, Depends(optional_user)],
) -> DiagnoseResult:
    enforce_rate_limit(rate_bucket(request, "diagnose"), 30)
    if data.age_years is not None and data.age_years < 18:
        raise HTTPException(status_code=422, detail="This assistant is only for adults aged 18 and over. Please contact a clinician for help.")
    started = time.perf_counter()
    symptom_map = {
    item.id: item
    for item in db.query(Symptom)
    .filter(Symptom.is_active.is_(True))
    .all()
}
    selected = [symptom_map[item_id] for item_id in data.symptom_ids if item_id in symptom_map]
    unrecognized: list[str] = []
    if data.text:
        parsed, unrecognized = parse_symptoms(db, data.text[:500])
        already = {item.id for item in selected}
        selected.extend(item for item in parsed if item.id not in already)
    if len(selected) > 10:
        raise HTTPException(status_code=422, detail="Choose up to 10 symptoms.")
    if not selected:
        raise HTTPException(status_code=422, detail="Add at least one symptom using the list or describe how you feel.")

    names = [item.name for item in selected]
    emergency_names = emergency_symptoms(selected)
    emergency = bool(emergency_names)
    consultation_id = str(uuid4())
    diagnoses = []
    medicines = []
    interactions = []
    nearby = []
    safety_notes: list[str] = []
    low_confidence = False
    limited_mode = False
    advice = "If symptoms worry you or get worse, contact a qualified health professional."
    explanation = "This tool provides general information from a limited prototype knowledge base. It cannot diagnose illness."
    emergency_info = {
        "triggered": emergency,
        "symptoms": emergency_names,
        "number": emergency_number(db),
    }
    allergies = data.allergies or (user.known_allergies if user else [])
    pregnant = data.is_pregnant or (user.is_pregnant if user else False)

    if emergency and not data.continue_after_emergency:
        advice = "Seek immediate medical care now. Call the local emergency number if available."
        safety_notes.append("Emergency symptoms are checked before and independently of the model.")
    else:
        ranked, model_loaded = predict(names, db)
        limited_mode = not model_loaded
        setting = db.get(AppSetting, "confidence_threshold")
        threshold = float(setting.value) if setting else _threshold
        diagnoses = []
        for disease, probability in ranked[:3]:
            result = diagnosis_description(disease)
            result["probability"] = round(float(probability), 4)
            diagnoses.append(result)
        if not diagnoses:
            low_confidence = True
        else:
            low_confidence = diagnoses[0]["probability"] < threshold
            advice = diagnoses[0]["home_care_advice"]
            if diagnoses[0]["requires_doctor"]:
                advice = f"{advice} Arrange professional assessment."
            if low_confidence:
                advice = "The result is uncertain. Please consult a qualified health professional."
            else:
                selected_disease = ranked[0][0]
                medicines, interactions, safety_notes = safe_medicine_recommendations(
                    db,
                    selected_disease,
                    allergies=allergies,
                    pregnant=pregnant,
                    age_group=data.age_group,
                    current_medications=data.current_medications,
                )
                if not medicines:
                    safety_notes.append("Home-care advice may be appropriate while arranging professional assessment.")
            if limited_mode:
                safety_notes.append("Limited mode: the trained model is unavailable; results use a rule-based symptom matcher.")
            if unrecognized:
                safety_notes.append("Some words were not matched to a known symptom: " + ", ".join(unrecognized[:4]) + ".")
            if data.current_medications:
                known_names = {
                    item.generic_name.lower()
                    for item in db.query(Medicine).all()
                }
                unknown = [name for name in data.current_medications if name.lower() not in known_names]
                if unknown:
                    safety_notes.append("Some current medicines are not in the interaction reference table; no interaction result can be guaranteed.")

            area = (data.area or (user.area if user else None) or "").strip()
            if area and medicines:
                recommended_names = {item["name"].lower() for item in medicines}
                stock = (
                    db.query(PharmacyProfile, Medicine)
                    .join(InventoryItem, InventoryItem.pharmacy_id == PharmacyProfile.id)
                    .join(Medicine, Medicine.id == InventoryItem.medicine_id)
                    .filter(
                        PharmacyProfile.status == "approved",
                        func.lower(PharmacyProfile.area) == area.lower(),
                        InventoryItem.quantity > 0,
                    )
                    .all()
                )
                seen = set()
                for pharmacy, medicine in stock:
                    if medicine.generic_name.lower() in recommended_names and pharmacy.id not in seen:
                        nearby.append({"name": pharmacy.pharmacy_name, "area": pharmacy.area, "phone": pharmacy.phone})
                        seen.add(pharmacy.id)
            explanation = (
                f"From the symptoms you selected, {diagnoses[0]['disease']} is one possibility "
                f"({round(diagnoses[0]['probability'] * 100)}% model score), not a diagnosis. "
                "Other causes may fit, and real-world accuracy can be lower than prototype test metrics."
                if diagnoses else "There is not enough matching information to suggest a likely condition."
            )

    response_ms = round((time.perf_counter() - started) * 1000)
    response_data = {
        "id": consultation_id,
        "symptoms": [SymptomView.model_validate(item).model_dump() for item in selected],
        "emergency": emergency_info,
        "diagnoses": diagnoses,
        "low_confidence": low_confidence,
        "medicines": medicines,
        "interactions": interactions,
        "nearby_pharmacies": nearby,
        "explanation": explanation,
        "llm_used": False,
        "safety_notes": safety_notes,
        "advice": advice,
        "disclaimer": DISCLAIMER,
        "response_time_ms": response_ms,
    }

    consultation = None
    if user is not None:
        consultation = Consultation(
            user_id=user.id,
            input_text=(data.text or "")[:500],
            normalized_symptoms=names,
            results=response_data,
            recommended_medicines=medicines,
            emergency_triggered=emergency,
            confidence_top1=diagnoses[0]["probability"] if diagnoses else 0,
            is_low_confidence=low_confidence,
            response_time_ms=response_ms,
        )
        db.add(consultation)
        db.flush()
        consultation_id = consultation.id
        response_data["id"] = consultation_id
        consultation.results = response_data
    if emergency:
        area = next(
            (
                value.strip()
                for value in (data.area, user.area if user else None)
                if value and value.strip()
            ),
            "Area not provided",
        )
        db.add(EmergencyAlert(
            consultation_id=consultation.id if consultation else None,
            area=area,
            symptoms_summary=", ".join(emergency_names)[:500],
            severity=3,
            status="open",
        ))

    # The anonymized log stores canonical symptom labels only, never input text or identity.
    db.add(ConsultationLog(
        symptoms_input=names,
        predicted_disease=diagnoses[0]["disease"] if diagnoses else None,
        confidence_score=diagnoses[0]["probability"] if diagnoses else 0,
        medicine_recommended=[item["name"] for item in medicines],
        emergency_triggered=emergency,
        response_time_ms=response_ms,
    ))
    db.commit()
    response_data["id"] = consultation_id
    return DiagnoseResult.model_validate(response_data)


@app.get("/api/consultations", response_model=list[ConsultationSummary])
def get_consultations(user: Annotated[User, Depends(require_role("patient", "admin"))], db: Annotated[Session, Depends(get_db)]) -> list[ConsultationSummary]:
    records = db.query(Consultation).filter_by(user_id=user.id).order_by(Consultation.created_at.desc()).limit(100).all()
    result = []
    for record in records:
        result.append(ConsultationSummary(
            id=record.id,
            created_at=record.created_at,
            symptoms=record.normalized_symptoms or [],
            top_diagnosis=(record.results.get("diagnoses") or [{}])[0].get("disease"),
            confidence=record.confidence_top1,
            emergency=record.emergency_triggered,
        ))
    return result


@app.get("/api/consultations/{consultation_id}", response_model=DiagnoseResult)
def get_consultation(
    consultation_id: str,
    user: Annotated[User, Depends(require_role("patient", "admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> DiagnoseResult:
    record = db.query(Consultation).filter_by(id=consultation_id, user_id=user.id).first()
    if record is None:
        raise HTTPException(status_code=404, detail="Consultation not found.")
    return DiagnoseResult.model_validate(record.results)


@app.post("/api/consultations/{consultation_id}/feedback", response_model=FeedbackResult)
def submit_feedback(
    consultation_id: str,
    data: FeedbackInput,
    user: Annotated[User, Depends(require_role("patient", "admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> FeedbackResult:
    record = db.query(Consultation).filter_by(id=consultation_id, user_id=user.id).first()
    if record is None:
        raise HTTPException(status_code=404, detail="Consultation not found.")
    record.feedback = data.value
    db.commit()
    return FeedbackResult(saved=True)


@app.post("/api/interactions/check", response_model=list[InteractionView])
def interactions(
    data: InteractionCheckInput,
    user: Annotated[User, Depends(current_user)],
    db: Annotated[Session, Depends(get_db)],
) -> list[InteractionView]:
    if user.role not in {"patient", "pharmacist", "doctor", "admin"}:
        raise HTTPException(status_code=403, detail="You do not have permission to check interactions.")
    if len(data.medicine_ids) < 2:
        return []
    if any(db.get(Medicine, item_id) is None for item_id in data.medicine_ids):
        raise HTTPException(status_code=404, detail="One or more medicines were not found.")
    return [InteractionView.model_validate(item) for item in check_interactions(db, data.medicine_ids)]


@app.get("/api/doctor/profile", response_model=DoctorProfileView)
def get_doctor_profile(
    user: Annotated[User, Depends(require_role("doctor"))],
    db: Annotated[Session, Depends(get_db)],
) -> DoctorProfileView:
    profile = db.query(DoctorProfile).filter_by(user_id=user.id).first()
    if profile is None:
        raise HTTPException(status_code=404, detail="Doctor profile not found.")
    return doctor_profile_view(profile)

@app.put("/api/doctor/profile", response_model=DoctorProfileView)
def update_doctor_profile(
    data: DoctorProfileUpdateInput,
    user: Annotated[User, Depends(require_role("doctor"))],
    db: Annotated[Session, Depends(get_db)],
) -> DoctorProfileView:
    profile = db.query(DoctorProfile).filter_by(user_id=user.id).first()
    if profile is None:
        raise HTTPException(status_code=404, detail="Doctor profile not found.")

    full_name = data.full_name.strip()
    area = data.area.strip()
    phone = data.phone.strip()

    if len(full_name) < 2:
        raise HTTPException(status_code=422, detail="Full name must contain at least 2 non-space characters.")
    if len(area) < 2:
        raise HTTPException(status_code=422, detail="Area must contain at least 2 non-space characters.")

    updated_fields = []

    if user.full_name != full_name:
        user.full_name = full_name
        updated_fields.append("full_name")

    if user.area != area:
        user.area = area
        updated_fields.append("user_area")

    if profile.area != area:
        profile.area = area
        updated_fields.append("profile_area")

    if (profile.phone or "") != phone:
        profile.phone = phone
        updated_fields.append("phone")

    if updated_fields:
        make_audit(
            db,
            user,
            "doctor.profile.update",
            "doctor_profile",
            profile.id,
            metadata={"updated_fields": updated_fields},
        )
        db.commit()
        db.refresh(profile)

    return doctor_profile_view(profile)

@app.get("/api/doctor/patients", response_model=list[DoctorPatientView])
def get_doctor_patients(
    doctor: Annotated[tuple[User, DoctorProfile], Depends(approved_doctor)],
    db: Annotated[Session, Depends(get_db)],
) -> list[DoctorPatientView]:
    _, profile = doctor
    records = (
        db.query(DoctorPatientAssignment, User)
        .join(User, User.id == DoctorPatientAssignment.patient_user_id)
        .filter(
            DoctorPatientAssignment.doctor_profile_id == profile.id,
            DoctorPatientAssignment.status == "approved",
        )
        .order_by(DoctorPatientAssignment.created_at.desc())
        .all()
    )
    return [
        DoctorPatientView(
            id=assignment.id,
            patient_user_id=patient.id,
            username=patient.username,
            full_name=patient.full_name,
            area=patient.area,
            status=assignment.status,
            created_at=assignment.created_at,
            responded_at=assignment.responded_at,
        )
        for assignment, patient in records
    ]



@app.get("/api/doctor/patients/{patient_user_id}/history", response_model=list[ConsultationSummary])
def get_doctor_patient_history(
    patient_user_id: str,
    doctor: Annotated[tuple[User, DoctorProfile], Depends(approved_doctor)],
    db: Annotated[Session, Depends(get_db)],
) -> list[ConsultationSummary]:
    _, profile = doctor

    assignment = (
        db.query(DoctorPatientAssignment)
        .filter_by(
            doctor_profile_id=profile.id,
            patient_user_id=patient_user_id,
            status="approved",
        )
        .first()
    )
    if assignment is None:
        raise HTTPException(status_code=404, detail="Approved patient connection not found.")

    records = (
        db.query(Consultation)
        .filter_by(user_id=patient_user_id)
        .order_by(Consultation.created_at.desc())
        .limit(100)
        .all()
    )

    summaries = []
    for record in records:
        diagnoses = (record.results or {}).get("diagnoses") or []
        top_diagnosis = (
            diagnoses[0].get("disease")
            if diagnoses and isinstance(diagnoses[0], dict)
            else None
        )
        summaries.append(
            ConsultationSummary(
                id=record.id,
                created_at=record.created_at,
                symptoms=record.normalized_symptoms or [],
                top_diagnosis=top_diagnosis,
                confidence=record.confidence_top1,
                emergency=record.emergency_triggered,
            )
        )

    return summaries


@app.get(
    "/api/doctor/clinical-notes",
    response_model=list[DoctorClinicalNoteView],
)
def get_doctor_clinical_notes(
    doctor: Annotated[tuple[User, DoctorProfile], Depends(approved_doctor)],
    db: Annotated[Session, Depends(get_db)],
    patient_user_id: str | None = Query(default=None, min_length=1, max_length=36),
) -> list[DoctorClinicalNoteView]:
    _, profile = doctor

    approved_patient_ids = [
        row[0]
        for row in db.query(DoctorPatientAssignment.patient_user_id)
        .filter_by(doctor_profile_id=profile.id, status="approved")
        .all()
    ]

    if patient_user_id is not None:
        if patient_user_id not in approved_patient_ids:
            raise HTTPException(
                status_code=404,
                detail="Approved patient connection not found.",
            )
        approved_patient_ids = [patient_user_id]

    if not approved_patient_ids:
        return []

    return (
        db.query(DoctorClinicalNote)
        .filter(
            DoctorClinicalNote.doctor_profile_id == profile.id,
            DoctorClinicalNote.patient_user_id.in_(approved_patient_ids),
        )
        .order_by(DoctorClinicalNote.created_at.desc())
        .limit(200)
        .all()
    )


@app.post(
    "/api/doctor/clinical-notes",
    response_model=DoctorClinicalNoteView,
    status_code=status.HTTP_201_CREATED,
)
def create_doctor_clinical_note(
    data: DoctorClinicalNoteCreateInput,
    doctor: Annotated[tuple[User, DoctorProfile], Depends(approved_doctor)],
    db: Annotated[Session, Depends(get_db)],
) -> DoctorClinicalNoteView:
    user, profile = doctor

    assignment = (
        db.query(DoctorPatientAssignment)
        .filter_by(
            doctor_profile_id=profile.id,
            patient_user_id=data.patient_user_id,
            status="approved",
        )
        .first()
    )
    if assignment is None:
        raise HTTPException(status_code=404, detail="Approved patient connection not found.")

    if data.appointment_id:
        appointment = (
            db.query(Appointment)
            .filter_by(
                id=data.appointment_id,
                patient_user_id=data.patient_user_id,
                doctor_profile_id=profile.id,
            )
            .first()
        )
        if appointment is None:
            raise HTTPException(
                status_code=404,
                detail="Appointment not found for this doctor and patient.",
            )

    note = DoctorClinicalNote(
        doctor_profile_id=profile.id,
        patient_user_id=data.patient_user_id,
        appointment_id=data.appointment_id,
        symptoms=data.symptoms.strip(),
        observations=data.observations.strip(),
        assessment=data.assessment.strip(),
        treatment_plan=data.treatment_plan.strip(),
        follow_up_date=data.follow_up_date,
        status="draft",
    )
    db.add(note)
    db.flush()

    make_audit(
        db,
        user,
        "doctor.clinical_note.create",
        "doctor_clinical_note",
        note.id,
        {"patient_user_id": data.patient_user_id},
    )
    db.commit()
    db.refresh(note)
    return note


@app.patch(
    "/api/doctor/clinical-notes/{note_id}",
    response_model=DoctorClinicalNoteView,
)
def update_doctor_clinical_note(
    note_id: str,
    data: DoctorClinicalNoteUpdateInput,
    doctor: Annotated[tuple[User, DoctorProfile], Depends(approved_doctor)],
    db: Annotated[Session, Depends(get_db)],
) -> DoctorClinicalNoteView:
    user, profile = doctor

    note = (
        db.query(DoctorClinicalNote)
        .filter_by(id=note_id, doctor_profile_id=profile.id)
        .first()
    )
    if note is None:
        raise HTTPException(status_code=404, detail="Clinical note not found.")

    assignment = (
        db.query(DoctorPatientAssignment)
        .filter_by(
            doctor_profile_id=profile.id,
            patient_user_id=note.patient_user_id,
            status="approved",
        )
        .first()
    )
    if assignment is None:
        raise HTTPException(status_code=404, detail="Approved patient connection not found.")

    if note.status != "draft":
        raise HTTPException(
            status_code=409,
            detail="Completed clinical notes cannot be edited.",
        )

    updates = data.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(
            status_code=422,
            detail="Provide at least one field to update.",
        )

    for field, value in updates.items():
        if field == "follow_up_date" or value is not None:
            setattr(note, field, value.strip() if isinstance(value, str) else value)

    make_audit(
        db,
        user,
        "doctor.clinical_note.update",
        "doctor_clinical_note",
        note.id,
        {"updated_fields": list(updates.keys())},
    )
    db.commit()
    db.refresh(note)
    return note


@app.post(
    "/api/doctor/clinical-notes/{note_id}/complete",
    response_model=DoctorClinicalNoteView,
)
def complete_doctor_clinical_note(
    note_id: str,
    doctor: Annotated[tuple[User, DoctorProfile], Depends(approved_doctor)],
    db: Annotated[Session, Depends(get_db)],
) -> DoctorClinicalNoteView:
    user, profile = doctor

    note = (
        db.query(DoctorClinicalNote)
        .filter_by(id=note_id, doctor_profile_id=profile.id)
        .first()
    )
    if note is None:
        raise HTTPException(status_code=404, detail="Clinical note not found.")

    assignment = (
        db.query(DoctorPatientAssignment)
        .filter_by(
            doctor_profile_id=profile.id,
            patient_user_id=note.patient_user_id,
            status="approved",
        )
        .first()
    )
    if assignment is None:
        raise HTTPException(status_code=404, detail="Approved patient connection not found.")

    if note.status != "draft":
        raise HTTPException(
            status_code=409,
            detail="This clinical note has already been completed.",
        )

    if not note.assessment.strip() and not note.treatment_plan.strip():
        raise HTTPException(
            status_code=422,
            detail="Add an assessment or treatment plan before completing the note.",
        )

    note.status = "completed"
    note.completed_at = utcnow()

    make_audit(
        db,
        user,
        "doctor.clinical_note.complete",
        "doctor_clinical_note",
        note.id,
        {"patient_user_id": note.patient_user_id},
    )
    db.commit()
    db.refresh(note)
    return note


@app.post(
    "/api/doctor/clinical-notes/{note_id}/share",
    response_model=DoctorClinicalNoteView,
)
def share_doctor_clinical_note(
    note_id: str,
    doctor: Annotated[tuple[User, DoctorProfile], Depends(approved_doctor)],
    db: Annotated[Session, Depends(get_db)],
) -> DoctorClinicalNoteView:
    user, profile = doctor

    note = (
        db.query(DoctorClinicalNote)
        .filter_by(id=note_id, doctor_profile_id=profile.id)
        .first()
    )
    if note is None:
        raise HTTPException(status_code=404, detail="Clinical note not found.")

    assignment = (
        db.query(DoctorPatientAssignment)
        .filter_by(
            doctor_profile_id=profile.id,
            patient_user_id=note.patient_user_id,
            status="approved",
        )
        .first()
    )
    if assignment is None:
        raise HTTPException(status_code=404, detail="Approved patient connection not found.")

    if note.status != "completed":
        raise HTTPException(
            status_code=409,
            detail="Complete the clinical note before sharing it with the patient.",
        )

    if note.shared_at is None:
        note.shared_at = utcnow()
        make_audit(
            db,
            user,
            "doctor.clinical_note.share",
            "doctor_clinical_note",
            note.id,
            {"patient_user_id": note.patient_user_id},
        )
        db.commit()
        db.refresh(note)

    return note


@app.post(
    "/api/doctor/patients/{patient_user_id}/recommendations",
    response_model=DoctorCareRecommendationView,
    status_code=status.HTTP_201_CREATED,
)
def create_doctor_care_recommendation(
    patient_user_id: str,
    data: DoctorCareRecommendationInput,
    doctor: Annotated[tuple[User, DoctorProfile], Depends(approved_doctor)],
    db: Annotated[Session, Depends(get_db)],
) -> DoctorCareRecommendationView:
    user, profile = doctor

    assignment = (
        db.query(DoctorPatientAssignment)
        .filter_by(
            doctor_profile_id=profile.id,
            patient_user_id=patient_user_id,
            status="approved",
        )
        .first()
    )
    if assignment is None:
        raise HTTPException(status_code=404, detail="Approved patient connection not found.")

    recommendation = DoctorCareRecommendation(
        doctor_profile_id=profile.id,
        patient_user_id=patient_user_id,
        title=data.title.strip(),
        content=data.content.strip(),
        follow_up_date=data.follow_up_date,
    )
    db.add(recommendation)
    db.flush()

    make_audit(
        db,
        user,
        "doctor.recommendation.create",
        "doctor_care_recommendation",
        recommendation.id,
        {"patient_user_id": patient_user_id},
    )
    db.commit()
    db.refresh(recommendation)
    return recommendation


@app.get(
    "/api/doctor/patients/{patient_user_id}/recommendations",
    response_model=list[DoctorCareRecommendationView],
)
def get_doctor_care_recommendations(
    patient_user_id: str,
    doctor: Annotated[tuple[User, DoctorProfile], Depends(approved_doctor)],
    db: Annotated[Session, Depends(get_db)],
) -> list[DoctorCareRecommendationView]:
    _, profile = doctor

    assignment = (
        db.query(DoctorPatientAssignment)
        .filter_by(
            doctor_profile_id=profile.id,
            patient_user_id=patient_user_id,
            status="approved",
        )
        .first()
    )
    if assignment is None:
        raise HTTPException(status_code=404, detail="Approved patient connection not found.")

    return (
        db.query(DoctorCareRecommendation)
        .filter_by(
            doctor_profile_id=profile.id,
            patient_user_id=patient_user_id,
        )
        .order_by(DoctorCareRecommendation.created_at.desc())
        .all()
    )


def _get_assigned_doctor_referral(
    db: Session,
    profile: DoctorProfile,
    patient_user_id: str,
    referral_id: str,
) -> DoctorReferral:
    assignment = (
        db.query(DoctorPatientAssignment)
        .filter_by(
            doctor_profile_id=profile.id,
            patient_user_id=patient_user_id,
            status="approved",
        )
        .first()
    )
    if assignment is None:
        raise HTTPException(status_code=404, detail="Approved patient connection not found.")

    referral = (
        db.query(DoctorReferral)
        .filter_by(
            id=referral_id,
            doctor_profile_id=profile.id,
            patient_user_id=patient_user_id,
        )
        .first()
    )
    if referral is None:
        raise HTTPException(status_code=404, detail="Referral not found.")
    return referral


@app.post(
    "/api/doctor/patients/{patient_user_id}/referrals",
    response_model=DoctorReferralView,
    status_code=status.HTTP_201_CREATED,
)
def create_doctor_referral(
    patient_user_id: str,
    data: DoctorReferralCreateInput,
    doctor: Annotated[tuple[User, DoctorProfile], Depends(approved_doctor)],
    db: Annotated[Session, Depends(get_db)],
) -> DoctorReferralView:
    user, profile = doctor
    assignment = (
        db.query(DoctorPatientAssignment)
        .filter_by(
            doctor_profile_id=profile.id,
            patient_user_id=patient_user_id,
            status="approved",
        )
        .first()
    )
    if assignment is None:
        raise HTTPException(status_code=404, detail="Approved patient connection not found.")

    referral = DoctorReferral(
        doctor_profile_id=profile.id,
        patient_user_id=patient_user_id,
        destination_name=data.destination_name.strip(),
        destination_type=data.destination_type,
        specialty=data.specialty.strip(),
        reason=data.reason.strip(),
        clinical_notes=data.clinical_notes.strip(),
        urgency=data.urgency,
        status="sent",
        follow_up_date=data.follow_up_date,
    )
    db.add(referral)
    db.flush()

    db.add(
        DoctorReferralStatusHistory(
            referral_id=referral.id,
            changed_by_user_id=user.id,
            previous_status=None,
            new_status="sent",
            note="Referral created.",
        )
    )
    make_audit(
        db,
        user,
        "doctor.referral.create",
        "doctor_referral",
        referral.id,
        {"patient_user_id": patient_user_id, "urgency": data.urgency},
    )
    db.commit()
    db.refresh(referral)
    return referral


@app.get(
    "/api/doctor/patients/{patient_user_id}/referrals",
    response_model=list[DoctorReferralView],
)
def get_doctor_referrals(
    patient_user_id: str,
    doctor: Annotated[tuple[User, DoctorProfile], Depends(approved_doctor)],
    db: Annotated[Session, Depends(get_db)],
) -> list[DoctorReferralView]:
    _, profile = doctor
    assignment = (
        db.query(DoctorPatientAssignment)
        .filter_by(
            doctor_profile_id=profile.id,
            patient_user_id=patient_user_id,
            status="approved",
        )
        .first()
    )
    if assignment is None:
        raise HTTPException(status_code=404, detail="Approved patient connection not found.")

    return (
        db.query(DoctorReferral)
        .filter_by(
            doctor_profile_id=profile.id,
            patient_user_id=patient_user_id,
        )
        .order_by(DoctorReferral.created_at.desc())
        .all()
    )


@app.get(
    "/api/doctor/patients/{patient_user_id}/referrals/{referral_id}",
    response_model=DoctorReferralView,
)
def get_doctor_referral(
    patient_user_id: str,
    referral_id: str,
    doctor: Annotated[tuple[User, DoctorProfile], Depends(approved_doctor)],
    db: Annotated[Session, Depends(get_db)],
) -> DoctorReferralView:
    _, profile = doctor
    return _get_assigned_doctor_referral(db, profile, patient_user_id, referral_id)


@app.patch(
    "/api/doctor/patients/{patient_user_id}/referrals/{referral_id}/status",
    response_model=DoctorReferralView,
)
def update_doctor_referral_status(
    patient_user_id: str,
    referral_id: str,
    data: DoctorReferralStatusInput,
    doctor: Annotated[tuple[User, DoctorProfile], Depends(approved_doctor)],
    db: Annotated[Session, Depends(get_db)],
) -> DoctorReferralView:
    user, profile = doctor
    referral = _get_assigned_doctor_referral(db, profile, patient_user_id, referral_id)

    allowed_transitions = {
        "sent": {"accepted", "declined", "cancelled"},
        "accepted": {"completed", "cancelled"},
    }
    if data.status not in allowed_transitions.get(referral.status, set()):
        raise HTTPException(
            status_code=409,
            detail=f"Cannot change referral status from '{referral.status}' to '{data.status}'.",
        )

    previous_status = referral.status
    referral.status = data.status
    referral.updated_at = utcnow()
    db.add(
        DoctorReferralStatusHistory(
            referral_id=referral.id,
            changed_by_user_id=user.id,
            previous_status=previous_status,
            new_status=data.status,
            note=data.note.strip(),
        )
    )
    make_audit(
        db,
        user,
        "doctor.referral.status_update",
        "doctor_referral",
        referral.id,
        {"previous_status": previous_status, "new_status": data.status},
    )
    db.commit()
    db.refresh(referral)
    return referral


@app.get(
    "/api/doctor/patients/{patient_user_id}/referrals/{referral_id}/history",
    response_model=list[DoctorReferralStatusHistoryView],
)
def get_doctor_referral_history(
    patient_user_id: str,
    referral_id: str,
    doctor: Annotated[tuple[User, DoctorProfile], Depends(approved_doctor)],
    db: Annotated[Session, Depends(get_db)],
) -> list[DoctorReferralStatusHistoryView]:
    _, profile = doctor
    referral = _get_assigned_doctor_referral(db, profile, patient_user_id, referral_id)
    return (
        db.query(DoctorReferralStatusHistory)
        .filter_by(referral_id=referral.id)
        .order_by(DoctorReferralStatusHistory.created_at.asc())
        .all()
    )


@app.post(
    "/api/doctor/prescriptions",
    response_model=DoctorIssuedPrescriptionView,
    status_code=status.HTTP_201_CREATED,
)
def issue_doctor_prescription(
    data: IssuePrescriptionInput,
    doctor: Annotated[tuple[User, DoctorProfile], Depends(approved_doctor)],
    db: Annotated[Session, Depends(get_db)],
) -> DoctorIssuedPrescriptionView:
    user, profile = doctor

    assignment = (
        db.query(DoctorPatientAssignment)
        .filter_by(
            doctor_profile_id=profile.id,
            patient_user_id=data.patient_user_id,
            status="approved",
        )
        .first()
    )
    if assignment is None:
        raise HTTPException(status_code=404, detail="Approved patient connection not found.")

    prescription = IssuedPrescription(
        prescription_code=f"RX-{uuid4().hex[:12].upper()}",
        doctor_profile_id=profile.id,
        patient_user_id=data.patient_user_id,
        medications=[item.model_dump() for item in data.medications],
        diagnosis=data.diagnosis.strip(),
        instructions=data.instructions.strip(),
        status="issued",
    )
    db.add(prescription)
    db.flush()

    make_audit(
        db,
        user,
        "doctor.prescription.issue",
        "issued_prescription",
        prescription.id,
        {
            "patient_user_id": data.patient_user_id,
            "prescription_code": prescription.prescription_code,
        },
    )
    db.commit()
    db.refresh(prescription)
    return prescription


@app.get(
    "/api/doctor/patients/{patient_user_id}/prescriptions",
    response_model=list[DoctorIssuedPrescriptionView],
)
def get_doctor_issued_prescriptions(
    patient_user_id: str,
    doctor: Annotated[tuple[User, DoctorProfile], Depends(approved_doctor)],
    db: Annotated[Session, Depends(get_db)],
) -> list[DoctorIssuedPrescriptionView]:
    _, profile = doctor

    assignment = (
        db.query(DoctorPatientAssignment)
        .filter_by(
            doctor_profile_id=profile.id,
            patient_user_id=patient_user_id,
            status="approved",
        )
        .first()
    )
    if assignment is None:
        raise HTTPException(status_code=404, detail="Approved patient connection not found.")

    return (
        db.query(IssuedPrescription)
        .filter_by(
            doctor_profile_id=profile.id,
            patient_user_id=patient_user_id,
        )
        .order_by(IssuedPrescription.issued_at.desc())
        .all()
    )

@app.post("/api/doctor/patients/requests", response_model=DoctorPatientView)
def request_patient_connection(
    data: DoctorPatientRequestInput,
    doctor: Annotated[tuple[User, DoctorProfile], Depends(approved_doctor)],
    db: Annotated[Session, Depends(get_db)],
) -> DoctorPatientView:
    _, profile = doctor
    username = data.patient_username.strip()

    patient = (
        db.query(User)
        .filter(
            func.lower(User.username) == username.lower(),
            User.role == "patient",
            User.is_active.is_(True),
        )
        .first()
    )
    if patient is None:
        raise HTTPException(status_code=404, detail="Active patient account not found.")

    assignment = (
        db.query(DoctorPatientAssignment)
        .filter_by(
            doctor_profile_id=profile.id,
            patient_user_id=patient.id,
        )
        .first()
    )

    if assignment is not None:
        if assignment.status in {"pending", "approved"}:
            raise HTTPException(
                status_code=409,
                detail="A request is already pending or this patient is already connected.",
            )
        assignment.status = "pending"
        assignment.created_at = utcnow()
        assignment.responded_at = None
    else:
        assignment = DoctorPatientAssignment(
            doctor_profile_id=profile.id,
            patient_user_id=patient.id,
            status="pending",
        )
        db.add(assignment)

    db.commit()
    db.refresh(assignment)

    return DoctorPatientView(
        id=assignment.id,
        patient_user_id=patient.id,
        username=patient.username,
        full_name=patient.full_name,
        area=patient.area,
        status=assignment.status,
        created_at=assignment.created_at,
        responded_at=assignment.responded_at,
    )


@app.get("/api/patient/doctor-requests", response_model=list[PatientDoctorRequestView])
def get_patient_doctor_requests(
    user: Annotated[User, Depends(require_role("patient"))],
    db: Annotated[Session, Depends(get_db)],
) -> list[PatientDoctorRequestView]:
    records = (
        db.query(DoctorPatientAssignment, DoctorProfile, User)
        .join(
            DoctorProfile,
            DoctorProfile.id == DoctorPatientAssignment.doctor_profile_id,
        )
        .join(User, User.id == DoctorProfile.user_id)
        .filter(DoctorPatientAssignment.patient_user_id == user.id)
        .order_by(DoctorPatientAssignment.created_at.desc())
        .all()
    )
    return [
        PatientDoctorRequestView(
            id=assignment.id,
            doctor_name=doctor_user.full_name or doctor_user.username,
            specialty=profile.specialty,
            area=profile.area,
            status=assignment.status,
            created_at=assignment.created_at,
        )
        for assignment, profile, doctor_user in records
    ]


@app.post(
    "/api/patient/doctor-requests/{assignment_id}/respond",
    response_model=PatientDoctorRequestView,
)
def respond_to_doctor_request(
    assignment_id: str,
    data: PatientDoctorResponseInput,
    user: Annotated[User, Depends(require_role("patient"))],
    db: Annotated[Session, Depends(get_db)],
) -> PatientDoctorRequestView:
    assignment = (
        db.query(DoctorPatientAssignment)
        .filter_by(id=assignment_id, patient_user_id=user.id)
        .first()
    )
    if assignment is None:
        raise HTTPException(status_code=404, detail="Doctor request not found.")
    if assignment.status != "pending":
        raise HTTPException(status_code=409, detail="This request is no longer pending.")

    assignment.status = "approved" if data.action == "approve" else "rejected"
    assignment.responded_at = utcnow()
    db.commit()
    db.refresh(assignment)

    profile = db.get(DoctorProfile, assignment.doctor_profile_id)
    doctor_user = db.get(User, profile.user_id) if profile else None
    if profile is None or doctor_user is None:
        raise HTTPException(status_code=404, detail="Doctor profile not found.")

    return PatientDoctorRequestView(
        id=assignment.id,
        doctor_name=doctor_user.full_name or doctor_user.username,
        specialty=profile.specialty,
        area=profile.area,
        status=assignment.status,
        created_at=assignment.created_at,
    )


@app.post(
    "/api/patient/doctor-requests/{assignment_id}/revoke",
    response_model=PatientDoctorRequestView,
)
def revoke_doctor_connection(
    assignment_id: str,
    user: Annotated[User, Depends(require_role("patient"))],
    db: Annotated[Session, Depends(get_db)],
) -> PatientDoctorRequestView:
    assignment = (
        db.query(DoctorPatientAssignment)
        .filter_by(id=assignment_id, patient_user_id=user.id)
        .first()
    )
    if assignment is None:
        raise HTTPException(status_code=404, detail="Doctor connection not found.")
    if assignment.status != "approved":
        raise HTTPException(status_code=409, detail="Only an approved connection can be revoked.")

    assignment.status = "revoked"
    assignment.responded_at = utcnow()
    db.commit()
    db.refresh(assignment)

    profile = db.get(DoctorProfile, assignment.doctor_profile_id)
    doctor_user = db.get(User, profile.user_id) if profile else None
    if profile is None or doctor_user is None:
        raise HTTPException(status_code=404, detail="Doctor profile not found.")

    return PatientDoctorRequestView(
        id=assignment.id,
        doctor_name=doctor_user.full_name or doctor_user.username,
        specialty=profile.specialty,
        area=profile.area,
        status=assignment.status,
        created_at=assignment.created_at,
    )

@app.get(
    "/api/patient/shared-clinical-notes",
    response_model=list[PatientSharedClinicalNoteView],
)
def get_patient_shared_clinical_notes(
    user: Annotated[User, Depends(require_role("patient"))],
    db: Annotated[Session, Depends(get_db)],
) -> list[PatientSharedClinicalNoteView]:
    records = (
        db.query(DoctorClinicalNote, DoctorProfile, User)
        .join(
            DoctorProfile,
            DoctorProfile.id == DoctorClinicalNote.doctor_profile_id,
        )
        .join(User, User.id == DoctorProfile.user_id)
        .join(
            DoctorPatientAssignment,
            DoctorPatientAssignment.doctor_profile_id
            == DoctorClinicalNote.doctor_profile_id,
        )
        .filter(
            DoctorClinicalNote.patient_user_id == user.id,
            DoctorClinicalNote.status == "completed",
            DoctorClinicalNote.shared_at.isnot(None),
            DoctorPatientAssignment.patient_user_id == user.id,
            DoctorPatientAssignment.status == "approved",
        )
        .order_by(DoctorClinicalNote.shared_at.desc())
        .limit(200)
        .all()
    )

    return [
        PatientSharedClinicalNoteView(
            id=note.id,
            doctor_name=doctor_user.full_name or doctor_user.username,
            specialty=profile.specialty,
            symptoms=note.symptoms,
            observations=note.observations,
            assessment=note.assessment,
            treatment_plan=note.treatment_plan,
            follow_up_date=note.follow_up_date,
            created_at=note.created_at,
            completed_at=note.completed_at,
            shared_at=note.shared_at,
        )
        for note, profile, doctor_user in records
    ]


@app.get(
    "/api/patient/referrals",
    response_model=list[PatientReferralView],
)
def get_patient_referrals(
    user: Annotated[User, Depends(require_role("patient"))],
    db: Annotated[Session, Depends(get_db)],
) -> list[PatientReferralView]:
    records = (
        db.query(DoctorReferral, DoctorProfile, User)
        .join(
            DoctorProfile,
            DoctorProfile.id == DoctorReferral.doctor_profile_id,
        )
        .join(User, User.id == DoctorProfile.user_id)
        .join(
            DoctorPatientAssignment,
            DoctorPatientAssignment.doctor_profile_id
            == DoctorReferral.doctor_profile_id,
        )
        .filter(
            DoctorReferral.patient_user_id == user.id,
            DoctorPatientAssignment.patient_user_id == user.id,
            DoctorPatientAssignment.status == "approved",
        )
        .order_by(DoctorReferral.created_at.desc())
        .limit(200)
        .all()
    )

    return [
        PatientReferralView(
            id=referral.id,
            doctor_name=doctor_user.full_name or doctor_user.username,
            specialty=referral.specialty,
            destination_name=referral.destination_name,
            destination_type=referral.destination_type,
            reason=referral.reason,
            clinical_notes=referral.clinical_notes,
            urgency=referral.urgency,
            status=referral.status,
            follow_up_date=referral.follow_up_date,
            created_at=referral.created_at,
            updated_at=referral.updated_at,
        )
        for referral, profile, doctor_user in records
    ]


@app.get(
    "/api/patient/recommendations",
    response_model=list[PatientCareRecommendationView],
)
def get_patient_care_recommendations(
    user: Annotated[User, Depends(require_role("patient"))],
    db: Annotated[Session, Depends(get_db)],
) -> list[PatientCareRecommendationView]:
    records = (
        db.query(DoctorCareRecommendation, DoctorProfile, User)
        .join(
            DoctorProfile,
            DoctorProfile.id == DoctorCareRecommendation.doctor_profile_id,
        )
        .join(User, User.id == DoctorProfile.user_id)
        .filter(DoctorCareRecommendation.patient_user_id == user.id)
        .order_by(DoctorCareRecommendation.created_at.desc())
        .all()
    )

    return [
        PatientCareRecommendationView(
            id=recommendation.id,
            doctor_name=doctor_user.full_name or doctor_user.username,
            specialty=profile.specialty,
            title=recommendation.title,
            content=recommendation.content,
            created_at=recommendation.created_at,
            follow_up_date=recommendation.follow_up_date,
            read_at=recommendation.read_at,
        )
        for recommendation, profile, doctor_user in records
    ]


@app.get(
    "/api/patient/prescriptions",
    response_model=list[PatientIssuedPrescriptionView],
)
def get_patient_issued_prescriptions(
    user: Annotated[User, Depends(require_role("patient"))],
    db: Annotated[Session, Depends(get_db)],
) -> list[PatientIssuedPrescriptionView]:
    records = (
        db.query(IssuedPrescription, DoctorProfile, User)
        .join(DoctorProfile, DoctorProfile.id == IssuedPrescription.doctor_profile_id)
        .join(User, User.id == DoctorProfile.user_id)
        .filter(IssuedPrescription.patient_user_id == user.id)
        .order_by(IssuedPrescription.issued_at.desc())
        .all()
    )

    results = []
    for prescription, profile, doctor_user in records:
        results.append(
            PatientIssuedPrescriptionView(
                id=prescription.id,
                prescription_code=prescription.prescription_code,
                doctor_name=doctor_user.full_name or doctor_user.username,
                specialty=profile.specialty,
                medications=prescription.medications or [],
                diagnosis=prescription.diagnosis,
                instructions=prescription.instructions,
                status=prescription.status,
                issued_at=prescription.issued_at,
            )
        )

        make_audit(
            db,
            user,
            "patient.prescription.view",
            "issued_prescription",
            prescription.id,
            {"prescription_code": prescription.prescription_code},
        )

    if records:
        db.commit()

    return results

@app.patch(
    "/api/patient/recommendations/{recommendation_id}/read",
    response_model=PatientCareRecommendationView,
)
def acknowledge_patient_care_recommendation(
    recommendation_id: str,
    user: Annotated[User, Depends(require_role("patient"))],
    db: Annotated[Session, Depends(get_db)],
) -> PatientCareRecommendationView:
    record = (
        db.query(DoctorCareRecommendation)
        .filter_by(id=recommendation_id, patient_user_id=user.id)
        .first()
    )
    if record is None:
        raise HTTPException(status_code=404, detail="Recommendation not found.")

    if record.read_at is None:
        record.read_at = utcnow()
        make_audit(
            db,
            user,
            "patient.recommendation.acknowledge",
            "doctor_care_recommendation",
            record.id,
            {"doctor_profile_id": record.doctor_profile_id},
        )
        db.commit()
        db.refresh(record)

    profile = db.get(DoctorProfile, record.doctor_profile_id)
    doctor_user = db.get(User, profile.user_id) if profile else None
    if profile is None or doctor_user is None:
        raise HTTPException(status_code=404, detail="Recommendation author not found.")

    return PatientCareRecommendationView(
        id=record.id,
        doctor_name=doctor_user.full_name or doctor_user.username,
        specialty=profile.specialty,
        title=record.title,
        content=record.content,
        created_at=record.created_at,
        follow_up_date=record.follow_up_date,
        read_at=record.read_at,
    )


@app.get("/api/pharmacy/profile", response_model=PharmacyProfileView)
def get_pharmacy_profile(pharmacy: Annotated[tuple[User, PharmacyProfile], Depends(approved_pharmacy)]) -> PharmacyProfileView:
    return profile_view(pharmacy[1])


@app.put("/api/pharmacy/profile", response_model=PharmacyProfileView)
def update_pharmacy_profile(
    data: PharmacyProfileInput,
    pharmacy: Annotated[tuple[User, PharmacyProfile], Depends(approved_pharmacy)],
    db: Annotated[Session, Depends(get_db)],
) -> PharmacyProfileView:
    user, profile = pharmacy
    for key, value in data.model_dump().items():
        setattr(profile, key, value.strip() if isinstance(value, str) else value)
    user.area = profile.area
    db.commit()
    db.refresh(profile)
    return profile_view(profile)

@app.get("/api/pharmacy/medicines", response_model=list[PharmacyMedicineView])
def get_pharmacy_medicines(
    pharmacy: Annotated[tuple[User, PharmacyProfile], Depends(approved_pharmacy)],
    db: Annotated[Session, Depends(get_db)],
) -> list[PharmacyMedicineView]:
    medicines = db.query(Medicine).order_by(Medicine.generic_name).all()
    return [
        PharmacyMedicineView(
            id=item.id,
            code=item.code,
            generic_name=item.generic_name,
            brand_names=item.brand_names,
            medicine_type=item.medicine_type,
            form=item.form,
        )
        for item in medicines
    ]


@app.get("/api/pharmacy/inventory", response_model=list[InventoryView])
def get_inventory(
    pharmacy: Annotated[tuple[User, PharmacyProfile], Depends(approved_pharmacy)],
    db: Annotated[Session, Depends(get_db)],
    q: str | None = None,
    low_stock: bool = False,
) -> list[InventoryView]:
    query = db.query(InventoryItem).filter_by(pharmacy_id=pharmacy[1].id).join(Medicine)
    if q:
        query = query.filter(func.lower(Medicine.generic_name).like(f"%{q.strip().lower()}%"))
    items = query.order_by(Medicine.generic_name).all()
    if low_stock:
        items = [item for item in items if item.quantity <= item.low_stock_threshold]
    return [inventory_view(item) for item in items]


@app.post("/api/pharmacy/inventory", response_model=InventoryView, status_code=status.HTTP_201_CREATED)
def add_inventory(
    data: InventoryInput,
    pharmacy: Annotated[tuple[User, PharmacyProfile], Depends(approved_pharmacy)],
    db: Annotated[Session, Depends(get_db)],
) -> InventoryView:
    medicine = db.get(Medicine, data.medicine_id)
    if medicine is None:
        raise HTTPException(status_code=404, detail="Medicine not found.")
    existing = db.query(InventoryItem).filter_by(pharmacy_id=pharmacy[1].id, medicine_id=medicine.id).first()
    if existing:
        raise HTTPException(status_code=409, detail="This medicine is already in your inventory. Update its stock instead.")
    item = InventoryItem(
        pharmacy_id=pharmacy[1].id,
        medicine_id=medicine.id,
        quantity=data.quantity,
        low_stock_threshold=data.low_stock_threshold,
        unit_price=data.unit_price,
    )
    db.add(item)
    db.commit()
    db.refresh(item)
    return inventory_view(item)


@app.post("/api/pharmacy/inventory/{item_id}/stock", response_model=InventoryView)
def update_stock(
    item_id: str,
    data: StockMovementInput,
    pharmacy: Annotated[tuple[User, PharmacyProfile], Depends(approved_pharmacy)],
    db: Annotated[Session, Depends(get_db)],
) -> InventoryView:
    item = db.query(InventoryItem).filter_by(id=item_id, pharmacy_id=pharmacy[1].id).first()
    if item is None:
        raise HTTPException(status_code=404, detail="Inventory item not found.")
    if data.change == 0:
        raise HTTPException(status_code=422, detail="Stock change must not be zero.")
    if data.reason == "sale" and data.change > 0:
        raise HTTPException(status_code=422, detail="A sale must reduce stock.")
    if data.reason == "restock" and data.change < 0:
        raise HTTPException(status_code=422, detail="A restock must increase stock.")
    if item.quantity + data.change < 0:
        raise HTTPException(status_code=422, detail="This update would make stock negative.")
    item.quantity += data.change
    item.updated_at = utcnow()
    db.add(StockMovement(
        inventory_item_id=item.id,
        change=data.change,
        reason=data.reason,
        created_by=pharmacy[0].id,
    ))
    db.commit()
    db.refresh(item)
    return inventory_view(item)


@app.get("/api/pharmacy/inventory/{item_id}/movements", response_model=list[StockMovementView])
def get_stock_movements(
    item_id: str,
    pharmacy: Annotated[tuple[User, PharmacyProfile], Depends(approved_pharmacy)],
    db: Annotated[Session, Depends(get_db)],
) -> list[StockMovementView]:
    item = db.query(InventoryItem).filter_by(id=item_id, pharmacy_id=pharmacy[1].id).first()
    if item is None:
        raise HTTPException(status_code=404, detail="Inventory item not found.")
    rows = db.query(StockMovement).filter_by(inventory_item_id=item.id).order_by(StockMovement.created_at.desc()).all()
    return [StockMovementView(id=row.id, change=row.change, reason=row.reason, created_at=row.created_at) for row in rows]


@app.post("/api/pharmacy/prescriptions/verify", response_model=PrescriptionCheckView)
def verify_prescription(
    data: PrescriptionInput,
    pharmacy: Annotated[tuple[User, PharmacyProfile], Depends(approved_pharmacy)],
    db: Annotated[Session, Depends(get_db)],
) -> PrescriptionCheckView:
    medicines = db.query(Medicine).all()
    medicine_by_name = {item.generic_name.lower(): item for item in medicines}
    selected = [medicine_by_name.get(name.strip().lower()) for name in data.medicines]
    findings: list[str] = []
    if any(item is None for item in selected):
        findings.append("One or more medicine names are not in the knowledge base; verify them with a qualified professional.")
    known = [item for item in selected if item is not None]
    if any(item.medicine_type == "PRESCRIPTION_ONLY" for item in known):
        findings.append("This list contains prescription-only medicine. Check the prescription and relevant local requirements.")
    interaction_rows = check_interactions(db, [item.id for item in known])
    major = [item for item in interaction_rows if item["severity"] == "major"]
    if major:
        findings.extend([f"Major interaction: {item['a']} + {item['b']}. {item['management']}" for item in major])
    status_value = "needs_review" if findings else "verified"
    if any(item["severity"] == "major" for item in interaction_rows):
        status_value = "rejected"
    record = PrescriptionCheck(
        pharmacy_id=pharmacy[1].id,
        prescription_code=data.prescription_code.strip(),
        prescriber_name=data.prescriber_name.strip(),
        patient_name=data.patient_name.strip(),
        medicines=data.medicines,
        status=status_value,
        notes=data.notes.strip(),
        interaction_findings=findings,
    )
    db.add(record)
    db.commit()
    db.refresh(record)
    return PrescriptionCheckView(
        id=record.id,
        prescription_code=record.prescription_code,
        status=record.status,
        notes=record.notes,
        findings=record.interaction_findings,
        checked_at=record.checked_at,
    )


@app.get("/api/pharmacy/prescriptions", response_model=list[PrescriptionCheckView])
def get_prescriptions(
    pharmacy: Annotated[tuple[User, PharmacyProfile], Depends(approved_pharmacy)],
    db: Annotated[Session, Depends(get_db)],
) -> list[PrescriptionCheckView]:
    records = db.query(PrescriptionCheck).filter_by(pharmacy_id=pharmacy[1].id).order_by(PrescriptionCheck.checked_at.desc()).limit(100).all()
    return [
        PrescriptionCheckView(
            id=item.id,
            prescription_code=item.prescription_code,
            status=item.status,
            notes=item.notes,
            findings=item.interaction_findings or [],
            checked_at=item.checked_at,
        )
        for item in records
    ]


@app.get("/api/pharmacy/alerts", response_model=list[EmergencyAlertView])
def get_emergency_alerts(
    pharmacy: Annotated[tuple[User, PharmacyProfile], Depends(approved_pharmacy)],
    db: Annotated[Session, Depends(get_db)],
    status_filter: str | None = Query(default=None, alias="status"),
) -> list[EmergencyAlertView]:
    query = db.query(EmergencyAlert).filter(func.lower(EmergencyAlert.area) == pharmacy[1].area.lower())
    if status_filter:
        query = query.filter_by(status=status_filter)
    return [
        EmergencyAlertView(
            id=row.id, area=row.area, symptoms_summary=row.symptoms_summary,
            severity=row.severity, status=row.status, created_at=row.created_at,
        )
        for row in query.order_by(EmergencyAlert.created_at.desc()).limit(100).all()
    ]


@app.post("/api/pharmacy/alerts/{alert_id}/acknowledge", response_model=EmergencyAlertView)
def acknowledge_alert(
    alert_id: str,
    pharmacy: Annotated[tuple[User, PharmacyProfile], Depends(approved_pharmacy)],
    db: Annotated[Session, Depends(get_db)],
) -> EmergencyAlertView:
    row = db.query(EmergencyAlert).filter_by(id=alert_id, area=pharmacy[1].area).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Alert not found for your pharmacy area.")
    row.status = "acknowledged"
    row.acknowledged_by_pharmacy_id = pharmacy[1].id
    db.commit()
    db.refresh(row)
    return EmergencyAlertView(
        id=row.id, area=row.area, symptoms_summary=row.symptoms_summary,
        severity=row.severity, status=row.status, created_at=row.created_at,
    )



@app.get("/api/admin/alerts", response_model=list[EmergencyAlertView])
def admin_get_emergency_alerts(
    _user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
    status_filter: str | None = Query(default=None, alias="status"),
) -> list[EmergencyAlertView]:
    query = db.query(EmergencyAlert)
    if status_filter:
        query = query.filter_by(status=status_filter)

    return [
        EmergencyAlertView(
            id=row.id,
            area=row.area,
            symptoms_summary=row.symptoms_summary,
            severity=row.severity,
            status=row.status,
            created_at=row.created_at,
        )
        for row in query.order_by(EmergencyAlert.created_at.desc()).limit(100).all()
    ]


@app.post("/api/admin/alerts/{alert_id}/acknowledge", response_model=EmergencyAlertView)
def admin_acknowledge_emergency_alert(
    alert_id: str,
    user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> EmergencyAlertView:
    row = db.query(EmergencyAlert).filter_by(id=alert_id).first()
    if row is None:
        raise HTTPException(status_code=404, detail="Emergency alert not found.")

    if row.status == "open":
        row.status = "acknowledged"
        make_audit(
            db,
            user,
            "emergency_alert.acknowledged",
            "emergency_alert",
            row.id,
            {"area": row.area, "severity": row.severity, "acknowledged_by": "admin"},
        )
        db.commit()
        db.refresh(row)

    return EmergencyAlertView(
        id=row.id,
        area=row.area,
        symptoms_summary=row.symptoms_summary,
        severity=row.severity,
        status=row.status,
        created_at=row.created_at,
    )


@app.get(
    "/api/admin/alerts/{alert_id}/patient-history",
    response_model=AdminEmergencyPatientHistoryView,
)
def admin_get_emergency_patient_history(
    alert_id: str,
    _user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> AdminEmergencyPatientHistoryView:
    alert = db.query(EmergencyAlert).filter_by(id=alert_id).first()
    if alert is None:
        raise HTTPException(status_code=404, detail="Emergency alert not found.")

    empty_history = AdminEmergencyPatientHistoryView(
        alert_id=alert.id,
        patient_found=False,
    )
    if not alert.consultation_id:
        return empty_history

    emergency_consultation = (
        db.query(Consultation)
        .filter_by(id=alert.consultation_id)
        .first()
    )
    if emergency_consultation is None or not emergency_consultation.user_id:
        return empty_history

    patient = db.query(User).filter_by(id=emergency_consultation.user_id).first()
    if patient is None:
        return empty_history

    records = (
        db.query(Consultation)
        .filter_by(user_id=patient.id)
        .order_by(Consultation.created_at.desc())
        .limit(100)
        .all()
    )

    summaries = []
    for record in records:
        diagnoses = (record.results or {}).get("diagnoses") or []
        top_diagnosis = (
            diagnoses[0].get("disease")
            if diagnoses and isinstance(diagnoses[0], dict)
            else None
        )
        summaries.append(
            ConsultationSummary(
                id=record.id,
                created_at=record.created_at,
                symptoms=record.normalized_symptoms or [],
                top_diagnosis=top_diagnosis,
                confidence=record.confidence_top1,
                emergency=record.emergency_triggered,
            )
        )

    return AdminEmergencyPatientHistoryView(
        alert_id=alert.id,
        patient_found=True,
        patient_id=patient.id,
        full_name=patient.full_name,
        username=patient.username,
        area=patient.area,
        age_group=patient.age_group,
        consultations=summaries,
    )


@app.get("/api/admin/knowledge", response_model=list[KnowledgeRecordView])
def get_knowledge_base(
    _user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> list[KnowledgeRecordView]:
    result = []
    for disease in db.query(Disease).order_by(Disease.name).all():
        symptoms = [item.symptom.name for item in disease.symptoms]
        mapping = disease.medicine_mappings[0] if disease.medicine_mappings else None
        result.append(KnowledgeRecordView(
            id=disease.id,
            disease=disease.name,
            symptoms=symptoms,
            medicine=mapping.medicine.generic_name if mapping else "No medicine mapped",
            severity=disease.severity_level,
            requires_doctor=disease.requires_doctor,
        ))
    return result


@app.post("/api/admin/knowledge", response_model=KnowledgeRecordView, status_code=status.HTTP_201_CREATED)
def add_knowledge(
    data: KnowledgeInput,
    user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> KnowledgeRecordView:
    disease = db.query(Disease).filter(func.lower(Disease.name) == data.disease_name.strip().lower()).first()
    if disease is None:
        disease = Disease(
            code=f"ADMIN_{uuid4().hex[:8].upper()}",
            name=data.disease_name.strip(),
            category="admin-added",
            severity_level=3,
            requires_doctor=True,
            description="This new knowledge entry requires professional review.",
            home_care_advice="Arrange professional assessment. Do not rely on this prototype alone.",
            when_to_see_doctor="Consult a qualified health professional.",
        )
        db.add(disease)
        db.flush()
    symptom_names = [name.strip().lower() for name in data.symptoms.split(",") if name.strip()]
    symptom_rows = []
    for name in symptom_names[:10]:
        symptom = db.query(Symptom).filter(func.lower(Symptom.name) == name).first()
        if symptom is None:
            symptom = Symptom(
                code=f"ADMIN_{uuid4().hex[:8].upper()}",
                name=name,
                category="general",
                synonyms=[],
                emergency_level=0,
            )
            db.add(symptom)
            db.flush()
        symptom_rows.append(symptom)
        if not db.query(DiseaseSymptom).filter_by(disease_id=disease.id, symptom_id=symptom.id).first():
            db.add(DiseaseSymptom(disease_id=disease.id, symptom_id=symptom.id, weight=0.65))
    medicine = db.query(Medicine).filter(func.lower(Medicine.generic_name) == data.recommended_medicine.strip().lower()).first()
    if medicine is None:
        medicine = Medicine(
            code=f"ADMIN_{uuid4().hex[:8].upper()}",
            generic_name=data.recommended_medicine.strip(),
            medicine_type="PRESCRIPTION_ONLY",
            form="other",
            dosage_adult="Clinician-directed only.",
            dosage_elderly="Clinician-directed only.",
            usage_instructions="This medicine must be reviewed by a qualified professional.",
            contraindications=[],
            side_effects=[],
            precautions="New medicines default to prescription-only until clinically reviewed.",
        )
        db.add(medicine)
        db.flush()
    if not db.query(DiseaseMedicine).filter_by(disease_id=disease.id, medicine_id=medicine.id).first():
        db.add(DiseaseMedicine(
            disease_id=disease.id,
            medicine_id=medicine.id,
            priority=1,
            evidence_level="C",
            review_status="pending",
            evidence_source="",
            clinical_rationale="",
            review_notes="",
            reviewed_by_doctor_profile_id=None,
            reviewed_at=None,
        ))
    make_audit(db, user, "knowledge.create", "disease", disease.id)
    db.commit()
    db.refresh(disease)
    return KnowledgeRecordView(
        id=disease.id,
        disease=disease.name,
        symptoms=[item.symptom.name for item in disease.symptoms],
        medicine=disease.medicine_mappings[0].medicine.generic_name if disease.medicine_mappings else "No medicine mapped",
        severity=disease.severity_level,
        requires_doctor=disease.requires_doctor,
    )



@app.get("/api/admin/medicines", response_model=list[PharmacyMedicineView])
def admin_get_medicines(
    _user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> list[PharmacyMedicineView]:
    medicines = db.query(Medicine).order_by(Medicine.generic_name).all()
    return [
        PharmacyMedicineView(
            id=item.id,
            code=item.code,
            generic_name=item.generic_name,
            brand_names=item.brand_names or [],
            medicine_type=item.medicine_type,
            form=item.form,
        )
        for item in medicines
    ]


@app.post(
    "/api/admin/medicines",
    response_model=PharmacyMedicineView,
    status_code=status.HTTP_201_CREATED,
)
def admin_add_medicine(
    data: AdminMedicineInput,
    user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> PharmacyMedicineView:
    code = data.code.strip().upper()
    generic_name = data.generic_name.strip()
    form = data.form.strip().lower()
    brand_names = list(dict.fromkeys(
        brand.strip() for brand in data.brand_names if brand.strip()
    ))

    if db.query(Medicine).filter(func.upper(Medicine.code) == code).first():
        raise HTTPException(status_code=409, detail="A medicine with this code already exists.")

    if db.query(Medicine).filter(
        func.lower(Medicine.generic_name) == generic_name.lower()
    ).first():
        raise HTTPException(status_code=409, detail="This generic medicine name already exists.")

    medicine = Medicine(
        code=code,
        generic_name=generic_name,
        brand_names=brand_names,
        medicine_type=data.medicine_type,
        form=form,
    )
    db.add(medicine)
    db.flush()
    make_audit(db, user, "medicine.create", "medicine", medicine.id)
    db.commit()
    db.refresh(medicine)

    return PharmacyMedicineView(
        id=medicine.id,
        code=medicine.code,
        generic_name=medicine.generic_name,
        brand_names=medicine.brand_names or [],
        medicine_type=medicine.medicine_type,
        form=medicine.form,
    )

@app.get("/api/admin/analytics", response_model=AnalyticsView)
def get_analytics(_user: Annotated[User, Depends(require_role("admin"))], db: Annotated[Session, Depends(get_db)]) -> AnalyticsView:
    logs = db.query(ConsultationLog).all()
    total = len(logs)
    emergency_count = sum(1 for item in logs if item.emergency_triggered)
    low_confidence_count = sum(1 for item in logs if item.confidence_score < 0.5)
    feedbacks = [item.feedback for item in db.query(Consultation).all() if item.feedback in {"helpful", "not_helpful"}]
    helpful = sum(1 for item in feedbacks if item == "helpful")
    counts: dict[str, int] = defaultdict(int)
    for item in logs:
        if item.predicted_disease:
            counts[item.predicted_disease] += 1
    top = [name for name, _count in sorted(counts.items(), key=lambda pair: pair[1], reverse=True)[:5]]
    return AnalyticsView(
        total_consultations=total,
        emergency_count=emergency_count,
        low_confidence_rate=round(low_confidence_count / total, 3) if total else 0,
        helpful_rate=round(helpful / len(feedbacks), 3) if feedbacks else 0,
        average_response_time_ms=round(sum(item.response_time_ms for item in logs) / total, 1) if total else 0,
        top_diseases=top,
    )


@app.get("/api/admin/model", response_model=ModelMetricsView)
def get_model_metrics(_user: Annotated[User, Depends(require_role("admin"))], db: Annotated[Session, Depends(get_db)]) -> ModelMetricsView:
    return ModelMetricsView.model_validate(current_metrics(db))


@app.post("/api/admin/model/retrain", response_model=ModelMetricsView)
def retrain_model(
    user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> ModelMetricsView:
    result = train_model(db, require_threshold=True)
    make_audit(db, user, "model.retrain", "model", result["version"], {"activated": result["activated"], "accuracy": result["accuracy"]})
    db.commit()
    if result["activated"]:
        load_model(db)
    return ModelMetricsView.model_validate(current_metrics(db))


@app.get("/api/admin/pharmacists", response_model=list[PharmacyProfileView])
def get_pharmacists(
    _user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
    status_filter: str | None = Query(default=None, alias="status"),
) -> list[PharmacyProfileView]:
    query = db.query(PharmacyProfile)
    if status_filter:
        query = query.filter_by(status=status_filter)
    return [profile_view(item) for item in query.order_by(PharmacyProfile.status, PharmacyProfile.pharmacy_name).all()]


def update_pharmacist_status(
    profile_id: str,
    new_status: str,
    user: User,
    db: Session,
) -> PharmacyProfileView:
    profile = db.query(PharmacyProfile).filter_by(id=profile_id).first()
    if profile is None:
        profile = db.query(PharmacyProfile).filter_by(user_id=profile_id).first()
    if profile is None:
        raise HTTPException(status_code=404, detail="Pharmacist application not found.")
    profile.status = new_status
    profile.approved_by = user.id if new_status == "approved" else None
    profile.approved_at = utcnow() if new_status == "approved" else None
    make_audit(db, user, f"pharmacist.{new_status}", "pharmacy_profile", profile.id)
    db.commit()
    db.refresh(profile)
    return profile_view(profile)


@app.post("/api/admin/pharmacists/{profile_id}/approve", response_model=PharmacyProfileView)
def approve_pharmacist(
    profile_id: str,
    user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> PharmacyProfileView:
    return update_pharmacist_status(profile_id, "approved", user, db)


@app.post("/api/admin/pharmacists/{profile_id}/reject", response_model=PharmacyProfileView)
def reject_pharmacist(
    profile_id: str,
    user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> PharmacyProfileView:
    return update_pharmacist_status(profile_id, "rejected", user, db)


@app.get("/api/admin/doctors", response_model=list[DoctorProfileView])
def get_doctors(
    _user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
    status_filter: str | None = Query(default=None, alias="status"),
) -> list[DoctorProfileView]:
    query = db.query(DoctorProfile)
    if status_filter:
        if status_filter not in {"pending", "approved", "rejected"}:
            raise HTTPException(status_code=422, detail="Invalid doctor application status.")
        query = query.filter_by(status=status_filter)
    profiles = query.order_by(
        DoctorProfile.status,
        DoctorProfile.specialty,
    ).all()
    return [doctor_profile_view(item) for item in profiles]


def update_doctor_status(
    profile_id: str,
    new_status: str,
    user: User,
    db: Session,
) -> DoctorProfileView:
    profile = db.query(DoctorProfile).filter_by(id=profile_id).first()
    if profile is None:
        profile = db.query(DoctorProfile).filter_by(user_id=profile_id).first()
    if profile is None:
        raise HTTPException(status_code=404, detail="Doctor application not found.")

    profile.status = new_status
    profile.approved_by = user.id if new_status == "approved" else None
    profile.approved_at = utcnow() if new_status == "approved" else None
    make_audit(db, user, f"doctor.{new_status}", "doctor_profile", profile.id)
    db.commit()
    db.refresh(profile)
    return doctor_profile_view(profile)


@app.post("/api/admin/doctors/{profile_id}/approve", response_model=DoctorProfileView)
def approve_doctor(
    profile_id: str,
    user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> DoctorProfileView:
    return update_doctor_status(profile_id, "approved", user, db)


@app.post("/api/admin/doctors/{profile_id}/reject", response_model=DoctorProfileView)
def reject_doctor(
    profile_id: str,
    user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> DoctorProfileView:
    return update_doctor_status(profile_id, "rejected", user, db)


# ---------------------------------------------------------
@app.get("/api/admin/doctors/{profile_id}/history", response_model=list[DoctorApplicationHistoryEventView])
def get_doctor_application_history(
    profile_id: str,
    _user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> list[DoctorApplicationHistoryEventView]:
    profile = db.query(DoctorProfile).filter_by(id=profile_id).first()
    if profile is None:
        raise HTTPException(status_code=404, detail="Doctor application not found.")

    records = (
        db.query(AuditLog, User)
        .join(User, AuditLog.user_id == User.id)
        .filter(
            AuditLog.entity == "doctor_profile",
            AuditLog.entity_id == profile.id,
            AuditLog.action.in_(["doctor.approved", "doctor.rejected"]),
        )
        .order_by(AuditLog.created_at.asc(), AuditLog.id.asc())
        .all()
    )

    return [
        DoctorApplicationHistoryEventView(
            id=audit.id,
            action=audit.action,
            administrator_user_id=administrator.id,
            administrator_username=administrator.username,
            administrator_full_name=administrator.full_name,
            created_at=audit.created_at,
        )
        for audit, administrator in records
    ]

# ADMIN: SYMPTOM MANAGEMENT
# ---------------------------------------------------------

@app.get("/api/admin/symptoms", response_model=list[AdminSymptomView])
def admin_get_symptoms(
    _user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
    include_archived: bool = Query(default=True),
) -> list[AdminSymptomView]:
    query = db.query(Symptom)

    if not include_archived:
        query = query.filter(Symptom.is_active.is_(True))

    symptoms = query.order_by(Symptom.name.asc()).all()
    return [AdminSymptomView.model_validate(item) for item in symptoms]


@app.post(
    "/api/admin/symptoms",
    response_model=AdminSymptomView,
    status_code=status.HTTP_201_CREATED,
)
def admin_create_symptom(
    data: AdminSymptomCreate,
    user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> AdminSymptomView:
    name = data.name.strip()

    if not name:
        raise HTTPException(status_code=422, detail="Symptom name is required.")

    existing = (
        db.query(Symptom)
        .filter(func.lower(Symptom.name) == name.lower())
        .first()
    )

    if existing:
        raise HTTPException(
            status_code=409,
            detail="A symptom with this name already exists.",
        )

    symptom = Symptom(
        code=f"ADMIN_{uuid4().hex[:8].upper()}",
        name=name,
        category=data.category.strip(),
        synonyms=[
            value.strip()
            for value in data.synonyms
            if value.strip()
        ],
        emergency_level=data.emergency_level,
        is_active=True,
    )

    db.add(symptom)
    db.flush()

    make_audit(
        db,
        user,
        "symptom.create",
        "symptom",
        symptom.id,
        {"name": symptom.name},
    )

    db.commit()
    db.refresh(symptom)

    return AdminSymptomView.model_validate(symptom)


@app.patch(
    "/api/admin/symptoms/{symptom_id}",
    response_model=AdminSymptomView,
)
def admin_update_symptom(
    symptom_id: str,
    data: AdminSymptomUpdate,
    user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> AdminSymptomView:
    symptom = db.query(Symptom).filter_by(id=symptom_id).first()

    if symptom is None:
        raise HTTPException(status_code=404, detail="Symptom not found.")

    updates = data.model_dump(exclude_unset=True)

    if "name" in updates:
        name = (updates["name"] or "").strip()

        if not name:
            raise HTTPException(
                status_code=422,
                detail="Symptom name cannot be empty.",
            )

        duplicate = (
            db.query(Symptom)
            .filter(
                func.lower(Symptom.name) == name.lower(),
                Symptom.id != symptom.id,
            )
            .first()
        )

        if duplicate:
            raise HTTPException(
                status_code=409,
                detail="Another symptom already uses this name.",
            )

        updates["name"] = name

    if "category" in updates:
        if updates["category"] is None or not updates["category"].strip():
            raise HTTPException(
                status_code=422,
                detail="Symptom category cannot be empty.",
            )
        updates["category"] = updates["category"].strip()

    if "synonyms" in updates and updates["synonyms"] is not None:
        updates["synonyms"] = list(
            dict.fromkeys(
                value.strip()
                for value in updates["synonyms"]
                if value.strip()
            )
        )

    for field, value in updates.items():
        if value is None:
            raise HTTPException(
                status_code=422,
                detail=f"{field} cannot be null.",
            )
        setattr(symptom, field, value)

    make_audit(
        db,
        user,
        "symptom.update",
        "symptom",
        symptom.id,
        {"updated_fields": list(updates.keys())},
    )

    db.commit()
    db.refresh(symptom)

    return AdminSymptomView.model_validate(symptom)


@app.post(
    "/api/admin/symptoms/{symptom_id}/archive",
    response_model=AdminSymptomView,
)
def admin_archive_symptom(
    symptom_id: str,
    user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> AdminSymptomView:
    symptom = db.query(Symptom).filter_by(id=symptom_id).first()

    if symptom is None:
        raise HTTPException(status_code=404, detail="Symptom not found.")

    if symptom.is_active:
        symptom.is_active = False

        make_audit(
            db,
            user,
            "symptom.archive",
            "symptom",
            symptom.id,
            {"name": symptom.name},
        )

        db.commit()
        db.refresh(symptom)

    return AdminSymptomView.model_validate(symptom)


@app.post(
    "/api/admin/symptoms/{symptom_id}/restore",
    response_model=AdminSymptomView,
)
def admin_restore_symptom(
    symptom_id: str,
    user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> AdminSymptomView:
    symptom = db.query(Symptom).filter_by(id=symptom_id).first()

    if symptom is None:
        raise HTTPException(status_code=404, detail="Symptom not found.")

    if not symptom.is_active:
        symptom.is_active = True

        make_audit(
            db,
            user,
            "symptom.restore",
            "symptom",
            symptom.id,
            {"name": symptom.name},
        )

        db.commit()
        db.refresh(symptom)

    return AdminSymptomView.model_validate(symptom)

# ---------------------------------------------------------
# ADMIN: DISEASE MANAGEMENT
# ---------------------------------------------------------

def admin_disease_view(disease: Disease) -> AdminDiseaseView:
    return AdminDiseaseView.model_validate(disease)


def admin_mapping_view(mapping: DiseaseSymptom) -> AdminDiseaseSymptomView:
    return AdminDiseaseSymptomView(
        id=mapping.id,
        disease_id=mapping.disease_id,
        symptom_id=mapping.symptom_id,
        symptom_name=mapping.symptom.name,
        weight=mapping.weight,
        is_typical=mapping.is_typical,
    )


@app.get("/api/admin/diseases", response_model=list[AdminDiseaseView])
def admin_get_diseases(
    _user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
    include_archived: bool = Query(default=True),
) -> list[AdminDiseaseView]:
    query = db.query(Disease)

    if not include_archived:
        query = query.filter(Disease.is_active.is_(True))

    diseases = query.order_by(Disease.name.asc()).all()
    return [admin_disease_view(item) for item in diseases]


@app.post(
    "/api/admin/diseases",
    response_model=AdminDiseaseView,
    status_code=status.HTTP_201_CREATED,
)
def admin_create_disease(
    data: AdminDiseaseCreate,
    user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> AdminDiseaseView:
    name = data.name.strip()

    if not name:
        raise HTTPException(status_code=422, detail="Disease name is required.")

    duplicate = (
        db.query(Disease)
        .filter(func.lower(Disease.name) == name.lower())
        .first()
    )

    if duplicate:
        raise HTTPException(
            status_code=409,
            detail="A disease with this name already exists.",
        )

    disease = Disease(
        code=f"ADMIN_{uuid4().hex[:8].upper()}",
        name=name,
        category=data.category.strip(),
        severity_level=data.severity_level,
        requires_doctor=data.requires_doctor,
        typical_duration=data.typical_duration.strip(),
        description=data.description.strip(),
        home_care_advice=data.home_care_advice.strip(),
        when_to_see_doctor=data.when_to_see_doctor.strip(),
        is_active=True,
    )

    db.add(disease)
    db.flush()

    make_audit(
        db,
        user,
        "disease.create",
        "disease",
        disease.id,
        {"name": disease.name},
    )

    db.commit()
    db.refresh(disease)

    return admin_disease_view(disease)


@app.patch(
    "/api/admin/diseases/{disease_id}",
    response_model=AdminDiseaseView,
)
def admin_update_disease(
    disease_id: str,
    data: AdminDiseaseUpdate,
    user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> AdminDiseaseView:
    disease = db.query(Disease).filter_by(id=disease_id).first()

    if disease is None:
        raise HTTPException(status_code=404, detail="Disease not found.")

    updates = data.model_dump(exclude_unset=True)

    if "name" in updates:
        name = (updates["name"] or "").strip()

        if not name:
            raise HTTPException(
                status_code=422,
                detail="Disease name cannot be empty.",
            )

        duplicate = (
            db.query(Disease)
            .filter(
                func.lower(Disease.name) == name.lower(),
                Disease.id != disease.id,
            )
            .first()
        )

        if duplicate:
            raise HTTPException(
                status_code=409,
                detail="Another disease already uses this name.",
            )

        updates["name"] = name

    text_fields = {
        "category",
        "typical_duration",
        "description",
        "home_care_advice",
        "when_to_see_doctor",
    }

    for field in text_fields.intersection(updates):
        value = updates[field]

        if value is None:
            raise HTTPException(
                status_code=422,
                detail=f"{field} cannot be null.",
            )

        updates[field] = value.strip()

        if field == "category" and not updates[field]:
            raise HTTPException(
                status_code=422,
                detail="Disease category cannot be empty.",
            )

    for field, value in updates.items():
        if value is None:
            raise HTTPException(
                status_code=422,
                detail=f"{field} cannot be null.",
            )
        setattr(disease, field, value)

    make_audit(
        db,
        user,
        "disease.update",
        "disease",
        disease.id,
        {"updated_fields": list(updates.keys())},
    )

    db.commit()
    db.refresh(disease)

    return admin_disease_view(disease)


@app.post(
    "/api/admin/diseases/{disease_id}/archive",
    response_model=AdminDiseaseView,
)
def admin_archive_disease(
    disease_id: str,
    user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> AdminDiseaseView:
    disease = db.query(Disease).filter_by(id=disease_id).first()

    if disease is None:
        raise HTTPException(status_code=404, detail="Disease not found.")

    if disease.is_active:
        disease.is_active = False

        make_audit(
            db,
            user,
            "disease.archive",
            "disease",
            disease.id,
            {"name": disease.name},
        )

        db.commit()
        db.refresh(disease)

    return admin_disease_view(disease)


@app.post(
    "/api/admin/diseases/{disease_id}/restore",
    response_model=AdminDiseaseView,
)
def admin_restore_disease(
    disease_id: str,
    user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> AdminDiseaseView:
    disease = db.query(Disease).filter_by(id=disease_id).first()

    if disease is None:
        raise HTTPException(status_code=404, detail="Disease not found.")

    if not disease.is_active:
        disease.is_active = True

        make_audit(
            db,
            user,
            "disease.restore",
            "disease",
            disease.id,
            {"name": disease.name},
        )

        db.commit()
        db.refresh(disease)

    return admin_disease_view(disease)


# ---------------------------------------------------------

# ---------------------------------------------------------
# ADMIN: DISEASE-MEDICINE RELATIONSHIPS
# ---------------------------------------------------------

def admin_disease_medicine_view(mapping: DiseaseMedicine) -> AdminDiseaseMedicineView:
    return AdminDiseaseMedicineView(
        id=mapping.id,
        disease_id=mapping.disease_id,
        disease_name=mapping.disease.name,
        medicine_id=mapping.medicine_id,
        medicine_name=mapping.medicine.generic_name,
        priority=mapping.priority,
        evidence_level=mapping.evidence_level,
        evidence_source=mapping.evidence_source or "",
        clinical_rationale=mapping.clinical_rationale or "",
        review_status=mapping.review_status,
        review_notes=mapping.review_notes or "",
        reviewed_by_doctor_profile_id=mapping.reviewed_by_doctor_profile_id,
        reviewed_at=mapping.reviewed_at,
        created_at=mapping.created_at,
        updated_at=mapping.updated_at,
    )


@app.get(
    "/api/doctor/disease-medicine-mappings",
    response_model=list[AdminDiseaseMedicineView],
)
def doctor_get_disease_medicine_mappings(
    doctor: Annotated[tuple[User, DoctorProfile], Depends(approved_doctor)],
    db: Annotated[Session, Depends(get_db)],
) -> list[AdminDiseaseMedicineView]:
    # Only approved doctors can access the clinical review queue.
    mappings = (
        db.query(DiseaseMedicine)
        .join(Disease)
        .join(Medicine)
        .filter(DiseaseMedicine.review_status == "pending")
        .order_by(
            Disease.name.asc(),
            DiseaseMedicine.priority.asc(),
            Medicine.generic_name.asc(),
        )
        .all()
    )
    return [admin_disease_medicine_view(item) for item in mappings]


@app.post(
    "/api/doctor/disease-medicine-mappings/{mapping_id}/review",
    response_model=AdminDiseaseMedicineView,
)
def doctor_review_disease_medicine_mapping(
    mapping_id: str,
    data: DoctorDiseaseMedicineReviewInput,
    doctor: Annotated[tuple[User, DoctorProfile], Depends(approved_doctor)],
    db: Annotated[Session, Depends(get_db)],
) -> AdminDiseaseMedicineView:
    user, profile = doctor

    notes = data.review_notes.strip()
    if len(notes) < 10:
        raise HTTPException(
            status_code=422,
            detail="Review notes must contain at least 10 non-whitespace characters.",
        )

    mapping = (
        db.query(DiseaseMedicine)
        .filter_by(id=mapping_id)
        .with_for_update()
        .first()
    )

    if mapping is None:
        raise HTTPException(
            status_code=404,
            detail="Disease-medicine relationship not found.",
        )

    if mapping.review_status != "pending":
        raise HTTPException(
            status_code=409,
            detail="This relationship has already been reviewed. An administrator must edit it before another review.",
        )

    mapping.review_status = data.decision
    mapping.review_notes = notes
    mapping.reviewed_by_doctor_profile_id = profile.id
    mapping.reviewed_at = utcnow()

    make_audit(
        db,
        user,
        f"disease_medicine.{data.decision}",
        "disease_medicine_mapping",
        mapping.id,
        {
            "disease_id": mapping.disease_id,
            "medicine_id": mapping.medicine_id,
            "decision": data.decision,
            "reviewed_by_doctor_profile_id": profile.id,
        },
    )

    db.commit()
    db.refresh(mapping)

    return admin_disease_medicine_view(mapping)


@app.get(
    "/api/admin/disease-medicine-mappings",
    response_model=list[AdminDiseaseMedicineView],
)
def admin_get_disease_medicine_mappings(
    _user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
    disease_id: str | None = None,
) -> list[AdminDiseaseMedicineView]:
    query = (
        db.query(DiseaseMedicine)
        .join(Disease)
        .join(Medicine)
    )

    if disease_id:
        query = query.filter(DiseaseMedicine.disease_id == disease_id)

    mappings = (
        query
        .order_by(Disease.name.asc(), DiseaseMedicine.priority.asc(), Medicine.generic_name.asc())
        .all()
    )

    return [admin_disease_medicine_view(item) for item in mappings]


@app.post(
    "/api/admin/disease-medicine-mappings",
    response_model=AdminDiseaseMedicineView,
    status_code=status.HTTP_201_CREATED,
)
def admin_create_disease_medicine_mapping(
    data: AdminDiseaseMedicineCreate,
    user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> AdminDiseaseMedicineView:
    disease = db.query(Disease).filter_by(id=data.disease_id).first()
    if disease is None:
        raise HTTPException(status_code=404, detail="Disease not found.")

    if not disease.is_active:
        raise HTTPException(
            status_code=409,
            detail="Restore the disease before adding medicine relationships.",
        )

    medicine = db.query(Medicine).filter_by(id=data.medicine_id).first()
    if medicine is None:
        raise HTTPException(status_code=404, detail="Medicine not found.")

    existing = (
        db.query(DiseaseMedicine)
        .filter_by(disease_id=data.disease_id, medicine_id=data.medicine_id)
        .first()
    )
    if existing:
        raise HTTPException(
            status_code=409,
            detail="This medicine is already linked to the disease.",
        )

    mapping = DiseaseMedicine(
        disease_id=disease.id,
        medicine_id=medicine.id,
        priority=data.priority,
        evidence_level=data.evidence_level,
        evidence_source=data.evidence_source.strip(),
        clinical_rationale=data.clinical_rationale.strip(),
        review_status="pending",
        review_notes="",
        reviewed_by_doctor_profile_id=None,
        reviewed_at=None,
    )

    db.add(mapping)
    db.flush()

    make_audit(
        db,
        user,
        "disease_medicine.create",
        "disease_medicine_mapping",
        mapping.id,
        {
            "disease_id": disease.id,
            "medicine_id": medicine.id,
            "review_status": "pending",
        },
    )

    db.commit()
    db.refresh(mapping)

    return admin_disease_medicine_view(mapping)


@app.patch(
    "/api/admin/disease-medicine-mappings/{mapping_id}",
    response_model=AdminDiseaseMedicineView,
)
def admin_update_disease_medicine_mapping(
    mapping_id: str,
    data: AdminDiseaseMedicineUpdate,
    user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> AdminDiseaseMedicineView:
    mapping = db.query(DiseaseMedicine).filter_by(id=mapping_id).first()

    if mapping is None:
        raise HTTPException(
            status_code=404,
            detail="Disease-medicine relationship not found.",
        )

    updates = data.model_dump(exclude_unset=True)

    if not updates:
        raise HTTPException(status_code=422, detail="Provide at least one field to update.")

    for field, value in updates.items():
        if value is None:
            raise HTTPException(
                status_code=422,
                detail=f"{field} cannot be null.",
            )
        if isinstance(value, str):
            value = value.strip()
            if not value:
                raise HTTPException(
                    status_code=422,
                    detail=f"{field} cannot be empty.",
                )
        setattr(mapping, field, value)

    previous_status = mapping.review_status

    # Any substantive admin edit invalidates a previous clinical review.
    mapping.review_status = "pending"
    mapping.review_notes = ""
    mapping.reviewed_by_doctor_profile_id = None
    mapping.reviewed_at = None

    make_audit(
        db,
        user,
        "disease_medicine.update",
        "disease_medicine_mapping",
        mapping.id,
        {
            "updated_fields": list(updates.keys()),
            "previous_review_status": previous_status,
            "new_review_status": "pending",
        },
    )

    db.commit()
    db.refresh(mapping)

    return admin_disease_medicine_view(mapping)


@app.delete(
    "/api/admin/disease-medicine-mappings/{mapping_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def admin_delete_disease_medicine_mapping(
    mapping_id: str,
    user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> None:
    mapping = db.query(DiseaseMedicine).filter_by(id=mapping_id).first()

    if mapping is None:
        raise HTTPException(
            status_code=404,
            detail="Disease-medicine relationship not found.",
        )

    audit_details = {
        "disease_id": mapping.disease_id,
        "medicine_id": mapping.medicine_id,
        "review_status": mapping.review_status,
    }

    make_audit(
        db,
        user,
        "disease_medicine.delete",
        "disease_medicine_mapping",
        mapping.id,
        audit_details,
    )

    db.delete(mapping)
    db.commit()
    return None


# ADMIN: DISEASE-SYMPTOM MAPPINGS
# ---------------------------------------------------------

@app.get(
    "/api/admin/diseases/{disease_id}/symptoms",
    response_model=list[AdminDiseaseSymptomView],
)
def admin_get_disease_symptoms(
    disease_id: str,
    _user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> list[AdminDiseaseSymptomView]:
    disease = db.query(Disease).filter_by(id=disease_id).first()

    if disease is None:
        raise HTTPException(status_code=404, detail="Disease not found.")

    mappings = (
        db.query(DiseaseSymptom)
        .filter_by(disease_id=disease_id)
        .join(Symptom)
        .order_by(Symptom.name.asc())
        .all()
    )

    return [admin_mapping_view(item) for item in mappings]


@app.post(
    "/api/admin/diseases/{disease_id}/symptoms",
    response_model=AdminDiseaseSymptomView,
    status_code=status.HTTP_201_CREATED,
)
def admin_add_disease_symptom(
    disease_id: str,
    data: AdminDiseaseSymptomInput,
    user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> AdminDiseaseSymptomView:
    disease = db.query(Disease).filter_by(id=disease_id).first()

    if disease is None:
        raise HTTPException(status_code=404, detail="Disease not found.")

    symptom = db.query(Symptom).filter_by(id=data.symptom_id).first()

    if symptom is None:
        raise HTTPException(status_code=404, detail="Symptom not found.")

    if not disease.is_active:
        raise HTTPException(
            status_code=409,
            detail="Restore the disease before adding symptom mappings.",
        )

    if not symptom.is_active:
        raise HTTPException(
            status_code=409,
            detail="Restore the symptom before adding this mapping.",
        )

    existing = (
        db.query(DiseaseSymptom)
        .filter_by(disease_id=disease_id, symptom_id=data.symptom_id)
        .first()
    )

    if existing:
        raise HTTPException(
            status_code=409,
            detail="This symptom is already mapped to the disease.",
        )

    mapping = DiseaseSymptom(
        disease_id=disease_id,
        symptom_id=data.symptom_id,
        weight=data.weight,
        is_typical=data.is_typical,
    )

    db.add(mapping)
    db.flush()

    make_audit(
        db,
        user,
        "disease_symptom.create",
        "disease_symptom_mapping",
        mapping.id,
        {
            "disease_id": disease_id,
            "symptom_id": data.symptom_id,
        },
    )

    db.commit()
    db.refresh(mapping)

    return admin_mapping_view(mapping)


@app.patch(
    "/api/admin/disease-symptom-mappings/{mapping_id}",
    response_model=AdminDiseaseSymptomView,
)
def admin_update_disease_symptom(
    mapping_id: str,
    data: AdminDiseaseSymptomInput,
    user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> AdminDiseaseSymptomView:
    mapping = db.query(DiseaseSymptom).filter_by(id=mapping_id).first()

    if mapping is None:
        raise HTTPException(
            status_code=404,
            detail="Disease-symptom mapping not found.",
        )

    symptom = db.query(Symptom).filter_by(id=data.symptom_id).first()

    if symptom is None or not symptom.is_active:
        raise HTTPException(
            status_code=404,
            detail="Active symptom not found.",
        )

    duplicate = (
        db.query(DiseaseSymptom)
        .filter(
            DiseaseSymptom.disease_id == mapping.disease_id,
            DiseaseSymptom.symptom_id == data.symptom_id,
            DiseaseSymptom.id != mapping.id,
        )
        .first()
    )

    if duplicate:
        raise HTTPException(
            status_code=409,
            detail="This symptom is already mapped to the disease.",
        )

    mapping.symptom_id = data.symptom_id
    mapping.weight = data.weight
    mapping.is_typical = data.is_typical

    make_audit(
        db,
        user,
        "disease_symptom.update",
        "disease_symptom_mapping",
        mapping.id,
        {"symptom_id": data.symptom_id},
    )

    db.commit()
    db.refresh(mapping)

    return admin_mapping_view(mapping)


@app.delete(
    "/api/admin/disease-symptom-mappings/{mapping_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def admin_delete_disease_symptom(
    mapping_id: str,
    user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> None:
    mapping = db.query(DiseaseSymptom).filter_by(id=mapping_id).first()

    if mapping is None:
        raise HTTPException(
            status_code=404,
            detail="Disease-symptom mapping not found.",
        )

    mapping_id_value = mapping.id

    make_audit(
        db,
        user,
        "disease_symptom.remove",
        "disease_symptom_mapping",
        mapping_id_value,
    )

    db.delete(mapping)
    db.commit()

# ============================================================
# ADMIN: USER MANAGEMENT
# ============================================================

def admin_user_view(user: User) -> AdminUserView:
    return AdminUserView(
        id=user.id,
        username=user.username,
        full_name=user.full_name,
        role=user.role,
        area=user.area,
        is_active=user.is_active,
        status=user_status(user),
        created_at=user.created_at,
    )


@app.get("/api/admin/users", response_model=list[AdminUserView])
def admin_get_users(
    _user: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
    role: str | None = Query(default=None),
    status_filter: str | None = Query(default=None),
    search: str | None = Query(default=None, max_length=120),
    limit: int = Query(default=200, ge=1, le=500),
) -> list[AdminUserView]:

    query = db.query(User)

    if role is not None:
        if role not in {"patient", "pharmacist", "doctor", "admin"}:
            raise HTTPException(
                status_code=422,
                detail="Invalid user role.",
            )
        query = query.filter(User.role == role)

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            (User.username.ilike(term))
            | (User.full_name.ilike(term))
            | (User.area.ilike(term))
        )

    users = query.order_by(User.created_at.desc()).limit(limit).all()

    if status_filter is not None:
        if status_filter not in {"active", "pending", "rejected"}:
            raise HTTPException(
                status_code=422,
                detail="Invalid user status.",
            )

        users = [
            item for item in users
            if user_status(item) == status_filter
        ]

    return [admin_user_view(item) for item in users]


@app.patch(
    "/api/admin/users/{user_id}",
    response_model=AdminUserView,
)
def admin_update_user(
    user_id: str,
    data: AdminUserUpdate,
    admin: Annotated[User, Depends(require_role("admin"))],
    db: Annotated[Session, Depends(get_db)],
) -> AdminUserView:

    target = db.query(User).filter_by(id=user_id).first()

    if target is None:
        raise HTTPException(
            status_code=404,
            detail="User not found.",
        )

    updates = data.model_dump(exclude_unset=True)

    if not updates:
        raise HTTPException(
            status_code=400,
            detail="No user changes were provided.",
        )

    # Never allow an administrator to disable or demote themselves.
    if target.id == admin.id:
        if updates.get("is_active") is False:
            raise HTTPException(
                status_code=409,
                detail="You cannot deactivate your own administrator account.",
            )

        if "role" in updates and updates["role"] != "admin":
            raise HTTPException(
                status_code=409,
                detail="You cannot change your own administrator role.",
            )

    # Validate explicitly supplied values.
    if "role" in updates:
        if updates["role"] not in {"patient", "pharmacist", "doctor", "admin"}:
            raise HTTPException(
                status_code=422,
                detail="Invalid user role.",
            )

    if "is_active" in updates and updates["is_active"] is None:
        raise HTTPException(
            status_code=422,
            detail="Account active status cannot be null.",
        )

    # A pharmacist must have a pharmacy profile.
    new_role = updates.get("role", target.role)

    if new_role == "pharmacist" and target.pharmacy_profile is None:
        raise HTTPException(
            status_code=409,
            detail=(
                "This user cannot become a pharmacist until "
                "a complete pharmacy profile exists."
            ),
        )

    if new_role == "doctor" and target.doctor_profile is None:
        raise HTTPException(
            status_code=409,
            detail=(
                "This user cannot become a doctor until "
                "a complete doctor profile exists."
            ),
        )

    # Protect the last active administrator.
    removing_admin_access = (
        target.role == "admin"
        and target.is_active
        and (
            updates.get("role", target.role) != "admin"
            or updates.get("is_active", target.is_active) is False
        )
    )

    if removing_admin_access:
        active_admin_count = (
            db.query(User)
            .filter(
                User.role == "admin",
                User.is_active.is_(True),
            )
            .count()
        )

        if active_admin_count <= 1:
            raise HTTPException(
                status_code=409,
                detail="The last active administrator cannot be deactivated or demoted.",
            )

    # Normalize optional text fields.
    if "full_name" in updates:
        value = updates["full_name"]

        if value is not None:
            value = value.strip()

            if not value:
                value = None

        updates["full_name"] = value

    if "area" in updates:
        value = updates["area"]

        if value is not None:
            value = value.strip()

            if not value:
                value = None

        updates["area"] = value

    # Apply only explicitly supplied fields.
    for field, value in updates.items():
        setattr(target, field, value)

    make_audit(
        db,
        admin,
        "user.update",
        "user",
        target.id,
        {
            "changed_fields": sorted(updates.keys()),
        },
    )

    db.commit()
    db.refresh(target)

    return admin_user_view(target)

# ============================================================
# Appointment Scheduling API - Shared Helpers and Patient Routes
# ============================================================

APPOINTMENT_DURATION_MINUTES = 30
ACTIVE_APPOINTMENT_STATUSES = ("pending", "confirmed", "reschedule_pending")


def normalize_appointment_time(value: datetime) -> datetime:
    if value.tzinfo is None or value.utcoffset() is None:
        raise HTTPException(
            status_code=422,
            detail="Appointment times must include a timezone.",
        )
    return value.astimezone(timezone.utc)


def appointment_view(db: Session, appointment: Appointment) -> AppointmentView:
    patient = db.get(User, appointment.patient_user_id)
    profile = db.get(DoctorProfile, appointment.doctor_profile_id)
    doctor_user = db.get(User, profile.user_id) if profile else None

    if patient is None or profile is None or doctor_user is None:
        raise HTTPException(
            status_code=404,
            detail="Appointment account information is unavailable.",
        )

    return AppointmentView(
        id=appointment.id,
        patient_user_id=patient.id,
        doctor_profile_id=profile.id,
        patient_name=patient.full_name or patient.username,
        patient_username=patient.username,
        doctor_name=doctor_user.full_name or doctor_user.username,
        specialty=profile.specialty,
        start_at=appointment.start_at,
        end_at=appointment.end_at,
        proposed_start_at=appointment.proposed_start_at,
        proposed_end_at=appointment.proposed_end_at,
        reason=appointment.reason or "",
        status=appointment.status,
        doctor_response_note=appointment.doctor_response_note or "",
        created_at=appointment.created_at,
        updated_at=appointment.updated_at,
        responded_at=appointment.responded_at,
    )


def appointment_slot_is_available(
    db: Session,
    doctor_profile_id: str,
    start_at: datetime,
    end_at: datetime,
    exclude_appointment_id: str | None = None,
) -> bool:
    from sqlalchemy import or_

    query = db.query(Appointment).filter(
        Appointment.doctor_profile_id == doctor_profile_id,
        Appointment.status.in_(ACTIVE_APPOINTMENT_STATUSES),
        or_(
            (
                (Appointment.start_at < end_at)
                & (Appointment.end_at > start_at)
            ),
            (
                (Appointment.status == "reschedule_pending")
                & (Appointment.proposed_start_at.is_not(None))
                & (Appointment.proposed_end_at.is_not(None))
                & (Appointment.proposed_start_at < end_at)
                & (Appointment.proposed_end_at > start_at)
            ),
        ),
    )

    if exclude_appointment_id:
        query = query.filter(Appointment.id != exclude_appointment_id)

    return query.first() is None


def validate_new_appointment_time(start_at: datetime) -> tuple[datetime, datetime]:
    normalized_start = normalize_appointment_time(start_at)
    normalized_end = normalized_start + timedelta(
        minutes=APPOINTMENT_DURATION_MINUTES
    )

    if normalized_start <= datetime.now(timezone.utc):
        raise HTTPException(
            status_code=422,
            detail="Please choose an appointment time in the future.",
        )

    return normalized_start, normalized_end


@app.get(
    "/api/patient/doctors",
    response_model=list[DoctorDirectoryView],
)
def get_patient_doctor_directory(
    patient: Annotated[User, Depends(require_role("patient"))],
    db: Annotated[Session, Depends(get_db)],
) -> list[DoctorDirectoryView]:
    records = (
        db.query(DoctorProfile, User)
        .join(User, User.id == DoctorProfile.user_id)
        .filter(
            DoctorProfile.status == "approved",
            User.is_active.is_(True),
        )
        .order_by(DoctorProfile.specialty.asc(), User.username.asc())
        .all()
    )

    return [
        DoctorDirectoryView(
            id=profile.id,
            name=user.full_name or user.username,
            specialty=profile.specialty,
            area=profile.area,
        )
        for profile, user in records
    ]


@app.post(
    "/api/patient/appointments",
    response_model=AppointmentView,
    status_code=201,
)
def create_patient_appointment(
    data: AppointmentCreate,
    patient: Annotated[User, Depends(require_role("patient"))],
    db: Annotated[Session, Depends(get_db)],
) -> AppointmentView:
    profile = db.get(DoctorProfile, data.doctor_profile_id)

    if profile is None or profile.status != "approved":
        raise HTTPException(
            status_code=404,
            detail="Approved doctor not found.",
        )

    doctor_user = db.get(User, profile.user_id)
    if doctor_user is None or not doctor_user.is_active:
        raise HTTPException(
            status_code=404,
            detail="Doctor account is unavailable.",
        )

    start_at, end_at = validate_new_appointment_time(data.start_at)

    if not appointment_slot_is_available(
        db, profile.id, start_at, end_at
    ):
        raise HTTPException(
            status_code=409,
            detail="This appointment time is no longer available. Please choose another time.",
        )

    appointment = Appointment(
        patient_user_id=patient.id,
        doctor_profile_id=profile.id,
        start_at=start_at,
        end_at=end_at,
        reason=data.reason.strip(),
        status="pending",
    )
    db.add(appointment)
    db.flush()

    make_audit(
        db,
        patient,
        "appointment.create",
        "appointment",
        appointment.id,
        {
            "doctor_profile_id": profile.id,
            "start_at": start_at.isoformat(),
        },
    )

    db.commit()
    db.refresh(appointment)

    return appointment_view(db, appointment)


@app.get(
    "/api/patient/appointments",
    response_model=list[AppointmentView],
)
def get_patient_appointments(
    patient: Annotated[User, Depends(require_role("patient"))],
    db: Annotated[Session, Depends(get_db)],
) -> list[AppointmentView]:
    records = (
        db.query(Appointment)
        .filter(Appointment.patient_user_id == patient.id)
        .order_by(Appointment.start_at.desc())
        .limit(200)
        .all()
    )

    return [appointment_view(db, item) for item in records]


@app.post(
    "/api/patient/appointments/{appointment_id}/cancel",
    response_model=AppointmentView,
)
def cancel_patient_appointment(
    appointment_id: str,
    patient: Annotated[User, Depends(require_role("patient"))],
    db: Annotated[Session, Depends(get_db)],
) -> AppointmentView:
    appointment = (
        db.query(Appointment)
        .filter(
            Appointment.id == appointment_id,
            Appointment.patient_user_id == patient.id,
        )
        .first()
    )

    if appointment is None:
        raise HTTPException(
            status_code=404,
            detail="Appointment not found.",
        )

    if appointment.status not in ACTIVE_APPOINTMENT_STATUSES:
        raise HTTPException(
            status_code=409,
            detail="This appointment can no longer be cancelled.",
        )

    appointment.status = "cancelled"
    appointment.proposed_start_at = None
    appointment.proposed_end_at = None
    appointment.responded_at = utcnow()

    make_audit(
        db,
        patient,
        "appointment.cancel",
        "appointment",
        appointment.id,
    )

    db.commit()
    db.refresh(appointment)

    return appointment_view(db, appointment)


# ============================================================
# Appointment Scheduling API - Doctor Routes and Rescheduling
# ============================================================

@app.get(
    "/api/doctor/appointments",
    response_model=list[AppointmentView],
)
def get_doctor_appointments(
    doctor_data: Annotated[tuple[User, DoctorProfile], Depends(approved_doctor)],
    db: Annotated[Session, Depends(get_db)],
) -> list[AppointmentView]:
    doctor, profile = doctor_data

    records = (
        db.query(Appointment)
        .filter(Appointment.doctor_profile_id == profile.id)
        .order_by(Appointment.start_at.asc())
        .limit(200)
        .all()
    )

    return [appointment_view(db, item) for item in records]


@app.post(
    "/api/doctor/appointments/{appointment_id}/respond",
    response_model=AppointmentView,
)
def respond_to_appointment(
    appointment_id: str,
    data: AppointmentActionInput,
    doctor_data: Annotated[tuple[User, DoctorProfile], Depends(approved_doctor)],
    db: Annotated[Session, Depends(get_db)],
) -> AppointmentView:
    doctor, profile = doctor_data

    appointment = (
        db.query(Appointment)
        .filter(
            Appointment.id == appointment_id,
            Appointment.doctor_profile_id == profile.id,
        )
        .first()
    )

    if appointment is None:
        raise HTTPException(status_code=404, detail="Appointment not found.")

    if data.action in ("approve", "decline"):
        if appointment.status != "pending":
            raise HTTPException(
                status_code=409,
                detail="Only pending appointment requests can be approved or declined.",
            )

        if data.action == "approve":
            if not appointment_slot_is_available(
                db,
                profile.id,
                appointment.start_at,
                appointment.end_at,
                exclude_appointment_id=appointment.id,
            ):
                raise HTTPException(
                    status_code=409,
                    detail="This appointment time conflicts with another appointment.",
                )
            appointment.status = "confirmed"
            audit_action = "appointment.approve"
        else:
            appointment.status = "declined"
            audit_action = "appointment.decline"

    elif data.action == "complete":
        if appointment.status != "confirmed":
            raise HTTPException(
                status_code=409,
                detail="Only confirmed appointments can be marked completed.",
            )

        appointment.status = "completed"
        audit_action = "appointment.complete"

    else:
        raise HTTPException(
            status_code=422,
            detail="Unsupported appointment action.",
        )

    appointment.responded_at = utcnow()

    make_audit(
        db,
        doctor,
        audit_action,
        "appointment",
        appointment.id,
    )

    db.commit()
    db.refresh(appointment)

    return appointment_view(db, appointment)


@app.post(
    "/api/doctor/appointments/{appointment_id}/reschedule",
    response_model=AppointmentView,
)
def propose_appointment_reschedule(
    appointment_id: str,
    data: AppointmentRescheduleInput,
    doctor_data: Annotated[tuple[User, DoctorProfile], Depends(approved_doctor)],
    db: Annotated[Session, Depends(get_db)],
) -> AppointmentView:
    doctor, profile = doctor_data

    appointment = (
        db.query(Appointment)
        .filter(
            Appointment.id == appointment_id,
            Appointment.doctor_profile_id == profile.id,
        )
        .first()
    )

    if appointment is None:
        raise HTTPException(status_code=404, detail="Appointment not found.")

    if appointment.status != "confirmed":
        raise HTTPException(
            status_code=409,
            detail="Only confirmed appointments can be rescheduled.",
        )

    proposed_start, proposed_end = validate_new_appointment_time(data.start_at)

    if not appointment_slot_is_available(
        db,
        profile.id,
        proposed_start,
        proposed_end,
        exclude_appointment_id=appointment.id,
    ):
        raise HTTPException(
            status_code=409,
            detail="The proposed time conflicts with another appointment. Choose another time.",
        )

    appointment.proposed_start_at = proposed_start
    appointment.proposed_end_at = proposed_end
    appointment.status = "reschedule_pending"
    appointment.doctor_response_note = data.note.strip()
    appointment.responded_at = utcnow()

    make_audit(
        db,
        doctor,
        "appointment.reschedule_propose",
        "appointment",
        appointment.id,
        {"proposed_start_at": proposed_start.isoformat()},
    )

    db.commit()
    db.refresh(appointment)

    return appointment_view(db, appointment)


@app.post(
    "/api/patient/appointments/{appointment_id}/reschedule-response",
    response_model=AppointmentView,
)
def respond_to_reschedule_proposal(
    appointment_id: str,
    data: AppointmentRescheduleResponseInput,
    patient: Annotated[User, Depends(require_role("patient"))],
    db: Annotated[Session, Depends(get_db)],
) -> AppointmentView:
    appointment = (
        db.query(Appointment)
        .filter(
            Appointment.id == appointment_id,
            Appointment.patient_user_id == patient.id,
        )
        .first()
    )

    if appointment is None:
        raise HTTPException(status_code=404, detail="Appointment not found.")

    if (
        appointment.status != "reschedule_pending"
        or appointment.proposed_start_at is None
        or appointment.proposed_end_at is None
    ):
        raise HTTPException(
            status_code=409,
            detail="There is no pending reschedule proposal for this appointment.",
        )

    if data.action == "accept":
        if not appointment_slot_is_available(
            db,
            appointment.doctor_profile_id,
            appointment.proposed_start_at,
            appointment.proposed_end_at,
            exclude_appointment_id=appointment.id,
        ):
            raise HTTPException(
                status_code=409,
                detail="The proposed time is no longer available. Please contact the doctor.",
            )

        appointment.start_at = appointment.proposed_start_at
        appointment.end_at = appointment.proposed_end_at
        audit_action = "appointment.reschedule_accept"

    else:
        audit_action = "appointment.reschedule_decline"

    appointment.proposed_start_at = None
    appointment.proposed_end_at = None
    appointment.status = "confirmed"
    appointment.responded_at = utcnow()

    make_audit(
        db,
        patient,
        audit_action,
        "appointment",
        appointment.id,
    )

    db.commit()
    db.refresh(appointment)

    return appointment_view(db, appointment)






