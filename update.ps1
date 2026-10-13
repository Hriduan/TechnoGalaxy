# Windows wrapper for the same checked, non-force-push update helper.
param([string]$Message = 'Update TechnoGalaxy')
Set-Location $PSScriptRoot
if (!(Get-Command bash -ErrorAction SilentlyContinue)) { throw 'Install Git for Windows, then run this helper with Git Bash available.' }
& bash ./update $Message
if ($LASTEXITCODE -ne 0) { throw "Update stopped safely (exit $LASTEXITCODE)." }
