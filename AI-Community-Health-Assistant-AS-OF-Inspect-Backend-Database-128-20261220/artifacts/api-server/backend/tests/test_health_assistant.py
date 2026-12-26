
from __future__ import annotations

import sys
from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from backend.database import Base, get_db
from backend.main import app
from backend.models import (
    AuditLog,
    Consultation,
    DoctorCareRecommendation,
    Disease,
    DiseaseMedicine,
    DiseaseSymptom,
    EmergencyAlert,
    DoctorPatientAssignment,
    DoctorProfile,
    InventoryItem,
    Medicine,
    PharmacyProfile,
    Symptom,
    User,
)
from backend.security import create_access_token, hash_password
from backend.services import (
    check_interactions,
    parse_symptoms,
    safe_medicine_recommendations,
)
from backend.ml import train as ml_train
from backend.seed_data import seed_core_data


test_engine = create_engine(
    "sqlite://",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)

TestingSession = sessionmaker(
    bind=test_engine,
    autoflush=False,
    expire_on_commit=False,
)

Base.metadata.create_all(test_engine)


def override_db():
    db = TestingSession()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = override_db
client = TestClient(app)


def setup_function() -> None:
    Base.metadata.drop_all(test_engine)
    Base.metadata.create_all(test_engine)

    with TestingSession() as db:
        seed_core_data(db)


def test_parser_recognizes_synonyms_and_typo_and_flags_emergency() -> None:
    with TestingSession() as db:
        symptoms, _ = parse_symptoms(
            db,
            "I have a high temperature and feaver",
        )

        assert {item.name for item in symptoms} >= {"fever"}

        critical, _ = parse_symptoms(db, "chest pain")

        assert any(
            item.emergency_level == 2
            for item in critical
        )


def test_prescription_only_medicine_is_not_recommended() -> None:
    with TestingSession() as db:
        malaria = db.query(Disease).filter_by(name="Malaria").first()

        recommendations, _interactions, notes = (
            safe_medicine_recommendations(
                db,
                malaria,
                allergies=[],
                pregnant=False,
                age_group="adult",
                current_medications=[],
            )
        )

        assert all(
            item["name"] != "Artemether-lumefantrine"
            for item in recommendations
        )

        assert all(
            item["name"] != "Amoxicillin"
            for item in recommendations
        )


def test_major_interaction_is_reported() -> None:
    with TestingSession() as db:
        ibuprofen = db.query(Medicine).filter_by(
            generic_name="Ibuprofen"
        ).first()

        naproxen = db.query(Medicine).filter_by(
            generic_name="Naproxen"
        ).first()

        findings = check_interactions(
            db,
            [ibuprofen.id, naproxen.id],
        )

        assert len(findings) == 1
        assert findings[0]["severity"] == "major"


def test_pharmacist_must_be_approved() -> None:
    with TestingSession() as db:
        pharmacist = User(
            username="pending-test",
            password_hash=hash_password("test-password"),
            role="pharmacist",
        )

        db.add(pharmacist)
        db.flush()

        db.add(
            PharmacyProfile(
                user_id=pharmacist.id,
                pharmacy_name="Pending Pharmacy",
                license_number="TEST-1",
                area="Adama",
                status="pending",
            )
        )

        db.commit()

        token = create_access_token(pharmacist)

    response = client.get(
        "/api/pharmacy/inventory",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


def test_stock_cannot_become_negative() -> None:
    with TestingSession() as db:
        pharmacist = User(
            username="approved-test",
            password_hash=hash_password("test-password"),
            role="pharmacist",
        )

        db.add(pharmacist)
        db.flush()

        profile = PharmacyProfile(
            user_id=pharmacist.id,
            pharmacy_name="Test Pharmacy",
            license_number="TEST-2",
            area="Adama",
            status="approved",
        )

        db.add(profile)
        db.flush()

        medicine = db.query(Medicine).filter_by(
            generic_name="Paracetamol"
        ).first()

        item = InventoryItem(
            pharmacy_id=profile.id,
            medicine_id=medicine.id,
            quantity=1,
            low_stock_threshold=2,
        )

        db.add(item)
        db.commit()

        token = create_access_token(pharmacist)
        item_id = item.id

    response = client.post(
        f"/api/pharmacy/inventory/{item_id}/stock",
        json={
            "change": -2,
            "reason": "sale",
        },
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 422


def test_archived_symptom_is_ignored_by_parser() -> None:
    with TestingSession() as db:
        fever = db.query(Symptom).filter_by(name="fever").first()

        assert fever is not None

        fever.is_active = False
        db.commit()

        symptoms, _ = parse_symptoms(
            db,
            "I have a fever",
        )

        assert all(
            item.name != "fever"
            for item in symptoms
        )


def test_archived_disease_is_excluded_from_predictions() -> None:
    with TestingSession() as db:
        malaria = db.query(Disease).filter_by(name="Malaria").first()

        assert malaria is not None

        malaria.is_active = False
        db.commit()

        previous_bundle = ml_train.MODEL_BUNDLE

        try:
            ml_train.MODEL_BUNDLE = None

            predictions, _ = ml_train.predict(
                ["fever"],
                db,
            )

            assert all(
                disease.name != "Malaria"
                for disease, _score in predictions
            )
        finally:
            ml_train.MODEL_BUNDLE = previous_bundle


def test_archived_symptom_mapping_is_ignored_by_fallback_prediction() -> None:
    with TestingSession() as db:
        malaria = db.query(Disease).filter_by(name="Malaria").first()
        fever = db.query(Symptom).filter_by(name="fever").first()

        assert malaria is not None
        assert fever is not None

        db.query(DiseaseSymptom).filter_by(
            disease_id=malaria.id,
            symptom_id=fever.id,
        ).delete(synchronize_session=False)

        fever.is_active = False
        db.commit()

        previous_bundle = ml_train.MODEL_BUNDLE

        try:
            ml_train.MODEL_BUNDLE = None

            predictions, _ = ml_train.predict(
                ["fever"],
                db,
            )

            assert all(
                disease.name != "Malaria"
                for disease, _score in predictions
            )
        finally:
            ml_train.MODEL_BUNDLE = previous_bundle

# ============================================================
# ADMIN USER MANAGEMENT TESTS
# ============================================================

def create_test_user_and_headers(
    username: str,
    role: str,
) -> tuple[str, dict[str, str]]:
    with TestingSession() as db:
        user = User(
            username=username,
            password_hash=hash_password("test-password"),
            role=role,
            full_name=f"{username} Test",
            area="Adama",
        )

        db.add(user)
        db.commit()
        db.refresh(user)

        user_id = user.id
        token = create_access_token(user)

    return user_id, {
        "Authorization": f"Bearer {token}",
    }


def create_test_doctor_and_headers(
    username: str,
    status: str = "approved",
) -> tuple[str, dict[str, str]]:
    doctor_id, headers = create_test_user_and_headers(username, "doctor")

    with TestingSession() as db:
        profile = DoctorProfile(
            user_id=doctor_id,
            medical_license_number=f"LIC-{username}",
            specialty="General Medicine",
            area="Adama",
            phone="0911000000",
            status=status,
        )
        db.add(profile)
        db.commit()

    return doctor_id, headers

def test_admin_can_view_doctor_application_history_and_access_is_restricted() -> None:
    admin_id, admin_headers = create_test_user_and_headers(
        "admin-doctor-history-test", "admin"
    )
    doctor_id, _doctor_headers = create_test_doctor_and_headers(
        "doctor-history-test", status="rejected"
    )

    with TestingSession() as db:
        profile = db.query(DoctorProfile).filter_by(user_id=doctor_id).first()
        assert profile is not None
        profile_id = profile.id

        db.add_all([
            AuditLog(
                user_id=admin_id,
                action="doctor.approved",
                entity="doctor_profile",
                entity_id=profile_id,
            ),
            AuditLog(
                user_id=admin_id,
                action="doctor.rejected",
                entity="doctor_profile",
                entity_id=profile_id,
            ),
        ])
        db.commit()

    response = client.get(
        f"/api/admin/doctors/{profile_id}/history",
        headers=admin_headers,
    )

    assert response.status_code == 200
    history = response.json()
    assert {event["action"] for event in history} == {
        "doctor.approved",
        "doctor.rejected",
    }
    assert all(event["administrator_user_id"] == admin_id for event in history)
    assert all(
        event["administrator_username"] == "admin-doctor-history-test"
        for event in history
    )

    _patient_id, patient_headers = create_test_user_and_headers(
        "patient-doctor-history-test", "patient"
    )
    forbidden = client.get(
        f"/api/admin/doctors/{profile_id}/history",
        headers=patient_headers,
    )
    assert forbidden.status_code == 403

    missing = client.get(
        "/api/admin/doctors/nonexistent-profile/history",
        headers=admin_headers,
    )
    assert missing.status_code == 404

def test_pending_doctor_cannot_access_patients() -> None:
    _doctor_id, doctor_headers = create_test_doctor_and_headers(
        "pending-doctor-test",
        status="pending",
    )

    response = client.get("/api/doctor/patients", headers=doctor_headers)

    assert response.status_code == 403


def test_doctor_patient_connection_requires_patient_approval() -> None:
    _doctor_id, doctor_headers = create_test_doctor_and_headers(
        "approved-doctor-test",
    )
    patient_id, patient_headers = create_test_user_and_headers(
        "connection-patient-test",
        "patient",
    )

    request_response = client.post(
        "/api/doctor/patients/requests",
        headers=doctor_headers,
        json={"patient_username": "connection-patient-test"},
    )

    assert request_response.status_code == 200
    request_data = request_response.json()
    assert request_data["patient_user_id"] == patient_id
    assert request_data["status"] == "pending"

    doctor_patients_before_approval = client.get(
        "/api/doctor/patients",
        headers=doctor_headers,
    )
    assert doctor_patients_before_approval.status_code == 200
    assert doctor_patients_before_approval.json() == []

    patient_requests = client.get(
        "/api/patient/doctor-requests",
        headers=patient_headers,
    )
    assert patient_requests.status_code == 200
    assert len(patient_requests.json()) == 1
    assert patient_requests.json()[0]["status"] == "pending"

    approval_response = client.post(
        f"/api/patient/doctor-requests/{request_data['id']}/respond",
        headers=patient_headers,
        json={"action": "approve"},
    )
    assert approval_response.status_code == 200
    assert approval_response.json()["status"] == "approved"

    doctor_patients_after_approval = client.get(
        "/api/doctor/patients",
        headers=doctor_headers,
    )
    assert doctor_patients_after_approval.status_code == 200
    assert len(doctor_patients_after_approval.json()) == 1
    assert doctor_patients_after_approval.json()[0]["patient_user_id"] == patient_id

def test_doctor_cannot_see_another_doctors_patients() -> None:
    _doctor_a_id, doctor_a_headers = create_test_doctor_and_headers("doctor-a-isolation")
    _doctor_b_id, doctor_b_headers = create_test_doctor_and_headers("doctor-b-isolation")
    patient_id, patient_headers = create_test_user_and_headers("isolated-patient", "patient")

    request_response = client.post(
        "/api/doctor/patients/requests",
        headers=doctor_b_headers,
        json={"patient_username": "isolated-patient"},
    )
    assert request_response.status_code == 200
    assignment_id = request_response.json()["id"]

    approval_response = client.post(
        f"/api/patient/doctor-requests/{assignment_id}/respond",
        headers=patient_headers,
        json={"action": "approve"},
    )
    assert approval_response.status_code == 200

    doctor_a_patients = client.get("/api/doctor/patients", headers=doctor_a_headers)
    doctor_b_patients = client.get("/api/doctor/patients", headers=doctor_b_headers)

    assert doctor_a_patients.status_code == 200
    assert doctor_a_patients.json() == []
    assert doctor_b_patients.status_code == 200
    assert len(doctor_b_patients.json()) == 1
    assert doctor_b_patients.json()[0]["patient_user_id"] == patient_id

def test_patient_can_revoke_doctor_connection() -> None:
    _doctor_id, doctor_headers = create_test_doctor_and_headers("doctor-revoke-test")
    patient_id, patient_headers = create_test_user_and_headers("patient-revoke-test", "patient")

    request_response = client.post(
        "/api/doctor/patients/requests",
        headers=doctor_headers,
        json={"patient_username": "patient-revoke-test"},
    )
    assert request_response.status_code == 200
    assignment_id = request_response.json()["id"]

    approval_response = client.post(
        f"/api/patient/doctor-requests/{assignment_id}/respond",
        headers=patient_headers,
        json={"action": "approve"},
    )
    assert approval_response.status_code == 200

    revoke_response = client.post(
        f"/api/patient/doctor-requests/{assignment_id}/revoke",
        headers=patient_headers,
    )
    assert revoke_response.status_code == 200
    assert revoke_response.json()["status"] == "revoked"

    doctor_patients = client.get("/api/doctor/patients", headers=doctor_headers)
    assert doctor_patients.status_code == 200
    assert doctor_patients.json() == []



def test_doctor_can_view_approved_patient_consultation_history() -> None:
    _doctor_id, doctor_headers = create_test_doctor_and_headers("history-doctor")
    patient_id, patient_headers = create_test_user_and_headers("history-patient", "patient")

    request_response = client.post(
        "/api/doctor/patients/requests",
        headers=doctor_headers,
        json={"patient_username": "history-patient"},
    )
    assert request_response.status_code == 200
    assignment_id = request_response.json()["id"]

    approval_response = client.post(
        f"/api/patient/doctor-requests/{assignment_id}/respond",
        headers=patient_headers,
        json={"action": "approve"},
    )
    assert approval_response.status_code == 200

    with TestingSession() as db:
        db.add(
            Consultation(
                user_id=patient_id,
                input_text="private test input",
                normalized_symptoms=["fever", "headache"],
                results={"diagnoses": [{"disease": "Test condition"}]},
                confidence_top1=0.82,
                emergency_triggered=False,
            )
        )
        db.commit()

    history_response = client.get(
        f"/api/doctor/patients/{patient_id}/history",
        headers=doctor_headers,
    )

    assert history_response.status_code == 200
    history = history_response.json()
    assert len(history) == 1
    assert history[0]["symptoms"] == ["fever", "headache"]
    assert history[0]["top_diagnosis"] == "Test condition"
    assert history[0]["confidence"] == 0.82
    assert history[0]["emergency"] is False
    assert "private test input" not in history_response.text
    assert "diagnoses" not in history_response.text


def test_doctor_cannot_view_unconnected_patients_consultation_history() -> None:
    _doctor_id, doctor_headers = create_test_doctor_and_headers("history-unconnected-doctor")
    patient_id, _patient_headers = create_test_user_and_headers(
        "history-unconnected-patient", "patient"
    )

    history_response = client.get(
        f"/api/doctor/patients/{patient_id}/history",
        headers=doctor_headers,
    )

    assert history_response.status_code == 404


def test_doctor_loses_patient_history_access_after_connection_revocation() -> None:
    _doctor_id, doctor_headers = create_test_doctor_and_headers("history-revoke-doctor")
    patient_id, patient_headers = create_test_user_and_headers(
        "history-revoke-patient", "patient"
    )

    request_response = client.post(
        "/api/doctor/patients/requests",
        headers=doctor_headers,
        json={"patient_username": "history-revoke-patient"},
    )
    assert request_response.status_code == 200
    assignment_id = request_response.json()["id"]

    approval_response = client.post(
        f"/api/patient/doctor-requests/{assignment_id}/respond",
        headers=patient_headers,
        json={"action": "approve"},
    )
    assert approval_response.status_code == 200

    before_revoke = client.get(
        f"/api/doctor/patients/{patient_id}/history",
        headers=doctor_headers,
    )
    assert before_revoke.status_code == 200

    revoke_response = client.post(
        f"/api/patient/doctor-requests/{assignment_id}/revoke",
        headers=patient_headers,
    )
    assert revoke_response.status_code == 200

    after_revoke = client.get(
        f"/api/doctor/patients/{patient_id}/history",
        headers=doctor_headers,
    )
    assert after_revoke.status_code == 404

def test_patient_cannot_respond_to_another_patients_request() -> None:
    _doctor_id, doctor_headers = create_test_doctor_and_headers("doctor-owner-test")
    _patient_id, patient_headers = create_test_user_and_headers("request-owner-test", "patient")
    _other_patient_id, other_patient_headers = create_test_user_and_headers("other-request-user", "patient")

    request_response = client.post(
        "/api/doctor/patients/requests",
        headers=doctor_headers,
        json={"patient_username": "request-owner-test"},
    )
    assert request_response.status_code == 200
    assignment_id = request_response.json()["id"]

    unauthorized_response = client.post(
        f"/api/patient/doctor-requests/{assignment_id}/respond",
        headers=other_patient_headers,
        json={"action": "approve"},
    )
    assert unauthorized_response.status_code == 404

    owner_requests = client.get(
        "/api/patient/doctor-requests",
        headers=patient_headers,
    )
    assert owner_requests.status_code == 200
    assert len(owner_requests.json()) == 1
    assert owner_requests.json()[0]["status"] == "pending"

def test_patient_cannot_access_doctor_patients_endpoint() -> None:
    _patient_id, patient_headers = create_test_user_and_headers(
        "patient-doctor-endpoint-test", "patient"
    )

    response = client.get("/api/doctor/patients", headers=patient_headers)

    assert response.status_code == 403

def test_admin_can_list_users() -> None:
    _admin_id, admin_headers = create_test_user_and_headers(
        "admin-list-test",
        "admin",
    )

    create_test_user_and_headers(
        "patient-list-test",
        "patient",
    )

    response = client.get(
        "/api/admin/users?search=patient-list-test",
        headers=admin_headers,
    )

    assert response.status_code == 200

    users = response.json()

    assert len(users) == 1
    assert users[0]["username"] == "patient-list-test"
    assert users[0]["role"] == "patient"
    assert users[0]["is_active"] is True


def test_admin_can_update_user_details_and_deactivate_account() -> None:
    _admin_id, admin_headers = create_test_user_and_headers(
        "admin-update-test",
        "admin",
    )

    patient_id, _patient_headers = create_test_user_and_headers(
        "patient-update-test",
        "patient",
    )

    response = client.patch(
        f"/api/admin/users/{patient_id}",
        headers=admin_headers,
        json={
            "full_name": "Updated Patient",
            "area": "Addis Ababa",
            "is_active": False,
        },
    )

    assert response.status_code == 200

    result = response.json()

    assert result["full_name"] == "Updated Patient"
    assert result["area"] == "Addis Ababa"
    assert result["is_active"] is False
    assert result["status"] == "rejected"

    # The account must still exist in the database.
    with TestingSession() as db:
        saved_user = db.query(User).filter_by(id=patient_id).first()

        assert saved_user is not None
        assert saved_user.is_active is False


def test_non_admin_cannot_access_admin_user_management() -> None:
    _patient_id, patient_headers = create_test_user_and_headers(
        "patient-access-test",
        "patient",
    )

    response = client.get(
        "/api/admin/users",
        headers=patient_headers,
    )

    assert response.status_code == 403


def test_admin_cannot_deactivate_own_account() -> None:
    admin_id, admin_headers = create_test_user_and_headers(
        "admin-self-test",
        "admin",
    )

    response = client.patch(
        f"/api/admin/users/{admin_id}",
        headers=admin_headers,
        json={
            "is_active": False,
        },
    )

    assert response.status_code == 409

    with TestingSession() as db:
        admin = db.query(User).filter_by(id=admin_id).first()

        assert admin is not None
        assert admin.is_active is True
        assert admin.role == "admin"
# ============================================================
# ADMIN SYMPTOM MANAGEMENT TESTS
# ============================================================

def test_admin_can_create_update_archive_and_restore_symptom() -> None:
    _admin_id, admin_headers = create_test_user_and_headers(
        "admin-symptom-crud",
        "admin",
    )

    create_response = client.post(
        "/api/admin/symptoms",
        headers=admin_headers,
        json={
            "name": "test_admin_symptom",
            "category": "general",
            "synonyms": ["test symptom", "sample symptom"],
            "emergency_level": 1,
        },
    )

    assert create_response.status_code == 201

    symptom = create_response.json()
    symptom_id = symptom["id"]

    assert symptom["name"] == "test_admin_symptom"
    assert symptom["is_active"] is True
    assert "test symptom" in symptom["synonyms"]

    update_response = client.patch(
        f"/api/admin/symptoms/{symptom_id}",
        headers=admin_headers,
        json={
            "name": "updated_test_symptom",
            "category": "updated",
            "emergency_level": 2,
        },
    )

    assert update_response.status_code == 200
    assert update_response.json()["name"] == "updated_test_symptom"
    assert update_response.json()["category"] == "updated"
    assert update_response.json()["emergency_level"] == 2

    archive_response = client.post(
        f"/api/admin/symptoms/{symptom_id}/archive",
        headers=admin_headers,
    )

    assert archive_response.status_code == 200
    assert archive_response.json()["is_active"] is False

    active_response = client.get(
        "/api/admin/symptoms?include_archived=false",
        headers=admin_headers,
    )

    assert active_response.status_code == 200
    assert all(
        item["id"] != symptom_id
        for item in active_response.json()
    )

    restore_response = client.post(
        f"/api/admin/symptoms/{symptom_id}/restore",
        headers=admin_headers,
    )

    assert restore_response.status_code == 200
    assert restore_response.json()["is_active"] is True


# ============================================================
# ADMIN DISEASE MANAGEMENT TESTS
# ============================================================

def test_admin_can_create_update_archive_and_restore_disease() -> None:
    _admin_id, admin_headers = create_test_user_and_headers(
        "admin-disease-crud",
        "admin",
    )

    create_response = client.post(
        "/api/admin/diseases",
        headers=admin_headers,
        json={
            "name": "Test Admin Disease",
            "category": "general",
            "severity_level": 2,
            "requires_doctor": False,
            "typical_duration": "3 days",
            "description": "Test disease description",
            "home_care_advice": "Rest and drink fluids",
            "when_to_see_doctor": "If symptoms worsen",
        },
    )

    assert create_response.status_code == 201

    disease = create_response.json()
    disease_id = disease["id"]

    assert disease["name"] == "Test Admin Disease"
    assert disease["is_active"] is True

    update_response = client.patch(
        f"/api/admin/diseases/{disease_id}",
        headers=admin_headers,
        json={
            "name": "Updated Test Admin Disease",
            "severity_level": 3,
            "description": "Updated disease description",
        },
    )

    assert update_response.status_code == 200
    assert update_response.json()["name"] == "Updated Test Admin Disease"
    assert update_response.json()["severity_level"] == 3
    assert update_response.json()["description"] == "Updated disease description"

    archive_response = client.post(
        f"/api/admin/diseases/{disease_id}/archive",
        headers=admin_headers,
    )

    assert archive_response.status_code == 200
    assert archive_response.json()["is_active"] is False

    active_response = client.get(
        "/api/admin/diseases?include_archived=false",
        headers=admin_headers,
    )

    assert active_response.status_code == 200
    assert all(
        item["id"] != disease_id
        for item in active_response.json()
    )

    restore_response = client.post(
        f"/api/admin/diseases/{disease_id}/restore",
        headers=admin_headers,
    )

    assert restore_response.status_code == 200
    assert restore_response.json()["is_active"] is True


# ============================================================
# ADMIN DISEASE-SYMPTOM MAPPING TESTS
# ============================================================

def test_admin_can_create_update_list_and_delete_disease_symptom_mapping() -> None:
    _admin_id, admin_headers = create_test_user_and_headers(
        "admin-mapping-crud",
        "admin",
    )

    disease_response = client.post(
        "/api/admin/diseases",
        headers=admin_headers,
        json={
            "name": "Test Mapping Disease",
            "category": "general",
            "severity_level": 2,
        },
    )

    assert disease_response.status_code == 201
    disease_id = disease_response.json()["id"]

    first_symptom_response = client.post(
        "/api/admin/symptoms",
        headers=admin_headers,
        json={
            "name": "test_mapping_symptom_one",
            "category": "general",
            "synonyms": [],
            "emergency_level": 0,
        },
    )

    assert first_symptom_response.status_code == 201
    first_symptom_id = first_symptom_response.json()["id"]

    second_symptom_response = client.post(
        "/api/admin/symptoms",
        headers=admin_headers,
        json={
            "name": "test_mapping_symptom_two",
            "category": "general",
            "synonyms": [],
            "emergency_level": 0,
        },
    )

    assert second_symptom_response.status_code == 201
    second_symptom_id = second_symptom_response.json()["id"]

    mapping_response = client.post(
        f"/api/admin/diseases/{disease_id}/symptoms",
        headers=admin_headers,
        json={
            "symptom_id": first_symptom_id,
            "weight": 0.8,
            "is_typical": True,
        },
    )

    assert mapping_response.status_code == 201

    mapping = mapping_response.json()
    mapping_id = mapping["id"]

    assert mapping["disease_id"] == disease_id
    assert mapping["symptom_id"] == first_symptom_id
    assert mapping["weight"] == 0.8
    assert mapping["is_typical"] is True

    list_response = client.get(
        f"/api/admin/diseases/{disease_id}/symptoms",
        headers=admin_headers,
    )

    assert list_response.status_code == 200
    assert len(list_response.json()) == 1
    assert list_response.json()[0]["id"] == mapping_id

    duplicate_response = client.post(
        f"/api/admin/diseases/{disease_id}/symptoms",
        headers=admin_headers,
        json={
            "symptom_id": first_symptom_id,
            "weight": 0.7,
            "is_typical": True,
        },
    )

    assert duplicate_response.status_code == 409

    update_response = client.patch(
        f"/api/admin/disease-symptom-mappings/{mapping_id}",
        headers=admin_headers,
        json={
            "symptom_id": second_symptom_id,
            "weight": 0.9,
            "is_typical": False,
        },
    )

    assert update_response.status_code == 200
    assert update_response.json()["symptom_id"] == second_symptom_id
    assert update_response.json()["weight"] == 0.9
    assert update_response.json()["is_typical"] is False

    delete_response = client.delete(
        f"/api/admin/disease-symptom-mappings/{mapping_id}",
        headers=admin_headers,
    )

    assert delete_response.status_code == 204

    final_list_response = client.get(
        f"/api/admin/diseases/{disease_id}/symptoms",
        headers=admin_headers,
    )

    assert final_list_response.status_code == 200
    assert final_list_response.json() == []


# ============================================================
# ADMIN ACCESS CONTROL TESTS
# ============================================================

def test_non_admin_cannot_manage_symptoms_diseases_or_mappings() -> None:
    _patient_id, patient_headers = create_test_user_and_headers(
        "patient-crud-access",
        "patient",
    )

    symptoms_response = client.get(
        "/api/admin/symptoms",
        headers=patient_headers,
    )

    diseases_response = client.get(
        "/api/admin/diseases",
        headers=patient_headers,
    )

    create_symptom_response = client.post(
        "/api/admin/symptoms",
        headers=patient_headers,
        json={
            "name": "unauthorized_symptom",
            "category": "general",
        },
    )

    mapping_response = client.get(
        "/api/admin/diseases/nonexistent-disease/symptoms",
        headers=patient_headers,
    )

    assert symptoms_response.status_code == 403
    assert diseases_response.status_code == 403
    assert create_symptom_response.status_code == 403
    assert mapping_response.status_code == 403

def test_doctor_recommendation_patient_acknowledgment_and_audit() -> None:
    doctor_id, doctor_headers = create_test_doctor_and_headers(
        "recommendation-doctor",
    )
    patient_id, patient_headers = create_test_user_and_headers(
        "recommendation-patient",
        "patient",
    )
    _other_patient_id, other_patient_headers = create_test_user_and_headers(
        "recommendation-other-patient",
        "patient",
    )

    request_response = client.post(
        "/api/doctor/patients/requests",
        headers=doctor_headers,
        json={"patient_username": "recommendation-patient"},
    )
    assert request_response.status_code == 200
    assignment_id = request_response.json()["id"]

    approval_response = client.post(
        f"/api/patient/doctor-requests/{assignment_id}/respond",
        headers=patient_headers,
        json={"action": "approve"},
    )
    assert approval_response.status_code == 200

    create_response = client.post(
        f"/api/doctor/patients/{patient_id}/recommendations",
        headers=doctor_headers,
        json={
            "title": "Hydration and follow-up",
            "content": "Drink safe water regularly and return for review if symptoms continue.",
        },
    )
    assert create_response.status_code == 201
    recommendation_id = create_response.json()["id"]
    assert create_response.json()["patient_user_id"] == patient_id
    assert create_response.json()["read_at"] is None

    doctor_list = client.get(
        f"/api/doctor/patients/{patient_id}/recommendations",
        headers=doctor_headers,
    )
    assert doctor_list.status_code == 200
    assert len(doctor_list.json()) == 1

    patient_list = client.get(
        "/api/patient/recommendations",
        headers=patient_headers,
    )
    assert patient_list.status_code == 200
    assert len(patient_list.json()) == 1
    assert patient_list.json()[0]["doctor_name"] == "recommendation-doctor Test"
    assert patient_list.json()[0]["title"] == "Hydration and follow-up"
    assert patient_list.json()[0]["read_at"] is None

    other_patient_list = client.get(
        "/api/patient/recommendations",
        headers=other_patient_headers,
    )
    assert other_patient_list.status_code == 200
    assert other_patient_list.json() == []

    unauthorized_acknowledgment = client.patch(
        f"/api/patient/recommendations/{recommendation_id}/read",
        headers=other_patient_headers,
    )
    assert unauthorized_acknowledgment.status_code == 404

    acknowledgment = client.patch(
        f"/api/patient/recommendations/{recommendation_id}/read",
        headers=patient_headers,
    )
    assert acknowledgment.status_code == 200
    assert acknowledgment.json()["read_at"] is not None

    repeated_acknowledgment = client.patch(
        f"/api/patient/recommendations/{recommendation_id}/read",
        headers=patient_headers,
    )
    assert repeated_acknowledgment.status_code == 200
    assert repeated_acknowledgment.json()["read_at"] == acknowledgment.json()["read_at"]

    doctor_list_after_read = client.get(
        f"/api/doctor/patients/{patient_id}/recommendations",
        headers=doctor_headers,
    )
    assert doctor_list_after_read.status_code == 200
    assert doctor_list_after_read.json()[0]["read_at"] is not None

    with TestingSession() as db:
        actions = {
            item.action
            for item in db.query(AuditLog).filter(
                AuditLog.entity_id == recommendation_id
            ).all()
        }
        assert "doctor.recommendation.create" in actions
        assert "patient.recommendation.acknowledge" in actions


def test_doctor_recommendation_access_requires_active_approved_connection() -> None:
    _doctor_id, doctor_headers = create_test_doctor_and_headers(
        "recommendation-access-doctor",
    )
    patient_id, patient_headers = create_test_user_and_headers(
        "recommendation-access-patient",
        "patient",
    )

    payload = {
        "title": "Follow-up advice",
        "content": "Please return for a clinical review if your symptoms persist.",
    }

    create_before_approval = client.post(
        f"/api/doctor/patients/{patient_id}/recommendations",
        headers=doctor_headers,
        json=payload,
    )
    assert create_before_approval.status_code == 404

    list_before_approval = client.get(
        f"/api/doctor/patients/{patient_id}/recommendations",
        headers=doctor_headers,
    )
    assert list_before_approval.status_code == 404

    request_response = client.post(
        "/api/doctor/patients/requests",
        headers=doctor_headers,
        json={"patient_username": "recommendation-access-patient"},
    )
    assert request_response.status_code == 200
    assignment_id = request_response.json()["id"]

    approval_response = client.post(
        f"/api/patient/doctor-requests/{assignment_id}/respond",
        headers=patient_headers,
        json={"action": "approve"},
    )
    assert approval_response.status_code == 200

    create_response = client.post(
        f"/api/doctor/patients/{patient_id}/recommendations",
        headers=doctor_headers,
        json=payload,
    )
    assert create_response.status_code == 201

    revoke_response = client.post(
        f"/api/patient/doctor-requests/{assignment_id}/revoke",
        headers=patient_headers,
    )
    assert revoke_response.status_code == 200

    doctor_list_after_revoke = client.get(
        f"/api/doctor/patients/{patient_id}/recommendations",
        headers=doctor_headers,
    )
    assert doctor_list_after_revoke.status_code == 404

    patient_list_after_revoke = client.get(
        "/api/patient/recommendations",
        headers=patient_headers,
    )
    assert patient_list_after_revoke.status_code == 200
    assert len(patient_list_after_revoke.json()) == 1
    assert patient_list_after_revoke.json()[0]["title"] == "Follow-up advice"


# ============================================================
# DOCTOR REFERRAL TESTS
# ============================================================

def create_approved_doctor_patient_connection(
    suffix: str,
) -> tuple[str, dict[str, str], str, dict[str, str]]:
    doctor_id, doctor_headers = create_test_doctor_and_headers(
        f"referral-doctor-{suffix}",
    )
    patient_id, patient_headers = create_test_user_and_headers(
        f"referral-patient-{suffix}",
        "patient",
    )

    request_response = client.post(
        "/api/doctor/patients/requests",
        headers=doctor_headers,
        json={"patient_username": f"referral-patient-{suffix}"},
    )
    assert request_response.status_code == 200

    assignment_id = request_response.json()["id"]
    approval_response = client.post(
        f"/api/patient/doctor-requests/{assignment_id}/respond",
        headers=patient_headers,
        json={"action": "approve"},
    )
    assert approval_response.status_code == 200
    assert approval_response.json()["status"] == "approved"

    return doctor_id, doctor_headers, patient_id, patient_headers


def test_doctor_referral_full_lifecycle_and_history() -> None:
    doctor_id, doctor_headers, patient_id, _patient_headers = (
        create_approved_doctor_patient_connection("lifecycle")
    )
    payload = {
        "destination_name": "Adama General Hospital",
        "destination_type": "hospital",
        "specialty": "Cardiology",
        "reason": "Evaluation of recurrent chest discomfort.",
        "clinical_notes": "Patient reports intermittent symptoms.",
        "urgency": "soon",
    }

    create_response = client.post(
        f"/api/doctor/patients/{patient_id}/referrals",
        headers=doctor_headers,
        json=payload,
    )
    assert create_response.status_code == 201
    referral = create_response.json()
    referral_id = referral["id"]

    assert referral["doctor_profile_id"]
    assert referral["patient_user_id"] == patient_id
    assert referral["destination_name"] == payload["destination_name"]
    assert referral["specialty"] == "Cardiology"
    assert referral["urgency"] == "soon"
    assert referral["status"] == "sent"

    list_response = client.get(
        f"/api/doctor/patients/{patient_id}/referrals",
        headers=doctor_headers,
    )
    assert list_response.status_code == 200
    assert len(list_response.json()) == 1
    assert list_response.json()[0]["id"] == referral_id

    detail_response = client.get(
        f"/api/doctor/patients/{patient_id}/referrals/{referral_id}",
        headers=doctor_headers,
    )
    assert detail_response.status_code == 200
    assert detail_response.json()["id"] == referral_id

    initial_history_response = client.get(
        f"/api/doctor/patients/{patient_id}/referrals/{referral_id}/history",
        headers=doctor_headers,
    )
    assert initial_history_response.status_code == 200
    initial_history = initial_history_response.json()
    assert len(initial_history) == 1
    assert initial_history[0]["previous_status"] is None
    assert initial_history[0]["new_status"] == "sent"
    assert initial_history[0]["changed_by_user_id"] == doctor_id
    assert initial_history[0]["note"] == "Referral created."

    accepted_response = client.patch(
        f"/api/doctor/patients/{patient_id}/referrals/{referral_id}/status",
        headers=doctor_headers,
        json={"status": "accepted", "note": "Receiving facility accepted."},
    )
    assert accepted_response.status_code == 200
    assert accepted_response.json()["status"] == "accepted"

    completed_response = client.patch(
        f"/api/doctor/patients/{patient_id}/referrals/{referral_id}/status",
        headers=doctor_headers,
        json={"status": "completed", "note": "Specialist evaluation completed."},
    )
    assert completed_response.status_code == 200
    assert completed_response.json()["status"] == "completed"

    final_history_response = client.get(
        f"/api/doctor/patients/{patient_id}/referrals/{referral_id}/history",
        headers=doctor_headers,
    )
    assert final_history_response.status_code == 200
    history = final_history_response.json()
    assert [entry["new_status"] for entry in history] == [
        "sent",
        "accepted",
        "completed",
    ]
    assert history[1]["previous_status"] == "sent"
    assert history[1]["note"] == "Receiving facility accepted."
    assert history[2]["previous_status"] == "accepted"
    assert history[2]["note"] == "Specialist evaluation completed."
    assert all(entry["changed_by_user_id"] == doctor_id for entry in history)

    invalid_transition_response = client.patch(
        f"/api/doctor/patients/{patient_id}/referrals/{referral_id}/status",
        headers=doctor_headers,
        json={"status": "declined", "note": "This transition is not allowed."},
    )
    assert invalid_transition_response.status_code == 409


def test_referral_requires_approved_doctor_and_patient_connection() -> None:
    _pending_doctor_id, pending_headers = create_test_doctor_and_headers(
        "referral-pending",
        status="pending",
    )
    patient_id, _patient_headers = create_test_user_and_headers(
        "referral-unassigned-patient",
        "patient",
    )
    payload = {
        "destination_name": "Adama General Hospital",
        "destination_type": "hospital",
        "specialty": "Cardiology",
        "reason": "Evaluation requested by the treating doctor.",
        "clinical_notes": "",
        "urgency": "routine",
    }

    pending_response = client.post(
        f"/api/doctor/patients/{patient_id}/referrals",
        headers=pending_headers,
        json=payload,
    )
    assert pending_response.status_code == 403

    _approved_doctor_id, approved_headers = create_test_doctor_and_headers(
        "referral-unassigned",
    )
    unassigned_response = client.post(
        f"/api/doctor/patients/{patient_id}/referrals",
        headers=approved_headers,
        json=payload,
    )
    assert unassigned_response.status_code == 404


def test_doctor_cannot_access_another_doctors_referral() -> None:
    (
        _doctor_a_id,
        doctor_a_headers,
        patient_id,
        _patient_headers,
    ) = create_approved_doctor_patient_connection("owner")
    _doctor_b_id, doctor_b_headers = create_test_doctor_and_headers(
        "referral-other-doctor",
    )

    create_response = client.post(
        f"/api/doctor/patients/{patient_id}/referrals",
        headers=doctor_a_headers,
        json={
            "destination_name": "Adama General Hospital",
            "destination_type": "hospital",
            "specialty": "Cardiology",
            "reason": "Specialist assessment requested.",
            "clinical_notes": "",
            "urgency": "routine",
        },
    )
    assert create_response.status_code == 201
    referral_id = create_response.json()["id"]

    detail_response = client.get(
        f"/api/doctor/patients/{patient_id}/referrals/{referral_id}",
        headers=doctor_b_headers,
    )
    assert detail_response.status_code == 404

    history_response = client.get(
        f"/api/doctor/patients/{patient_id}/referrals/{referral_id}/history",
        headers=doctor_b_headers,
    )
    assert history_response.status_code == 404


def test_patient_can_view_referrals_sent_by_connected_doctor() -> None:
    _doctor_id, doctor_headers, patient_id, patient_headers = (
        create_approved_doctor_patient_connection("patient-view")
    )
    payload = {
        "destination_name": "Adama General Hospital",
        "destination_type": "hospital",
        "specialty": "Cardiology",
        "reason": "Cardiology evaluation requested.",
        "clinical_notes": "Please assess the patient.",
        "urgency": "soon",
    }

    create_response = client.post(
        f"/api/doctor/patients/{patient_id}/referrals",
        headers=doctor_headers,
        json=payload,
    )
    assert create_response.status_code == 201

    response = client.get(
        "/api/patient/referrals",
        headers=patient_headers,
    )
    assert response.status_code == 200
    referrals = response.json()
    assert len(referrals) == 1

    referral = referrals[0]
    assert referral["id"] == create_response.json()["id"]
    assert referral["doctor_name"]
    assert referral["specialty"] == "Cardiology"
    assert referral["destination_name"] == payload["destination_name"]
    assert referral["reason"] == payload["reason"]
    assert referral["urgency"] == "soon"
    assert referral["status"] == "sent"

    _other_doctor_id, _other_doctor_headers, _other_patient_id, other_patient_headers = (
        create_approved_doctor_patient_connection("patient-view-other")
    )
    other_response = client.get(
        "/api/patient/referrals",
        headers=other_patient_headers,
    )
    assert other_response.status_code == 200
    assert other_response.json() == []



# ============================================================
# DISEASE-MEDICINE CLINICAL REVIEW WORKFLOW TESTS
# ============================================================

def create_test_disease_medicine_mapping() -> str:
    with TestingSession() as db:
        diseases = db.query(Disease).all()
        medicines = db.query(Medicine).all()

        mapping = None
        for disease in diseases:
            for medicine in medicines:
                existing = (
                    db.query(DiseaseMedicine)
                    .filter_by(
                        disease_id=disease.id,
                        medicine_id=medicine.id,
                    )
                    .first()
                )
                if existing is None:
                    mapping = DiseaseMedicine(
                        disease_id=disease.id,
                        medicine_id=medicine.id,
                        priority=1,
                        evidence_level="B",
                        evidence_source="Clinical guideline reference for testing.",
                        clinical_rationale="Test rationale describing the clinical relationship.",
                        review_status="pending",
                    )
                    break
            if mapping is not None:
                break

        assert mapping is not None, (
            "Test database has no unused disease-medicine pair."
        )

        db.add(mapping)
        db.commit()
        db.refresh(mapping)
        return mapping.id


def test_disease_medicine_review_queue_requires_an_approved_doctor() -> None:
    mapping_id = create_test_disease_medicine_mapping()
    _admin_id, admin_headers = create_test_user_and_headers(
        "dm-review-access-admin", "admin"
    )
    _patient_id, patient_headers = create_test_user_and_headers(
        "dm-review-access-patient", "patient"
    )
    _pharmacist_id, pharmacist_headers = create_test_user_and_headers(
        "dm-review-access-pharmacist", "pharmacist"
    )
    _pending_doctor_id, pending_headers = create_test_doctor_and_headers(
        "dm-review-access-pending", status="pending"
    )
    _approved_doctor_id, doctor_headers = create_test_doctor_and_headers(
        "dm-review-access-approved"
    )

    assert client.get("/api/doctor/disease-medicine-mappings").status_code == 401
    assert client.get(
        "/api/doctor/disease-medicine-mappings", headers=admin_headers
    ).status_code == 403
    assert client.get(
        "/api/doctor/disease-medicine-mappings", headers=patient_headers
    ).status_code == 403
    assert client.get(
        "/api/doctor/disease-medicine-mappings", headers=pharmacist_headers
    ).status_code == 403
    assert client.get(
        "/api/doctor/disease-medicine-mappings", headers=pending_headers
    ).status_code == 403

    response = client.get(
        "/api/doctor/disease-medicine-mappings", headers=doctor_headers
    )
    assert response.status_code == 200
    assert any(item["id"] == mapping_id for item in response.json())


def test_approved_doctor_can_approve_mapping_with_audit_and_no_repeat_review() -> None:
    mapping_id = create_test_disease_medicine_mapping()
    doctor_id, doctor_headers = create_test_doctor_and_headers(
        "dm-review-approve-doctor"
    )

    with TestingSession() as db:
        profile = db.query(DoctorProfile).filter_by(user_id=doctor_id).first()
        assert profile is not None
        profile_id = profile.id

    notes = "Evidence and rationale reviewed; relationship is clinically acceptable."
    response = client.post(
        f"/api/doctor/disease-medicine-mappings/{mapping_id}/review",
        headers=doctor_headers,
        json={"decision": "approved", "review_notes": notes},
    )

    assert response.status_code == 200
    result = response.json()
    assert result["review_status"] == "approved"
    assert result["review_notes"] == notes
    assert result["reviewed_by_doctor_profile_id"] == profile_id
    assert result["reviewed_at"] is not None

    with TestingSession() as db:
        audit = db.query(AuditLog).filter_by(
            action="disease_medicine.approved",
            entity_id=mapping_id,
        ).first()
        assert audit is not None
        assert audit.user_id == doctor_id

    repeat_response = client.post(
        f"/api/doctor/disease-medicine-mappings/{mapping_id}/review",
        headers=doctor_headers,
        json={
            "decision": "rejected",
            "review_notes": "A second review must not overwrite the first decision.",
        },
    )
    assert repeat_response.status_code == 409


def test_doctor_can_reject_mapping_and_admin_edit_resets_review() -> None:
    mapping_id = create_test_disease_medicine_mapping()
    doctor_id, doctor_headers = create_test_doctor_and_headers(
        "dm-review-reject-doctor"
    )
    _admin_id, admin_headers = create_test_user_and_headers(
        "dm-review-reset-admin", "admin"
    )

    notes = "The supplied evidence is insufficient; please provide a stronger source."
    reject_response = client.post(
        f"/api/doctor/disease-medicine-mappings/{mapping_id}/review",
        headers=doctor_headers,
        json={"decision": "rejected", "review_notes": notes},
    )
    assert reject_response.status_code == 200
    assert reject_response.json()["review_status"] == "rejected"

    edit_response = client.patch(
        f"/api/admin/disease-medicine-mappings/{mapping_id}",
        headers=admin_headers,
        json={"priority": 2},
    )
    assert edit_response.status_code == 200

    updated = edit_response.json()
    assert updated["priority"] == 2
    assert updated["review_status"] == "pending"
    assert updated["review_notes"] == ""
    assert updated["reviewed_by_doctor_profile_id"] is None
    assert updated["reviewed_at"] is None

    with TestingSession() as db:
        audit = db.query(AuditLog).filter_by(
            action="disease_medicine.rejected",
            entity_id=mapping_id,
        ).first()
        assert audit is not None
        assert audit.user_id == doctor_id


def test_disease_medicine_review_requires_meaningful_notes() -> None:
    mapping_id = create_test_disease_medicine_mapping()
    _doctor_id, doctor_headers = create_test_doctor_and_headers(
        "dm-review-notes-doctor"
    )

    short_response = client.post(
        f"/api/doctor/disease-medicine-mappings/{mapping_id}/review",
        headers=doctor_headers,
        json={"decision": "approved", "review_notes": "Short"},
    )
    assert short_response.status_code == 422

    whitespace_response = client.post(
        f"/api/doctor/disease-medicine-mappings/{mapping_id}/review",
        headers=doctor_headers,
        json={"decision": "approved", "review_notes": "              "},
    )
    assert whitespace_response.status_code == 422

    with TestingSession() as db:
        mapping = db.query(DiseaseMedicine).filter_by(id=mapping_id).first()
        assert mapping is not None
        assert mapping.review_status == "pending"
        assert mapping.reviewed_at is None


# ============================================================
# AUTOMATIC EMERGENCY SIGNAL TESTS
# ============================================================

def test_emergency_assessment_creates_alert_for_authenticated_patient() -> None:
    patient_id, headers = create_test_user_and_headers(
        "emergency-alert-patient",
        "patient",
    )

    response = client.post(
        "/api/consultations/diagnose",
        headers=headers,
        json={
            "text": "chest pain",
            "notify_pharmacies": False,
        },
    )

    assert response.status_code == 200
    result = response.json()
    assert result["emergency"]["triggered"] is True
    assert "Seek immediate medical care now" in result["advice"]

    with TestingSession() as db:
        alerts = db.query(EmergencyAlert).all()
        assert len(alerts) == 1

        alert = alerts[0]
        assert alert.area == "Adama"
        assert alert.symptoms_summary == "chest pain"
        assert alert.severity == 3
        assert alert.status == "open"
        assert alert.consultation_id == result["id"]

        consultation = db.query(Consultation).filter_by(
            id=alert.consultation_id
        ).first()
        assert consultation is not None
        assert consultation.user_id == patient_id
        assert consultation.emergency_triggered is True


def test_emergency_assessment_creates_alert_for_anonymous_patient() -> None:
    response = client.post(
        "/api/consultations/diagnose",
        json={
            "text": "chest pain",
            "area": "Bishoftu",
            "notify_pharmacies": False,
        },
    )

    assert response.status_code == 200
    result = response.json()
    assert result["emergency"]["triggered"] is True
    assert "Seek immediate medical care now" in result["advice"]

    with TestingSession() as db:
        alerts = db.query(EmergencyAlert).all()
        assert len(alerts) == 1

        alert = alerts[0]
        assert alert.consultation_id is None
        assert alert.area == "Bishoftu"
        assert alert.symptoms_summary == "chest pain"
        assert alert.severity == 3
        assert alert.status == "open"


def test_non_emergency_assessment_does_not_create_alert() -> None:
    response = client.post(
        "/api/consultations/diagnose",
        json={"text": "headache"},
    )

    assert response.status_code == 200
    assert response.json()["emergency"]["triggered"] is False

    with TestingSession() as db:
        assert db.query(EmergencyAlert).count() == 0


def test_admin_can_view_emergency_patient_consultation_history() -> None:
    _admin_id, admin_headers = create_test_user_and_headers(
        "admin-emergency-history-test",
        "admin",
    )
    patient_id, _patient_headers = create_test_user_and_headers(
        "emergency-history-patient",
        "patient",
    )

    with TestingSession() as db:
        consultation = Consultation(
            user_id=patient_id,
            input_text="private emergency input",
            normalized_symptoms=["chest pain", "shortness of breath"],
            results={"diagnoses": [{"disease": "Test cardiac condition"}]},
            confidence_top1=0.91,
            emergency_triggered=True,
        )
        db.add(consultation)
        db.flush()

        alert = EmergencyAlert(
            consultation_id=consultation.id,
            area="Adama",
            symptoms_summary="chest pain and shortness of breath",
            severity=3,
            status="open",
        )
        db.add(alert)
        db.commit()
        alert_id = alert.id

    response = client.get(
        f"/api/admin/alerts/{alert_id}/patient-history",
        headers=admin_headers,
    )

    assert response.status_code == 200
    result = response.json()
    assert result["alert_id"] == alert_id
    assert result["patient_found"] is True
    assert result["patient_id"] == patient_id
    assert result["username"] == "emergency-history-patient"
    assert result["full_name"] == "emergency-history-patient Test"
    assert result["area"] == "Adama"
    assert len(result["consultations"]) == 1
    assert result["consultations"][0]["symptoms"] == [
        "chest pain",
        "shortness of breath",
    ]
    assert result["consultations"][0]["top_diagnosis"] == "Test cardiac condition"
    assert result["consultations"][0]["confidence"] == 0.91
    assert result["consultations"][0]["emergency"] is True
    assert "private emergency input" not in response.text


def test_admin_emergency_history_handles_anonymous_alert() -> None:
    _admin_id, admin_headers = create_test_user_and_headers(
        "admin-anonymous-history-test",
        "admin",
    )

    with TestingSession() as db:
        alert = EmergencyAlert(
            consultation_id=None,
            area="Bishoftu",
            symptoms_summary="chest pain",
            severity=3,
            status="open",
        )
        db.add(alert)
        db.commit()
        alert_id = alert.id

    response = client.get(
        f"/api/admin/alerts/{alert_id}/patient-history",
        headers=admin_headers,
    )

    assert response.status_code == 200
    assert response.json()["patient_found"] is False
    assert response.json()["consultations"] == []


def test_non_admin_cannot_view_emergency_patient_history() -> None:
    _patient_id, patient_headers = create_test_user_and_headers(
        "nonadmin-emergency-history-test",
        "patient",
    )

    with TestingSession() as db:
        alert = EmergencyAlert(
            consultation_id=None,
            area="Adama",
            symptoms_summary="chest pain",
            severity=3,
            status="open",
        )
        db.add(alert)
        db.commit()
        alert_id = alert.id

    response = client.get(
        f"/api/admin/alerts/{alert_id}/patient-history",
        headers=patient_headers,
    )

    assert response.status_code == 403


def test_admin_emergency_patient_history_returns_404_for_unknown_alert() -> None:
    _admin_id, admin_headers = create_test_user_and_headers(
        "admin-missing-emergency-history-test",
        "admin",
    )

    response = client.get(
        "/api/admin/alerts/nonexistent-alert-id/patient-history",
        headers=admin_headers,
    )

    assert response.status_code == 404
