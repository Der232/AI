Set-Location 'C:\Users\hp\Downloads\AI-Community-Health-Assistant\AI-Community-Health-Assistant'
$env:DATABASE_URL = 'postgresql+psycopg://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/ai_health_assistant'
& 'C:\Users\hp\Downloads\AI-Community-Health-Assistant\AI-Community-Health-Assistant\.venv\Scripts\python.exe' -m uvicorn backend.main:app --app-dir artifacts/api-server --host 127.0.0.1 --port 8000
