# GridPaw — Agent Rules

## 首页改版契约（2026-11-25 冻结，动首页前必读）

首页有冻结合同，不是自由设计任务。**动 `src/pages/index.astro` / 首屏 / 任何首页 section 之前，先读 skill `gridpaw-home-redesign`**（`.hermes/skills/gridpaw-home-redesign/SKILL.md`，已 trust）。

- 合同：`docs/design-v8/CONTRACT.md`（v1.0 FROZEN，31 条 + 3 子条）+ `FROZEN.md`（md5 清单 + 勘误 E1）
- 落地路径：`docs/design-v8/PRODUCTION-PLAN.md`
- 三条最容易踩的：①首页原本没引 `tokens.css`（`--fs-hero` 等全是空）②`--gp-sand` 不是 #E8DDD0，`--gp-parchment` 才是 ③h1 是 SEO 资产，可以变可见但**不许改字**
- GEO 骨架：`llms.txt`（必须有 `## Key facts`）/ `SEOHead.astro` 的 JSON-LD / `robots.txt` 的 AI bot 名单 + `Content-Signal`。**改 Content-Signal 等于改对外政策，要法老点头**

## 项目定位
猫主题日式逻辑谜题游戏站。13 款游戏：11 款引擎游戏（Shikaku 首页 / Akari / Kakuro / Nonogram / Nurikabe / KenKen / Binary / Star Battle / Hashi / Slitherlink / Murder Sudoku，引擎在 `src/lib/`，部分在 `puzzle-core/` 子目录，编译到 `public/*-engine.js`）+ 2 款无独立引擎游戏（Pictomino 纯静态 `public/pictomino/`；Meowdoku=全 Astro 页 `src/pages/meowdoku/` + `/meowdoku-guide/` + `/meowdoku/levels/`，组件 `MeowdokuPlay.astro` + 数据 `src/data/meowdoku-levels.json`）+ 2 个第三方游戏攻略/可玩页（Amochiroom 133 关答案页 `src/pages/amochiroom/`，其可玩版在 `/amochiroom/play/`）+ **1 款自研平面图谜题 `public/floorplan/`**（Room Sort floor plan，60 关由 `scripts/gen-floorplan-levels.mjs` 生成即带解，挂 `/room-sort-game-online/` 品类页，2026-11-25 换体）。**Crazy Cleanup 已于 2026-11-25 下线**（20 关数据不可通关，不再修，全路径 301 → `/room-sort-game-online/`）。Astro 5.x 静态站 + Cloudflare Pages 部署。

## 怎么跑

```bash
pnpm install
pnpm run dev            # localhost:4321
pnpm run build          # 引擎编译 + pagefind 索引
pnpm run verify         # 提交前：oxlint + 约定闸门 + 改动文件全规则
pnpm run preflight      # 开工/收工各一次（只读）：分支 + ahead/behind + 残留分类
pnpm run deploy:safe    # ✅ 唯一部署入口：三前置查 → build → deploy --branch main → IndexNow → 线上自检
```

- **部署只有一条路**：干活各回各家 commit+push 分支；部署权归 main worktree（`git rev-parse --abbrev-ref HEAD` 确认在 main）→ `git merge` 所有在飞分支 → `pnpm run deploy:safe`。六条并行铁律、preview 陷阱、wrangler 凭据（`scripts/cf-auth.sh` + API Token）、IndexNow、边缘缓存 404 → **`docs/AGENT-REFERENCE.md`「怎么跑」全文**
- 裸 `pnpm run deploy` 不含 build 且不过闸，只在你完全清楚后果时用

## 会话开工 / 收工预检（2026-11-19 定，多会话并行必备）
每次会话开工与收工各跑一次 `pnpm run preflight`（= `bash scripts/session-preflight.sh`，只读）：打印分支、与 origin/main 的 ahead/behind、工作区残留分类、其它 worktree 的独有 commit。三条硬规则：
1. **残留分三类，不许一锅端**：我的改动（按路径 `git add`，**禁 `add -A` / `add .`**，会端进别人的密钥和半成品）／别人的 WIP（不碰、不扫进 commit、不动它的 index）／生成物（`.astro/`、`*.generated.*`、`gp-build.js`、`llms-full.txt`、`dist/` → 还原，别提交）。
2. **main worktree 不许带独有 commit 过夜**：任何人推了 origin/main，主 worktree 立刻 `git fetch && git merge --ff-only origin/main`；合不上就是分叉，当天处理——14:00 的 loop cron 一旦 ff 失败就断更。
3. **feature 分支禁止直推 main**：`git push origin <feature>:main` 与 main 非快进 push 都由 `scripts/hooks/pre-push` 拦（装一次 `pnpm run hooks:install`，软链进 `.git/hooks`，同机所有 worktree 生效）。上生产只有一条路：主 worktree `git merge <分支>` → `pnpm run deploy:safe`。破例需显式 `ALLOW_PUSH_BRANCH_TO_MAIN=1` / `ALLOW_HISTORY_REWRITE=1`，并在 STATUS.md 记一句。

## 技术栈
- Astro 5.x (静态输出) + TypeScript
- Shikaku 引擎：`src/lib/puzzle-engine.ts` → `public/puzzle-engine.js`
- Akari 引擎：`src/lib/akari-engine.ts` → `public/akari-engine.js`
- Pictomino：纯静态 HTML（`public/pictomino/game.html`）
- PWA：`public/sw.js`（network-first HTML + SWR 静态，`stamp-sw.mjs` 构建期版戳，/api 与跨域全旁路）+ `gp-install.js` 安装提示 + `offline.astro` 离线壳；打点 sw_registered/install_* 双管道 GA4+D1
- 分享：胜利弹窗统一三按钮（📋 Copy / 𝕏 Share / 👽 Reddit），事件 `share_copy/share_twitter/share_reddit`。Akari+Shikaku 在 astro 页内，Kakuro/Nonogram/Nurikabe 在各自 `public/*/demo.html` 的 winOverlay 里
- SEOHead：`src/components/SEOHead.astro`（从 site-config.ts 读 GA4/Clarity）
- 搜索：pagefind
- llms.txt：索引 `public/llms.txt` 手维护；`public/llms-full.txt` = `scripts/gen-llms-full.mjs` 构建期生成（build 链内 astro build 前跑，`public/*.txt` 忽略规则已盖，不入库）
- IndexNow：`scripts/indexnow-ping.mjs`（key 自动从 `public/<key>.txt` 探测，不硬编码；Bing Webmaster 已注册）。默认提交 sitemap-index；**`--from-git <ref>` 按 git diff 推精确变更页**（`src/pages/**/*.astro` → 页面 URL，共享组件/动态路由改动自动追加 sitemap 兜底），部署脚本已接入；`--dry-run` 只打印不发请求。判据：改动来源若含 `components/` `layouts/` `lib/`，具体受影响页不在 diff 里，靠 sitemap + `sitemap-lastmod.mjs` 的 lastmod 引导抓取
- 部署：Cloudflare Pages（域名 gridpaw.com）

## 关键约定（全文见 `docs/AGENT-REFERENCE.md`）

- **Astro 内联 script 不被 Vite 打包**——引擎必须 `<script is:inline src="...">`
- **外部 iframe 一律 click-to-load facade**（裸 YouTube iframe 实测让页面 load 931ms→9,462ms）；写法与三条硬约束见参考文件
- **trailingSlash: 'always'**；首页支持 `?embed=1`
- **游戏卡内容列 ≤840px**（160×600 侧栏广告契约，超宽页面棋盘右列会被广告层吃点击）
- **广告现役 = AdSense**，判据唯一真源 `src/lib/ad-policy.ts`；新增 play surface 必须同步 `PLAY_SURFACES`/`PLAY_PREFIXES`（构建期 `check-play-surfaces.mjs` 对账）。Adsterra 已撤除不回来
- **games 数组两处维护**：`GameSwitcher.astro` + `GameNav.astro`，`check-nav-consistency.mjs` 构建期对账
- 多语言页照 `src/pages/de/`、`pt-br/` 先例（扁平 astro + `<html lang>` + hreflang 三连）

## 站点结构
```
src/pages/
  index.astro                    ← Shikaku 游戏（首页，主排名页）
  akari/index.astro              ← Akari 游戏
  brain-teasers-for-adults/      ← 内容页
  logic-puzzle-grid/             ← 内容页
  japanese-logic-puzzles/        ← 内容页
  number-grid-puzzle/            ← 内容页
  sitemap（三层，别搞混）：
    @astrojs/sitemap 自动生成 sitemap-index.xml → sitemap-0.xml（主站 URL）
    public/sitemap.xml 手维护，直接列 sitemap-0.xml + pictomino-sitemap.xml ← GSC 提交的就是它
    public/pictomino-sitemap.xml 覆盖 pictomino 子站
    ⚠️ 索引不得嵌套索引；sitemap 与 canonical 的尾斜杠极性见 SEO-INDEXING.md
public/
  pictomino/                     ← Pictomino 纯静态 HTML 游戏
  puzzle-engine.js / akari-engine.js  ← 编译后的引擎
```

## 301 旧域名
规则在 CF Dashboard 各旧域名 zone 下维护（Redirect Rules），**仓库内无 `_worker.js`**。
- 新增规则时：精确规则必须排在 catch-all 之前
- 映射表 + 运行态实测核对表 → `REDIRECTS.md`
- 旧域名未决问题与当前状态 → `STATUS.md`

## 分析工具
- GA4: G-4FWP61DJCC（Property ID: 552793510）
- Clarity: yd0fauosa4
- IndexNow key: 见 `public/<key>.txt`（文件名即 key，`scripts/indexnow-ping.mjs` 自动探测）。**不要写进本文件——仓库是 public**
- 详见 ASSETS.md

## 内容页规范
skill `seo-content-writing`：TDK 字符限制、CTA 全英文、禁止伪造 Schema、FAQ + BreadcrumbList 必备。

## Related Skills
- `seo-content-writing` — 内容页写作规范
- `webcafe-kd` — 哥飞 KD 查询
- `seo-keyword-roi-calculator` — 关键词 ROI 计算
- `game-event-tracking` — GA4 游戏事件打点（track() 模式、gtag IIFE 坑）
