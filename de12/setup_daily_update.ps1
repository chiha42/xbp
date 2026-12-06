$ErrorActionPreference = "Stop"

$projectDirectory = Split-Path -Parent $PSScriptRoot
$scriptPath = Join-Path $PSScriptRoot "update_knit_trends.py"
$pythonCommand = Get-Command python -ErrorAction SilentlyContinue
if (-not $pythonCommand) {
    throw "Python 3 was not found. Install Python and check PATH."
}

$secureKey = Read-Host "OpenAI API key (input is hidden)" -AsSecureString
$keyPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureKey)
try {
    $apiKey = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($keyPointer)
    if ([string]::IsNullOrWhiteSpace($apiKey)) {
        throw "The API key is empty."
    }
    [Environment]::SetEnvironmentVariable("OPENAI_API_KEY", $apiKey, "User")
    $env:OPENAI_API_KEY = $apiKey
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($keyPointer)
    Remove-Variable secureKey, keyPointer, apiKey -ErrorAction SilentlyContinue
}

$taskName = "XBP-Knit-Trends-Daily"
$action = New-ScheduledTaskAction `
    -Execute $pythonCommand.Source `
    -Argument "-B `"$scriptPath`"" `
    -WorkingDirectory $PSScriptRoot
$trigger = New-ScheduledTaskTrigger -Daily -At (Get-Date -Hour 9 -Minute 0 -Second 0)
$settings = New-ScheduledTaskSettingsSet `
    -StartWhenAvailable `
    -ExecutionTimeLimit (New-TimeSpan -Minutes 20)
Register-ScheduledTask `
    -TaskName $taskName `
    -Action $action `
    -Trigger $trigger `
    -Settings $settings `
    -Description "Search public crochet posts and update the local gallery daily." `
    -Force | Out-Null

Write-Host "Daily 9:00 update task registered: $taskName"
Write-Host "Fetching the first set of posts now..."
& $pythonCommand.Source -B $scriptPath
if ($LASTEXITCODE -ne 0) {
    Write-Warning "The scheduled task is registered, but the first update failed. Check the update log under %LOCALAPPDATA%\XBP\KnitTrends."
}
Write-Host "Check the task's last run result in Windows Task Scheduler."
