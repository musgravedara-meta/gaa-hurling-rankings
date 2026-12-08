# Checks site/data/results.csv for mistakes before publishing.
# Usage:  powershell -ExecutionPolicy Bypass -File tools\validate-results.ps1
# Exit code 0 = no errors (warnings are allowed), 1 = errors found.
param([string]$Csv = (Join-Path $PSScriptRoot '../site/data/results.csv'),
      [string]$Counties = (Join-Path $PSScriptRoot '../site/data/counties.json'))

$rows = Import-Csv -Path $Csv -Encoding UTF8
$known = (Get-Content $Counties -Raw -Encoding UTF8 | ConvertFrom-Json).PSObject.Properties.Name | Where-Object { $_ -notlike '_*' }
$comps = 'Munster SHC','Leinster SHC','All-Ireland SHC','Joe McDonagh Cup','NHL Div 1A','NHL Div 1B','NHL Div 1 KO','NHL Div 2A'
$leagueOnly = 'Derry','Donegal','Mayo','Tyrone'   # rated games skip these; listed so they aren't flagged
$errors = 0; $warnings = 0; $seen = @{}
function Report($level, $line, $msg) {
  if ($level -eq 'ERROR') { $script:errors++ } else { $script:warnings++ }
  Write-Host ("{0,-7} line {1,4}: {2}" -f $level, $line, $msg)
}

$i = 1
foreach ($r in $rows) {
  $i++
  $tag = "$($r.date) $($r.home) v $($r.away)"
  if ($r.date -notmatch '^\d{4}-\d{2}-\d{2}$') { Report ERROR $i "bad date '$($r.date)' (use YYYY-MM-DD) [$tag]" }
  else { try { [void][datetime]::ParseExact($r.date, 'yyyy-MM-dd', $null) } catch { Report ERROR $i "date doesn't exist '$($r.date)' [$tag]" } }
  foreach ($s in 'home_score','away_score') {
    if ($r.$s -notmatch '^\d+-\d+$') { Report ERROR $i "bad $s '$($r.$s)' (use goals-points, e.g. 1-22) [$tag]" }
  }
  if ($r.home -eq $r.away) { Report ERROR $i "home and away are the same county [$tag]" }
  foreach ($t in $r.home, $r.away) {
    if ($known -notcontains $t -and $leagueOnly -notcontains $t) { Report WARN $i "county '$t' isn't in counties.json (typo, or add it there) [$tag]" }
  }
  if ($comps -notcontains $r.competition) { Report WARN $i "unknown competition '$($r.competition)' (it will get weight 1) [$tag]" }
  if ($r.neutral -notmatch '^(true|false)$') { Report ERROR $i "neutral must be true or false, got '$($r.neutral)' [$tag]" }
  $key = "$($r.date)|$((@($r.home, $r.away) | Sort-Object) -join '|')"
  if ($seen.ContainsKey($key)) { Report ERROR $i "duplicate of line $($seen[$key]) [$tag]" } else { $seen[$key] = $i }
  if ($r.notes) { Report NOTE $i "$($r.notes) [$tag]" }
}

Write-Host ""
Write-Host "$($rows.Count) rows checked: $errors error(s), $warnings warning/note(s)."
if ($errors -gt 0) { exit 1 } else { exit 0 }
