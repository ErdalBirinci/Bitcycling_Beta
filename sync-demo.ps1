<#
  sync-demo.ps1 — sync this private repo's build into the public demo mirror
  (repo: https://github.com/ErdalBirinci/Bitcycling  ->  site: https://erdalbirinci.github.io/Bitcycling/)

  The mirror swaps the entry points so an investor sees the marketing page first:

    source web.html   -> demo index.html   (front door; its buttons are retargeted to app.html)
    source index.html -> demo app.html     (the PWA itself)
    demo web.html     -> instant redirect to index.html (already-shared links keep working)
    manifest + sw     -> follow app.html (start_url, offline cache, navigation fallback)

  Only the deployable build is mirrored: no server.js, no docs/, no README of this repo.

  Usage:
    .\sync-demo.ps1                    # copy + patch + commit + push (message is auto)
    .\sync-demo.ps1 -Message "..."     # custom commit message
    .\sync-demo.ps1 -NoPush            # local commit only, push manually later

  Pages rebuilds automatically on every push (~25 s). Safe order reminder: never delete or
  toggle the Pages site while a "pages build and deployment" run is still in flight.
#>
param(
  [string]$Message,
  [switch]$NoPush
)
$ErrorActionPreference = 'Stop'

$src  = $PSScriptRoot
$dst  = Join-Path (Split-Path $src -Parent) 'bitcycling-demo'
$site = 'https://erdalbirinci.github.io/Bitcycling/'
$utf8 = New-Object System.Text.UTF8Encoding($false)

if (-not (Test-Path (Join-Path $dst 'index.html'))) {
  throw "Demo folder not found: $dst — clone https://github.com/ErdalBirinci/Bitcycling next to this repo first."
}

# 1) plain copies - PWA assets are referenced relatively, nothing to patch
foreach ($f in 'styles.css', 'app.js', 'icon.svg', 'web.js', 'web.css', 'api.js', 'i18n.js', 'native.js', 'three-scene.js', 'pixel-video.js', 'manifest.webmanifest', 'sw.js', '_headers',
    'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'favicon-32.png', '.nojekyll') {
  Copy-Item (Join-Path $src $f) (Join-Path $dst $f) -Force
}

# self-hosted vendor libraries + fonts (offline shell)
if (Test-Path (Join-Path $dst 'vendor')) { Remove-Item (Join-Path $dst 'vendor') -Recurse -Force }
Copy-Item (Join-Path $src 'vendor') (Join-Path $dst 'vendor') -Recurse -Force

# 2) the PWA becomes app.html
Copy-Item (Join-Path $src 'index.html') (Join-Path $dst 'app.html') -Force

# 3) the landing becomes the front door (index.html), buttons point to the PWA
$landing = [System.IO.File]::ReadAllText((Join-Path $src 'web.html'))
$landing = $landing -replace 'href="index\.html"', 'href="app.html"'
[System.IO.File]::WriteAllText((Join-Path $dst 'index.html'), $landing, $utf8)

# 3b) privacy policy: landing links point to index.html, app links to app.html
$privacy = [System.IO.File]::ReadAllText((Join-Path $src 'privacy.html'))
$privacy = $privacy -replace 'href="web\.html"', 'href="index.html"'
$privacy = $privacy -replace 'href="index\.html"', 'href="app.html"'
[System.IO.File]::WriteAllText((Join-Path $dst 'privacy.html'), $privacy, $utf8)

# 4) demo web.html = instant redirect, so the old link never breaks
$redirect = @'
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="refresh" content="0; url=index.html">
  <title>Bitcycling &mdash; Pedal to Earn</title>
  <script>location.replace('index.html')</script>
  <style>
    body{margin:0;font-family:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;background:#F2F6F4;color:#0f172a;display:grid;place-items:center;min-height:100vh}
    a{color:#059669;font-weight:700;text-decoration:none}
  </style>
</head>
<body>
  <p>Opening Bitcycling&hellip; <a href="index.html">continue</a></p>
</body>
</html>
'@
[System.IO.File]::WriteAllText((Join-Path $dst 'web.html'), $redirect, $utf8)

# 5) manifest + service worker follow app.html
$man = [System.IO.File]::ReadAllText((Join-Path $src 'manifest.webmanifest')) -replace '\./index\.html', './app.html'
[System.IO.File]::WriteAllText((Join-Path $dst 'manifest.webmanifest'), $man, $utf8)

$sw = [System.IO.File]::ReadAllText((Join-Path $src 'sw.js')) -replace '\./index\.html', './app.html'
[System.IO.File]::WriteAllText((Join-Path $dst 'sw.js'), $sw, $utf8)

# 6) commit + push (the demo's own README.md and .nojekyll are left untouched)
Push-Location $dst
try {
  git add -A | Out-Null
  $dirty = @(git status --porcelain)
  if (-not $dirty) {
    Write-Output "Demo already in sync — nothing to push."
    return
  }
  if (-not $Message) { $Message = "Sync demo build $(Get-Date -Format 'yyyy-MM-dd HH:mm')" }
  git commit -q -m $Message
  Write-Output "Changed files:"
  $dirty | ForEach-Object { Write-Output "  $_" }
  if ($NoPush) {
    Write-Output "Committed locally (-NoPush). Push later with: git push origin main"
    return
  }
  git push origin main | Out-Null
  Write-Output "Pushed. GitHub Pages rebuilds automatically (~25 s)."
  Write-Output "Live: $site"
} finally {
  Pop-Location
}
