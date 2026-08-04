$root = 'C:\Users\ADMIN\Downloads\project\dist'
$listener = [System.Net.HttpListener]::new()
$listener.Prefixes.Add('http://localhost:8081/')
$listener.Start()

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $requestPath = $context.Request.Url.AbsolutePath.TrimStart('/')
    if ([string]::IsNullOrWhiteSpace($requestPath)) {
      $requestPath = 'index.html'
    }

    $filePath = Join-Path $root $requestPath
    if ((Test-Path $filePath) -and -not (Get-Item $filePath).PSIsContainer) {
      $bytes = [System.IO.File]::ReadAllBytes($filePath)
      switch ([System.IO.Path]::GetExtension($filePath).ToLowerInvariant()) {
        '.html' { $context.Response.ContentType = 'text/html' }
        '.js' { $context.Response.ContentType = 'application/javascript' }
        '.css' { $context.Response.ContentType = 'text/css' }
        '.json' { $context.Response.ContentType = 'application/json' }
        '.png' { $context.Response.ContentType = 'image/png' }
        '.jpg' { $context.Response.ContentType = 'image/jpeg' }
        '.jpeg' { $context.Response.ContentType = 'image/jpeg' }
        '.svg' { $context.Response.ContentType = 'image/svg+xml' }
        '.ico' { $context.Response.ContentType = 'image/x-icon' }
        default { $context.Response.ContentType = 'application/octet-stream' }
      }
      $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    } else {
      $indexPath = Join-Path $root 'index.html'
      $bytes = [System.IO.File]::ReadAllBytes($indexPath)
      $context.Response.ContentType = 'text/html'
      $context.Response.OutputStream.Write($bytes, 0, $bytes.Length)
    }

    $context.Response.Close()
  }
}
finally {
  $listener.Stop()
}
