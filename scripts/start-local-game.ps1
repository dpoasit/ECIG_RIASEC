param([switch]$NoBrowser)

$ErrorActionPreference = 'Stop'
$project = Split-Path -Parent $PSScriptRoot
$url = 'http://127.0.0.1:5173/'
$expectedMarker = '/src/journey/main.ts'

function Get-LocalPage {
    try {
        return Invoke-WebRequest -Uri $url -UseBasicParsing -TimeoutSec 2
    } catch {
        return $null
    }
}

function Open-Game {
    if (-not $NoBrowser) { Start-Process $url }
    Write-Host "Game ready: $url"
}

$page = Get-LocalPage
if ($page) {
    if ($page.Content -notlike "*$expectedMarker*") {
        Write-Error 'Port 5173 is being used by another site. Close that server and try again.'
        exit 1
    }
    Open-Game
    exit 0
}

if (-not (Get-Command node -ErrorAction SilentlyContinue) -or -not (Get-Command npm.cmd -ErrorAction SilentlyContinue)) {
    Write-Error 'Node.js and npm are required. Install Node.js 22.12 or later, then try again.'
    exit 1
}
if (-not (Test-Path (Join-Path $project 'node_modules\.bin\vite.cmd'))) {
    Write-Error 'Game dependencies are missing. Run npm ci in the project folder, then try again.'
    exit 1
}

Write-Host 'Starting local game server in a separate window...'
Start-Process -FilePath 'cmd.exe' -ArgumentList '/k', 'npm run dev -- --port 5173 --strictPort' -WorkingDirectory $project | Out-Null
for ($attempt = 0; $attempt -lt 40; $attempt++) {
    Start-Sleep -Milliseconds 500
    $page = Get-LocalPage
    if ($page) {
        if ($page.Content -like "*$expectedMarker*") {
            Open-Game
            exit 0
        }
        Write-Error 'Port 5173 is being used by another site. Close that server and try again.'
        exit 1
    }
}
Write-Error 'The game server did not start. Check the server window for the error.'
exit 1
