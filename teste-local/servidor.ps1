# ORST - servidor de TESTE no seu PC (nao precisa instalar nada nem ser administrador)
# Abre o Hub em http://localhost:5500 usando os arquivos desta pasta.
# Para parar: feche esta janela.
$ErrorActionPreference = 'Stop'
trap { Write-Host ""; Write-Host "ERRO: $_" -ForegroundColor Red; Read-Host "Tire um print desta janela e aperte Enter para fechar"; exit 1 }
$raiz  = Split-Path -Parent $PSScriptRoot
$porta = 5500
# Cada sistema vem da pasta do repositorio dele, ao lado do orst-hub
$sistemas = @{}
foreach ($s in 'implantacao','financas','planner') {
  $f = Join-Path (Split-Path -Parent $raiz) "orst-$s\$s.html"
  if (Test-Path $f -PathType Leaf) { $sistemas[(Join-Path $raiz "$s.html")] = $f }
}
$tipos = @{
  '.html'='text/html; charset=utf-8'; '.js'='application/javascript; charset=utf-8'; '.json'='application/json; charset=utf-8'
  '.css'='text/css; charset=utf-8'; '.png'='image/png'; '.jpg'='image/jpeg'; '.jpeg'='image/jpeg'; '.svg'='image/svg+xml'
  '.ico'='image/x-icon'; '.webmanifest'='application/manifest+json'; '.txt'='text/plain; charset=utf-8'
}
$ouvinte = New-Object System.Net.Sockets.TcpListener([System.Net.IPAddress]::Loopback, $porta)
try { $ouvinte.Start() } catch {
  Write-Host "A porta $porta ja esta em uso - o teste provavelmente ja esta aberto em outra janela." -ForegroundColor Yellow
  Start-Process "http://localhost:$porta/"
  Start-Sleep 4; exit
}
Write-Host ""
Write-Host "  TESTE ORST ligado em http://localhost:$porta/" -ForegroundColor Green
Write-Host "  Pasta: $raiz"
foreach ($f in $sistemas.Values) { Write-Host "  Sistema: $f" }
Write-Host "  Para desligar, feche esta janela."
Write-Host ""
Start-Process "http://localhost:$porta/"
# O navegador abre conexoes de reserva sem pedir nada: elas esperam na fila, sem travar as outras
$fila = New-Object System.Collections.ArrayList
while ($true) {
  while ($ouvinte.Pending()) { [void]$fila.Add(@{ c = $ouvinte.AcceptTcpClient(); t = Get-Date }) }
  $vez = $null
  foreach ($x in @($fila)) {
    if ($x.c.Available -gt 0) { $vez = $x; break }
    if (((Get-Date) - $x.t).TotalSeconds -gt 20) { $x.c.Close(); $fila.Remove($x) }
  }
  if (-not $vez) { Start-Sleep -Milliseconds 10; continue }
  $fila.Remove($vez)
  $cli = $vez.c
  try {
    $rede = $cli.GetStream()
    $rede.ReadTimeout = 3000
    $leitor = New-Object System.IO.StreamReader($rede)
    $linha = $leitor.ReadLine()
    while (($l = $leitor.ReadLine()) -ne $null -and $l -ne '') { }
    if (-not $linha) { $cli.Close(); continue }
    $caminho = [Uri]::UnescapeDataString(($linha.Split(' ')[1]).Split('?')[0])
    if ($caminho.EndsWith('/')) { $caminho += 'index.html' }
    $arq = [System.IO.Path]::GetFullPath((Join-Path $raiz $caminho.TrimStart('/')))
    $externo = $sistemas[$arq]
    if ($externo) { $arq = $externo }
    if (($externo -or $arq.StartsWith($raiz)) -and (Test-Path $arq -PathType Leaf)) {
      $corpo = [System.IO.File]::ReadAllBytes($arq)
      $tipo = $tipos[[System.IO.Path]::GetExtension($arq).ToLower()]; if (-not $tipo) { $tipo = 'application/octet-stream' }
      $cab = "HTTP/1.1 200 OK`r`nContent-Type: $tipo`r`nContent-Length: $($corpo.Length)`r`nCache-Control: no-store`r`nConnection: close`r`n`r`n"
    } else {
      $corpo = [System.Text.Encoding]::UTF8.GetBytes('Nao encontrado')
      $cab = "HTTP/1.1 404 Not Found`r`nContent-Type: text/plain`r`nContent-Length: $($corpo.Length)`r`nConnection: close`r`n`r`n"
    }
    $b = [System.Text.Encoding]::ASCII.GetBytes($cab)
    $rede.Write($b, 0, $b.Length); $rede.Write($corpo, 0, $corpo.Length); $rede.Flush()
  } catch { } finally { $cli.Close() }
}
