param(
  [ValidateSet('mysql')]
  [string]$db = 'mysql',
  [string]$database = '',  # 空字符串表示自动检测
  [string]$host = '',
  [int]$extPort = 0,
  [string]$user = '',
  [string]$password = '',
  [switch]$forceContainer,
  [switch]$allowCollision,  # 允许数据库名冲突（不添加后缀）
  [string]$sessionId = ''   # 会话ID，用于生成稳定的唯一后缀
)

# AI智能检测数据库名称（如果用户未指定）
if ($database -eq '') {
  Write-Host "[solo] 自动检测项目数据库名称..." -ForegroundColor Cyan

  function Sanitize-DbName([string]$name) {
    if (-not $name) { return '' }
    $v = $name.Trim()
    if (($v.StartsWith('"') -and $v.EndsWith('"')) -or ($v.StartsWith("'") -and $v.EndsWith("'"))) {
      $v = $v.Substring(1, $v.Length - 2)
    }
    if ($v -match '^(.*?)(?:\s*[#;].*)$') { $v = $matches[1] }
    $v = $v.Trim()
    $v = ($v -replace '[^A-Za-z0-9_]', '_').ToLower()
    if ($v -match '^[0-9]') { $v = "db_$v" }
    return $v
  }

  function Check-DatabaseExists([string]$dbName, [string]$targetHost, [int]$targetPort, [string]$targetUser, [string]$targetPassword) {
    try {
      if ($targetHost -and $targetPort -and $targetUser -and $targetPassword) {
        # 检查外部实例
        $checkCmd = "mysql -h $targetHost -P $targetPort -u $targetUser -p$targetPassword -e \"SHOW DATABASES LIKE '$dbName';\""
        $result = & powershell -NoProfile -Command $checkCmd 2>$null
        return $result -match $dbName
      } else {
        # 检查容器实例
        $containerExists = & docker ps -q -f name=solo-mysql 2>$null
        if ($containerExists) {
          $result = & docker exec solo-mysql mysql -u root -ppassword -e "SHOW DATABASES LIKE '$dbName';" 2>$null
          return $result -match $dbName
        }
      }
    } catch {}
    return $false
  }

  function Generate-UniqueDbName([string]$baseName, [string]$targetHost, [int]$targetPort, [string]$targetUser, [string]$targetPassword, [string]$sessionId) {
    if ($allowCollision) { return $baseName }
    
    $originalName = $baseName
    $counter = 0
    
    # 如果提供了 sessionId，优先使用会话后缀
    if ($sessionId) {
      $sanitizedSessionId = ($sessionId -replace '[^A-Za-z0-9_]', '_').ToLower()
      $sessionName = "${baseName}_s${sanitizedSessionId}"
      if (-not (Check-DatabaseExists $sessionName $targetHost $targetPort $targetUser $targetPassword)) {
        Write-Host "[solo] 使用会话ID后缀: $sessionName" -ForegroundColor Cyan
        return $sessionName
      } else {
        Write-Host "[solo] 会话库名 '$sessionName' 已存在，将复用该数据库" -ForegroundColor Green
        return $sessionName
      }
    }
    
    # 首先检查原始名称
    if (-not (Check-DatabaseExists $baseName $targetHost $targetPort $targetUser $targetPassword)) {
      return $baseName
    }
    
    Write-Host "[solo] 检测到数据库名 '$baseName' 已存在，生成唯一名称..." -ForegroundColor Yellow
    
    # 生成带时间戳的名称
    $timestamp = Get-Date -Format "MMddHHmm"
    $timestampName = "${baseName}_${timestamp}"
    if (-not (Check-DatabaseExists $timestampName $targetHost $targetPort $targetUser $targetPassword)) {
      Write-Host "[solo] 使用时间戳后缀: $timestampName" -ForegroundColor Cyan
      return $timestampName
    }
    
    # 如果时间戳名称也冲突，添加计数器
    do {
      $counter++
      $uniqueName = "${baseName}_${timestamp}_${counter}"
    } while ((Check-DatabaseExists $uniqueName $targetHost $targetPort $targetUser $targetPassword) -and $counter -lt 100)
    
    if ($counter -ge 100) {
      # 最后手段：使用随机字符串
      $randomSuffix = -join ((65..90) + (97..122) | Get-Random -Count 4 | % {[char]$_})
      $uniqueName = "${baseName}_${randomSuffix}"
    }
    
    Write-Host "[solo] 生成唯一数据库名: $uniqueName" -ForegroundColor Cyan
    return $uniqueName
  }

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

  if ($envValues.ContainsKey('DB_NAME')) {
    $baseName = Sanitize-DbName $envValues['DB_NAME']
    if ($baseName) {
      Write-Host "[solo] 从 .env 检测到 DB_NAME: $baseName" -ForegroundColor Green
      $database = Generate-UniqueDbName $baseName $host $extPort $user $password $sessionId
    }
  }

  if (-not $database -and $envValues.ContainsKey('DATABASE_URL')) {
    $url = $envValues['DATABASE_URL']
    try {
      $uri = [System.Uri]$url
      $path = $uri.AbsolutePath.Trim('/')
      if ($path) {
        $rawDb = $path.Split('/')[-1]
        $baseName = Sanitize-DbName $rawDb
        if ($baseName) { 
          Write-Host "[solo] 从 DATABASE_URL 推断数据库名: $baseName" -ForegroundColor Green
          $database = Generate-UniqueDbName $baseName $host $extPort $user $password $sessionId
        }
      }
    } catch {
      if ($url -match '/([^/?#]+)(?:[?#].*)?$') {
        $baseName = Sanitize-DbName $matches[1]
        if ($baseName) { 
          Write-Host "[solo] 从 DATABASE_URL 推断数据库名: $baseName" -ForegroundColor Green
          $database = Generate-UniqueDbName $baseName $host $extPort $user $password $sessionId
        }
      }
    }
  }

  if (-not $database -and (Test-Path 'package.json')) {
    try {
      $packageJson = Get-Content 'package.json' -Raw | ConvertFrom-Json
      if ($packageJson.name) {
        $baseName = Sanitize-DbName $packageJson.name
        if ($baseName) { 
          Write-Host "[solo] 从 package.json 推断数据库名: $baseName" -ForegroundColor Green
          $database = Generate-UniqueDbName $baseName $host $extPort $user $password $sessionId
        }
      }
    } catch {}
  }

  if (-not $database) {
    $currentDir = Split-Path -Leaf (Get-Location)
    $baseName = Sanitize-DbName $currentDir
    Write-Host "[solo] 从项目目录名推断数据库名: $baseName" -ForegroundColor Yellow
    $database = Generate-UniqueDbName $baseName $host $extPort $user $password $sessionId
  }
} else {
  # 用户显式指定了数据库名，也检查冲突
  if (-not $allowCollision) {
    $originalDb = $database
    $database = Generate-UniqueDbName $database $host $extPort $user $password $sessionId
    if ($database -ne $originalDb) {
      Write-Host "[solo] 用户指定的数据库名 '$originalDb' 已存在，已调整为: $database" -ForegroundColor Yellow
    }
  }
}

Write-Host "[solo] Preparing database $db (目标数据库: $database) ..." -ForegroundColor Cyan

# 如果用户提供了外部MySQL连接信息，优先尝试外部连接（除非强制容器）
$useExternal = (-not $forceContainer) -and ($host -ne '' -and $extPort -ne 0 -and $user -ne '' -and $password -ne '')
if ($useExternal) {
  Write-Host "[solo] 检测到外部 MySQL 连接参数，优先尝试连接外部实例: $host:$extPort" -ForegroundColor Cyan
  try {
    $createDbCmd = "CREATE DATABASE IF NOT EXISTS $database CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
    $mysqlCmd = "mysql -h $host -P $extPort -u $user -p$password -e \"$createDbCmd\""
    $proc = Start-Process -FilePath "powershell" -ArgumentList "-NoProfile","-Command", $mysqlCmd -NoNewWindow -PassThru -Wait -ErrorAction Stop
    if ($proc.ExitCode -eq 0) {
      Write-Host "[solo] 已在外部 MySQL 实例中确保数据库存在，跳过容器流程。" -ForegroundColor Green
      Write-Host "\n连接信息 (MySQL 外部实例):" -ForegroundColor Green
      Write-Host "HOST=$host"
      Write-Host "PORT=$extPort"
      Write-Host "USER=$user"
      Write-Host "PASSWORD=******"
      Write-Host "DATABASE=$database"
      Write-Host "\n示例连接串:" -ForegroundColor Green
      Write-Host "mysql://$user:$password@$host:$extPort/$database"
      return
    } else {
      Write-Host "[solo] 外部实例创建数据库失败（退出码 $($proc.ExitCode)），将回退到容器方案。" -ForegroundColor Yellow
    }
  } catch {
    Write-Host "[solo] 外部实例连接/执行失败：$($_.Exception.Message)，将回退到容器方案。" -ForegroundColor Yellow
  }
}

# MySQL only
$service = 'mysql'
$container = 'solo-mysql'
$port = 3306

# Check if container already exists and is running
$containerExists = & docker ps -q -f name=$container 2>$null
$containerStopped = & docker ps -aq -f name=$container -f status=exited 2>$null

if ($containerExists) {
  Write-Host "[solo] 检测到 $container 容器已在运行中..." -ForegroundColor Green
  
  # Check if container is healthy
  $status = & docker inspect -f '{{.State.Health.Status}}' $container 2>$null
  if ($status -eq 'healthy') {
    Write-Host "[solo] 容器状态健康，跳过重新启动..." -ForegroundColor Green
    $skipStart = $true
  } else {
    Write-Host "[solo] 容器运行中但状态不健康，将重新启动..." -ForegroundColor Yellow
    & docker stop $container 1>$null 2>$null
    & docker rm $container 1>$null 2>$null
    $skipStart = $false
  }
} elseif ($containerStopped) {
  Write-Host "[solo] 检测到已停止的 $container 容器，正在重启..." -ForegroundColor Yellow
  & docker start $container 1>$null 2>$null
  $skipStart = $true
} else {
  Write-Host "[solo] 未检测到 $container 容器，将创建新容器..." -ForegroundColor Cyan
  $skipStart = $false
}

# Start with docker compose if needed
if (-not $skipStart) {
  Write-Host "[solo] Starting $service via docker compose..." -ForegroundColor Cyan
  $composeFile = "${PSScriptRoot}/docker-compose.db.yml"
  & docker compose -f $composeFile up -d $service

  if ($LASTEXITCODE -ne 0) {
    Write-Host "[solo] 启动失败，请检查 docker-compose.db.yml" -ForegroundColor Red
    exit 1
  }
}

# Wait for health check
Write-Host "[solo] 等待 $service 变为健康状态..." -ForegroundColor Cyan
$maxWait = 60
$elapsed = 0
while ($elapsed -lt $maxWait) {
  $status = & docker inspect -f '{{.State.Health.Status}}' $container 2>$null
  if ($status -eq 'healthy') { break }
  Start-Sleep -Seconds 2
  $elapsed += 2
}

if ($status -ne 'healthy') {
  Write-Host "[solo] 警告：$service 未在预期时间内变为 healthy，但可能已经可用。" -ForegroundColor Yellow
}

# 统一确保数据库存在（无论是新启动、重启或已在运行）
try {
  Write-Host "[solo] 确保数据库 '$database' 存在..." -ForegroundColor Cyan
  $createDbCmd = "CREATE DATABASE IF NOT EXISTS $database CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
  & docker exec $container mysql -u root -ppassword -e $createDbCmd 2>$null
  if ($LASTEXITCODE -eq 0) {
    Write-Host "[solo] 数据库 '$database' 已确保存在。" -ForegroundColor Green
  } else {
    Write-Host "[solo] 警告：无法确保数据库存在，可能需要手动创建。" -ForegroundColor Yellow
  }
} catch {
  Write-Host "[solo] 警告：尝试在容器中创建数据库时发生异常：$($_.Exception.Message)" -ForegroundColor Yellow
}

# Print connection info and sample env
Write-Host "\n连接信息 (MySQL):" -ForegroundColor Green
Write-Host "HOST=localhost"
Write-Host "PORT=$port"
Write-Host "USER=root 或 app_user"
Write-Host "PASSWORD=password"
Write-Host "DATABASE=$database"
Write-Host "\n示例连接串:" -ForegroundColor Green
Write-Host "mysql://root:password@localhost:$port/$database"
Write-Host "mysql://app_user:password@localhost:$port/$database"

Write-Host "\n[solo] 已启动本地 MySQL 容器。前后端保持本地开发/调试，只需把应用的 DB 连接指向上述连接串即可。" -ForegroundColor Cyan