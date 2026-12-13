# Windows PowerShell 5.1 or later. Installs only for the signed-in user.
param([string]$NodePath)
$ErrorActionPreference = 'Stop'
$node = if ($NodePath) {
    $candidate = Get-Item -LiteralPath $NodePath
    if ($candidate.Name -ne 'node.exe' -or $candidate.PSIsContainer) { throw '找不到 Node.js 启动程序。' }
    $candidate.FullName
} else { (Get-Command node.exe -CommandType Application | Select-Object -First 1).Source }
if ([int]((& $node --version).TrimStart('v').Split('.')[0]) -lt 24) {
    throw '请先安装 Node.js 24 或更新版本。'
}
$desk = (Get-Item -LiteralPath (Join-Path $PSScriptRoot 'desk.mjs')).FullName
$source = Join-Path $PSScriptRoot 'DesktopStart.cs'
$compiler = @('Framework64', 'Framework') | ForEach-Object {
    Join-Path $env:SystemRoot "Microsoft.NET\$_\v4.0.30319\csc.exe"
} | Where-Object { Test-Path -LiteralPath $_ -PathType Leaf } | Select-Object -First 1
if (-not $compiler) { throw '找不到 Windows 自带的 .NET Framework 编译器。' }

$folder = Join-Path $env:LOCALAPPDATA 'HCII1103\Study2\Launcher'
[void][IO.Directory]::CreateDirectory($folder)
$exe = Join-Path $folder 'DesktopStart.exe'
& $compiler /nologo /target:winexe /optimize+ /codepage:65001 /reference:System.Windows.Forms.dll "/out:$exe" $source
if ($LASTEXITCODE -ne 0) { throw '启动程序编译失败，未更新桌面快捷方式。' }

$desktop = [Environment]::GetFolderPath('DesktopDirectory')
$file = Join-Path $desktop '潮汐方舟实验工作台.lnk'
$shell = New-Object -ComObject WScript.Shell
$link = $shell.CreateShortcut($file)
$link.TargetPath = $exe
$link.Arguments = '"{0}" "{1}" desktop' -f $node, $desk
$link.WorkingDirectory = $PSScriptRoot
$link.IconLocation = (Join-Path $env:SystemRoot 'System32\shell32.dll') + ',15'
$link.WindowStyle = 1
$link.Description = '双击打开本机 Study 2 实验平台'
$link.Save()
$saved = $shell.CreateShortcut($file)
if ($saved.TargetPath -ne $exe -or $saved.Arguments -ne $link.Arguments) {
    throw '桌面快捷方式核对失败。'
}
Write-Output "已更新桌面快捷方式　$file"
