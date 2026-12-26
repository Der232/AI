
import { useState } from 'react';
import type { FormEvent, CSSProperties } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  getAdminGetSymptomsApiAdminSymptomsGetQueryKey,
  getAdminGetDiseasesApiAdminDiseasesGetQueryKey,
  getAdminGetDiseaseSymptomsApiAdminDiseasesDiseaseIdSymptomsGetQueryKey,
  getAdminGetDiseaseMedicineMappingsApiAdminDiseaseMedicineMappingsGetQueryKey,
  useAdminGetMedicinesApiAdminMedicinesGet,
  useAdminGetDiseaseMedicineMappingsApiAdminDiseaseMedicineMappingsGet,
  useAdminCreateDiseaseMedicineMappingApiAdminDiseaseMedicineMappingsPost,
  useAdminUpdateDiseaseMedicineMappingApiAdminDiseaseMedicineMappingsMappingIdPatch,
  useAdminDeleteDiseaseMedicineMappingApiAdminDiseaseMedicineMappingsMappingIdDelete,
  useAdminGetSymptomsApiAdminSymptomsGet,
  useAdminGetDiseasesApiAdminDiseasesGet,
  useAdminGetDiseaseSymptomsApiAdminDiseasesDiseaseIdSymptomsGet,
  useAdminCreateSymptomApiAdminSymptomsPost,
  useAdminUpdateSymptomApiAdminSymptomsSymptomIdPatch,
  useAdminArchiveSymptomApiAdminSymptomsSymptomIdArchivePost,
  useAdminRestoreSymptomApiAdminSymptomsSymptomIdRestorePost,
  useAdminCreateDiseaseApiAdminDiseasesPost,
  useAdminUpdateDiseaseApiAdminDiseasesDiseaseIdPatch,
  useAdminArchiveDiseaseApiAdminDiseasesDiseaseIdArchivePost,
  useAdminRestoreDiseaseApiAdminDiseasesDiseaseIdRestorePost,
  useAdminAddDiseaseSymptomApiAdminDiseasesDiseaseIdSymptomsPost,
  useAdminUpdateDiseaseSymptomApiAdminDiseaseSymptomMappingsMappingIdPatch,
  useAdminDeleteDiseaseSymptomApiAdminDiseaseSymptomMappingsMappingIdDelete,
} from '@workspace/api-client-react';
import type {
  AdminSymptomView,
  AdminDiseaseView,
  AdminSymptomCreate,
  AdminDiseaseCreate,
  AdminDiseaseMedicineView,
  AdminDiseaseMedicineCreate,
} from '@workspace/api-client-react';

const symptomsKey = getAdminGetSymptomsApiAdminSymptomsGetQueryKey({ include_archived: true });
const diseasesKey = getAdminGetDiseasesApiAdminDiseasesGetQueryKey({ include_archived: true });

const panel: CSSProperties = {
  background: 'var(--card, #fff)',
  border: '1px solid var(--border, #e5e7eb)',
  borderRadius: 14,
  padding: 20,
  marginTop: 18,
};

const field: CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '10px 12px',
  border: '1px solid var(--border, #d1d5db)',
  borderRadius: 8,
  background: 'var(--background, #fff)',
  color: 'var(--foreground, #111827)',
  font: 'inherit',
};

const primaryButton: CSSProperties = {
  padding: '10px 15px',
  border: 0,
  borderRadius: 8,
  background: '#176b55',
  color: '#fff',
  fontWeight: 600,
  cursor: 'pointer',
};

const secondaryButton: CSSProperties = {
  padding: '8px 12px',
  border: '1px solid var(--border, #d1d5db)',
  borderRadius: 8,
  background: 'transparent',
  color: 'inherit',
  cursor: 'pointer',
};

const dangerButton: CSSProperties = {
  ...secondaryButton,
  color: '#b42318',
  borderColor: '#e7b4b0',
};

const muted: CSSProperties = {
  color: 'var(--muted-foreground, #6b7280)',
  fontSize: 13,
};

function ErrorMessage({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" style={{ color: '#b42318', fontSize: 13 }}>
      {message}
    </p>
  );
}

function SectionTitle({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div style={{ marginBottom: 16 }}>
      <h3 style={{ margin: '0 0 5px', fontSize: 18 }}>{title}</h3>
      <p style={{ ...muted, margin: 0 }}>{description}</p>
    </div>
  );
}

export default function AdminClinicalManager() {
  const queryClient = useQueryClient();

  const [editingSymptom, setEditingSymptom] =
    useState<AdminSymptomView | null>(null);
  const [editingDisease, setEditingDisease] =
    useState<AdminDiseaseView | null>(null);
  const [selectedDiseaseId, setSelectedDiseaseId] = useState('');
  const [selectedMedicineDiseaseId, setSelectedMedicineDiseaseId] = useState('');
  const [editingMedicineMapping, setEditingMedicineMapping] =
    useState<AdminDiseaseMedicineView | null>(null);

  const symptoms = useAdminGetSymptomsApiAdminSymptomsGet(
    { include_archived: true },
    { query: { queryKey: symptomsKey } },
  );

  const diseases = useAdminGetDiseasesApiAdminDiseasesGet(
    { include_archived: true },
    { query: { queryKey: diseasesKey } },
  );

  const mappings = useAdminGetDiseaseSymptomsApiAdminDiseasesDiseaseIdSymptomsGet(selectedDiseaseId, {
    query: {
      queryKey: getAdminGetDiseaseSymptomsApiAdminDiseasesDiseaseIdSymptomsGetQueryKey(selectedDiseaseId),
      enabled: Boolean(selectedDiseaseId),
    },
  });

  const medicines = useAdminGetMedicinesApiAdminMedicinesGet();

  const diseaseMedicineMappings =
    useAdminGetDiseaseMedicineMappingsApiAdminDiseaseMedicineMappingsGet(
      selectedMedicineDiseaseId
        ? { disease_id: selectedMedicineDiseaseId }
        : undefined,
    );

  const refreshSymptoms = () =>
    queryClient.invalidateQueries({ queryKey: symptomsKey });

  const refreshDiseases = () =>
    queryClient.invalidateQueries({ queryKey: diseasesKey });

  const refreshMappings = async (): Promise<void> => {
  if (!selectedDiseaseId) {
    return;
  }

  await queryClient.invalidateQueries({
    queryKey: getAdminGetDiseaseSymptomsApiAdminDiseasesDiseaseIdSymptomsGetQueryKey(selectedDiseaseId),
  });
};
  const createSymptom = useAdminCreateSymptomApiAdminSymptomsPost({
    mutation: { onSuccess: refreshSymptoms },
  });

  const updateSymptom = useAdminUpdateSymptomApiAdminSymptomsSymptomIdPatch({
    mutation: { onSuccess: refreshSymptoms },
  });

  const archiveSymptom = useAdminArchiveSymptomApiAdminSymptomsSymptomIdArchivePost({
    mutation: { onSuccess: refreshSymptoms },
  });

  const restoreSymptom = useAdminRestoreSymptomApiAdminSymptomsSymptomIdRestorePost({
    mutation: { onSuccess: refreshSymptoms },
  });

  const createDisease = useAdminCreateDiseaseApiAdminDiseasesPost({
    mutation: { onSuccess: refreshDiseases },
  });

  const updateDisease = useAdminUpdateDiseaseApiAdminDiseasesDiseaseIdPatch({
    mutation: { onSuccess: refreshDiseases },
  });

  const archiveDisease = useAdminArchiveDiseaseApiAdminDiseasesDiseaseIdArchivePost({
    mutation: { onSuccess: refreshDiseases },
  });

  const restoreDisease = useAdminRestoreDiseaseApiAdminDiseasesDiseaseIdRestorePost({
    mutation: { onSuccess: refreshDiseases },
  });

  const addMapping = useAdminAddDiseaseSymptomApiAdminDiseasesDiseaseIdSymptomsPost({
    mutation: { onSuccess: refreshMappings },
  });

  const updateMapping = useAdminUpdateDiseaseSymptomApiAdminDiseaseSymptomMappingsMappingIdPatch({
    mutation: { onSuccess: refreshMappings },
  });

  const deleteMapping = useAdminDeleteDiseaseSymptomApiAdminDiseaseSymptomMappingsMappingIdDelete({
    mutation: { onSuccess: refreshMappings },
  });

  const refreshDiseaseMedicineMappings = () =>
    queryClient.invalidateQueries({
      queryKey:
        getAdminGetDiseaseMedicineMappingsApiAdminDiseaseMedicineMappingsGetQueryKey(),
    });

  const createDiseaseMedicineMapping =
    useAdminCreateDiseaseMedicineMappingApiAdminDiseaseMedicineMappingsPost({
      mutation: {
        onSuccess: () => {
          setEditingMedicineMapping(null);
          void refreshDiseaseMedicineMappings();
        },
      },
    });

  const updateDiseaseMedicineMapping =
    useAdminUpdateDiseaseMedicineMappingApiAdminDiseaseMedicineMappingsMappingIdPatch({
      mutation: {
        onSuccess: () => {
          setEditingMedicineMapping(null);
          void refreshDiseaseMedicineMappings();
        },
      },
    });

  const deleteDiseaseMedicineMapping =
    useAdminDeleteDiseaseMedicineMappingApiAdminDiseaseMedicineMappingsMappingIdDelete({
      mutation: { onSuccess: refreshDiseaseMedicineMappings },
    });

  function submitSymptom(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const name = String(form.get('name') ?? '').trim();

    if (!name) return;

    const payload: AdminSymptomCreate = {
      name,
      category: String(form.get('category') ?? '').trim() || undefined,
      synonyms: String(form.get('synonyms') ?? '')
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean),
      emergency_level: Number(form.get('emergency_level') ?? 0),
    };

    if (editingSymptom) {
      updateSymptom.mutate(
        {
          symptomId: editingSymptom.id,
          data: payload,
        },
        {
          onSuccess: () => setEditingSymptom(null),
        },
      );
    } else {
      createSymptom.mutate({ data: payload });
    }
  }

  function submitDisease(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const name = String(form.get('name') ?? '').trim();

    if (!name) return;

    const payload: AdminDiseaseCreate = {
      name,
      category: String(form.get('category') ?? '').trim() || undefined,
      severity_level: Number(form.get('severity_level') ?? 1),
      requires_doctor: form.get('requires_doctor') === 'on',
      typical_duration:
        String(form.get('typical_duration') ?? '').trim() || undefined,
      description:
        String(form.get('description') ?? '').trim() || undefined,
      home_care_advice:
        String(form.get('home_care_advice') ?? '').trim() || undefined,
      when_to_see_doctor:
        String(form.get('when_to_see_doctor') ?? '').trim() || undefined,
    };

    if (editingDisease) {
      updateDisease.mutate(
        {
          diseaseId: editingDisease.id,
          data: payload,
        },
        {
          onSuccess: () => setEditingDisease(null),
        },
      );
    } else {
      createDisease.mutate({ data: payload });
    }
  }

  function submitMapping(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!selectedDiseaseId) return;

    const form = new FormData(event.currentTarget);
    const symptomId = String(form.get('symptom_id') ?? '');

    if (!symptomId) return;

    addMapping.mutate({
      diseaseId: selectedDiseaseId,
      data: {
        symptom_id: symptomId,
        weight: Number(form.get('weight') ?? 1),
        is_typical: form.get('is_typical') === 'on',
      },
    });
  }

  function submitDiseaseMedicineMapping(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = new FormData(event.currentTarget);
    const diseaseId = String(form.get('disease_id') ?? '').trim();
    const medicineId = String(form.get('medicine_id') ?? '').trim();
    const evidenceSource = String(form.get('evidence_source') ?? '').trim();
    const clinicalRationale = String(form.get('clinical_rationale') ?? '').trim();

    if (
      !evidenceSource ||
      evidenceSource.length < 5 ||
      !clinicalRationale ||
      clinicalRationale.length < 10 ||
      (!editingMedicineMapping && (!diseaseId || !medicineId))
    ) {
      return;
    }

    const priority = Number(form.get('priority') ?? 1);
    const evidenceLevel = String(form.get('evidence_level') ?? 'C') as
      AdminDiseaseMedicineCreate['evidence_level'];

    if (editingMedicineMapping) {
      updateDiseaseMedicineMapping.mutate({
        mappingId: editingMedicineMapping.id,
        data: {
          priority,
          evidence_level: evidenceLevel,
          evidence_source: evidenceSource,
          clinical_rationale: clinicalRationale,
        },
      });
      return;
    }

    createDiseaseMedicineMapping.mutate({
      data: {
        disease_id: diseaseId,
        medicine_id: medicineId,
        priority,
        evidence_level: evidenceLevel,
        evidence_source: evidenceSource,
        clinical_rationale: clinicalRationale,
      },
    });
  }

  const activeSymptoms = (symptoms.data ?? []).filter(
    (symptom) => symptom.is_active,
  );

  return (
    <section className="admin-clinical-manager" style={{ marginTop: 28 }}>
      <div style={{ marginBottom: 18 }}>
        <h2 style={{ margin: '0 0 6px', fontSize: 22 }}>
          Clinical data management
        </h2>
        <p style={muted}>
          Manage the symptom and disease reference data used by the
          application. Changes should be reviewed by qualified clinical
          professionals before use in real-world care.
        </p>
      </div>

      {/* SYMPTOMS */}
      <div className="clinical-panel" style={panel}>
        <SectionTitle
          title="Symptoms"
          description="Create, edit, archive, and restore symptom records."
        />

        <form
          key={editingSymptom?.id ?? 'new-symptom'}
          onSubmit={submitSymptom}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
            gap: 12,
            alignItems: 'end',
            marginBottom: 18,
          }}
        >
          <label style={muted}>
            Symptom name *
            <input
              name="name"
              required
              defaultValue={editingSymptom?.name ?? ''}
              placeholder="e.g. Headache"
              style={field}
            />
          </label>

          <label style={muted}>
            Category
            <input
              name="category"
              defaultValue={editingSymptom?.category ?? ''}
              placeholder="e.g. Neurological"
              style={field}
            />
          </label>

          <label style={muted}>
            Synonyms (comma separated)
            <input
              name="synonyms"
              defaultValue={editingSymptom?.synonyms.join(', ') ?? ''}
              placeholder="e.g. head pain"
              style={field}
            />
          </label>

          <label style={muted}>
            Emergency level
            <input
              name="emergency_level"
              type="number"
              min="0"
              max="5"
              step="1"
              defaultValue={editingSymptom?.emergency_level ?? 0}
              style={field}
            />
          </label>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="submit"
              style={primaryButton}
              disabled={createSymptom.isPending || updateSymptom.isPending}
            >
              {editingSymptom ? 'Save symptom' : 'Add symptom'}
            </button>

            {editingSymptom && (
              <button
                type="button"
                style={secondaryButton}
                onClick={() => setEditingSymptom(null)}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <ErrorMessage
          message={
            createSymptom.error?.message ?? updateSymptom.error?.message
          }
        />

        {symptoms.isLoading ? (
          <p style={muted}>Loading symptoms...</p>
        ) : symptoms.isError ? (
          <ErrorMessage message={symptoms.error.message} />
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>
                  <th style={{ padding: 9 }}>Name</th>
                  <th style={{ padding: 9 }}>Category</th>
                  <th style={{ padding: 9 }}>Emergency</th>
                  <th style={{ padding: 9 }}>Status</th>
                  <th style={{ padding: 9 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {(symptoms.data ?? []).map((symptom) => (
                  <tr
                    key={symptom.id}
                    style={{ borderBottom: '1px solid var(--border, #eee)' }}
                  >
                    <td style={{ padding: 9 }}>
                      <strong>{symptom.name}</strong>
                      <div style={muted}>{symptom.code}</div>
                    </td>
                    <td style={{ padding: 9 }}>{symptom.category || 'â€”'}</td>
                    <td style={{ padding: 9 }}>{symptom.emergency_level}</td>
                    <td style={{ padding: 9 }}>
                      {symptom.is_active ? 'Active' : 'Archived'}
                    </td>
                    <td style={{ padding: 9 }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        <button
                          type="button"
                          style={secondaryButton}
                          onClick={() => setEditingSymptom(symptom)}
                        >
                          Edit
                        </button>
                        {symptom.is_active ? (
                          <button
                            type="button"
                            style={dangerButton}
                            disabled={archiveSymptom.isPending}
                            onClick={() =>
                              archiveSymptom.mutate({ symptomId: symptom.id })
                            }
                          >
                            Archive
                          </button>
                        ) : (
                          <button
                            type="button"
                            style={secondaryButton}
                            disabled={restoreSymptom.isPending}
                            onClick={() =>
                              restoreSymptom.mutate({ symptomId: symptom.id })
                            }
                          >
                            Restore
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {(symptoms.data ?? []).length === 0 && (
              <p style={muted}>No symptoms found.</p>
            )}
          </div>
        )}

        <ErrorMessage
          message={
            archiveSymptom.error?.message ?? restoreSymptom.error?.message
          }
        />
      </div>

      {/* DISEASES */}
      <div style={panel}>
        <SectionTitle
          title="Diseases"
          description="Maintain disease information and clinical guidance fields."
        />

        <form
          key={editingDisease?.id ?? 'new-disease'}
          onSubmit={submitDisease}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 12,
            alignItems: 'end',
          }}
        >
          <label style={muted}>
            Disease name *
            <input
              name="name"
              required
              defaultValue={editingDisease?.name ?? ''}
              placeholder="Disease name"
              style={field}
            />
          </label>

          <label style={muted}>
            Category
            <input
              name="category"
              defaultValue={editingDisease?.category ?? ''}
              placeholder="Category"
              style={field}
            />
          </label>

          <label style={muted}>
            Severity level
            <input
              name="severity_level"
              type="number"
              min="1"
              max="5"
              step="1"
              defaultValue={editingDisease?.severity_level ?? 1}
              style={field}
            />
          </label>

          <label style={muted}>
            Typical duration
            <input
              name="typical_duration"
              defaultValue={editingDisease?.typical_duration ?? ''}
              placeholder="e.g. 3â€“5 days"
              style={field}
            />
          </label>

          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              color: 'inherit',
              padding: 10,
            }}
          >
            <input
              name="requires_doctor"
              type="checkbox"
              defaultChecked={editingDisease?.requires_doctor ?? false}
            />
            Requires doctor
          </label>

          <label style={{ ...muted, gridColumn: '1 / -1' }}>
            Description
            <textarea
              name="description"
              rows={2}
              defaultValue={editingDisease?.description ?? ''}
              style={field}
            />
          </label>

          <label style={{ ...muted, gridColumn: '1 / -1' }}>
            Home care advice
            <textarea
              name="home_care_advice"
              rows={2}
              defaultValue={editingDisease?.home_care_advice ?? ''}
              style={field}
            />
          </label>

          <label style={{ ...muted, gridColumn: '1 / -1' }}>
            When to see a doctor
            <textarea
              name="when_to_see_doctor"
              rows={2}
              defaultValue={editingDisease?.when_to_see_doctor ?? ''}
              style={field}
            />
          </label>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="submit"
              style={primaryButton}
              disabled={createDisease.isPending || updateDisease.isPending}
            >
              {editingDisease ? 'Save disease' : 'Add disease'}
            </button>

            {editingDisease && (
              <button
                type="button"
                style={secondaryButton}
                onClick={() => setEditingDisease(null)}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        <ErrorMessage
          message={
            createDisease.error?.message ?? updateDisease.error?.message
          }
        />

        {diseases.isLoading ? (
          <p style={muted}>Loading diseases...</p>
        ) : diseases.isError ? (
          <ErrorMessage message={diseases.error.message} />
        ) : (
          <div style={{ overflowX: 'auto', marginTop: 18 }}>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>
                  <th style={{ padding: 9 }}>Disease</th>
                  <th style={{ padding: 9 }}>Category</th>
                  <th style={{ padding: 9 }}>Severity</th>
                  <th style={{ padding: 9 }}>Doctor</th>
                  <th style={{ padding: 9 }}>Status</th>
                  <th style={{ padding: 9 }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {(diseases.data ?? []).map((disease) => (
                  <tr
                    key={disease.id}
                    style={{ borderBottom: '1px solid var(--border, #eee)' }}
                  >
                    <td style={{ padding: 9 }}>
                      <strong>{disease.name}</strong>
                      <div style={muted}>{disease.code}</div>
                    </td>
                    <td style={{ padding: 9 }}>{disease.category || 'â€”'}</td>
                    <td style={{ padding: 9 }}>{disease.severity_level}</td>
                    <td style={{ padding: 9 }}>
                      {disease.requires_doctor ? 'Yes' : 'No'}
                    </td>
                    <td style={{ padding: 9 }}>
                      {disease.is_active ? 'Active' : 'Archived'}
                    </td>
                    <td style={{ padding: 9 }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                        <button
                          type="button"
                          style={secondaryButton}
                          onClick={() => setEditingDisease(disease)}
                        >
                          Edit
                        </button>
                        {disease.is_active ? (
                          <button
                            type="button"
                            style={dangerButton}
                            disabled={archiveDisease.isPending}
                            onClick={() =>
                              archiveDisease.mutate({ diseaseId: disease.id })
                            }
                          >
                            Archive
                          </button>
                        ) : (
                          <button
                            type="button"
                            style={secondaryButton}
                            disabled={restoreDisease.isPending}
                            onClick={() =>
                              restoreDisease.mutate({ diseaseId: disease.id })
                            }
                          >
                            Restore
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {(diseases.data ?? []).length === 0 && (
              <p style={muted}>No diseases found.</p>
            )}
          </div>
        )}

        <ErrorMessage
          message={
            archiveDisease.error?.message ?? restoreDisease.error?.message
          }
        />
      </div>

      {/* DISEASE-SYMPTOM MAPPINGS */}
      <div className="clinical-panel" style={panel}>
        <SectionTitle
          title="Diseaseâ€“symptom relationships"
          description="Connect symptoms to a disease and manage their weights and typical status."
        />

        <label style={muted}>
          Select a disease
          <select
            value={selectedDiseaseId}
            onChange={(event) => setSelectedDiseaseId(event.target.value)}
            style={field}
          >
            <option value="">Choose a disease...</option>
            {(diseases.data ?? [])
              .filter((disease) => disease.is_active)
              .map((disease) => (
                <option key={disease.id} value={disease.id}>
                  {disease.name}
                </option>
              ))}
          </select>
        </label>

        {selectedDiseaseId && (
          <>
            <form
              onSubmit={submitMapping}
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                gap: 12,
                alignItems: 'end',
                marginTop: 16,
              }}
            >
              <label style={muted}>
                Symptom
                <select name="symptom_id" required style={field}>
                  <option value="">Choose a symptom...</option>
                  {activeSymptoms.map((symptom) => (
                    <option key={symptom.id} value={symptom.id}>
                      {symptom.name}
                    </option>
                  ))}
                </select>
              </label>

              <label style={muted}>
                Weight (0â€“1)
                <input
                  name="weight"
                  type="number"
                  min="0"
                  max="1"
                  step="0.05"
                  defaultValue="1"
                  style={field}
                />
              </label>

              <label
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: 10,
                }}
              >
                <input name="is_typical" type="checkbox" defaultChecked />
                Typical symptom
              </label>

              <button
                type="submit"
                style={primaryButton}
                disabled={addMapping.isPending}
              >
                Add relationship
              </button>
            </form>

            <ErrorMessage message={addMapping.error?.message} />

            <div style={{ overflowX: 'auto', marginTop: 18 }}>
              {mappings.isLoading ? (
                <p style={muted}>Loading relationships...</p>
              ) : mappings.isError ? (
                <ErrorMessage message={mappings.error.message} />
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>
                      <th style={{ padding: 9 }}>Symptom</th>
                      <th style={{ padding: 9 }}>Weight</th>
                      <th style={{ padding: 9 }}>Typical</th>
                      <th style={{ padding: 9 }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(mappings.data ?? []).map((mapping) => (
                      <tr
                        key={mapping.id}
                        style={{ borderBottom: '1px solid var(--border, #eee)' }}
                      >
                        <td style={{ padding: 9 }}>{mapping.symptom_name}</td>
                        <td style={{ padding: 9 }}>
                          <form
                            id={`mapping-${mapping.id}`}
                            onSubmit={(event) => {
                              event.preventDefault();
                              const form = new FormData(event.currentTarget);
                              updateMapping.mutate({
                                mappingId: mapping.id,
                                data: {
                                  symptom_id: mapping.symptom_id,
                                  weight: Number(form.get('weight') ?? mapping.weight),
                                  is_typical: form.get('is_typical') === 'on',
                                },
                              });
                            }}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 8,
                            }}
                          >
                            <input
                              name="weight"
                              type="number"
                              min="0"
                              max="1"
                              step="0.05"
                              defaultValue={mapping.weight}
                              style={{ ...field, maxWidth: 95 }}
                            />
                            <label style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                              <input
                                name="is_typical"
                                type="checkbox"
                                defaultChecked={mapping.is_typical}
                              />
                              <span style={muted}>Typical</span>
                            </label>
                          </form>
                        </td>
                        <td style={{ padding: 9 }}>
                          {mapping.is_typical ? 'Yes' : 'No'}
                        </td>
                        <td style={{ padding: 9 }}>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            <button
                              type="submit"
                              form={`mapping-${mapping.id}`}
                              style={secondaryButton}
                              disabled={updateMapping.isPending}
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              style={dangerButton}
                              disabled={deleteMapping.isPending}
                              onClick={() => {
                                if (
                                  window.confirm(
                                    `Remove the ${mapping.symptom_name} relationship from this disease? The symptom itself will not be deleted.`,
                                  )
                                ) {
                                  deleteMapping.mutate({
                                    mappingId: mapping.id,
                                  });
                                }
                              }}
                            >
                              Remove
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}

              {mappings.data && mappings.data.length === 0 && (
                <p style={muted}>No symptom relationships for this disease yet.</p>
              )}
            </div>

            <ErrorMessage
              message={
                updateMapping.error?.message ?? deleteMapping.error?.message
              }
            />
          </>
        )}
      </div>

      {/* DISEASE?MEDICINE RELATIONSHIPS */}
      <div className="clinical-panel" style={panel}>
        <SectionTitle
          title="Disease?medicine relationships"
          description="Connect existing diseases with medicines from the catalogue. Every new or edited relationship remains pending until qualified clinical review."
        />

        <div
          style={{
            padding: 13,
            marginBottom: 18,
            border: '1px solid #e7c98b',
            borderRadius: 9,
            background: 'var(--background, #fffaf0)',
            color: 'var(--foreground, #713f12)',
            fontSize: 13,
          }}
          role="note"
        >
          <strong>Clinical review required.</strong>{' '}
          Pending and rejected relationships are not used for medicine
          recommendations. Adding strong evidence does not automatically
          approve a relationship.
        </div>

        <form
          key={editingMedicineMapping?.id ?? 'new-disease-medicine'}
          onSubmit={submitDiseaseMedicineMapping}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 13,
            alignItems: 'end',
            marginBottom: 18,
          }}
        >
          <label style={muted}>
            Disease *
            <select
              name="disease_id"
              required={!editingMedicineMapping}
              disabled={Boolean(editingMedicineMapping)}
              value={
                editingMedicineMapping?.disease_id ??
                selectedMedicineDiseaseId
              }
              onChange={(event) =>
                setSelectedMedicineDiseaseId(event.target.value)
              }
              style={field}
            >
              <option value="">Select an active disease</option>
              {(diseases.data ?? [])
                .filter((disease) => disease.is_active)
                .map((disease) => (
                  <option key={disease.id} value={disease.id}>
                    {disease.name}
                  </option>
                ))}
            </select>
          </label>

          <label style={muted}>
            Medicine *
            <select
              name="medicine_id"
              required={!editingMedicineMapping}
              disabled={Boolean(editingMedicineMapping)}
              defaultValue={editingMedicineMapping?.medicine_id ?? ''}
              style={field}
            >
              <option value="">Select a medicine</option>
              {(medicines.data ?? []).map((medicine) => (
                <option key={medicine.id} value={medicine.id}>
                  {medicine.generic_name} ? {medicine.form || medicine.medicine_type}
                </option>
              ))}
            </select>
          </label>

          <label style={muted}>
            Priority *
            <input
              name="priority"
              type="number"
              min="1"
              max="100"
              required
              defaultValue={editingMedicineMapping?.priority ?? 1}
              style={field}
            />
            <span style={muted}>Lower numbers indicate higher priority.</span>
          </label>

          <label style={muted}>
            Evidence level *
            <select
              name="evidence_level"
              defaultValue={editingMedicineMapping?.evidence_level ?? 'C'}
              required
              style={field}
            >
              <option value="A">A ? High-quality evidence</option>
              <option value="B">B ? Moderate-quality evidence</option>
              <option value="C">C ? Limited evidence</option>
              <option value="D">D ? Expert opinion / preliminary</option>
            </select>
          </label>

          <label style={{ ...muted, gridColumn: '1 / -1' }}>
            Evidence source *
            <textarea
              name="evidence_source"
              required
              minLength={5}
              maxLength={2000}
              rows={2}
              defaultValue={editingMedicineMapping?.evidence_source ?? ''}
              placeholder="Guideline, clinical reference, publication, edition and relevant section..."
              style={{ ...field, resize: 'vertical' }}
            />
          </label>

          <label style={{ ...muted, gridColumn: '1 / -1' }}>
            Clinical rationale *
            <textarea
              name="clinical_rationale"
              required
              minLength={10}
              maxLength={5000}
              rows={3}
              defaultValue={editingMedicineMapping?.clinical_rationale ?? ''}
              placeholder="Explain the clinical basis, intended context, limitations and relevant precautions..."
              style={{ ...field, resize: 'vertical' }}
            />
          </label>

          <div
            style={{
              gridColumn: '1 / -1',
              display: 'flex',
              flexWrap: 'wrap',
              gap: 8,
              alignItems: 'center',
            }}
          >
            <button
              type="submit"
              style={primaryButton}
              disabled={
                createDiseaseMedicineMapping.isPending ||
                updateDiseaseMedicineMapping.isPending ||
                !medicines.data?.length
              }
            >
              {editingMedicineMapping
                ? 'Save changes ? return to pending'
                : 'Add relationship ? submit for review'}
            </button>

            {editingMedicineMapping && (
              <button
                type="button"
                style={secondaryButton}
                onClick={() => setEditingMedicineMapping(null)}
              >
                Cancel editing
              </button>
            )}
          </div>
        </form>

        <ErrorMessage
          message={
            createDiseaseMedicineMapping.error?.message ??
            updateDiseaseMedicineMapping.error?.message ??
            deleteDiseaseMedicineMapping.error?.message
          }
        />

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            margin: '22px 0 12px',
          }}
        >
          <div>
            <h4 style={{ margin: 0, fontSize: 16 }}>
              Registered relationships
            </h4>
            <p style={{ ...muted, margin: '4px 0 0' }}>
              Review the disease?medicine links and their evidence records.
            </p>
          </div>

          <label style={{ ...muted, minWidth: 220 }}>
            Filter by disease
            <select
              value={selectedMedicineDiseaseId}
              onChange={(event) => {
                setSelectedMedicineDiseaseId(event.target.value);
                setEditingMedicineMapping(null);
              }}
              style={field}
            >
              <option value="">All diseases</option>
              {(diseases.data ?? [])
                .filter((disease) => disease.is_active)
                .map((disease) => (
                  <option key={disease.id} value={disease.id}>
                    {disease.name}
                  </option>
                ))}
            </select>
          </label>
        </div>

        {diseaseMedicineMappings.isLoading ? (
          <p style={muted}>Loading disease?medicine relationships...</p>
        ) : diseaseMedicineMappings.isError ? (
          <ErrorMessage message={diseaseMedicineMappings.error.message} />
        ) : (diseaseMedicineMappings.data ?? []).length === 0 ? (
          <p style={muted}>
            No disease?medicine relationships have been registered yet.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table
              style={{
                width: '100%',
                minWidth: 850,
                borderCollapse: 'collapse',
                fontSize: 13,
              }}
            >
              <thead>
                <tr
                  style={{
                    textAlign: 'left',
                    borderBottom: '1px solid var(--border, #ddd)',
                  }}
                >
                  {[
                    'Disease / medicine',
                    'Priority',
                    'Evidence',
                    'Review status',
                    'Clinical rationale',
                    'Actions',
                  ].map((heading) => (
                    <th key={heading} style={{ padding: 10 }}>
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {(diseaseMedicineMappings.data ?? []).map((mapping) => (
                  <tr
                    key={mapping.id}
                    style={{
                      borderBottom: '1px solid var(--border, #eee)',
                      verticalAlign: 'top',
                    }}
                  >
                    <td style={{ padding: 10, minWidth: 170 }}>
                      <strong>{mapping.disease_name}</strong>
                      <div style={{ marginTop: 5 }}>
                        {mapping.medicine_name}
                      </div>
                      <div style={{ ...muted, marginTop: 5 }}>
                        {mapping.evidence_source}
                      </div>
                    </td>
                    <td style={{ padding: 10 }}>
                      {mapping.priority}
                    </td>
                    <td style={{ padding: 10 }}>
                      {mapping.evidence_level}
                    </td>
                    <td style={{ padding: 10 }}>
                      <span
                        style={{
                          display: 'inline-block',
                          padding: '4px 9px',
                          borderRadius: 20,
                          background:
                            mapping.review_status === 'approved'
                              ? '#e6f4ec'
                              : mapping.review_status === 'rejected'
                                ? '#fcebea'
                                : '#fff3d6',
                          color:
                            mapping.review_status === 'approved'
                              ? '#176b45'
                              : mapping.review_status === 'rejected'
                                ? '#a12b24'
                                : '#80530b',
                          fontWeight: 600,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {mapping.review_status === 'pending'
                          ? 'Pending review'
                          : mapping.review_status === 'approved'
                            ? 'Approved'
                            : 'Rejected'}
                      </span>
                      {mapping.reviewed_at && (
                        <div style={{ ...muted, marginTop: 5 }}>
                          {new Date(mapping.reviewed_at).toLocaleDateString()}
                        </div>
                      )}
                    </td>
                    <td
                      style={{
                        padding: 10,
                        minWidth: 220,
                        whiteSpace: 'pre-wrap',
                      }}
                    >
                      {mapping.clinical_rationale}
                    </td>
                    <td style={{ padding: 10 }}>
                      <div
                        style={{
                          display: 'flex',
                          flexWrap: 'wrap',
                          gap: 6,
                        }}
                      >
                        <button
                          type="button"
                          style={secondaryButton}
                          onClick={() => {
                            setSelectedMedicineDiseaseId(mapping.disease_id);
                            setEditingMedicineMapping(mapping);
                          }}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          style={dangerButton}
                          disabled={deleteDiseaseMedicineMapping.isPending}
                          onClick={() => {
                            if (
                              window.confirm(
                                `Remove the ${mapping.medicine_name} relationship from ${mapping.disease_name}? The disease and medicine catalogue records will not be deleted.`,
                              )
                            ) {
                              deleteDiseaseMedicineMapping.mutate({
                                mappingId: mapping.id,
                              });
                              if (editingMedicineMapping?.id === mapping.id) {
                                setEditingMedicineMapping(null);
                              }
                            }
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p style={{ ...muted, marginTop: 16 }}>
        Clinical records are reference data, not validated medical advice.
        Changes do not automatically retrain the prediction model. Have
        qualified clinical professionals review clinical content before
        production use.
      </p>
    </section>
  );
}


