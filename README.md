# xbp

## マイハングル

`de12/my-hangul.html` は、会話形式で韓国語を練習するページです。ハングルを入力する代わりに、会話中に出る選択肢をクリックして回答できます。ローカルサーバーを起動し、`http://127.0.0.1:8000/my-hangul.html` を開いてください。返信・次の問題の生成には `OPENAI_API_KEY` が必要で、OpenAI APIの利用料金が発生する場合があります。会話履歴はページを開いている間だけ保持します。

## 今日の編みものギャラリー

`de12/knit-trends.html` は、公開された編み物投稿を公式埋め込みで表示するローカルギャラリーです。投稿画像はダウンロード・転載せず、投稿元と作者のリンクを残します。ChatGPT APIのWeb検索で見つけたReddit、Instagram、Pinterestの投稿を紹介します。検索結果が少ない日は掲載数も少なくなり、人気の数値が確認できない場合は流行と断定しません。

Python 3がインストールされているWindowsで、リポジトリのルートからPowerShellで一度セットアップします。スクリプトがAPIキーを非表示で尋ね、ユーザー環境変数とWindowsタスクスケジューラに毎朝9時（PCのローカル時刻）の更新を登録します。

```powershell
powershell -ExecutionPolicy Bypass -File .\de12\setup_daily_update.ps1
```

セットアップの最後に初回分も取得します。手動で再取得するときは、`OPENAI_API_KEY` が利用できるPowerShellで `python -B .\de12\update_knit_trends.py` を実行してください。検索・紹介文の生成にはOpenAI APIの利用料金が発生する場合があります。

ギャラリーは `http://127.0.0.1:8000/knit-trends.html` で開けます。表示用のローカルサーバーは別のPowerShellで `python .\de12\server.py` を起動します。タスクスケジューラの更新はPCが起動し、ネット接続されている必要があります。PCが9時に停止・スリープ中なら、可能な場合は次回起動時に実行されます。更新結果はこのPC上だけに保存され、公開サイトへは自動配信されません。APIキーはユーザー環境変数に保存し、GitやHTMLに入れず、ログにも記録しません。

編み物ギャラリーの検証は次のコマンドで実行できます。

```powershell
python -m unittest discover -s de12
```