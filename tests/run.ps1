# Sunrise's tests (see docs/TESTING.md for when to run which).
#
#   tests\run.ps1 -names steps28,steps38    just these tests (most of the time)
#   tests\run.ps1 -list                     every test's name
#   tests\run.ps1                           the full suite (ask the product owner first)
#   tests\run.ps1 -names two -parallel 2    fewer at the same time (a busy computer)
#   tests\run.ps1 -names steps80 -parallel 1 -record   the game's walks saved again for Node (walking changed on purpose)
#   (-limit 420: seconds one test may take; a page gives up by itself after 4 minutes, so longer is a stuck Edge)
#
# How it works: each test page is Sunrise (hello.html) with a pretend server
# (pages\fake.js, or fake2.js for the two-window tests) and one test script.
# It runs in a hidden Microsoft Edge window. server.py holds the page "still
# loading" until the test says it's finished, then Edge prints the page and
# this script reads the test's log from it.
# Each run copies Sunrise's css, js and icons into pages\ first, so it always
# tests the project as it is now. (Those copies aren't saved in git.)
param([string[]]$names, [int]$parallel = 8, [int]$port = 8767, [int]$limit = 420, [switch]$list, [switch]$record)
$started = Get-Date
$here = $PSScriptRoot
$pages = Join-Path $here "pages"
$proj = Split-Path $here -Parent

$singles = @("steps", "steps4", "steps5", "steps6", "steps7", "steps9", "steps10", "steps12", "steps13", "steps16", "steps18", "steps19", "steps21", "steps22", "steps23", "steps24", "steps26", "steps28", "steps29", "steps30", "steps32", "steps33", "steps35", "steps37", "steps38", "steps40", "steps42", "steps43", "steps49", "steps52", "steps53", "steps54", "steps55", "steps57", "steps59", "steps60", "steps61", "steps62", "steps63", "steps64", "steps65", "steps67", "steps68", "steps69", "steps70", "steps71", "steps72", "steps73", "steps74", "steps76", "steps77", "steps78", "steps79", "steps80", "steps81", "steps82", "steps83", "steps84", "steps85", "steps86", "steps87", "steps88", "steps89", "steps90", "steps91", "steps92", "steps93", "steps94", "steps95", "steps96", "steps97", "steps98", "steps99", "steps100", "steps101", "steps102", "steps103", "steps104", "steps105", "steps106", "steps107", "steps108", "steps109", "steps110", "steps111", "steps112", "steps113", "steps114", "steps115", "steps116", "steps117", "steps118", "steps119", "steps120", "steps121", "steps122", "steps123", "steps124")
$twos = @("two", "two8", "two11", "two14", "two15", "two17", "two20", "two25", "two27", "two31", "two34", "two36", "two39", "two41", "two44", "two45", "two46", "two47", "two48", "two49", "two50", "two51", "two56", "two58", "two66", "two75")
if ($list) { "One window:  " + ($singles -join ", "); "Two windows: " + ($twos -join ", "); return }
if ($names) {
  $unknown = $names | Where-Object { $singles -notcontains $_ -and $twos -notcontains $_ }
  if ($unknown) { throw "No test called: $($unknown -join ', ') (tests\run.ps1 -list shows them)" }
  $singles = $singles | Where-Object { $names -contains $_ }; $twos = $twos | Where-Object { $names -contains $_ }
}

# Microsoft Edge (the tests use it hidden)
$edge = @("${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe", "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe") | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $edge) { throw "Microsoft Edge wasn't found: the tests need it" }

# A fresh copy of Sunrise to test (two15 uses its own copy, with a push key)
Remove-Item -Recurse -Force "$pages\css", "$pages\js", "$pages\js15", "$pages\icons", "$pages\assets" -ErrorAction SilentlyContinue
Copy-Item -Recurse "$proj\css", "$proj\js", "$proj\icons", "$proj\assets" $pages; Copy-Item "$proj\sw.js" $pages
Copy-Item -Recurse "$proj\js" "$pages\js15"
$srv = [IO.File]::ReadAllText("$pages\js\online\server.js") -replace 'const PUSH_PUBLIC_KEY = "[^"]*";', 'const PUSH_PUBLIC_KEY = "";'
[IO.File]::WriteAllText("$pages\js\online\server.js", $srv)
$srv = [IO.File]::ReadAllText("$pages\js15\online\server.js") -replace 'const PUSH_PUBLIC_KEY = "[^"]*";', 'const PUSH_PUBLIC_KEY = "BOrj3n0HwFRA6OQUtFg1a2gJTAzvnhW6vKmyD0q3d0Vb6dQb8aVKSdmHxyuJ5I9_Y7hl6dZHU8Gu6EozBu8gVw0";'
[IO.File]::WriteAllText("$pages\js15\online\server.js", $srv)
$html = [IO.File]::ReadAllText("$proj\hello.html")

# Faster start: every test used to download Sunrise's server library
# (supabase.js, from the internet) and 10 Google fonts, because each test
# starts with an empty browser. The tests use a pretend server and only
# check font names, so: one copy of the library, saved in tests\.cache the
# first time, and no fonts.
$libUrl = [regex]::Match($html, 'https://cdn\.jsdelivr\.net/npm/@supabase/supabase-js@[^"]+').Value
if (-not $libUrl) { throw "hello.html has no supabase-js script any more: update run.ps1" }
$cache = Join-Path $here ".cache"
$libFile = Join-Path $cache ("supabase-" + ($libUrl -replace '^.*supabase-js@([^/]+)/.*$', '$1') + ".js")
if (-not (Test-Path $libFile)) {
  New-Item -ItemType Directory -Force $cache | Out-Null
  Invoke-WebRequest -Uri $libUrl -OutFile $libFile -UseBasicParsing
}
$html = $html.Replace($libUrl, "/.cache/" + (Split-Path $libFile -Leaf))
$html = [regex]::Replace($html, '\s*<link rel="(preconnect|stylesheet)" href="https://fonts\.(googleapis|gstatic)\.com[^>]*>', '')

[IO.File]::WriteAllText("$pages\t2.html", $html.Replace("</body>", '<script src="fake2.js"></script></body>'))
[IO.File]::WriteAllText("$pages\t15.html", $html.Replace('src="js/', 'src="js15/').Replace("</body>", '<script src="fake2.js"></script></body>'))

# Watches for the end of the test (any of the ways the tests say it: "DONE"
# or "ERROR" in the log, or the page title DONE or READY), then tells
# server.py, so Edge prints the page straight away
function Get-Watcher([string]$key) {
  return "<script>(function(){var sent=false;function finished(){var o=document.getElementById('out');var t=o?o.textContent:'';return /(^|\n)(DONE|ERROR)/.test(t)||document.title==='DONE'||document.title==='READY';}" +
    "setInterval(function(){if(sent||!finished())return;sent=true;setTimeout(function(){try{document.getElementById('out').textContent+='ERRS '+JSON.stringify(loadErrors)+'\n';}catch(e){}fetch('/done?key=$key').catch(function(){});},400);},200);})();</script>"
}

# The pages to open (q_….html: made fresh each run)
$run = @()
foreach ($n in $singles) {
  $key = "q_$n"
  [IO.File]::WriteAllText("$pages\$key.html", $html.Replace("</body>", "<pre id=`"out`"></pre><img src=`"/slow?ms=240000&key=$key`" style=`"display:none`"><script>try{localStorage.setItem('sunrise-theme','light')}catch(e){}</script><script src=`"fake.js`"></script><script src=`"$n.js`"></script>$(Get-Watcher $key)</body>"))
  $run += $key
}
foreach ($n in $twos) {
  $key = "q_$n"
  $page = [IO.File]::ReadAllText("$pages\$n.html")
  $page = [regex]::Replace($page, '/slow\?ms=(\d+)', { param($m) "/slow?ms=$([int]$m.Groups[1].Value + 20000)&key=$key" })
  [IO.File]::WriteAllText("$pages\$key.html", $page.Replace("</body>", "$(Get-Watcher $key)</body>"))
  $run += $key
}

# (the test server starts while Edge sets up its profile: no waiting for it)
$server = Start-Process python -ArgumentList "`"$here\server.py`"", $port, "`"$here`"" -PassThru -WindowStyle Hidden
$profiles = Join-Path ([IO.Path]::GetTempPath()) "sunrise-test-profiles"
# Faster start: a brand-new Edge profile takes about 7 seconds to set itself
# up. So Edge sets one up once (on a blank page, so it has no Sunrise data),
# each test gets a copy of it (clean, but already set up), and these options
# turn off Edge's background jobs (updates, sync, sign-in…). About 2 seconds.
$edgeFlags = @("--headless", "--disable-gpu", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--no-first-run", "--no-default-browser-check", "--disable-component-update", "--disable-background-networking", "--disable-sync", "--disable-extensions", "--disable-default-apps", "--disable-features=msEdgeSidebarV2,EdgeCollections,msImplicitSignin,msEdgeShopping,OptimizationHints,Translate", "--metrics-recording-only", "--no-pings", "--disable-breakpad", "--disable-domain-reliability")
$template = "$profiles\_template"
Remove-Item -Recurse -Force $profiles -ErrorAction SilentlyContinue
& $edge @edgeFlags --user-data-dir="$template" --dump-dom "data:text/html,ready" 2>$null | Out-Null
# Each test runs alongside the others. PowerShell 7 can run them as light
# threads (quick to start); Windows PowerShell 5 starts a whole new
# PowerShell for each one (a second or two slower each)
$startJob = if (Get-Command Start-ThreadJob -ErrorAction SilentlyContinue) { "Start-ThreadJob" } else { "Start-Job" }
# (Start-ThreadJob runs only 5 at once unless told: -parallel decides)
$throttle = if ($startJob -eq "Start-ThreadJob") { @{ ThrottleLimit = [Math]::Max($parallel, 1) } } else { @{} }
$jobs = @()
# A test past -limit is stuck (Edge never closed: once it sat all night). Only that test's own Edge is
# stopped (found by its profile folder); the test then counts as not finished, and the others go on.
function Stop-StuckTest {
  foreach ($j in $jobs) {
    if ($j.State -ne 'Running' -or -not $j.PSBeginTime -or ((Get-Date) - $j.PSBeginTime).TotalSeconds -lt $limit) { continue }
    $own = [regex]::Escape("sunrise-test-profiles\$($j.Name)") + '(["\s\\]|$)'
    Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -match $own } |
      ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
    "$($j.Name.Substring(2)): stopped, stuck for more than $limit s"
    Start-Sleep -Seconds 1
  }
}
try {
  foreach ($pg in $run) {
    $prof = "$profiles\$pg"; Copy-Item -Recurse $template $prof
    # (some tests need a big window for two Sunrise windows side by side; steps28 is phone-sized)
    $ws = if ($pg -match "two17|two20|two25|two27|steps19|steps21") { "2450,1600" } elseif ($pg -match "steps28") { "600,900" } elseif ($pg -match "steps82|steps84|steps91|steps102|steps103|steps107|steps108|steps110|steps111|steps112|steps113|steps114|steps115|steps116|steps117|steps118|steps119|steps120|steps121|steps123") { "390,844" } elseif ($pg -match "steps85|steps122") { "844,390" } elseif ($pg -match "steps124") { "568,320" } else { "2050,900" }
    $jobs += & $startJob @throttle -Name $pg -ScriptBlock { param($edge, $prof, $pg, $ws, $port, $edgeFlags)
      $t0 = Get-Date
      $o = & $edge @edgeFlags --use-fake-device-for-media-stream --use-fake-ui-for-media-stream --autoplay-policy=no-user-gesture-required --user-data-dir="$prof" --window-size=$ws --dump-dom "http://127.0.0.1:$port/pages/$pg.html" 2>$null | Out-String
      $secs = [math]::Round(((Get-Date) - $t0).TotalSeconds)
      $t = [Net.WebUtility]::HtmlDecode([regex]::Match($o, '<pre id="out">([\s\S]*?)</pre>').Groups[1].Value)
      $title = [regex]::Match($o, '<title>([^<]*)</title>').Groups[1].Value
      $ok = ([regex]::Matches($t, '(?m)^ok')).Count
      $fail = ([regex]::Matches($t, '(?m)^(FAIL|ERROR)')).Count
      $finished = ($t -match '(?m)^(DONE|ERROR)') -or $title -eq 'DONE' -or $title -eq 'READY'
      # (and a test's "info" lines: what it measured, e.g. draw calls)
      $bad = ($t -split "`n" | Where-Object { $_ -match '^(FAIL|ERROR|info)' -or ($_ -match 'ERRS' -and $_ -notmatch 'ERRS \[\]') }) -join "`n"
      $name = $pg.Substring(2)
      $line = "{0,-8} ok={1,-3} fail={2,-2} finished={3,-5} {4}s" -f $name, $ok, $fail, $finished, $secs
      if ($bad) { $line += "`n$bad" }
      $records = @($t -split "`n" | Where-Object { $_ -match '^RECORD ' })
      [pscustomobject]@{ name = $name; text = $line; good = ($fail -eq 0 -and $finished); records = $records }
    } -ArgumentList $edge, $prof, $pg, $ws, $port, $edgeFlags
    # (every job not finished counts, the ones not started yet too: counting only
    # "Running" let a second World test start alongside the first, even with -parallel 1)
    while (($jobs | Where-Object { $_.State -notin 'Completed', 'Failed', 'Stopped' }).Count -ge $parallel) { Stop-StuckTest; Start-Sleep -Milliseconds 300 }
  }
  while ($jobs | Where-Object { $_.State -notin 'Completed', 'Failed', 'Stopped' }) { Stop-StuckTest; Start-Sleep -Milliseconds 300 }
  $results = $jobs | Wait-Job | Receive-Job
} finally {
  Stop-Process $server.Id -ErrorAction SilentlyContinue
  $jobs | Remove-Job -Force -ErrorAction SilentlyContinue
  Remove-Item -Recurse -Force $profiles -ErrorAction SilentlyContinue
}
$results | Sort-Object name | ForEach-Object { $_.text }
# (-record: a test's "RECORD file.json {...}" lines saved to tests/node/fixtures/ (steps80: the game's walks, for Node's check))
if ($record) {
  foreach ($r in $results) {
    # (only from a test that finished with nothing wrong but its "as saved" checks (what's being recorded again): a broken
    # run (the cliff not loaded, an error) is never saved)
    $other = @($r.text -split "`n" | Where-Object { $_ -match '^(FAIL|ERROR)' -and $_ -notmatch 'as saved' })
    if ($r.text -notmatch 'finished=True' -or $other.Count) { "not recorded: $($r.name) went wrong"; continue }
    foreach ($line in $r.records) {
      $m = [regex]::Match($line, '^RECORD ([a-z0-9-]+\.json) (.+)$')
      if ($m.Success) { [IO.File]::WriteAllText((Join-Path $here "node\fixtures\$($m.Groups[1].Value)"), $m.Groups[2].Value.Trim()); "recorded tests\node\fixtures\$($m.Groups[1].Value)" }
    }
  }
}
$good = @($results | Where-Object good).Count
"{0} of {1} tests passed, in {2}s (up to {3} at once)" -f $good, $run.Count, [math]::Round(((Get-Date) - $started).TotalSeconds), $parallel
