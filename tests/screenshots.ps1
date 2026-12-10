# Makes the two screenshots in the manifest (icons\screenshot-wide.png and
# icons\screenshot-narrow.png), shown in the install box on Chrome and
# Android. Run it after a big change to how Sunrise looks:
#   tests\screenshots.ps1
# It uses the test kit (a pretend user, no real account) and a hidden Edge.
param([int]$port = 8768)
$here = $PSScriptRoot
$pages = Join-Path $here "pages"
$proj = Split-Path $here -Parent
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) { throw "Microsoft Edge wasn't found" }

# A fresh copy of Sunrise (like run.ps1), with the Google fonts kept: these
# pictures should look exactly like Sunrise
Remove-Item -Recurse -Force "$pages\css", "$pages\js", "$pages\icons" -ErrorAction SilentlyContinue
Copy-Item -Recurse "$proj\css", "$proj\js", "$proj\icons" $pages
$html = [IO.File]::ReadAllText("$proj\hello.html")
# (each picture has its own page and its own "finished" key)
foreach ($name in @("wide", "narrow")) {
  $watch = "<img src=`"/slow?ms=30000&key=shot-$name`" style=`"display:none`"><script src=`"fake.js`"></script><script src=`"shot.js`"></script>" +
    "<script>(function(){var t=setInterval(function(){if(document.title==='DONE'){clearInterval(t);fetch('/done?key=shot-$name');}},200);})();</script>"
  [IO.File]::WriteAllText("$pages\q_shot_$name.html", $html.Replace("</body>", "$watch</body>"))
}

$server = Start-Process python -ArgumentList "`"$here\server.py`"", $port, "`"$here`"" -PassThru -WindowStyle Hidden
Start-Sleep 1
# Hidden Edge's page is 24 pixels narrower and 93 shorter than its window,
# and never narrower than about 476 (so the phone picture is 480 wide: still
# the phone layout). Each picture is taken bigger, then cut to the page.
# The phone one is at 2x, like a phone's sharp screen.
Add-Type -AssemblyName System.Drawing
try {
  foreach ($shot in @(@{ name = "wide"; w = 1280; h = 800; scale = 1 }, @{ name = "narrow"; w = 480; h = 1040; scale = 2 })) {
    $prof = Join-Path ([IO.Path]::GetTempPath()) "sunrise-shot-$($shot.name)"
    Remove-Item -Recurse -Force $prof -ErrorAction SilentlyContinue
    $out = "$proj\icons\screenshot-$($shot.name).png"
    $raw = Join-Path ([IO.Path]::GetTempPath()) "sunrise-shot-$($shot.name)-raw.png"
    $window = "{0},{1}" -f ($shot.w + 24), ($shot.h + 93)
    & $edge --headless=new --force-device-scale-factor=$($shot.scale) --disable-gpu --no-first-run --hide-scrollbars --user-data-dir="$prof" --window-size=$window --screenshot="$raw" "http://127.0.0.1:$port/pages/q_shot_$($shot.name).html" 2>$null | Out-Null
    Remove-Item -Recurse -Force $prof -ErrorAction SilentlyContinue
    if (-not (Test-Path $raw)) { "FAILED: $($shot.name)"; continue }
    # Cut it to the page
    $image = [System.Drawing.Image]::FromFile($raw)
    $w = $shot.w * $shot.scale; $h = $shot.h * $shot.scale
    $cut = New-Object System.Drawing.Bitmap $w, $h
    $g = [System.Drawing.Graphics]::FromImage($cut)
    $g.DrawImage($image, (New-Object System.Drawing.Rectangle 0, 0, $w, $h), (New-Object System.Drawing.Rectangle 0, 0, $w, $h), [System.Drawing.GraphicsUnit]::Pixel)
    $g.Dispose(); $image.Dispose()
    $cut.Save($out, [System.Drawing.Imaging.ImageFormat]::Png); $cut.Dispose()
    Remove-Item $raw
    "made icons\screenshot-$($shot.name).png ($w x $h)"
  }
} finally {
  Stop-Process $server.Id -ErrorAction SilentlyContinue
}
