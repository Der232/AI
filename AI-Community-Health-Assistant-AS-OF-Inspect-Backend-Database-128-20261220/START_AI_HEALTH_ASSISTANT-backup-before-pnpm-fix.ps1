$ErrorActionPreference = "Stop"

$root = "C:\Users\hp\Downloads\AI-Community-Health-Assistant\AI-Community-Health-Assistant"
Set-Location $root

$logDir = Join-Path $root "logs"
New-Item -ItemType Directory -Path $logDir -Force | Out-Null

$envLine = Get-Content ".\.env" |
    Where-Object { $_ -match '^\s*DATABASE_URL=' } |
    Select-Object -First 1

if (-not $envLine) {
    throw "DATABASE_URL is missing from .env"
}

$dbUrl = ($envLine -split '=', 2)[1].Trim().Trim('"').Trim("'")

# Backend
$backendReady = $false
try {
    Invoke-RestMethod "http://127.0.0.1:8000/api/openapi.json" -TimeoutSec 3 | Out-Null
    $backendReady = $true
} catch {}

if (-not $backendReady) {
    $backendScript = @"
Set-Location '$root'
`$env:DATABASE_URL = '$dbUrl'
& '$root\.venv\Scripts\python.exe' -m uvicorn backend.main:app --app-dir artifacts/api-server --host 127.0.0.1 --port 8000
"@
    $backendScript | Set-Content "$logDir\start-backend.ps1" -Encoding UTF8

    Start-Process powershell.exe -WindowStyle Hidden -ArgumentList @(
        "-NoProfile",
        "-ExecutionPolicy", "Bypass",
        "-File", "`"$logDir\start-backend.ps1`""
    ) -RedirectStandardOutput "$logDir\backend-output.log" -RedirectStandardError "$logDir\backend-error.log"
}

$backendReady = $false
for ($i = 0; $i -lt 30; $i++) {
    Start-Sleep -Seconds 1
    try {
        Invoke-RestMethod "http://127.0.0.1:8000/api/openapi.json" -TimeoutSec 2 | Out-Null
        $backendReady = $true
        break
    } catch {}
}

if (-not $backendReady) {
    throw "Backend did not start. Check logs\backend-error.log"
}

# Frontend
$frontendReady = $false
try {
    Invoke-WebRequest "http://127.0.0.1:5000/" -UseBasicParsing -TimeoutSec 3 | Out-Null
    $frontendReady = $true
} catch {}

if (-not $frontendReady) {
    $frontendScript = @"
Set-Location '$root'
`$env:PORT = '5000'
`$env:BASE_PATH = '/'
`$env:DATABASE_URL = '$dbUrl'
& '$env:APPDATA\npm\node_modules\pnpm\bin\pnpm.cjs' --filter @workspace/community-health-assistant run dev
"@
    $frontendScript | Set-Content "$logDir\start-frontend.ps1" -Encoding UTF8

    Start-Process powershell.exe -WindowStyle Hidden -ArgumentList @(
        "-NoProfile",
        "-ExecutionPolicy", "Bypass",
        "-File", "`"$logDir\start-frontend.ps1`""
    ) -RedirectStandardOutput "$logDir\frontend-output.log" -RedirectStandardError "$logDir\frontend-error.log"
}

$frontendReady = $false
for ($i = 0; $i -lt 40; $i++) {
    Start-Sleep -Seconds 1
    try {
        Invoke-WebRequest "http://127.0.0.1:5000/" -UseBasicParsing -TimeoutSec 2 | Out-Null
        $frontendReady = $true
        break
    } catch {}
}

if (-not $frontendReady) {
    throw "Frontend did not start. Check logs\frontend-error.log"
}

Start-Process "http://localhost:5000/"
