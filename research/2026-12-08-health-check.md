# gridpaw 体检报告 · 2026-12-08

> 触发：法老「把 gridpaw 接入 GFS？这是唯一一个过了 AdSense 的，想继续维护做收益 —— 把 AdSense 开起来、数据同步给 seo agent、做一轮体检」。
> 三条都做了。本文件是体检底档；执行状态在 `STATUS.md`。

## 一句话结论

**站没坏，是被 11 月 core update 按住了。** 技术面全绿（10/10 抽页仍在索引、sitemap 1,040 URL、robots/canonical 无异常），但全站曝光 **-92%**、核心页均位从 3-4 掉到 5-23。广告已排除嫌疑（关 13 天零恢复），AdSense 手动位已恢复并上线（`96eb95f`）。现在唯一还在长的真人渠道是 ChatGPT（~100/天），已经超过 Google organic（60-78/天）。

---

## 一、Google 侧：曝光被砍 92%，不是去索引

### 日级拐点（GSC `sc-domain:gridpaw.com`）

| 日期 | clicks | impressions | CTR | 均位 |
|---|---:|---:|---:|---:|
| 11-13 | 801 | 15,636 | 5.12% | 4.79 |
| 11-17 | 712 | 12,431 | 5.73% | 4.65 |
| 11-18 | 1,071 | 17,941 | 5.97% | 4.58 |
| 11-19 | 1,107 | 19,155 | 5.78% | 4.61 |
| **11-20（峰）** | **1,207** | **22,484** | 5.37% | 4.61 |
| 11-21 | 676 | 13,279 | 5.09% | 4.25 |
| **11-22（崩）** | **74** | **1,438** | 5.15% | 3.25 |
| 11-25 | 41 | 1,037 | 3.95% | 5.53 |
| 12-01 | 30 | 1,029 | 2.92% | 6.86 |
| 12-03 | 24 | 1,154 | 2.08% | 4.37 |
| 12-06 | 40 | 1,186 | 3.37% | 6.40 |

一天之内 clicks 1,207 → 74（-94%），**impressions 22,484 → 1,438（-93.6%）**，而 CTR 同一时刻没塌（5.37% → 5.15%）。
**曝光和点击同时断崖、CTR 不变 = 谷歌不再把我们排到前面，不是我们写的东西没人点。**
11-22 之后连续 17 天低位（24~51 clicks/天），12-08 比上周同日还低 49%。

### 页面级：不是某几个页被罚，是全站被按住

正常期（11-13~11-20，8 天）vs 现在（11-29~12-06，8 天）：

| | clicks | impressions |
|---|---:|---:|
| 正常期 | 5,735 | 110,004 |
| 现在 | 263 | 9,097 |
| 变化 | **-95.4%** | **-91.7%** |

跌幅最大的 10 页：

| 页面 | clicks 前→后 | imp 前→后 | 均位 前→后 |
|---|---|---:|---|
| /brain-puzzle-3-level-45/ | 259→11 | 2,810→113 | 3.2→7.9 |
| /brain-puzzle-3-level-33/ | 221→6 | 2,247→188 | 3.3→4.3 |
| /brain-puzzle-3-level-36/ | 231→20 | 2,540→383 | 3.5→4.5 |
| /the-loop-past-answers/ | 217→11 | 4,715→30 | 4.8→3.2 |
| **/brain-puzzle-3-answers/**（hub） | 184→4 | 4,407→72 | **5.8→23.4** |
| /meowdoku-guide/ | 158→1 | 6,502→23 | 7.1→9.3 |
| /brain-puzzle-3-level-42/ | 150→3 | 1,891→117 | 3.2→5.9 |
| /brain-puzzle-3-level-17/ | 128→6 | 1,748→235 | 3.5→5.5 |
| /brain-puzzle-3-level-48/ | 123→3 | 1,495→104 | 3.5→6.1 |
| /brain-puzzle-3-level-29/ | 112→0 | 1,289→45 | 3.9→5.1 |

形态读法：
- **几乎每一页都掉**，不是个别页被罚 → 站级信号，不是页面级问题。
- **均位普遍 +1~+3**，个别 +18（hub 页 5.8→23.4）→ 排名下滑，不是去索引。
- 现在还能拿点击的页（BP3 level 36/11/45、R&E ch2-l12 排 2.2）说明索引和抓取都正常。

### 不是去索引（10/10 抽页实测）

GSC URL Inspection：

| 页面 | 状态 |
|---|---|
| / | Submitted and indexed |
| /brain-puzzle-3-answers/ | Submitted and indexed |
| /brain-puzzle-3-level-36/ | Submitted and indexed |
| /brain-puzzle-3-level-45/ | Submitted and indexed |
| /the-loop-past-answers/ | Submitted and indexed |
| /meowdoku-guide/ | Submitted and indexed |
| /rooms-and-exits/chapter-2-level-12/ | Submitted and indexed |
| /amochiroom/ | Submitted and indexed |
| /brain-teasers-for-adults/ | Submitted and indexed |
| /japanese-logic-puzzles/ | Submitted and indexed |

sitemap 状态（GSC）：5 个 sitemap 全部 `Valid`，主 sitemap 1,040 URL，最近下载 12-08 06:16。
**页面在索引里、sitemap 正常、技术面无异常 → 剩下唯一解释是排名权重被下调。**

### 时间线对账

- 11-20 20:41 AdSense 自动广告上线
- 11-22 起断崖
- 11-24 22:03 November 2026 core update 结案
- 11-25 16:54 全站物理零广告（实验）
- 11-25 → 12-08：**13 天零广告，一次像样的恢复都没有**（最高 51 clicks/天）
- 12-07 官方 status dashboard：December 2026 core update 仍是 preannounced，未开始 rollout

结论：**广告无罪**（零广告 13 天零恢复）；**是 November core update 把 gridpaw 的排名打下来了**，且两周过去没有回弹迹象。12 月还有一轮 preannounced 的 core update 没落地，观察窗继续开着。

---

## 二、AdSense：零广告实验结案，手动位已恢复上线

### 结论依据

原判据（写死在 STATUS.md）：零广告后 bp3 organic 回到 ≥300/天 = 广告是主因；仍在 ~100 = core update 最终态。
实测：11-21 峰 1,171 → 11-25 124 → 12-01~12-08 **60-78/天**，13 天无恢复 → **判为 core update 最终态，广告嫌疑排除**。
用户本次指令即拍板：恢复。

### 恢复范围（保守，只回有 3 个 unit id 的手动位）

| 位 | slot id | 规格 | 状态 |
|---|---|---|---|
| rail left | 3408078063 | 160×600 桌面侧栏 | ✅ 恢复 |
| rail right | 1600172373 | 160×600 桌面侧栏 | ✅ 恢复 |
| incontent | 6686471388 | 300×250 正文内 | ✅ 恢复 |
| sticky / top / mobilefoot | 无 id | 728×90 / 320×50 / 300×250 | 不恢复（历史从未建 unit） |
| AUTO（自动广告，代码侧） | — | — | **保持 false** |

`ADSENSE_AUTO` 保持 false 的理由：自动广告能真出货的只剩「页内横幅」，而它在这批答案/攻略短页上实测 0% 可见率（11-21 报表 35 展示 / $0.01）；「锚定」压手机首屏被否、「穿插」全屏插页是永久禁令。

> ⚠ 代码侧 `AUTO=false` **不等于后台自动广告关了**。后台实测（12-08）：gridpaw.com「自动广告 = 启用、自动优化 = 停用」。loader 一回来 Google 仍会自动插页内位。当前**不主动关**（多一个出货口，且 play surface 不加载 loader 所以棋盘页安全），若要绝对干净请去后台点掉。

### 线上线下实测

部署 `96eb95f`（1113 页，`deploy:safe` 五关全绿，sw.js 指纹一致，IndexNow 200，GSC sitemap 重提交 204）：

| 页面 | loader | ins | slot id |
|---|---:|---:|---|
| /brain-puzzle-3-level-36/ | 1 | 2 | left + right + incontent |
| /brain-teasers-for-adults/ | 1 | 2 | 同上 |
| /brain-puzzle-3-answers/ | 1 | 1 | left + right |
| /（首页） | 0 | 0 | — |
| /kenken/solver/ | 0 | 0 | — |
| /akari/ | 0 | 0 | — |

play surface 零广告守住了（首页 / kenken solver / akari 三个代表页 loader 与 ins 全 0）；pictomino 静态副本 `gp-ads.js` 同步恢复侧栏 id。

### 后台状态

| 项 | 值 |
|---|---|
| gridpaw.com 审批状态 | **准备就绪** |
| Ads.txt | **已授权** |
| 自动广告 | 启用（历史延续，11-20 上线至今） |
| 自动优化 | 停用 |
| furriq.com | ⚠ **需要注意 · 低价值内容 · Ads.txt 未找到**（另一个站，不影响 gridpaw，但同账号下挂着） |

---

## 三、现在的真实流量结构（PVUV 7d，12-02~12-08）

站没死，只是入口换了：**PV 12,474 / sessions 8,966 / UV 1,806（clean 1,652）**，bounce 79.3%，均时长 41.6s。30 天：PV 51,105 / UV 7,979 / sessions 30,874。

### 来源

| 来源 | PV | 备注 |
|---|---:|---|
| direct | 9,120 | clean 只有 688 → 大头是爬虫/预渲染 |
| **chatgpt.com** | — | **660 sessions，第 2 大来源** |
| google.com | — | 515 sessions |
| bing.com | 103 | 69 sessions |
| duckduckgo.com | 85 | 47 sessions |
| pinterest / yahoo / ecosia | 13-14 | 长尾 |

### GA4 渠道趋势（45 天）

| 渠道 | 11 月中 | 12-01~12-08 |
|---|---|---|
| Organic Search | 11-21 峰 **1,171** | **60~78/天** |
| AI 助手（AI Assistants） | ~48 → 100+ | **~100/天，稳定** |

**AI 助手流量已经超过 Google organic，成为第一真人渠道。** 这是这次体检最有战略价值的一条：Google 排名被 core update 按住之后，ChatGPT 推荐成了唯一还在长、且不受我们控制之外的变量影响的入口。

---

## 四、技术面（全绿）

| 项 | 实测 |
|---|---|
| build | 1113 页，9.6s，无报错 |
| 部署 | `deploy:safe` 五关全绿；sw.js 指纹 96eb95f 与本地一致 |
| robots.txt | 全站 Allow，无 Disallow |
| canonical | 抽页全部自指 |
| meta robots | 抽页无 noindex |
| sitemap | 5 个全 Valid；主 sitemap 1,040 URL；lastmod 真实分布（7 天 3 / 30 天 978 / 90 天 47） |
| ads.txt | `google.com, pub-5225990079437405, DIRECT, f08c47fec0942fa0` ✅ |
| 索引 | 10/10 抽页 Submitted and indexed |
| play surface 零广告 | 9/9 页面 loader=0、ins=0 |

**技术面没有任何可修的东西。** 这很重要：说明体检出来的问题只能是内容/权威度层面，不是「哪里配错了」。

---

## 五、待修清单（按优先级）

seo agent 自动判据（本轮新增站级断崖判据后）产出的条目：

| 优先级 | 问题 | 为什么 |
|---|---|---|
| **P0** | 站级断崖：近 7 天点击 225、日均曝光 1,129，只有 28 天日均 7,380 的 **15%** | 全站被 core update 按住；改 title 救不了，要谈内容质量与站级信号 |
| **P0** | `/brain-puzzle-3-answers/` 均位 5.8→23.4 | BP3 流量中枢页，掉到第 3 页；hub 页失守等于整个关卡簇失去入口 |
| **P1** | `/meowdoku-guide/` 曝光 6,502→23（-99.6%） | 单页掉得比全站更狠，位置 7.1→9.3 看着不多但曝光没了，说明被挤出了主要 SERP 变体 |
| **P1** | 8 个内容页 CTR 只有站内中位数一半：`/meowdoku-guide/` 2.6%、`/the-loop-puzzle/` 0.2%、`/arrows-puzzle-walkthrough/` 1.5%、`/arrows-puzzle/` 1.3%、`/rotate-rings/` 2.2%、R&E ch1-l5 1.7%、ch1-l6 1.4%、ch2-l21 2.1% | 位置还在但没人点 = title/description 问题，这批是**现在就能改、成本最低**的 |
| **P2** | 收录缺口：Amochi 133 关卡页 + R&E 24/61 未收录 | 爬取预算问题（11-25 已有结论），是全站级信号修复的配套 |
| **P2** | ChatGPT 渠道是唯一增长点但未做 GEO 优化 | AI 助手 ~100/天已经第一；问答结构、FAQ、事实可引用性都还没按 GEO 做过 |
| **P3** | furriq.com AdSense「低价值内容 + Ads.txt 未找到」 | 另一个站，同账号；不修可能影响账号整体健康度 |

### 对 P0 的现实判断（不粉饰）

core update 打下来之后，**没有「技术性修复」能让排名回去**。能做的只有：持续补真正有价值的内容、把 hub 页和簇内互链做扎实、把 CTR 问题页的 title 改对、把未收录页推进索引。**恢复周期以月计，不以周计。** 12 月还有一轮 core update 没落地，落地时可能再动一次，别在落地前后做归因。

---

## 六、收益预期（老实说）

11-21 的「$0.50/天」是在 676 clicks/天、约 3,800 AdSense 展示/天 的口径下。
现在：GSC 30-40 clicks/天 + AI ~100 真人/天 + direct 干净 ~98/天 → 真人页面浏览大约原来的 1/4~1/5。
**预期恢复广告后 $0.1-0.2/天量级**，也就是每月几美元。这不是「开起来就有钱」，是「先把已经过了审核的变现通道保持活着，等排名回来」。

短期真要提高收入，只有两条：① 把 CTR 问题页的 title 改对（8 页，成本最低）；② 按 GEO 做 ChatGPT 渠道的承接页（唯一增长中的渠道）。

---

## 附：可复现命令

```bash
# GA4 organic 日级（主真源）
bash ~/.hermes/scripts/gridpaw-organic-reality.sh

# 页面级对比（本报告第 1 节下半）
HTTPS_PROXY=http://127.0.0.1:33210 ~/workspace/email-automation/.venv/bin/python \
  ~/.hermes/cache/scratch/gp_health_gsc.py

# SEO agent 体检（含站级断崖判据）
python3 ~/.hermes/scripts/gfs-seo-agent.py --site gridpaw.com

# 线上广告验证
for u in brain-puzzle-3-level-36/ brain-teasers-for-adults/ "" kenken/solver/; do
  curl -s -A "curl/8.7.1" "https://gridpaw.com/$u" | grep -c 'pagead2.googlesyndication.com'
done
```
