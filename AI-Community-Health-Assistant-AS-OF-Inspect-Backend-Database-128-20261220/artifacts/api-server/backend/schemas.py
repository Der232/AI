from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class ApiModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class HealthStatus(BaseModel):
    status: str
    model_loaded: bool


class UserView(ApiModel):
    id: str
    username: str
    full_name: str | None = None
    role: Literal["patient", "pharmacist", "doctor", "admin"]
    area: str | None = None
    status: Literal["active", "pending", "rejected"] = "active"


class RegisterInput(BaseModel):
    username: str = Field(min_length=3, max_length=40, pattern=r"^[A-Za-z0-9_.-]+$")
    password: str = Field(min_length=8, max_length=128)
    full_name: str | None = Field(default=None, max_length=120)
    role: Literal["patient", "pharmacist", "doctor"] = "patient"
    pharmacy_name: str | None = None
    license_number: str | None = None
    area: str | None = None
    phone: str | None = None
    medical_license_number: str | None = None
    specialty: str | None = None


class ChangePasswordInput(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)

class LoginInput(BaseModel):
    username: str
    password: str


class AuthResult(ApiModel):
    access_token: str
    token_type: str = "bearer"
    user: UserView


class SymptomView(ApiModel):
    id: str
    name: str
    category: str
    emergency_level: int


class ParseSymptomsInput(BaseModel):
    text: str = Field(max_length=500)


class ParseSymptomsResult(BaseModel):
    symptoms: list[SymptomView]
    unrecognized: list[str]
    emergency: bool


class DiagnoseInput(BaseModel):
    text: str | None = Field(default=None, max_length=500)
    symptom_ids: list[str] = Field(default_factory=list, max_length=10)
    age_years: int | None = Field(default=None, ge=0, le=120)
    age_group: Literal["adult", "elderly"] = "adult"
    is_pregnant: bool = False
    allergies: list[str] = Field(default_factory=list)
    current_medications: list[str] = Field(default_factory=list, max_length=10)
    area: str | None = Field(default=None, max_length=120)
    continue_after_emergency: bool = False
    notify_pharmacies: bool = False


class DiagnosisView(BaseModel):
    disease: str
    probability: float
    description: str
    severity: int
    requires_doctor: bool
    home_care_advice: str


class EmergencyView(BaseModel):
    triggered: bool
    symptoms: list[str]
    number: str


class MedicineView(BaseModel):
    name: str
    form: str
    dosage: str
    usage: str
    precautions: str
    side_effects: list[str]
    evidence_level: str


class InteractionView(BaseModel):
    a: str
    b: str
    severity: Literal["minor", "moderate", "major"]
    description: str
    management: str


class NearbyPharmacyView(BaseModel):
    name: str
    area: str
    phone: str


class DiagnoseResult(BaseModel):
    id: str
    symptoms: list[SymptomView]
    emergency: EmergencyView
    diagnoses: list[DiagnosisView]
    low_confidence: bool
    medicines: list[MedicineView]
    interactions: list[InteractionView]
    nearby_pharmacies: list[NearbyPharmacyView]
    explanation: str
    llm_used: bool = False
    safety_notes: list[str]
    advice: str
    disclaimer: str
    response_time_ms: int


class ConsultationSummary(BaseModel):
    id: str
    created_at: datetime
    symptoms: list[str]
    top_diagnosis: str | None = None
    confidence: float
    emergency: bool


class AdminEmergencyPatientHistoryView(BaseModel):
    alert_id: str
    patient_found: bool
    patient_id: str | None = None
    full_name: str | None = None
    username: str | None = None
    area: str | None = None
    age_group: str | None = None
    consultations: list[ConsultationSummary] = Field(default_factory=list)


class FeedbackInput(BaseModel):
    value: Literal["helpful", "not_helpful", "skip"]


class FeedbackResult(BaseModel):
    saved: bool


class InteractionCheckInput(BaseModel):
    medicine_ids: list[str] = Field(min_length=2, max_length=10)


class PharmacyProfileInput(BaseModel):
    pharmacy_name: str = Field(min_length=2, max_length=160)
    license_number: str = Field(min_length=2, max_length=100)
    area: str = Field(min_length=2, max_length=120)
    address: str = Field(default="", max_length=240)
    phone: str = Field(default="", max_length=50)


class PharmacyProfileView(ApiModel):
    id: str
    user_id: str
    pharmacy_name: str
    license_number: str
    area: str
    address: str
    phone: str
    status: Literal["pending", "approved", "rejected"]


class DoctorProfileView(ApiModel):
    id: str
    user_id: str
    username: str
    full_name: str | None = None
    medical_license_number: str
    specialty: str
    area: str
    phone: str
    status: Literal["pending", "approved", "rejected"]
    account_active: bool
    registered_at: datetime

class DoctorApplicationHistoryEventView(ApiModel):
    id: str
    action: Literal["doctor.approved", "doctor.rejected"]
    administrator_user_id: str
    administrator_username: str
    administrator_full_name: str | None = None
    created_at: datetime

class DoctorProfileUpdateInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    full_name: str = Field(min_length=2, max_length=120)
    area: str = Field(min_length=2, max_length=120)
    phone: str = Field(default="", max_length=50)

class AdminMedicineInput(BaseModel):
    code: str = Field(min_length=2, max_length=30)
    generic_name: str = Field(min_length=2, max_length=140)
    brand_names: list[str] = Field(default_factory=list, max_length=20)
    medicine_type: Literal["OTC", "PRESCRIPTION_ONLY", "HOME_REMEDY"] = "OTC"
    form: str = Field(default="other", min_length=2, max_length=40)

class PharmacyMedicineView(BaseModel):
    id: str
    code: str
    generic_name: str
    brand_names: list[str]
    medicine_type: str
    form: str


class InventoryInput(BaseModel):
    medicine_id: str
    quantity: int = Field(ge=0)
    low_stock_threshold: int = Field(default=10, ge=0)
    unit_price: float | None = Field(default=None, ge=0)


class InventoryView(BaseModel):
    id: str
    medicine_id: str
    medicine_name: str
    form: str
    quantity: int
    low_stock_threshold: int
    unit_price: float | None = None
    low_stock: bool
    updated_at: datetime


class StockMovementInput(BaseModel):
    change: int
    reason: Literal["sale", "restock", "adjustment"]


class StockMovementView(BaseModel):
    id: str
    change: int
    reason: str
    created_at: datetime


class PrescriptionInput(BaseModel):
    prescription_code: str = Field(min_length=1, max_length=100)
    prescriber_name: str = Field(min_length=1, max_length=140)
    patient_name: str = Field(min_length=1, max_length=140)
    medicines: list[str] = Field(min_length=1, max_length=20)
    notes: str = Field(default="", max_length=1000)


class PrescriptionCheckView(BaseModel):
    id: str
    prescription_code: str
    status: Literal["verified", "rejected", "needs_review"]
    notes: str
    findings: list[str]
    checked_at: datetime


class EmergencyAlertView(BaseModel):
    id: str
    area: str
    symptoms_summary: str
    severity: int
    status: Literal["open", "acknowledged", "closed"]
    created_at: datetime


class KnowledgeInput(BaseModel):
    disease_name: str = Field(min_length=2, max_length=120)
    symptoms: str = Field(min_length=1, max_length=1000)
    recommended_medicine: str = Field(min_length=2, max_length=140)


class KnowledgeRecordView(BaseModel):
    id: str
    disease: str
    symptoms: list[str]
    medicine: str
    severity: int
    requires_doctor: bool


class AnalyticsView(BaseModel):
    total_consultations: int
    emergency_count: int
    low_confidence_rate: float
    helpful_rate: float
    average_response_time_ms: float
    top_diseases: list[str]


class ModelMetricsView(BaseModel):
    version: str
    model_type: str
    accuracy: float
    precision: float
    recall: float
    f1: float
    top3_accuracy: float
    trained_at: datetime
    is_limited_mode: bool

    
# ---------------------------------------------------------
# ADMIN: SYMPTOM MANAGEMENT
# ---------------------------------------------------------

class AdminSymptomCreate(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    category: str = Field(default="general", min_length=2, max_length=50)
    synonyms: list[str] = Field(default_factory=list, max_length=50)
    emergency_level: int = Field(default=0, ge=0, le=5)


class AdminSymptomUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=100)
    category: str | None = Field(default=None, min_length=2, max_length=50)
    synonyms: list[str] | None = Field(default=None, max_length=50)
    emergency_level: int | None = Field(default=None, ge=0, le=5)


class AdminSymptomView(ApiModel):
    id: str
    code: str
    name: str
    category: str
    synonyms: list[str]
    emergency_level: int
    is_active: bool


# ---------------------------------------------------------
# ADMIN: DISEASE MANAGEMENT
# ---------------------------------------------------------

class AdminDiseaseCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    category: str = Field(default="general", min_length=2, max_length=80)
    severity_level: int = Field(default=2, ge=1, le=5)
    requires_doctor: bool = False
    typical_duration: str = Field(default="", max_length=100)
    description: str = Field(default="", max_length=5000)
    home_care_advice: str = Field(default="", max_length=5000)
    when_to_see_doctor: str = Field(default="", max_length=5000)


class AdminDiseaseUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    category: str | None = Field(default=None, min_length=2, max_length=80)
    severity_level: int | None = Field(default=None, ge=1, le=5)
    requires_doctor: bool | None = None
    typical_duration: str | None = Field(default=None, max_length=100)
    description: str | None = Field(default=None, max_length=5000)
    home_care_advice: str | None = Field(default=None, max_length=5000)
    when_to_see_doctor: str | None = Field(default=None, max_length=5000)


class AdminDiseaseView(ApiModel):
    id: str
    code: str
    name: str
    category: str
    severity_level: int
    requires_doctor: bool
    typical_duration: str
    description: str
    home_care_advice: str
    when_to_see_doctor: str
    is_active: bool


# ---------------------------------------------------------
# ADMIN: DISEASE-SYMPTOM MAPPING
# ---------------------------------------------------------

class AdminDiseaseSymptomInput(BaseModel):
    symptom_id: str
    weight: float = Field(default=0.7, ge=0.0, le=1.0)
    is_typical: bool = True


class AdminDiseaseSymptomView(ApiModel):
    id: str
    disease_id: str
    symptom_id: str
    symptom_name: str
    weight: float
    is_typical: bool


# ---------------------------------------------------------

# ---------------------------------------------------------
# ADMIN: DISEASE-MEDICINE MAPPING AND CLINICAL REVIEW
# ---------------------------------------------------------

class AdminDiseaseMedicineCreate(BaseModel):
    disease_id: str
    medicine_id: str
    priority: int = Field(default=1, ge=1, le=100)
    evidence_level: Literal["A", "B", "C", "D"] = "C"
    evidence_source: str = Field(min_length=5, max_length=2000)
    clinical_rationale: str = Field(min_length=10, max_length=5000)


class AdminDiseaseMedicineUpdate(BaseModel):
    priority: int | None = Field(default=None, ge=1, le=100)
    evidence_level: Literal["A", "B", "C", "D"] | None = None
    evidence_source: str | None = Field(default=None, min_length=5, max_length=2000)
    clinical_rationale: str | None = Field(default=None, min_length=10, max_length=5000)


class DoctorDiseaseMedicineReviewInput(BaseModel):
    decision: Literal["approved", "rejected"]
    review_notes: str = Field(min_length=10, max_length=2000)


class AdminDiseaseMedicineView(ApiModel):
    id: str
    disease_id: str
    disease_name: str
    medicine_id: str
    medicine_name: str
    priority: int
    evidence_level: str
    evidence_source: str
    clinical_rationale: str
    review_status: Literal["pending", "approved", "rejected"]
    review_notes: str
    reviewed_by_doctor_profile_id: str | None = None
    reviewed_at: datetime | None = None
    created_at: datetime
    updated_at: datetime


# ADMIN: USER MANAGEMENT
# ---------------------------------------------------------

class AdminUserUpdate(BaseModel):
    full_name: str | None = Field(default=None, max_length=120)
    area: str | None = Field(default=None, max_length=120)
    role: Literal["patient", "pharmacist", "doctor", "admin"] | None = None
    is_active: bool | None = None


class AdminUserView(ApiModel):
    id: str
    username: str
    full_name: str | None = None
    role: Literal["patient", "pharmacist", "doctor", "admin"]
    area: str | None = None
    is_active: bool
    status: Literal["active", "pending", "rejected"]
    created_at: datetime



# ---------------------------------------------------------
# DOCTOR-PATIENT CONNECTIONS
# ---------------------------------------------------------

class DoctorPatientRequestInput(BaseModel):
    patient_username: str = Field(min_length=3, max_length=40)


class DoctorPatientView(ApiModel):
    id: str
    patient_user_id: str
    username: str
    full_name: str | None = None
    area: str | None = None
    status: Literal["pending", "approved", "rejected", "revoked"]
    created_at: datetime
    responded_at: datetime | None = None


class PatientDoctorResponseInput(BaseModel):
    action: Literal["approve", "reject"]

class PatientDoctorRequestView(ApiModel):
    id: str
    doctor_name: str
    specialty: str
    area: str
    status: Literal["pending", "approved", "rejected", "revoked"]
    created_at: datetime


class DoctorCareRecommendationInput(BaseModel):
    title: str = Field(min_length=3, max_length=160)
    content: str = Field(min_length=10, max_length=5000)
    follow_up_date: datetime | None = None


class DoctorCareRecommendationView(ApiModel):
    id: str
    doctor_profile_id: str
    patient_user_id: str
    title: str
    content: str
    created_at: datetime
    follow_up_date: datetime | None = None
    read_at: datetime | None = None


class DoctorClinicalNoteCreateInput(BaseModel):
    patient_user_id: str = Field(min_length=1, max_length=36)
    appointment_id: str | None = Field(default=None, max_length=36)
    symptoms: str = Field(default="", max_length=10000)
    observations: str = Field(default="", max_length=10000)
    assessment: str = Field(default="", max_length=10000)
    treatment_plan: str = Field(default="", max_length=10000)
    follow_up_date: datetime | None = None


class DoctorClinicalNoteUpdateInput(BaseModel):
    symptoms: str | None = Field(default=None, max_length=10000)
    observations: str | None = Field(default=None, max_length=10000)
    assessment: str | None = Field(default=None, max_length=10000)
    treatment_plan: str | None = Field(default=None, max_length=10000)
    follow_up_date: datetime | None = None


class DoctorClinicalNoteView(ApiModel):
    id: str
    patient_user_id: str
    doctor_profile_id: str
    appointment_id: str | None = None
    symptoms: str
    observations: str
    assessment: str
    treatment_plan: str
    follow_up_date: datetime | None = None
    status: Literal["draft", "completed"]
    created_at: datetime
    updated_at: datetime
    completed_at: datetime | None = None
    shared_at: datetime | None = None


class PatientSharedClinicalNoteView(ApiModel):
    id: str
    doctor_name: str
    specialty: str
    symptoms: str
    observations: str
    assessment: str
    treatment_plan: str
    follow_up_date: datetime | None = None
    created_at: datetime
    completed_at: datetime | None = None
    shared_at: datetime


class PatientCareRecommendationView(ApiModel):
    id: str
    doctor_name: str
    specialty: str
    title: str
    content: str
    created_at: datetime
    follow_up_date: datetime | None = None
    read_at: datetime | None = None


class PatientReferralView(ApiModel):
    id: str
    doctor_name: str
    specialty: str
    destination_name: str
    destination_type: str
    reason: str
    clinical_notes: str
    urgency: Literal["routine", "soon", "urgent", "emergency"]
    status: Literal["sent", "accepted", "declined", "completed", "cancelled"]
    follow_up_date: datetime | None = None
    created_at: datetime
    updated_at: datetime

class DoctorReferralCreateInput(BaseModel):
    destination_name: str = Field(min_length=2, max_length=200)
    destination_type: Literal["hospital", "clinic", "specialist", "other"] = "hospital"
    specialty: str = Field(min_length=2, max_length=120)
    reason: str = Field(min_length=5, max_length=3000)
    clinical_notes: str = Field(default="", max_length=10000)
    urgency: Literal["routine", "soon", "urgent", "emergency"] = "routine"
    follow_up_date: datetime | None = None


class DoctorReferralView(ApiModel):
    id: str
    doctor_profile_id: str
    patient_user_id: str
    destination_name: str
    destination_type: str
    specialty: str
    reason: str
    clinical_notes: str
    urgency: Literal["routine", "soon", "urgent", "emergency"]
    status: Literal["sent", "accepted", "declined", "completed", "cancelled"]
    follow_up_date: datetime | None = None
    created_at: datetime
    updated_at: datetime


class DoctorReferralStatusInput(BaseModel):
    status: Literal["accepted", "declined", "completed", "cancelled"]
    note: str = Field(default="", max_length=2000)


class DoctorReferralStatusHistoryView(ApiModel):
    id: str
    referral_id: str
    changed_by_user_id: str | None = None
    previous_status: str | None = None
    new_status: str
    note: str
    created_at: datetime


class PrescriptionMedicationInput(BaseModel):
    medication: str = Field(min_length=1, max_length=200)
    dosage: str = Field(min_length=1, max_length=120)
    route: str = Field(min_length=1, max_length=80)
    frequency: str = Field(min_length=1, max_length=120)
    duration: str = Field(min_length=1, max_length=120)
    quantity: str = Field(min_length=1, max_length=80)
    instructions: str = Field(default="", max_length=1000)


class IssuePrescriptionInput(BaseModel):
    patient_user_id: str = Field(min_length=1, max_length=36)
    medications: list[PrescriptionMedicationInput] = Field(min_length=1, max_length=20)
    diagnosis: str = Field(default="", max_length=500)
    instructions: str = Field(default="", max_length=3000)


class DoctorIssuedPrescriptionView(ApiModel):
    id: str
    prescription_code: str
    patient_user_id: str
    medications: list[PrescriptionMedicationInput]
    diagnosis: str
    instructions: str
    status: str
    issued_at: datetime


class PatientIssuedPrescriptionView(BaseModel):
    id: str
    prescription_code: str
    doctor_name: str
    specialty: str
    medications: list[PrescriptionMedicationInput]
    diagnosis: str
    instructions: str
    status: str
    issued_at: datetime

# ---------------------------------------------------------
# APPOINTMENTS
# ---------------------------------------------------------

class DoctorDirectoryView(ApiModel):
    id: str
    name: str
    specialty: str
    area: str


class AppointmentCreate(BaseModel):
    doctor_profile_id: str = Field(min_length=1, max_length=36)
    start_at: datetime
    reason: str = Field(default="", max_length=2000)


class AppointmentRescheduleInput(BaseModel):
    start_at: datetime
    note: str = Field(default="", max_length=1000)


class AppointmentActionInput(BaseModel):
    action: Literal["approve", "decline", "complete"]


class AppointmentView(ApiModel):
    id: str
    patient_user_id: str
    doctor_profile_id: str
    patient_name: str
    patient_username: str
    doctor_name: str
    specialty: str
    start_at: datetime
    end_at: datetime
    proposed_start_at: datetime | None = None
    proposed_end_at: datetime | None = None
    reason: str
    status: Literal["pending", "confirmed", "reschedule_pending", "declined", "cancelled", "completed"]
    doctor_response_note: str
    created_at: datetime
    updated_at: datetime
    responded_at: datetime | None = None



class AppointmentRescheduleResponseInput(BaseModel):
    action: Literal["accept", "decline"]

