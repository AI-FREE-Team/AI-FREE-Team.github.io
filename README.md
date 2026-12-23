# AI . FREE Team 官方網站（`ai-free-team.github.io`）

> **傳道、授業、解惑，以 AI 為師 · Free Your Limits!**  
> 智悠科技有限公司（AI . FREE Team）官方主站：**開源 AI 學習資源 × 企業 AI 轉型與商業方案**，純靜態 HTML/CSS/JS + JSON 驅動，可直接推送至 `AI-FREE-Team/AI-FREE-Team.github.io` 取代原官網。

## 5 大獨立分頁架構

- **`index.html`**（首頁）：品牌雙軌 Hero、小悠肖像與觀點輪播、精選學習影音、網站資源索引
- **`lessons.html`**（線上學習）：置頂 **Hahow 系統化深度課程**（LLM 實戰攻略與學習 AI 一把抓），下方為 **YouTube 實戰與科普影音牆 ＋ 劇院播放燈箱（Modal）**（3 大系列分類、搜尋、排序與章節跳轉）
- **`opensource.html`**（學習資源）：十年 GitHub 開源專案庫（含 `Lecture_Notebooks` 與 23+ 專案）＋ 整合版 **Skill Hub**（一鍵複製與下載 `SKILL.md`、`AGENTS.md`、`mcp_config.json`、`SOUL.md`）
- **`sources.html`**（參考資源）：AI 產業相關核心平台、開源框架、MCP 開放標準、產業趨勢報告與安全治理參考資料
- **`solutions.html`**（企業方案）：**01 技術顧問 → 02 企業內訓 → 03 產品推廣與代言**、合作推進四步驟，直連商務信箱（`AI.Free.Team@gmail.com`）與 Facebook 粉專私訊
- **`404.html`**：GitHub Pages 自訂 404 導引頁，承接舊官網失效連結平滑導流回新站

## 本機預覽

```bash
python -m http.server 8000
```

開啟瀏覽器造訪 `http://localhost:8000`。

## 部署至 `AI-FREE-Team/AI-FREE-Team.github.io`

本專案 100% 採用純靜態相對路徑（`./`），零編譯步驟：
1. 若需保留原官網的子資料夾（例如 `/course`、`/posts`、`/blog.html`），推檔時保留該目錄即可零斷鏈過渡。
2. 將本專案的 `index.html`、`lessons.html`、`opensource.html`、`sources.html`、`solutions.html`、`404.html`、`assets/`、`css/`、`js/`、`data/` 推至 `AI-FREE-Team/AI-FREE-Team.github.io` 的 `main` 分支即正式上線。
3. 後續每發布新 YouTube 影片，只需更新 `data/episodes.json` 並 `git push` 即可自動上架！
