$ErrorActionPreference = "Stop"

$scriptDir = $PSScriptRoot
if (-not $scriptDir) {
    $scriptDir = (Get-Location).Path
}

Write-Host "Starting ML API..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$scriptDir\model_training'; python inference_api.py"

Write-Host "Starting Backend..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$scriptDir\Project Prototype\backend'; npm start"

Write-Host "Starting Frontend..."
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$scriptDir\Project Prototype\frontend'; npm run dev"

Write-Host "All services started in separate windows!"
