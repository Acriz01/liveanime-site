<div align="center">

[![LiveAnime: one picture, alive](media/share.jpg)](https://acriz01.github.io/liveanime-site/)

**[前往網站 / Visit the site](https://acriz01.github.io/liveanime-site/)**

</div>

這裡是 **LiveAnime** 的宣傳網站。LiveAnime 把一張動漫圖片變成頭尾相接的動畫，全部在自己的電腦上執行。工具本身還在開發，之後會開源。

網站有繁體中文、简体中文、English、日本語和한국어，用 GitHub Pages 直接顯示，不需要編譯。所有範例動畫都是用 LiveAnime 做的。

## 檔案

| 檔案 | 內容 |
|---|---|
| `index.html`、`soon.html` | 首頁；「開發中」頁 |
| `text.js` | 五種語言的全部文字 |
| `site.js` | 頁面的行為。**按鈕要連到哪裡，改最上面的 `LINKS`** |
| `glass.js` | 液態玻璃：邊緣的折射、跟著滑鼠走的亮邊 |
| `wall.js` | 背景的點陣桌布（WebGL） |
| `site.css` | 外觀 |
| `media`、`fonts` | 動畫和圖片；字型 |

- LiveAnime 公開之後，把 `LINKS` 的 `download` 和 `project` 填上網址就好，寫法在 `site.js` 裡。
- 字型只留下網站用到的字。改文字時用到新的字，會改用電腦內建的字型顯示。
- 玻璃邊緣的折射只有 Chrome、Edge 這類瀏覽器做得到。其他瀏覽器，還有跑不動的電腦，會自動改成霧面玻璃。
- 直接點兩下 `index.html` 也能看。這時需要 `local-media.js`，它只給自己的電腦用，不會放上 GitHub。

## English

This is the website of **LiveAnime**, a tool that turns one anime picture into a seamless loop on your own computer. LiveAnime itself is still being made and will be open source. The site is plain HTML, CSS and JavaScript with no build step; every animation on it was made with LiveAnime. The addresses behind the buttons are in `LINKS` at the top of `site.js`.

## License

The code is under the [MIT License](LICENSE), © 2026 Acriz Lu. The characters were generated with AI image tools. The fonts have their own license, see [fonts/OFL.txt](fonts/OFL.txt).
