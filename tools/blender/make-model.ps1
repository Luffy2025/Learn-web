# Model Scripts: build Sunrise models with Blender in the background.
# See docs/BLENDER.md.
#
#   tools\blender\make-model.ps1 lantern          # one model
#   tools\blender\make-model.ps1                  # every model in tools\blender\models
#   tools\blender\make-model.ps1 lantern -NoPreview
#
# Each model goes to assets\world\sunrise\<name>.glb (a script can make
# several: flowers.py makes flower_daisy.glb, flower_tulip.glb…), and day and night
# preview pictures to tools\blender\previews\ (not saved in git).

param(
  [string[]]$Name,
  [switch]$NoPreview,
  [string]$Blender = $env:SUNRISE_BLENDER
)

$ErrorActionPreference = "Stop"
$here = $PSScriptRoot
$root = (Resolve-Path "$here\..\..").Path

if (-not $Blender) {
  $found = Get-ChildItem "D:\Program Files\Blender Foundation", "C:\Program Files\Blender Foundation" -Filter blender.exe -Recurse -Depth 1 -ErrorAction SilentlyContinue |
    Sort-Object FullName -Descending | Select-Object -First 1
  if (-not $found) { throw "Can't find blender.exe. Set SUNRISE_BLENDER to its full path." }
  $Blender = $found.FullName
}

if (-not $Name) { $Name = Get-ChildItem "$here\models\*.py" | ForEach-Object { $_.BaseName } }

$failed = @()
foreach ($n in $Name) {
  $script = "$here\models\$n.py"
  if (-not (Test-Path $script)) { Write-Host "No model script called $n ($script)" -ForegroundColor Red; $failed += $n; continue }
  $out = "$root\assets\world\sunrise\$n.glb"
  $extra = @("--out", $out)
  if (-not $NoPreview) { $extra += @("--preview", "$here\previews") }
  Write-Host "Building $n ..." -ForegroundColor Cyan
  # --factory-startup: ignore your own Blender settings and add-ons, so it builds the same every time
  $log = & $Blender -b --factory-startup --python-exit-code 1 --python $script -- @extra 2>&1
  $log | Where-Object { $_ -match "SUNRISE-MODEL|Error|Traceback|line \d+" } | ForEach-Object { Write-Host "  $_" }
  if ($LASTEXITCODE -ne 0 -or -not ($log -match "SUNRISE-MODEL wrote")) { Write-Host "  $n FAILED" -ForegroundColor Red; $failed += $n }
}
if ($failed) { exit 1 }
