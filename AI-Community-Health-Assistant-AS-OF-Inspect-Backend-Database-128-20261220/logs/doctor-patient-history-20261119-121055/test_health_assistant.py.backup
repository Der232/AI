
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
    Disease,
    DiseaseMedicine,
    DiseaseSymptom,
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

