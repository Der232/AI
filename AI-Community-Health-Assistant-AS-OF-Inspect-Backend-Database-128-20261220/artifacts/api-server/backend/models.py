from __future__ import annotations

from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import Boolean, CheckConstraint, DateTime, Float, ForeignKey, Integer, JSON, String, Text, UniqueConstraint, text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def new_id() -> str:
    return str(uuid4())


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    username: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(20), default="patient")
    full_name: Mapped[str | None] = mapped_column(String(120), nullable=True)
    area: Mapped[str | None] = mapped_column(String(120), nullable=True)
    age_group: Mapped[str] = mapped_column(String(20), default="adult")
    is_pregnant: Mapped[bool] = mapped_column(Boolean, default=False)
    known_allergies: Mapped[list[str]] = mapped_column(JSON, default=list)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    pharmacy_profile: Mapped["PharmacyProfile | None"] = relationship(
        back_populates="user",
        uselist=False,
        foreign_keys="PharmacyProfile.user_id",
    )
    doctor_profile: Mapped["DoctorProfile | None"] = relationship(
        back_populates="user",
        uselist=False,
        foreign_keys="DoctorProfile.user_id",
    )


class PharmacyProfile(Base):
    __tablename__ = "pharmacy_profiles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), unique=True)
    pharmacy_name: Mapped[str] = mapped_column(String(160))
    license_number: Mapped[str] = mapped_column(String(100))
    area: Mapped[str] = mapped_column(String(120), index=True)
    address: Mapped[str] = mapped_column(String(240), default="")
    phone: Mapped[str] = mapped_column(String(50), default="")
    status: Mapped[str] = mapped_column(String(20), default="pending", index=True)
    approved_by: Mapped[str | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    approved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    user: Mapped[User] = relationship(back_populates="pharmacy_profile", foreign_keys=[user_id])


class DoctorProfile(Base):
    __tablename__ = "doctor_profiles"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), unique=True)
    medical_license_number: Mapped[str] = mapped_column(String(100))
    specialty: Mapped[str] = mapped_column(String(120))
    area: Mapped[str] = mapped_column(String(120), index=True)
    phone: Mapped[str] = mapped_column(String(50), default="")
    status: Mapped[str] = mapped_column(String(20), default="pending", index=True)
    approved_by: Mapped[str | None] = mapped_column(ForeignKey("users.id"), nullable=True)
    approved_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    user: Mapped[User] = relationship(back_populates="doctor_profile", foreign_keys=[user_id])


class DoctorPatientAssignment(Base):
    __tablename__ = "doctor_patient_assignments"
    __table_args__ = (
        UniqueConstraint(
            "doctor_profile_id",
            "patient_user_id",
            name="uq_doctor_patient_assignment",
        ),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    doctor_profile_id: Mapped[str] = mapped_column(
        ForeignKey("doctor_profiles.id", ondelete="CASCADE"),
        index=True,
    )
    patient_user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
    )
    status: Mapped[str] = mapped_column(String(20), default="pending", index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    responded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

class Symptom(Base):
    __tablename__ = "symptoms"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    code: Mapped[str] = mapped_column(String(30), unique=True)
    name: Mapped[str] = mapped_column(String(100), unique=True, index=True)
    category: Mapped[str] = mapped_column(String(50), default="general")
    synonyms: Mapped[list[str]] = mapped_column(JSON, default=list)
    emergency_level: Mapped[int] = mapped_column(Integer, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    mappings: Mapped[list["DiseaseSymptom"]] = relationship(back_populates="symptom")
    


class Disease(Base):
    __tablename__ = "diseases"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    code: Mapped[str] = mapped_column(String(30), unique=True)
    name: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    category: Mapped[str] = mapped_column(String(80), default="general")
    severity_level: Mapped[int] = mapped_column(Integer, default=2)
    requires_doctor: Mapped[bool] = mapped_column(Boolean, default=False)
    typical_duration: Mapped[str] = mapped_column(String(100), default="")
    description: Mapped[str] = mapped_column(Text, default="")
    home_care_advice: Mapped[str] = mapped_column(Text, default="")
    when_to_see_doctor: Mapped[str] = mapped_column(Text, default="")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    symptoms: Mapped[list["DiseaseSymptom"]] = relationship(back_populates="disease", cascade="all, delete-orphan")
    medicine_mappings: Mapped[list["DiseaseMedicine"]] = relationship(back_populates="disease", cascade="all, delete-orphan")


class DiseaseSymptom(Base):
    __tablename__ = "symptom_disease_mappings"
    __table_args__ = (UniqueConstraint("disease_id", "symptom_id", name="uq_disease_symptom"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    disease_id: Mapped[str] = mapped_column(ForeignKey("diseases.id", ondelete="CASCADE"))
    symptom_id: Mapped[str] = mapped_column(ForeignKey("symptoms.id", ondelete="CASCADE"))
    weight: Mapped[float] = mapped_column(Float, default=0.7)
    is_typical: Mapped[bool] = mapped_column(Boolean, default=True)
    disease: Mapped[Disease] = relationship(back_populates="symptoms")
    symptom: Mapped[Symptom] = relationship(back_populates="mappings")


class Medicine(Base):
    __tablename__ = "medicines"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    code: Mapped[str] = mapped_column(String(30), unique=True)
    generic_name: Mapped[str] = mapped_column(String(140), unique=True, index=True)
    brand_names: Mapped[list[str]] = mapped_column(JSON, default=list)
    medicine_type: Mapped[str] = mapped_column(String(30), default="OTC")
    form: Mapped[str] = mapped_column(String(40), default="other")
    dosage_adult: Mapped[str] = mapped_column(Text, default="")
    dosage_elderly: Mapped[str | None] = mapped_column(Text, nullable=True)
    usage_instructions: Mapped[str] = mapped_column(Text, default="")
    contraindications: Mapped[list[str]] = mapped_column(JSON, default=list)
    side_effects: Mapped[list[str]] = mapped_column(JSON, default=list)
    precautions: Mapped[str] = mapped_column(Text, default="")
    mappings: Mapped[list["DiseaseMedicine"]] = relationship(back_populates="medicine")


class DiseaseMedicine(Base):
    __tablename__ = "disease_medicine_mappings"
    __table_args__ = (
        UniqueConstraint("disease_id", "medicine_id", name="uq_disease_medicine"),
        CheckConstraint("review_status IN ('pending', 'approved', 'rejected')", name="ck_disease_medicine_review_status"),
    )

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    disease_id: Mapped[str] = mapped_column(ForeignKey("diseases.id", ondelete="CASCADE"))
    medicine_id: Mapped[str] = mapped_column(ForeignKey("medicines.id", ondelete="CASCADE"))
    priority: Mapped[int] = mapped_column(Integer, default=1)
    evidence_level: Mapped[str] = mapped_column(String(2), default="C")

    # Clinical review workflow: evidence strength does not imply approval.
    review_status: Mapped[str] = mapped_column(String(20), default="pending", server_default=text("'pending'"), index=True)
    evidence_source: Mapped[str] = mapped_column(Text, default="", server_default=text("''"))
    clinical_rationale: Mapped[str] = mapped_column(Text, default="", server_default=text("''"))
    review_notes: Mapped[str] = mapped_column(Text, default="", server_default=text("''"))
    reviewed_by_doctor_profile_id: Mapped[str | None] = mapped_column(
        ForeignKey("doctor_profiles.id"), nullable=True
    )
    reviewed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow,
        server_default=text("CURRENT_TIMESTAMP")
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow,
        server_default=text("CURRENT_TIMESTAMP"), onupdate=utcnow
    )

    disease: Mapped[Disease] = relationship(back_populates="medicine_mappings")
    medicine: Mapped[Medicine] = relationship(back_populates="mappings")


class DrugInteraction(Base):
    __tablename__ = "drug_interactions"
    __table_args__ = (UniqueConstraint("medicine_a_id", "medicine_b_id", name="uq_interaction_pair"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    medicine_a_id: Mapped[str] = mapped_column(ForeignKey("medicines.id"))
    medicine_b_id: Mapped[str] = mapped_column(ForeignKey("medicines.id"))
    severity: Mapped[str] = mapped_column(String(20))
    description: Mapped[str] = mapped_column(Text)
    management: Mapped[str] = mapped_column(Text)


class Consultation(Base):
    __tablename__ = "consultations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id"), nullable=True, index=True)
    input_text: Mapped[str] = mapped_column(Text, default="")
    normalized_symptoms: Mapped[list[str]] = mapped_column(JSON, default=list)
    results: Mapped[dict] = mapped_column(JSON, default=dict)
    recommended_medicines: Mapped[list[dict]] = mapped_column(JSON, default=list)
    emergency_triggered: Mapped[bool] = mapped_column(Boolean, default=False)
    confidence_top1: Mapped[float] = mapped_column(Float, default=0)
    is_low_confidence: Mapped[bool] = mapped_column(Boolean, default=False)
    feedback: Mapped[str | None] = mapped_column(String(20), nullable=True)
    response_time_ms: Mapped[int] = mapped_column(Integer, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)


class ConsultationLog(Base):
    __tablename__ = "consultation_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    timestamp: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, index=True)
    symptoms_input: Mapped[list[str]] = mapped_column(JSON, default=list)
    predicted_disease: Mapped[str | None] = mapped_column(String(140), nullable=True)
    confidence_score: Mapped[float] = mapped_column(Float, default=0)
    medicine_recommended: Mapped[list[str]] = mapped_column(JSON, default=list)
    emergency_triggered: Mapped[bool] = mapped_column(Boolean, default=False)
    user_feedback: Mapped[str | None] = mapped_column(String(20), nullable=True)
    response_time_ms: Mapped[int] = mapped_column(Integer, default=0)


class ModelVersion(Base):
    __tablename__ = "model_versions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    version: Mapped[str] = mapped_column(String(60), unique=True)
    file_path: Mapped[str] = mapped_column(String(250), default="")
    accuracy: Mapped[float] = mapped_column(Float, default=0)
    precision: Mapped[float] = mapped_column(Float, default=0)
    recall: Mapped[float] = mapped_column(Float, default=0)
    f1: Mapped[float] = mapped_column(Float, default=0)
    top3_accuracy: Mapped[float] = mapped_column(Float, default=0)
    trained_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    n_samples: Mapped[int] = mapped_column(Integer, default=0)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    user_id: Mapped[str] = mapped_column(ForeignKey("users.id"))
    action: Mapped[str] = mapped_column(String(100))
    entity: Mapped[str] = mapped_column(String(100))
    entity_id: Mapped[str | None] = mapped_column(String(36), nullable=True)
    metadata_json: Mapped[dict] = mapped_column("metadata", JSON, default=dict)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class InventoryItem(Base):
    __tablename__ = "inventory_items"
    __table_args__ = (UniqueConstraint("pharmacy_id", "medicine_id", name="uq_pharmacy_medicine"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    pharmacy_id: Mapped[str] = mapped_column(ForeignKey("pharmacy_profiles.id", ondelete="CASCADE"))
    medicine_id: Mapped[str] = mapped_column(ForeignKey("medicines.id"))
    quantity: Mapped[int] = mapped_column(Integer, default=0)
    unit_price: Mapped[float | None] = mapped_column(Float, nullable=True)
    low_stock_threshold: Mapped[int] = mapped_column(Integer, default=10)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)
    medicine: Mapped[Medicine] = relationship()


class StockMovement(Base):
    __tablename__ = "stock_movements"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    inventory_item_id: Mapped[str] = mapped_column(ForeignKey("inventory_items.id", ondelete="CASCADE"))
    change: Mapped[int] = mapped_column(Integer)
    reason: Mapped[str] = mapped_column(String(30))
    created_by: Mapped[str] = mapped_column(ForeignKey("users.id"))
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class PrescriptionCheck(Base):
    __tablename__ = "prescription_checks"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    pharmacy_id: Mapped[str] = mapped_column(ForeignKey("pharmacy_profiles.id"))
    prescription_code: Mapped[str] = mapped_column(String(100))
    prescriber_name: Mapped[str] = mapped_column(String(140))
    patient_name: Mapped[str] = mapped_column(String(140))
    medicines: Mapped[list[str]] = mapped_column(JSON, default=list)
    status: Mapped[str] = mapped_column(String(30))
    notes: Mapped[str] = mapped_column(Text, default="")
    interaction_findings: Mapped[list[str]] = mapped_column(JSON, default=list)
    checked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class EmergencyAlert(Base):
    __tablename__ = "emergency_alerts"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    consultation_id: Mapped[str | None] = mapped_column(ForeignKey("consultations.id"), nullable=True)
    area: Mapped[str] = mapped_column(String(120), index=True)
    symptoms_summary: Mapped[str] = mapped_column(String(500))
    severity: Mapped[int] = mapped_column(Integer, default=3)
    status: Mapped[str] = mapped_column(String(20), default="open", index=True)
    acknowledged_by_pharmacy_id: Mapped[str | None] = mapped_column(ForeignKey("pharmacy_profiles.id"), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class AppSetting(Base):
    __tablename__ = "settings"

    key: Mapped[str] = mapped_column(String(100), primary_key=True)
    value: Mapped[dict | list | str | int | float | bool] = mapped_column(JSON)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class DoctorCareRecommendation(Base):
    __tablename__ = "doctor_care_recommendations"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    doctor_profile_id: Mapped[str] = mapped_column(ForeignKey("doctor_profiles.id"), index=True)
    patient_user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    title: Mapped[str] = mapped_column(String(160))
    content: Mapped[str] = mapped_column(Text)
    follow_up_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    read_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)



class IssuedPrescription(Base):
    __tablename__ = "issued_prescriptions"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    prescription_code: Mapped[str] = mapped_column(String(40), unique=True, index=True)
    doctor_profile_id: Mapped[str] = mapped_column(ForeignKey("doctor_profiles.id"), index=True)
    patient_user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    medications: Mapped[list[dict]] = mapped_column(JSON, default=list)
    diagnosis: Mapped[str] = mapped_column(String(500), default="")
    instructions: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(20), default="issued", index=True)
    issued_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)


class DoctorReferral(Base):
    __tablename__ = "doctor_referrals"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    doctor_profile_id: Mapped[str] = mapped_column(ForeignKey("doctor_profiles.id"), index=True)
    patient_user_id: Mapped[str] = mapped_column(ForeignKey("users.id"), index=True)
    destination_name: Mapped[str] = mapped_column(String(200))
    destination_type: Mapped[str] = mapped_column(String(30), default="hospital")
    specialty: Mapped[str] = mapped_column(String(120))
    reason: Mapped[str] = mapped_column(Text)
    clinical_notes: Mapped[str] = mapped_column(Text, default="")
    urgency: Mapped[str] = mapped_column(String(20), default="routine", index=True)
    status: Mapped[str] = mapped_column(String(30), default="sent", index=True)
    follow_up_date: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)


class DoctorReferralStatusHistory(Base):
    __tablename__ = "doctor_referral_status_history"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    referral_id: Mapped[str] = mapped_column(ForeignKey("doctor_referrals.id", ondelete="CASCADE"), index=True)
    changed_by_user_id: Mapped[str | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), nullable=True, index=True)
    previous_status: Mapped[str | None] = mapped_column(String(30), nullable=True)
    new_status: Mapped[str] = mapped_column(String(30), index=True)
    note: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

class Appointment(Base):
    __tablename__ = "appointments"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    patient_user_id: Mapped[str] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), index=True)
    doctor_profile_id: Mapped[str] = mapped_column(ForeignKey("doctor_profiles.id", ondelete="CASCADE"), index=True)
    start_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    end_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    proposed_start_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    proposed_end_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    reason: Mapped[str] = mapped_column(Text, default="")
    status: Mapped[str] = mapped_column(String(30), default="pending", index=True)
    doctor_response_note: Mapped[str] = mapped_column(Text, default="")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, onupdate=utcnow)
    responded_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)


class DoctorClinicalNote(Base):
    __tablename__ = "doctor_clinical_notes"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=new_id)
    patient_user_id: Mapped[str] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    doctor_profile_id: Mapped[str] = mapped_column(
        ForeignKey("doctor_profiles.id", ondelete="CASCADE"), index=True
    )
    appointment_id: Mapped[str | None] = mapped_column(
        ForeignKey("appointments.id", ondelete="SET NULL"), nullable=True, index=True
    )
    symptoms: Mapped[str] = mapped_column(Text, default="")
    observations: Mapped[str] = mapped_column(Text, default="")
    assessment: Mapped[str] = mapped_column(Text, default="")
    treatment_plan: Mapped[str] = mapped_column(Text, default="")
    follow_up_date: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    status: Mapped[str] = mapped_column(String(20), default="draft", index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow
    )
    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    shared_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
