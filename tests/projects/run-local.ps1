param(
  [Parameter(Mandatory)] [string] $PostgresBin,
  [switch] $Performance,
  [switch] $Schema,
  [string[]] $TestFilter = @()
)

$ErrorActionPreference = 'Stop'
$repo = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..\..'))
$bin = (Resolve-Path -LiteralPath $PostgresBin).Path
$root = [IO.Path]::Combine([IO.Path]::GetTempPath(), 'qa-projects-' + [Guid]::NewGuid().ToString('N'))
$cluster = Join-Path $root 'database'
$fixtures = Join-Path $root 'fixtures'
$databasePrefix = if ($Schema) { 'qa_projects_' } else { 'qa_identity_' }
$database = $databasePrefix + [Guid]::NewGuid().ToString('N').Substring(0, 12)

function Invoke-Checked([string] $File, [string[]] $Arguments) {
  & $File @Arguments
  if ($LASTEXITCODE -ne 0) {
    throw "Falha em $([IO.Path]::GetFileName($File)) (código $LASTEXITCODE)."
  }
}

function New-Key {
  $bytes = [Security.Cryptography.RandomNumberGenerator]::GetBytes(32)
  [Convert]::ToBase64String($bytes).TrimEnd('=').Replace('+','-').Replace('/','_')
}

$probe = [Net.Sockets.TcpListener]::new([Net.IPAddress]::Loopback, 0)
$probe.Start()
$databasePort = $probe.LocalEndpoint.Port
$probe.Stop()

$started = $false
Push-Location -LiteralPath $repo
try {
  New-Item -ItemType Directory -Path $root, $fixtures | Out-Null
  $node = Get-Command node.exe -ErrorAction Stop
  $preferred = Get-Command node.exe -All | Where-Object Source -Like '*CodexPrimaryRuntime*' | Select-Object -First 1
  if ($preferred) {
    $env:PATH = (Split-Path -Parent $preferred.Source) + ';' + $env:PATH
    $node = $preferred
  }
  $pnpm = (Get-Command pnpm.cmd -ErrorAction Stop).Source

  Invoke-Checked (Join-Path $bin 'initdb.exe') @('-D', $cluster, '-U', 'postgres', '-A', 'trust', '--encoding=UTF8', '--locale=C')
  Invoke-Checked (Join-Path $bin 'pg_ctl.exe') @('-D', $cluster, '-l', (Join-Path $root 'postgres.log'), '-o', "-h 127.0.0.1 -p $databasePort", '-w', 'start')
  $started = $true
  Invoke-Checked (Join-Path $bin 'createdb.exe') @('-h', '127.0.0.1', '-p', "$databasePort", '-U', 'postgres', $database)

  $env:DATABASE_URL = "postgresql://postgres@127.0.0.1:$databasePort/$database"
  $env:QA_IDENTITY_TEST_DATABASE_URL = $env:DATABASE_URL
  $env:QA_IDENTITY_FIXTURE_DIR = $fixtures
  $env:AUTH_BFF_KEY = New-Key
  $env:AUTH_TOKEN_KEY = New-Key
  $env:NEXT_TELEMETRY_DISABLED = '1'
  $env:QA_PROJECTS_PERFORMANCE = if ($Performance) { '1' } else { '0' }

  Invoke-Checked $pnpm @('--filter', '@qa/api', 'exec', 'prisma', 'migrate', 'deploy')
  if ($Schema) {
    $env:QA_PROJECTS_TEST_DATABASE_URL = $env:DATABASE_URL
    Invoke-Checked $pnpm @('--filter', '@qa/api', 'exec', 'vitest', 'run', 'src/database/projects-schema.integration.test.ts', 'src/requirements/requirements-matrix.integration.test.ts')
    Invoke-Checked $pnpm @('--filter', '@qa/api', 'exec', 'prisma', 'migrate', 'diff', '--from-config-datasource', '--to-schema', 'prisma/schema.prisma', '--exit-code')
    return
  }
  Invoke-Checked $node.Source @('tests/identity/prepare-fixtures.mjs')

  $env:AUTH_CAPTURE_DIR = Join-Path $fixtures 'delivery'
  $env:AUTH_CORPUS_MANIFEST = Join-Path $fixtures 'corpus/manifest.json'
  $env:AUTH_CORPUS_MANIFEST_SHA256 = (Get-FileHash -LiteralPath $env:AUTH_CORPUS_MANIFEST -Algorithm SHA256).Hash.ToLowerInvariant()

  $sql = @'
CREATE ROLE qa_projects_runtime LOGIN;
GRANT USAGE ON SCHEMA public TO qa_projects_runtime;
GRANT SELECT ON "Role", "Permission", "RolePermission" TO qa_projects_runtime;
GRANT SELECT, INSERT ON "AuditLog", "RequirementHistory", "TestCaseHistory" TO qa_projects_runtime;
GRANT SELECT, INSERT, UPDATE ON "CaseClassification", "CaseComplexity", "TestCase", "TestCaseRequirement" TO qa_projects_runtime;
GRANT SELECT, INSERT, DELETE ON "TestCaseStep" TO qa_projects_runtime;
GRANT SELECT, INSERT, UPDATE ON "TestPlan", "TestSuite", "TestSuiteItem" TO qa_projects_runtime;
GRANT SELECT, INSERT ON "TestPlanCycle", "TestPlanItem" TO qa_projects_runtime;
GRANT SELECT, INSERT, UPDATE ON "TestExecution", "TestExecutionStep", "TestExecutionInterval" TO qa_projects_runtime;
GRANT SELECT, INSERT ON "TestExecutionEvent" TO qa_projects_runtime;
GRANT SELECT, INSERT, UPDATE ON "User", "Invitation", "Session", "PasswordResetToken",
  "UserRole", "UserPermission", "Team", "TeamMember", "RateLimitBucket",
  "Project", "ProjectMember", "ProjectTeam", "ProjectModule", "Requirement",
  "RequirementBusinessRule", "RequirementAcceptanceCriterion", "ProjectSequence" TO qa_projects_runtime;
'@
  Invoke-Checked (Join-Path $bin 'psql.exe') @('-X', '-v', 'ON_ERROR_STOP=1', '-h', '127.0.0.1', '-p', "$databasePort", '-U', 'postgres', '-d', $database, '-c', $sql)
  $env:DATABASE_URL = "postgresql://qa_projects_runtime@127.0.0.1:$databasePort/$database"

  Invoke-Checked $pnpm (@('exec', 'playwright', 'test', '-c', 'playwright.projects.config.ts') + $TestFilter)
} finally {
  if ($started) {
    & (Join-Path $bin 'pg_ctl.exe') -D $cluster -w stop -m fast
  }
  Pop-Location
  if (Test-Path -LiteralPath $root) {
    $resolved = (Resolve-Path -LiteralPath $root).Path
    if ([IO.Path]::GetFullPath($resolved) -eq [IO.Path]::GetFullPath($root)) {
      Remove-Item -LiteralPath $resolved -Recurse -Force
    }
  }
}
