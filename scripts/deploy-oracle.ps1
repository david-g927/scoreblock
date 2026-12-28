param(
    [string]$ServerIP = "132.226.202.117",
    [string]$User = "ubuntu",
    [string]$RemoteDir = "/data/scoreblock",
    [string]$CoolifyServiceUuid = "ptz77dkqumtck0s8a28wx8bo"
)

$ErrorActionPreference = "Stop"
$ProjectRoot = Split-Path -Parent $PSScriptRoot
$KeyPath = "C:\dev\code projects\oracle-server\.keys\oracle_server.key"

if (-not (Test-Path $KeyPath)) {
    throw "SSH-Schlüssel nicht gefunden unter: $KeyPath"
}

$TempTar = Join-Path $env:TEMP "scoreblock-deploy.tar.gz"
if (Test-Path $TempTar) { Remove-Item $TempTar -Force }

Write-Host "[1/4] Packe ScoreBlock-Quellcode..." -ForegroundColor Cyan
Push-Location $ProjectRoot
try {
    $TarExe = Join-Path $env:SystemRoot "System32\tar.exe"
    & $TarExe -czf $TempTar `
        index.html `
        package.json `
        package-lock.json `
        tsconfig.json `
        tsconfig.app.json `
        tsconfig.node.json `
        vite.config.ts `
        Dockerfile `
        .dockerignore `
        docker-compose.yml `
        public `
        src `
        server
    if ($LASTEXITCODE -ne 0) { throw "tar fehlgeschlagen" }
} finally {
    Pop-Location
}

Write-Host "[2/4] Lade Archiv auf Oracle-Server ($User@$ServerIP)..." -ForegroundColor Cyan
& ssh -o StrictHostKeyChecking=accept-new -i "$KeyPath" "$User@$ServerIP" "sudo mkdir -p $RemoteDir/data/sessions $RemoteDir/data/shares && sudo chown -R ubuntu:ubuntu $RemoteDir && sudo chown -R 1000:1000 $RemoteDir/data"
if ($LASTEXITCODE -ne 0) { throw "Remote-Verzeichnis konnte nicht vorbereitet werden" }

& scp -o StrictHostKeyChecking=accept-new -i "$KeyPath" "$TempTar" "${User}@${ServerIP}:/tmp/scoreblock-deploy.tar.gz"
if ($LASTEXITCODE -ne 0) { throw "SCP-Upload fehlgeschlagen" }

Remove-Item $TempTar -Force

Write-Host "[3/4] Entpacke und baue ARM64 Docker-Image..." -ForegroundColor Cyan
$remoteScript = @"
set -e
cd $RemoteDir
rm -rf "$RemoteDir/src" "$RemoteDir/server" "$RemoteDir/public"
tar -xzf /tmp/scoreblock-deploy.tar.gz -C $RemoteDir
rm -f /tmp/scoreblock-deploy.tar.gz
mkdir -p "$RemoteDir/data"
sudo chown -R 1000:1000 "$RemoteDir/data"
sudo docker build -t scoreblock:latest "$RemoteDir" < /dev/null
if sudo test -d "/data/coolify/services/$CoolifyServiceUuid"; then
  sudo docker compose --project-directory "/data/coolify/services/$CoolifyServiceUuid" up -d --pull never --force-recreate < /dev/null
else
  sudo docker compose up -d < /dev/null
fi
"@

($remoteScript -replace "`r", "") | & ssh -o StrictHostKeyChecking=accept-new -i "$KeyPath" "$User@$ServerIP" "tr -d '\r' | bash -s"
if ($LASTEXITCODE -ne 0) { throw "Docker-Build/Deploy auf dem Server fehlgeschlagen" }

Write-Host "[4/4] Pruefe Container-Status & HTTPS-Endpunkt..." -ForegroundColor Cyan
& ssh -o StrictHostKeyChecking=accept-new -i "$KeyPath" "$User@$ServerIP" "sudo docker ps --filter name=scoreblock --format 'table {{.Names}}\t{{.Status}}\t{{.Image}}'"
Write-Host "Deployment abgeschlossen: https://scoreblock.132.226.202.117.sslip.io" -ForegroundColor Green
