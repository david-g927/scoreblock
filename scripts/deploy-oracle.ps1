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
tar -xzf /tmp/scoreblock-deploy.tar.gz -C $RemoteDir
rm -f /tmp/scoreblock-deploy.tar.gz
mkdir -p "$RemoteDir/data/sessions" "$RemoteDir/data/shares"
sudo chown -R 1000:1000 "$RemoteDir/data"
sudo docker build -t scoreblock:latest "$RemoteDir"
COOLIFY_UUID="$CoolifyServiceUuid"
if [ -n "`$COOLIFY_UUID" ] && [ -d "/data/coolify/services/`$COOLIFY_UUID" ]; then
  sudo docker compose --project-directory "/data/coolify/services/`$COOLIFY_UUID" up -d --pull never --force-recreate
else
  FOUND_DIR=`$(sudo find /data/coolify/services -maxdepth 2 -name "docker-compose.yml" -exec grep -l "scoreblock:latest" {} + 2>/dev/null | head -n 1 | xargs -r dirname || true)
  if [ -n "`$FOUND_DIR" ]; then
    echo "Gefundener Coolify-Service: `$FOUND_DIR"
    sudo docker compose --project-directory "`$FOUND_DIR" up -d --pull never --force-recreate
  else
    sudo docker compose up -d
  fi
fi
"@

($remoteScript -replace "`r`n", "`n") | & ssh -o StrictHostKeyChecking=accept-new -i "$KeyPath" "$User@$ServerIP" "bash -s"
if ($LASTEXITCODE -ne 0) { throw "Docker-Build/Deploy auf dem Server fehlgeschlagen" }

Write-Host "[4/4] Pruefe Container-Status & HTTPS-Endpunkt..." -ForegroundColor Cyan
& ssh -o StrictHostKeyChecking=accept-new -i "$KeyPath" "$User@$ServerIP" "sudo docker ps --filter name=scoreblock --format 'table {{.Names}}\t{{.Status}}\t{{.Image}}'"
Write-Host "Deployment abgeschlossen: https://scoreblock.132.226.202.117.sslip.io" -ForegroundColor Green
