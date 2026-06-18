# Start Knovara backend + frontend dev servers
$ProjectRoot = Split-Path $PSScriptRoot -Parent
Set-Location $ProjectRoot

if (-not (Test-Path ".\.venv\Scripts\python.exe")) {
    Write-Host "Installing backend dependencies..."
    uv sync --extra dev
}

if (-not (Test-Path ".\frontend\node_modules")) {
    Write-Host "Installing frontend dependencies..."
    Set-Location frontend
    npm install
    Set-Location $ProjectRoot
}

if (-not (Test-Path ".\.env")) {
    Copy-Item ".env.example" ".env"
    Write-Host "Created .env from .env.example"
}

Write-Host "Starting backend on http://127.0.0.1:8000"
Start-Process powershell -ArgumentList @(
    "-NoExit", "-Command",
    "Set-Location '$ProjectRoot'; `$env:PYTHONPATH='.'; .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000"
)

Start-Sleep -Seconds 2

Write-Host "Starting frontend on http://127.0.0.1:5173"
Start-Process powershell -ArgumentList @(
    "-NoExit", "-Command",
    "Set-Location '$ProjectRoot\frontend'; npm run dev"
)

Write-Host ""
Write-Host "Knovara is starting:"
Write-Host "  Frontend: http://127.0.0.1:5173"
Write-Host "  API Docs: http://127.0.0.1:8000/docs"
Write-Host "  Health:   http://127.0.0.1:8000/health"