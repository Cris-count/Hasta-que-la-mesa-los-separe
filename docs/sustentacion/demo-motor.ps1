<#
.SYNOPSIS
  Demostración de emergencia: llama al motor Java a través de la API, sin Angular.

.DESCRIPTION
  Requiere la API encendida (por ejemplo: powershell -ExecutionPolicy Bypass -File scripts\iniciar.ps1 -SoloApi).
  No modifica nada: solo envía datos y muestra las respuestas del motor.

  Casos:
    inicial   Boda inicial (40 invitados, 8 mesas), estrategia optimizada.
    basico    La misma boda con la versión académica (BacktrackingBasico).
    cristina  Llega Cristina: reorganización con mínimos movimientos
              (usa la solicitud real guardada en docs/evidence/cierre/cristina.json).
    sinsol    Prueba de escritorio 2: 4 invitados, 2 mesas de 2. No hay solución.
    todos     Los cuatro, en ese orden (por defecto).

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File docs\sustentacion\demo-motor.ps1
.EXAMPLE
  powershell -ExecutionPolicy Bypass -File docs\sustentacion\demo-motor.ps1 -Caso cristina
#>
param(
  [ValidateSet('todos', 'inicial', 'basico', 'cristina', 'sinsol')][string]$Caso = 'todos',
  [string]$Api = 'http://127.0.0.1:8080'
)

$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = [Text.Encoding]::UTF8
$raiz = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)

# Invoke-RestMethod de PowerShell 5.1 no lee bien las tildes: se decodifica a mano en UTF-8.
function Invocar-Api([string]$metodo, [string]$ruta, $cuerpo) {
  $param = @{ Uri = "$Api$ruta"; Method = $metodo; UseBasicParsing = $true }
  if ($null -ne $cuerpo) {
    $json = if ($cuerpo -is [string]) { $cuerpo } else { $cuerpo | ConvertTo-Json -Depth 20 -Compress }
    $param.Body = [Text.Encoding]::UTF8.GetBytes($json)
    $param.ContentType = 'application/json; charset=utf-8'
  }
  $r = Invoke-WebRequest @param
  $lector = New-Object IO.StreamReader($r.RawContentStream, [Text.Encoding]::UTF8)
  return $lector.ReadToEnd() | ConvertFrom-Json
}

function Mostrar-Respuesta($titulo, $cfg, $r) {
  Write-Host ''
  Write-Host "=== $titulo ===" -ForegroundColor Cyan
  Write-Host "Estado:  $($r.estado)"
  Write-Host "Mensaje: $($r.mensaje)"
  $m = $r.metricas
  Write-Host ("Llamadas recursivas: {0} | opciones: {1} | asignaciones: {2} | retrocesos: {3} | ms: {4}" -f `
      $m.llamadasRecursivas, $m.opcionesEvaluadas, $m.asignaciones, $m.retrocesos, $m.milisegundos)
  Write-Host ("Podas: capacidad {0}, incompatibilidad {1}, union {2}, ubicacion {3}, vecindad {4}, costo {5}, sin clasificar {6}" -f `
      $m.podasCapacidad, $m.podasIncompatibilidad, $m.podasUnion, $m.podasUbicacion, $m.podasVecindad, $m.podasCosto, $m.podasSinClasificar)
  if ($r.movimientos -ge 0) { Write-Host "Movimientos: $($r.movimientos) | optimo demostrado: $($r.optimalidadDemostrada)" }
  foreach ($h in $r.hallazgos) { Write-Host "Hallazgo: $($h.codigo) - $($h.mensaje)" -ForegroundColor Yellow }
  foreach ($u in $r.ubicacionDirecta) {
    Write-Host "Primer intento, $($u.nombre) sin mover a nadie:"
    foreach ($o in $u.mesas) { Write-Host ("  Mesa {0}: {1}" -f $o.numero, $(if ($o.valida) { 'posible' } else { $o.motivo })) }
  }
  $num = @{}; foreach ($t in $cfg.mesas) { $num[[string]$t.id] = $t.numero }
  foreach ($c in $r.cambios) {
    if ($c.tipo -ne 'PERMANECE') {
      $antes = if ($null -eq $c.mesaAnterior) { 'sin mesa' } else { 'mesa ' + $num[[string]$c.mesaAnterior] }
      $despues = if ($null -eq $c.mesaNueva) { 'sin mesa' } else { 'mesa ' + $num[[string]$c.mesaNueva] }
      Write-Host ("Cambio: {0} ({1}): {2} -> {3}" -f $c.nombre, $c.tipo, $antes, $despues)
    }
  }
  if ($null -ne $r.distribucion) {
    $nombres = @{}; foreach ($i in $cfg.invitados) { $nombres[[string]$i.id] = $i.nombre }
    $numero = @{};  foreach ($t in $cfg.mesas) { $numero[[string]$t.id] = $t.numero }
    $porMesa = @{}
    foreach ($p in $r.distribucion.PSObject.Properties) {
      $n = $numero[[string]$p.Value]
      if (-not $porMesa.ContainsKey($n)) { $porMesa[$n] = @() }
      $porMesa[$n] += $nombres[$p.Name]
    }
    foreach ($n in ($porMesa.Keys | Sort-Object)) { Write-Host ("  Mesa {0} ({1}): {2}" -f $n, $porMesa[$n].Count, ($porMesa[$n] -join ', ')) }
    Write-Host "Validacion independiente: $($r.validacion.valida)"
  }
}

$salud = Invocar-Api GET '/api/health' $null
Write-Host "API: $($salud.estado) - $($salud.motor) $($salud.version)" -ForegroundColor Green

if ($Caso -in 'todos', 'inicial', 'basico') { $boda = Invocar-Api GET '/api/seating/sample' $null }

if ($Caso -in 'todos', 'inicial') {
  $r = Invocar-Api POST '/api/seating/solve' @{ configuracion = $boda; estrategia = 'OPTIMIZADO' }
  Mostrar-Respuesta 'Boda inicial (estrategia optimizada)' $boda $r
}

if ($Caso -in 'todos', 'basico') {
  $r = Invocar-Api POST '/api/seating/solve' @{ configuracion = $boda; estrategia = 'BASICO' }
  Mostrar-Respuesta 'Boda inicial (version academica BacktrackingBasico)' $boda $r
}

if ($Caso -in 'todos', 'cristina') {
  $archivo = Join-Path $raiz 'docs\evidence\cierre\cristina.json'
  $texto = [IO.File]::ReadAllText($archivo, [Text.Encoding]::UTF8)
  $sol = ($texto | ConvertFrom-Json).solicitud
  $cuerpo = @{ configuracion = $sol.configuracion; distribucionAnterior = $sol.distribucionAnterior }
  $r = Invocar-Api POST '/api/seating/reorganize' $cuerpo
  Mostrar-Respuesta 'Llega Cristina (reorganizar con minimos movimientos)' $sol.configuracion $r
}

if ($Caso -in 'todos', 'sinsol') {
  $cfg = @{
    invitados       = @(@{ id = 0; nombre = 'A'; esMenor = $false }, @{ id = 1; nombre = 'B'; esMenor = $false },
                        @{ id = 2; nombre = 'C'; esMenor = $false }, @{ id = 3; nombre = 'D'; esMenor = $false })
    mesas           = @(@{ id = 0; numero = 1; capacidad = 2; zona = 'CENTRO'; vecinas = @() },
                        @{ id = 1; numero = 2; capacidad = 2; zona = 'CENTRO'; vecinas = @() })
    conflictos      = @(@{ a = 0; b = 1; gravedad = 'NORMAL'; motivo = 'discusion' })
    uniones         = @(@{ a = 2; b = 3; tipo = 'PAREJA'; motivo = 'pareja' })
    reglasUbicacion = @()
  }
  $r = Invocar-Api POST '/api/seating/solve' @{ configuracion = $cfg; estrategia = 'BASICO' }
  Mostrar-Respuesta 'Sin solucion: prueba de escritorio 2 (version academica)' $cfg $r
  $r = Invocar-Api POST '/api/seating/solve' @{ configuracion = $cfg; estrategia = 'OPTIMIZADO' }
  Mostrar-Respuesta 'Sin solucion: el mismo caso con el motor definitivo' $cfg $r
}
