<#
.SYNOPSIS
  Arranca «Hasta que la mesa los separe»: API Java (puerto 8080) y Angular (puerto 4200).

.DESCRIPTION
  1. Comprueba Java 21 o superior y Node.
  2. Compila el backend si no existe backend\api\target\api-1.0.0.jar (o si se pasa -Compilar).
  3. Comprueba que los puertos estén libres.
  4. Arranca la API oculta en 127.0.0.1 y espera a que /api/health responda.
  5. Arranca Angular en esta ventana (desarrollo, o dist con -Produccion). Al cerrarlo, detiene la API.

  Ver docs/RUNBOOK.md para el detalle y la resolución de problemas.

.PARAMETER Compilar
  Fuerza la compilación del backend (mvn install) aunque el .jar ya exista.

.PARAMETER SoloApi
  Solo arranca la API (no inicia Angular). La API queda en segundo plano.

.PARAMETER Produccion
  Sirve dist/hasta-que-la-mesa/browser (requiere npm run build) en lugar de ng serve.

.PARAMETER PuertoWeb
  Puerto de Angular (4200). Distinto de 4200 solo con -Produccion.

.PARAMETER PuertoApi
  Puerto de la API (8080). Distinto de 8080 solo con -Produccion.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\iniciar.ps1
#>
param(
  [switch]$Compilar,
  [switch]$SoloApi,
  [switch]$Produccion,
  [ValidateRange(1,65535)][int]$PuertoWeb = 4200,
  [ValidateRange(1,65535)][int]$PuertoApi = 8080
)

$ErrorActionPreference = 'Stop'
$raiz = Split-Path -Parent $PSScriptRoot
Set-Location $raiz
if (-not $Produccion -and ($PuertoWeb -ne 4200 -or $PuertoApi -ne 8080)) {
  throw 'Para usar puertos alternativos, inicia con -Produccion.'
}
if ($Produccion -and -not $SoloApi -and -not (Test-Path 'dist/hasta-que-la-mesa/browser/index.html')) {
  throw 'Falta la compilación de Angular. Ejecuta npm.cmd run build.'
}

function Buscar-Java {
  if ($env:JAVA_HOME -and (Test-Path (Join-Path $env:JAVA_HOME 'bin\java.exe'))) { return (Join-Path $env:JAVA_HOME 'bin\java.exe') }
  $cmd = Get-Command java -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $candidato = Get-ChildItem 'C:\Program Files\Java' -Directory -ErrorAction SilentlyContinue |
    Where-Object { Test-Path (Join-Path $_.FullName 'bin\java.exe') } |
    Sort-Object Name -Descending | Select-Object -First 1
  if ($candidato) { return (Join-Path $candidato.FullName 'bin\java.exe') }
  return $null
}

$java = Buscar-Java
if (-not $java) {
  Write-Host 'No se encontró Java. Instala un JDK 21 o superior y vuelve a intentarlo.' -ForegroundColor Red
  exit 1
}
Write-Host "Java: $java"

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host 'No se encontró Node.js. Instala Node 20 o superior.' -ForegroundColor Red
  exit 1
}

$jar = Join-Path $raiz 'backend\api\target\api-1.0.0.jar'
if ($Compilar -or -not (Test-Path $jar)) {
  Write-Host 'Compilando el backend (motor + API) con Maven...'
  $mvn = Get-Command mvn -ErrorAction SilentlyContinue
  if (-not $mvn) {
    $wrapper = Get-ChildItem (Join-Path $env:USERPROFILE '.m2\wrapper\dists') -Recurse -Filter mvn.cmd -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($wrapper) { $mvn = $wrapper.FullName } else {
      Write-Host 'No se encontró Maven. Instálalo o compila con un IDE (ver docs/RUNBOOK.md).' -ForegroundColor Red
      exit 1
    }
  } else { $mvn = $mvn.Source }
  # java.exe puede ser el enlace de Oracle en javapath. Maven necesita el JDK real.
  $jdk = Split-Path -Parent (Split-Path -Parent $java)
  if (Test-Path (Join-Path $jdk 'release')) { $env:JAVA_HOME = $jdk }
  & $mvn -q -f (Join-Path $raiz 'backend\pom.xml') install
  if ($LASTEXITCODE -ne 0) { Write-Host 'La compilación o las pruebas del backend fallaron.' -ForegroundColor Red; exit 1 }
}

Write-Host "Iniciando la API Java en http://localhost:$PuertoApi ..."
$puertos = @($PuertoApi)
if (-not $SoloApi) { $puertos += $PuertoWeb }
foreach ($puerto in $puertos) {
  $listener = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, $puerto)
  try { $listener.Start() }
  catch { throw "El puerto $puerto ya está ocupado. Usa -Produccion con puertos libres." }
  finally { $listener.Stop() }
}
$apiProcess = Start-Process -FilePath $java -ArgumentList "-Dserver.address=127.0.0.1", "-Dserver.port=$PuertoApi", '-jar', ('"' + $jar + '"') -WindowStyle Hidden -PassThru

$lista = $false
for ($i = 0; $i -lt 60; $i++) {
  Start-Sleep -Milliseconds 500
  if ($apiProcess.HasExited) { throw "La API terminó durante el arranque. Revisa el puerto $PuertoApi." }
  try {
    $r = Invoke-RestMethod -Uri "http://127.0.0.1:$PuertoApi/api/health" -TimeoutSec 2
    if ($r.estado -eq 'ok') { $lista = $true; break }
  } catch { }
}
if (-not $lista) {
  if (-not $apiProcess.HasExited) { $apiProcess.Kill() }
  Write-Host "La API no respondió en 30 s en el puerto $PuertoApi." -ForegroundColor Yellow
  exit 1
} else {
  Write-Host "API lista: $($r.motor) $($r.version)" -ForegroundColor Green
}

if ($SoloApi) { exit 0 }

try {
  if (-not (Test-Path (Join-Path $raiz 'node_modules'))) {
    Write-Host 'Instalando dependencias del frontend (npm ci)...'
    npm.cmd ci
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  }
  Write-Host "Iniciando Angular en http://127.0.0.1:$PuertoWeb ..."
  if ($Produccion) { node tools/servir-dist.mjs $PuertoWeb $PuertoApi }
  else { npm.cmd start }
  exit $LASTEXITCODE
} finally {
  if (-not $apiProcess.HasExited) { $apiProcess.Kill() }
}
