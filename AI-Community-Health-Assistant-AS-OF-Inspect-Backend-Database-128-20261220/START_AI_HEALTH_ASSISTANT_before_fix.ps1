$ErrorActionPreference = "Stop"

$root = "C:\Users\hp\Downloads\AI-Community-Health-Assistant\AI-Community-Health-Assistant"
Set-Location $root

# Load database configuration
$envLine = Get-Content ".\.env" |
    Where-Object { $_ -match '^\s*DATABASE_URL=' } |
    Select-Object -First 1

if (-not $envLine) {
    throw "DATABASE_URL is missing from .env"
}

$env:DATABASE_URL = ($envLine -split '=', 2)[1].Trim().Trim('"').Trim("'")

# Start backend if necessary
try {
    Invoke-RestMethod "http://127.0.0.1:8000/api/openapi.json" -TimeoutSec 2 | Out-Null
} catch {
    Start-Process -WindowStyle Hidden `
        -FilePath "$root\.venv\Scripts\python.exe" `
        -ArgumentList "-m uvicorn backend.main:app --app-dir artifacts/api-server --host 127.0.0.1 --port 8000" `
        -WorkingDirectory $root
}

# Wait for backend
$ready = $false
for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep -Seconds 1
    try {
        Invoke-RestMethod "http://127.0.0.1:8000/api/openapi.json" -TimeoutSec 2 | Out-Null
        $ready = $true
        break
    } catch {}
}

if (-not $ready) {
    throw "Backend did not become ready. Check backend startup."
}

# Start frontend if necessary
$frontend = Get-NetTCPConnection -LocalPort 5000 -State Listen -ErrorAction SilentlyContinue

if (-not $frontend) {
    Start-Process -WindowStyle Hidden `
        -FilePath "cmd.exe" `
        -ArgumentList "/c pnpm --filter @workspace/community-health-assistant run dev" `
        -WorkingDirectory $root `
        -Environment @{
            PORT = "5000"
            BASE_PATH = "/"
            DATABASE_URL = $env:DATABASE_URL
        }
}

# Wait for frontend
$frontReady = $false
for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Seconds 1
    try {
        Invoke-WebRequest "http://127.0.0.1:5000/" -TimeoutSec 2 | Out-Null
        $frontReady = $true
        break
    } catch {}
}

if (-not $frontReady) {
    throw "Frontend did not become ready."
}

Start-Process "http://localhost:5000/"
Write-Host "AI Health Community Assistant started."
