Set-Location 'C:\Users\hp\Downloads\AI-Community-Health-Assistant\AI-Community-Health-Assistant'
$env:PORT = '5000'
$env:BASE_PATH = '/'
$env:DATABASE_URL = 'postgresql+psycopg://postgres:YOUR_POSTGRES_PASSWORD@localhost:5432/ai_health_assistant'
& 'C:\Users\hp\AppData\Roaming\npm\node_modules\pnpm\pnpm.exe' --filter @workspace/community-health-assistant run dev
