# xbp

## かぎ針編み図メーカー

編み図メーカーはOpenAI APIを使うため、`de12`内のローカルサーバー経由で起動します。Python 3が必要です。

Windows PowerShellでAPIキーを環境変数に設定してから、サーバーを起動します。

```powershell
$secureKey = Read-Host "OpenAI API key" -AsSecureString
$keyPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secureKey)
try {
    $env:OPENAI_API_KEY = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($keyPointer)
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($keyPointer)
}
Remove-Variable secureKey, keyPointer
python .\de12\server.py
```

ブラウザーで `http://127.0.0.1:8000/amigurumi.html` を開いてください。終了するときはサーバーのPowerShell画面で `Ctrl+C` を押します。APIキーをHTMLやJavaScript、Gitに追加しないでください。

サーバーの入力検証テストは、リポジトリのルートから次のコマンドで実行できます。

```powershell
python -m unittest discover -s de12
```