# Post-process Web2Android APK: inject adaptive launcher icon (dark bg, no white plate).
param(
  [Parameter(Mandatory = $true)][string]$ApkPath,
  [string]$IconPath = (Join-Path $PSScriptRoot "icon-512.png"),
  [string]$OutPath,
  [string]$VersionName,
  [int]$VersionCode = 0
)

$ErrorActionPreference = "Stop"
$root = $PSScriptRoot
$w2a = Join-Path (Split-Path $root -Parent) "tools\lw-web2android\lw-Web2Android-v0.2.15-windows-x64"
$java = Join-Path $w2a "toolchain\jre\bin\java.exe"
$apktool = Join-Path (Split-Path $root -Parent) "tools\apktool\apktool.jar"
$zipalign = Join-Path $w2a "toolchain\zipalign.exe"
$apksigner = Join-Path $w2a "toolchain\apksigner\apksigner.jar"
$cert = "$env:LOCALAPPDATA\lw.Web2Android\keys\com.miguelsb.nocteca\certificate.pem"
$keyLw = "$env:LOCALAPPDATA\lw.Web2Android\keys\com.miguelsb.nocteca\signing.key.lw"

if (-not (Test-Path $ApkPath)) { throw "APK not found: $ApkPath" }
if (-not (Test-Path $IconPath)) { throw "Icon not found: $IconPath" }
if (-not (Test-Path $apktool)) { throw "apktool.jar missing at $apktool" }
if (-not (Test-Path $keyLw)) { throw "Signing key missing: $keyLw" }

Add-Type -AssemblyName System.Security
$keyBytes = [IO.File]::ReadAllBytes($keyLw)
$entropy = [Text.Encoding]::UTF8.GetBytes("com.miguelsb.nocteca")
$pk8Bytes = [Security.Cryptography.ProtectedData]::Unprotect(
  $keyBytes, $entropy, [Security.Cryptography.DataProtectionScope]::CurrentUser)
$pk8 = Join-Path $env:TEMP "nocteca-signing-$([guid]::NewGuid().ToString('n')).pk8"
[IO.File]::WriteAllBytes($pk8, $pk8Bytes)

$work = Join-Path $env:TEMP "nocteca-adaptive-$([guid]::NewGuid().ToString('n'))"
$decoded = Join-Path $work "decoded"
New-Item -ItemType Directory -Force -Path $work | Out-Null

try {
  & $java -jar $apktool d $ApkPath -o $decoded -f | Out-Host

  $fgPath = Join-Path $root "icon-fg-512.png"
  if (-not (Test-Path $fgPath)) { $fgPath = $IconPath }
  $py = Join-Path $work "make_icons.py"
  @"
from PIL import Image
from pathlib import Path
src = Image.open(r'''$IconPath''').convert('RGBA')  # full plate (dark bg + glyph)
fg_src = Image.open(r'''$fgPath''').convert('RGBA')  # glyph on transparent, safe-zone padded
decoded = Path(r'''$decoded''')
sizes = {'mipmap-mdpi':108,'mipmap-hdpi':162,'mipmap-xhdpi':216,'mipmap-xxhdpi':324,'mipmap-xxxhdpi':432}
legacy = {'mipmap-mdpi':48,'mipmap-hdpi':72,'mipmap-xhdpi':96,'mipmap-xxhdpi':144,'mipmap-xxxhdpi':192}
bg = (12,12,14,255)
for folder, size in sizes.items():
    out = decoded/'res'/folder; out.mkdir(parents=True, exist_ok=True)
    # adaptive FG: transparent + glyph only (system layers over solid BG color)
    fg = fg_src.resize((size,size), Image.Resampling.LANCZOS)
    fg.save(out/'ic_launcher_foreground.png', optimize=True)
for folder, size in legacy.items():
    out = decoded/'res'/folder
    # legacy: opaque dark plate (no white corners under circle crop)
    base = src.resize((size,size), Image.Resampling.LANCZOS).convert('RGB')
    base.save(out/'ic_launcher.png', optimize=True)
(decoded/'res'/'values'/'colors.xml').write_text('<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0C0C0E</color>\n</resources>\n', encoding='utf-8')
anydpi = decoded/'res'/'mipmap-anydpi-v26'; anydpi.mkdir(parents=True, exist_ok=True)
adaptive = '''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
'''
(anydpi/'ic_launcher.xml').write_text(adaptive, encoding='utf-8')
(anydpi/'ic_launcher_round.xml').write_text(adaptive, encoding='utf-8')
print('ok')
"@ | Set-Content -Path $py -Encoding UTF8
  python $py | Out-Host

  if ($VersionCode -gt 0) {
    $yml = Get-Content (Join-Path $decoded "apktool.yml") -Raw
    $yml = $yml -replace 'versionCode: \d+', "versionCode: $VersionCode"
    if ($VersionName) { $yml = $yml -replace 'versionName: .*', "versionName: $VersionName" }
    Set-Content (Join-Path $decoded "apktool.yml") -Value $yml -NoNewline
  }

  $manifestPath = Join-Path $decoded "AndroidManifest.xml"
  $manifest = Get-Content $manifestPath -Raw
  if ($manifest -notmatch 'roundIcon') {
    $manifest = $manifest -replace 'android:icon="@mipmap/ic_launcher"',
      'android:icon="@mipmap/ic_launcher" android:roundIcon="@mipmap/ic_launcher_round"'
    Set-Content $manifestPath -Value $manifest -NoNewline
  }

  $unsigned = Join-Path $work "unsigned.apk"
  $aligned = Join-Path $work "aligned.apk"
  & $java -jar $apktool b $decoded -o $unsigned | Out-Host
  if ($LASTEXITCODE -ne 0) { throw "apktool build failed" }
  & $zipalign -f -p 4 $unsigned $aligned
  if ($LASTEXITCODE -ne 0) { throw "zipalign failed" }

  if (-not $OutPath) { $OutPath = $ApkPath }
  $outDir = Split-Path $OutPath -Parent
  if ($outDir -and -not (Test-Path $outDir)) { New-Item -ItemType Directory -Force -Path $outDir | Out-Null }
  if (Test-Path $OutPath) { Remove-Item $OutPath -Force }

  & $java -jar $apksigner sign --key $pk8 --cert $cert --v4-signing-enabled false --out $OutPath $aligned
  if ($LASTEXITCODE -ne 0) { throw "sign failed" }
  & $java -jar $apksigner verify $OutPath | Out-Host
  Write-Host "Patched adaptive icon -> $OutPath"
}
finally {
  Remove-Item -Force $pk8 -ErrorAction SilentlyContinue
  Remove-Item -Recurse -Force $work -ErrorAction SilentlyContinue
}
