$ErrorActionPreference = "Stop"
$root = (Resolve-Path (Join-Path $PSScriptRoot "..\..")).Path
$stage = Join-Path $root ".work\cloud\backend-package"
$zip = Join-Path $root ".work\cloud\backend-code.zip"
if (Test-Path $stage) { Remove-Item $stage -Recurse -Force }
New-Item -ItemType Directory -Force -Path $stage | Out-Null
Copy-Item (Join-Path $root "backend\pom.xml"), (Join-Path $root "backend\Dockerfile"), (Join-Path $root "backend\settings.xml") $stage
Copy-Item (Join-Path $root "backend\src") (Join-Path $stage "src") -Recurse
if (Test-Path $zip) { Remove-Item $zip -Force }
# Compress-Archive on Windows uses backslashes; use python zipfile to get POSIX paths for the Linux builder.
& python -c "import zipfile,os; root=r'$stage'; out=r'$zip'; z=zipfile.ZipFile(out,'w',zipfile.ZIP_DEFLATED,compresslevel=9); [z.write(os.path.join(b,f), os.path.relpath(os.path.join(b,f),root).replace('\\','/')) for b,_,fs in os.walk(root) for f in fs]; z.close(); print(os.stat(out).st_size)"
if ((Get-Item $zip).Length -gt 2MB) { throw "backend-code.zip 超过 2 MiB 上传限制" }
Write-Output "OK: $zip"
