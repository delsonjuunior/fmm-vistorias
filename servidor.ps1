# Servidor local simples para testar o app no computador: http://localhost:8765
# -Cors: outra porta pode consultar este endereço, como no GitHub Pages. Serve para testar a mudança de endereço com duas portas
# js/casa.js sai sempre vazio: no computador, o app abre sem login, e as provas nunca falam com a conta de verdade. -CasaProva: sai com a conta de mentira das provas
param([int]$Porta = 8765, [switch]$Cors, [switch]$CasaProva)
$casa = $(if ($CasaProva) { "export const CASA = {`"url`":`"https://provaprovaprovaprova.supabase.co`",`"chave`":`"sb_publishable_provaprovaprova`",`"nome`":`"Empresa de Prova`"};" } else { 'export const CASA = null;' })
$raiz = $PSScriptRoot
$tipos = @{ '.html'='text/html; charset=utf-8'; '.js'='text/javascript; charset=utf-8'; '.css'='text/css; charset=utf-8'; '.svg'='image/svg+xml'; '.ttf'='font/ttf'; '.webmanifest'='application/manifest+json'; '.json'='application/json'; '.png'='image/png' }
$l = New-Object System.Net.HttpListener
$l.Prefixes.Add("http://localhost:$Porta/")
$l.Start()
Write-Host "FMM Engenharia em http://localhost:$Porta/"
while ($l.IsListening) {
  $ctx = $l.GetContext()
  $p = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
  if ($p -eq '') { $p = 'index.html' }
  $f = Join-Path $raiz $p
  $res = $ctx.Response
  if ((Test-Path $f -PathType Leaf) -and ((Resolve-Path $f).Path.StartsWith($raiz))) {
    $b = $(if ($p -eq 'js/casa.js') { [Text.Encoding]::UTF8.GetBytes($casa) } else { [IO.File]::ReadAllBytes($f) })
    $ext = [IO.Path]::GetExtension($f).ToLower()
    $res.ContentType = $(if ($tipos[$ext]) { $tipos[$ext] } else { 'application/octet-stream' })
    $res.Headers.Add('Cache-Control', 'no-cache')
    if ($Cors) { $res.Headers.Add('Access-Control-Allow-Origin', '*') }
    $res.OutputStream.Write($b, 0, $b.Length)
  } else { $res.StatusCode = 404 }
  $res.Close()
}
