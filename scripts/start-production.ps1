# Build frontend and start single-server production mode
$ProjectRoot = Split-Path $PSScriptRoot -Parent
Set-Location $ProjectRoot

Write-Host "Syncing backend..."
uv sync

Write-Host "Building frontend..."
Set-Location frontend
npm install
npm run build
Set-Location $ProjectRoot

if (-not (Test-Path ".\.env")) {
    Copy-Item ".env.example" ".env"
}

Write-Host "Starting Knovara on http://127.0.0.1:8000 (API + UI)"
$env:PYTHONPATH = "."
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000