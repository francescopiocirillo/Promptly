param([Parameter(Mandatory)][string]$Installer)
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true') { throw 'Use an isolated Actions runner.' }
$install = Start-Process -FilePath $Installer -ArgumentList '/S' -Wait -PassThru
if ($install.ExitCode -ne 0) { throw "Installer returned $($install.ExitCode)" }
$exe = Join-Path $env:LOCALAPPDATA 'Promptly\promptly.exe'
if (!(Test-Path $exe)) { throw "Missing $exe" }
$db = Join-Path $env:APPDATA 'it.promptly.windows\prompts.sqlite'
$app = Start-Process $exe -PassThru
try {
    for ($i=0; $i -lt 60; $i++) {
        if ($app.HasExited) { throw "Startup failed with code $($app.ExitCode)" }
        if ((Test-Path $db) -and (Get-Item $db).Length -gt 8192) { break }
        Start-Sleep -Seconds 1
    }
    python -c "import sys,sqlite3,json; d=json.loads(sqlite3.connect(sys.argv[1]).execute('SELECT data FROM library WHERE id=1').fetchone()[0]); assert len(d['items']) == 9; print('WebView2 initialized the library:',len(d['items']),'prompts')" $db
    if ($LASTEXITCODE -ne 0) { throw 'Library initialization failed' }
    $second = Start-Process $exe -PassThru
    if (!$second.WaitForExit(10000) -or $app.HasExited) { throw 'Single instance check failed' }
    Write-Host 'Installer, startup, WebView2, SQLite and single-instance checks passed.'
} finally {
    if (!$app.HasExited) { $app.Kill(); $app.WaitForExit() }
}
