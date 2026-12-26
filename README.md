# 認識多元的世界

三段 3D 第一人稱體驗，讓國中生走進三位同學的一天，感受每個人接收世界的方式都不一樣，再想想環境和身邊的人可以怎麼調整。

線上體驗：https://diverse.spedmix.com

（舊網址 https://chuoneone.github.io/diverse-world/ 會自動轉到新網址。）

## 內容

網站本體都在 `public/`。根目錄的四個 `.html` 只負責把舊網址轉到新網址。

| `public/` 裡的檔案 | 內容 |
|---|---|
| `index.html` | 遊戲主選單、選擇關卡、暖身、給帶領的老師 |
| `loud-day.html` | 世界太大聲的一天：聲音、光線、字面理解、計畫改變 |
| `focus-day.html` | 分心的第一天：注意力被拉走、記不住交代、衝動 |
| `reading-day.html` | 小安的開學日：平常和大家一樣；讀、寫、算時比較慢、比較費力，用說的就很好 |
| `lib/kit-core.js` | 共用 3D 引擎：光影、反射、泛光、感官特效、自動調整畫質 |
| `lib/kit-people.js` | 人物外型與動作 |
| `lib/kit-world.js` | 教室、黑板、桌椅、樹木等場景零件 |
| `lib/quest.js` | 畫面上方的任務條和方向箭頭，三關共用 |
| `lib/voice.js`、`voice/` | 播放預錄的人聲；沒有音檔的句子會改用瀏覽器內建語音 |

## 想改編？

歡迎自由改編，直接 fork 或 clone 即可，不需要安裝任何東西。

```bash
git clone https://github.com/chuoneone/diverse-world.git
cd diverse-world/public
python -m http.server 8000
```

打開 http://localhost:8000 就能看到。

### 發布成自己的網站

1. 在 GitHub 按 **Fork**。
2. 把 `public/` 裡的檔案搬到根目錄，蓋掉原本的四個轉址頁；各頁開頭的 `canonical`、`og:` 網址改成自己的。
3. Settings → Pages，Source 選 `main` 分支、`/ (root)`，一分鐘左右就會上線。

用 Cloudflare 的話，把 `wrangler.jsonc` 的網域改成自己的，再執行 `npx wrangler deploy`（push 不會自動部署）。

### 修改前先知道

- 沒有建置步驟，改完重新整理就能看到。四個頁面共用 `lib/`，改 `lib/` 會同時影響全部。
- 人聲用 edge-tts 預錄。改了台詞要重錄：`pip install edge-tts`，再執行 `python tools/build_voice.py`（只錄新的句子，斷線就再跑一次）。
- three.js 0.149 已放在 `lib/`；中文字體從 Google Fonts 載入，需要連網。
- 網址加 `?q=low`、`?q=mid`、`?q=high` 可以固定畫質。
- 關卡的「已完成」記錄只存在使用者自己的瀏覽器（`localStorage`），不會上傳任何資料。

### 改編時請保留的原則

這不是授權條件，是創作時的初衷，請改編的人盡量維持：

- **不貼標籤**：不在遊戲中指名特定的障別或診斷，只描述感受和需要。
- **看見環境**：讓玩的人看到「環境調整」帶來的差別，而不是把困難歸給個人。
- **問本人**：提醒玩的人，每個人都不一樣，想了解就問本人。

## 授權與出處標示

本作品以 [CC BY 4.0（姓名標示 4.0 國際）](https://creativecommons.org/licenses/by/4.0/deed.zh_TW) 授權，完整條款見 [`LICENSE`](LICENSE)。你可以分享、改編、用於教學或商用，只要註明出處並說明是否有修改。

建議的出處寫法：

> 改編自「認識多元的世界」（chuoneone，https://github.com/chuoneone/diverse-world），CC BY 4.0。

第三方項目維持各自的授權：three.js（MIT）、Noto Sans TC、Iansui、LXGW WenKai TC（SIL Open Font License）。

## 注意

遊戲中的人物和情境都是虛構的，只模擬部分經驗，不能代表任何一個人，也不能用來判斷別人。
