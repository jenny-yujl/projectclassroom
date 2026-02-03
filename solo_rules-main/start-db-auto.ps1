param(
  [ValidateSet('mysql','postgresql')]
  [string]$db = '',            # 为空表示自动检测（DB_TYPE / DATABASE_URL / 默认mysql）
  [string]$database = '',
  [string]$host = '',
  [int]$extPort = 0,
  [string]$user = '',
  [string]$password = '',
  [switch]$forceContainer,
  [switch]$allowCollision,
  [string]$sessionId = ''
)

$ErrorActionPreference = 'Stop'

function Read-EnvValues {
  $envFiles = @('.env', '.env.local', '.env.development')
  $envValues = @{}
  foreach ($envFile in $envFiles) {
    if (Test-Path $envFile) {
      try {
        $lines = Get-Content $envFile
        foreach ($ln in $lines) {
          $line = $ln.Trim()
          if ($line -eq '' -or $line.StartsWith('#') -or $line.StartsWith(';')) { continue }
          if ($line -match '^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$') {
            $k = $matches[1]
            $val = $matches[2].Trim()
            $quoted = ($val.StartsWith('"') -and $val.EndsWith('"')) -or ($val.StartsWith("'") -and $val.EndsWith("'"))
            if (-not $quoted -and ($val -match '^(.*?)(?:\s*[#;].*)$')) { $val = $matches[1] }
            $envValues[$k] = $val.Trim()
          }
        }
      } catch {}
    }
  }
  return $envValues
}

function Normalize-DbType([string]$s) {
  if (-not $s) { return '' }
  $v = $s.Trim().ToLower()
  switch ($v) {
    'mysql' { return 'mysql' }
    'mariadb' { return 'mysql' }
    'postgres' { return 'postgresql' }
    'postgresql' { return 'postgresql' }
    default { return '' }
  }
}

# 决定使用哪种数据库
$selected = ''
if ($db) {
  $selected = Normalize-DbType $db
}

if (-not $selected) {
  $envValues = Read-EnvValues
  if ($envValues.ContainsKey('DATABASE_TYPE')) {
    $selected = Normalize-DbType $envValues['DATABASE_TYPE']
  }
  if (-not $selected -and $envValues.ContainsKey('DB_TYPE')) {
    $selected = Normalize-DbType $envValues['DB_TYPE']
  }
  if (-not $selected -and $envValues.ContainsKey('DATABASE_URL')) {
    $url = $envValues['DATABASE_URL']
    try {
      $uri = [System.Uri]$url
      $scheme = $uri.Scheme.ToLower()
      $selected = Normalize-DbType $scheme
    } catch {
      if ($url -match '^(\w+):\/\/') {
        $selected = Normalize-DbType $matches[1]
      }
    }
  }
}

if (-not $selected) {
  $selected = 'mysql'  # 默认回退到 mysql
}

Write-Host "[solo] 自动选择数据库类型: $selected" -ForegroundColor Cyan

# 组装需要转发的参数
$forward = @()
if ($database -ne '') { $forward += @('-database', $database) }
if ($host -ne '') { $forward += @('-host', $host) }
if ($extPort -ne 0) { $forward += @('-extPort', $extPort) }
if ($user -ne '') { $forward += @('-user', $user) }
if ($password -ne '') { $forward += @('-password', $password) }
if ($forceContainer) { $forward += '-forceContainer' }
if ($allowCollision) { $forward += '-allowCollision' }
if ($sessionId -ne '') { $forward += @('-sessionId', $sessionId) }

# 调用对应脚本
$scriptDir = $PSScriptRoot
if ($selected -eq 'mysql') {
  $target = Join-Path $scriptDir 'start-db.ps1'
} elseif ($selected -eq 'postgresql') {
  $target = Join-Path $scriptDir 'start-pg.ps1'
}

if (-not (Test-Path $target)) {
  Write-Host "[solo] 错误：找不到脚本 $target" -ForegroundColor Red
  exit 1
}

Write-Host "[solo] 执行: $([IO.Path]::GetFileName($target)) $($forward -join ' ')" -ForegroundColor DarkGray
& powershell -NoProfile -File $target @forward
exit $LASTEXITCODE