# AI Community Health Assistant

A mobile-first web prototype for adults to describe symptoms, review cautious probability-based possibilities, and see next-step guidance. It includes patient, pharmacist, and admin workflows. It is an ASTU software-engineering project prototype, not a clinical service.

## Important safety notice

**This tool provides general information only and is not a substitute for professional medical advice, diagnosis or treatment.**

The seed diseases, symptom mappings, model training examples, medicine descriptions, and dosage text are demonstration content. The model is trained from synthetic examples and has not been clinically validated. Its displayed test metrics are not real-world accuracy estimates. A qualified pharmacist or clinician must review all medical content before any real-world use. Never use this app to delay emergency care. The emergency number defaults to `907` and must be verified for the location where the app is used.

This prototype is limited to adults aged 18 and over. It does not dispatch emergency services, prescribe medicines, or authenticate prescribers. Prescription-only medicines are excluded from patient recommendations. Pharmacist prescription checks are checklist-based decision support only.

## Stack

- Frontend: React 18, TypeScript, Vite, Wouter, TanStack Query
- API: Python 3.11, FastAPI, Pydantic, SQLAlchemy
- Database: PostgreSQL in Compose; SQLite is the local fallback when `DATABASE_URL` is unset
- Model: scikit-learn RandomForestClassifier with synthetic training data and a deterministic weighted-symptom fallback
- API contract and generated React Query client: `lib/api-spec/openapi.yaml`

The UI stores the JWT in browser local storage for this prototype, so it is accessible to JavaScript running on the same origin. Use HTTPS, a strict content-security policy, and a secure HttpOnly cookie design before production use.

## Run in Replit

The project preview runs the React web app at `/` and the FastAPI service under `/api`. On startup, the API creates the database tables, loads seed knowledge, and trains a starter model if one is not already available. Without an LLM provider configured, symptom normalization uses canonical names, synonyms, and fuzzy matching; plain-language explanations use a fixed template. No symptom text is sent to a third-party AI service by default.

To create the first admin and optional demo accounts, set `ADMIN_PASSWORD`; optionally set `DEMO_PASSWORD` for the patient and pharmacist demo accounts, then run the seed command below. Admin accounts cannot be created through public registration.

## Local setup

Requirements: Node.js 24, pnpm, Python 3.11 with `uv`, and Docker Compose (or a PostgreSQL database).

1. Copy `.env.example` to `.env` and replace every placeholder with unique values.
2. Install workspace dependencies:

   ```sh
   pnpm install
   uv sync
   ```

3. Start the complete local stack with PostgreSQL:

   ```sh
   docker compose up --build
   ```

   The app is available at `http://localhost:3000`.

To run the services separately, export the variables from `.env`, then run:

```sh
pnpm --filter @workspace/community-health-assistant run dev
pnpm --filter @workspace/api-server run dev
```

If `DATABASE_URL` is not set, the API uses a local SQLite database at `artifacts/api-server/health_assistant.db`.

## Seed accounts and data

The seed script creates the canonical symptoms, supported diseases, sample OTC/home-care products, conservative interaction rows, app settings, and a synthetic training dataset/model. It also creates the initial admin account. Set `ADMIN_PASSWORD` first:

```sh
uv run --project . python artifacts/api-server/backend/seed.py
```

To also seed demo users, set `DEMO_PASSWORD`. The usernames are `demo-patient`, `demo-pharmacist`, and `pending-pharmacist`; the admin username is `admin`. No demo passwords are committed in this repository.

The seed script writes the generated dataset to `artifacts/api-server/backend/data/symptom_disease.csv` and the model to the ignored runtime directory `artifacts/api-server/backend/model_store/`.

## Main user journeys

- Adults can use the symptom checker without registering. Signed-in patients can review their own history and rate a result.
- Emergency symptoms are checked before disease scoring. The user sees an urgent-care banner before any normal result; continuing does not remove that warning.
- Low-confidence results do not include medicines. Recommendations are limited to OTC/home-care entries, filtered for declared allergies and pregnancy, and checked against the local interaction table.
- Pharmacist applications remain pending until approved by an admin. Approved pharmacists can manage stock, record stock movements, check interactions, review prescription checklists, and acknowledge area-only anonymous alerts.
- Admins can add knowledge, review pharmacist applications, view aggregate consultation analytics, and retrain the model. Newly added medicines default to prescription-only until reviewed.

## Development checks

```sh
pnpm --filter @workspace/api-spec run codegen
pnpm run typecheck
uv run --project . pytest artifacts/api-server/backend/tests
```

The Python API reads environment variables rather than `.env` automatically. For direct local commands, export them in the shell first (for example, `set -a; . ./.env; set +a`).

## Deployment notes

- The frontend can be built for Vercel with `pnpm --filter @workspace/community-health-assistant run build`; set `VITE_API_URL` to the public API origin when the API is hosted separately.
- Deploy the API as a Python container using `artifacts/api-server/Dockerfile`; PostgreSQL is required for durable production data.
- `docker-compose.yml` is for local development and evaluation. Use managed secrets for `SESSION_SECRET`, `ADMIN_PASSWORD`, and database credentials in any hosted environment.
- The model, UI, and seed medical content are not suitable for clinical decision-making without independent validation and professional review.

## Future work

LLM-assisted extraction/explanations, richer disease/symptom/medicine editing, multilingual UI, accessibility evaluation with target users, external interaction-data validation, model evaluation on a licensed real-world dataset, and clinical governance.
