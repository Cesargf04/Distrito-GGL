param([string]$Origen)
$ErrorActionPreference = 'Stop'
$Mapa = [ordered]@{
    'Main Menu.mp3' = 'inicio.mp3'
    'Freeway Version 1.mp3' = 'ciudad.mp3'
    'Roll The Dice.mp3' = 'dados.mp3'
    'Beach Version 2 (Intense).mp3' = 'tension.mp3'
    'Game Over.mp3' = 'derrota.mp3'
}
$Temporal = $null
try {
    Write-Host "Distrito GGL - Instalador local de musica" -ForegroundColor Cyan
    if (-not $Origen) {
        $Candidatos = @((Join-Path $PSScriptRoot 'musica monopoly.rar'), (Join-Path $HOME 'Downloads\musica monopoly.rar'), (Join-Path $HOME 'Downloads\musica monopoly'))
        $Origen = $Candidatos | Where-Object { Test-Path -LiteralPath $_ } | Select-Object -First 1
    }
    if (-not $Origen) { $Origen = Read-Host "Pega la ruta del RAR o de la carpeta de MP3 extraidos" }
    $Origen = $Origen.Trim().Trim('"').Trim("'")
    if (-not (Test-Path -LiteralPath $Origen)) { throw "No se encontro la ruta: $Origen" }
    $Item = Get-Item -LiteralPath $Origen
    if ($Item.PSIsContainer) { $Carpeta = $Item.FullName }
    elseif ($Item.Extension -ieq '.rar') {
        $Tar = Get-Command tar.exe -ErrorAction SilentlyContinue
        if (-not $Tar) { throw "Extrae el RAR con WinRAR y vuelve a ejecutar el instalador con la ruta de la carpeta extraida." }
        $Temporal = Join-Path ([System.IO.Path]::GetTempPath()) ('DistritoGGL-' + [guid]::NewGuid().ToString('N'))
        New-Item -ItemType Directory -Path $Temporal | Out-Null
        $Entradas = & $Tar.Source -tf $Item.FullName
        if ($LASTEXITCODE -ne 0) { throw "No se pudo leer el RAR. Extraelo con WinRAR y selecciona la carpeta." }
        foreach ($Entrada in $Entradas) {
            if ($Entrada -match '(^[/\\]|^[A-Za-z]:|(^|[/\\])\.\.([/\\]|$))') { throw "El RAR contiene una ruta no permitida." }
        }
        & $Tar.Source -xf $Item.FullName -C $Temporal
        if ($LASTEXITCODE -ne 0) { throw "No se pudo extraer el RAR. Usa WinRAR y selecciona la carpeta extraida." }
        $Carpeta = $Temporal
    } else { throw "Selecciona la carpeta de los MP3 o el archivo RAR original." }
    $Archivos = Get-ChildItem -LiteralPath $Carpeta -Recurse -File -Filter '*.mp3'
    $Copias = @()
    foreach ($Nombre in $Mapa.Keys) {
        $Coincidencia = $Archivos | Where-Object { $_.Name -ieq $Nombre -or $_.Name -ieq $Mapa[$Nombre] } | Select-Object -First 1
        if (-not $Coincidencia) { throw "Falta la pista: $Nombre. No se modificaron los archivos del juego." }
        $Copias += [pscustomobject]@{ Fuente = $Coincidencia.FullName; Destino = $Mapa[$Nombre] }
    }
    $Destino = Join-Path $PSScriptRoot 'assets\music'
    New-Item -Path $Destino -ItemType Directory -Force | Out-Null
    foreach ($Copia in $Copias) {
        $Ruta = Join-Path $Destino $Copia.Destino
        if ([System.IO.Path]::GetFullPath($Copia.Fuente) -ne [System.IO.Path]::GetFullPath($Ruta)) {
            Copy-Item -LiteralPath $Copia.Fuente -Destination $Ruta -Force
        }
        Write-Host ("OK  " + $Copia.Destino) -ForegroundColor Green
    }
    Write-Host "Listo. Reinicia npm start y actualiza el navegador con Ctrl+F5. Los MP3 quedan excluidos de Git por defecto." -ForegroundColor Green
    exit 0
} catch {
    Write-Host $_.Exception.Message -ForegroundColor Red
    exit 1
} finally {
    if ($Temporal -and (Test-Path -LiteralPath $Temporal)) { Remove-Item -LiteralPath $Temporal -Recurse -Force -ErrorAction SilentlyContinue }
}
