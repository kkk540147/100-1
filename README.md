# 100万円消耗戦 スマホ向けブラウザアプリ v1

## 概要
スマホブラウザで遊べる「100万円消耗戦」の静的Webアプリです。

## 遊び方
1. `index.html` をブラウザで開く
2. 「AI対戦」または「2人対戦」を選ぶ
3. 1万円以上、残金以下の金額を提示する
4. 相手より多い金額を出した方が1勝
5. 提示額は勝敗に関係なく消滅
6. 先に3勝した側が勝利し、残金が賞金

## GitHub Pagesで公開する場合
1. GitHubで新規リポジトリを作る
2. このフォルダ内のファイルをアップロードする
3. Settings → Pages を開く
4. Branch を `main`、Folder を `/root` にして保存
5. 表示されたURLをiPhoneのSafariで開く

## ファイル構成
- index.html
- style.css
- app.js
- manifest.json
- sw.js
- README.md
