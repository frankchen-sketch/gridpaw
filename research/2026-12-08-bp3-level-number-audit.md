# Brain Puzzle 3 关号跨版本错位审计（2026-12-08）

## 一句话结论

Brain Puzzle 3 有多个 build，**同一个任务的关号在不同来源之间完全不一致**（同一个关卡在五个站能编成 40/41/44/44/7）。这不是我们写错——站上 `e03d75b`（2026-11-24）是模拟器实拍 192 关、逐格 OCR 校准出来的真值——但用户搜的是任务原文，只靠关号匹配会把他们送到内容对不上的页，这是当前 CTR 分裂的直接原因。

## 证据：同一任务，各方关号对照

| 任务（屏幕原文） | 我们 | commonsensegamer | gamelevels | brain-puzzle-3.com | puzzlegamemaster | 其他 |
|---|---|---|---|---|---|---|
| Watch Sunrise（帮黑发男孩缓解疲劳） | **L44** | L42 | — | — | — | rgamereview L42 |
| Dog Fire Rescue（帮小狗灭火） | **L43** | L41 | — | — | — | — |
| Glow-Up Comeback（帮女孩换装） | **L28** | L43 | — | — | — | — |
| Polly the Parrot（帮鹦鹉收集饼干） | **L128** | L44 | L40 | L41 | L44 | showgamer L7 |
| Grandma's Filling | **L55** | L45 | — | — | — | — |
| Chimney Cooling（别让女孩被发现） | **L54** | L48 | — | — | — | — |
| Shark Crisis | **L53** | L49 | — | — | — | — |
| Ambiguous Campus | **L51** | L46 | — | — | — | — |
| Girl Dorm Cool（赶走丈夫前女友） | **L21** | — | L19 | L19 | L17 | aayyy L44 |

偏移从 -15（Glow-Up）到 +84（Polly），**没有任何固定规律**，因此不存在「按某个基准重新编号」的可行解。

## 已确认：我们的内容本身是对的

抽查 `Watch Sunrise` 我们的步骤与 commonsensegamer L42 逐条一致（拖饮料 → 薯片 → 麦克风 → 蓝色按钮 → 背包拖书 → 滑狗拖按摩机 → 耳机 → 花 → 上滑引擎盖 → 下滑遮阳板 → 喷雾）。**内容一致、只有编号不同。**

`e03d75b` 的做法（模拟器实拍 + OCR 真值表）比竞品凭印象写博客更可靠；`level-40` 页面上的 verify-note 也已写明「puzzlegamemaster 把这个场景编成不同的号」。

## 代价：重排打乱了已建立的「查询 ↔ URL」关联

GSC 实测，同一批词在重排（11-24）前后的落点与 CTR：

| 查询 | 重排前 11-10~11-23 | 重排后 11-25~12-06 |
|---|---|---|
| let customers adopt | L40 432imp / 48clk（CTR 11.1%） | L40 129imp / **2clk（CTR 1.6%）** |
| watch sunrise | L42 375imp / 53clk（14.1%） | L42 2imp / 0clk |
| relieve fatigue | L42 441imp / 68clk（15.4%） | L42 103imp / 10clk（9.7%） |
| chimney cooling | L48 364imp / 54clk（14.8%） | L48 62imp / 2clk（3.2%） |
| polly | L44 102imp / 10clk（9.8%） | L44 6imp / 1clk |

重排后 Google 仍把这些 URL 排给旧查询，但页面上已经是新任务的内容 → 用户不点。CTR 掉 5-7 倍。

URL Inspection 显示这批页在 **11-26 ~ 12-05 之间已被重新抓取**（L40 11-30、L42 11-29、L44 11-28、L46 11-26、L48 12-05、L17 11-29），说明 Google 已看到新内容，剩下的是重新分配排名的时间——这是 core update 之后最慢的一环。

注意：11-22 的断崖早于重排（11-24），所以**崩盘主因仍是 core update**；重排是叠加的第二层伤害，不是根因。

## 处置：已上线「关卡指纹卡」

24 个页（现有曝光 + CTR 明显低于位置期望的）在 Quick answer 下方加一张表：

```
Level          44
Level name     Watch Sunrise
Task on screen Help the black-haired boy relieve fatigue
Moves          13
Game           Brain Puzzle 3: Crazy Mind
```

下面一句：

> Level numbers shift between Brain Puzzle 3 builds — the same task can sit at a different number in another version, and the in-game level name sometimes does not match the room you see. Match on the task text above: if your Level 44 shows a different scene, search that task instead of the number.

这张表同时办三件事：① Google 能按任务原文精确匹配，不再靠关号猜；② 用户在不同 build 里遇到对不上的关号时知道怎么办（五个竞品都没做这件事，是差异化）；③ 结构化字段对 AI 助手引用友好（ChatGPT 已是本站第一真人渠道，~100/天 > Google organic 60-78/天）。

## 顺手修的不一致

`UnlockBar` 与 `/unlock-all/` 写着「Unlock all 137 levels」，但 11-24 重排后已扩到 188 页，枢纽页早已写 188，这两处漏了。已统一为 188。

## 待观察

- 指纹卡这批页 2-4 周内的 CTR 变化（对照组：未加卡的关卡页）
- Google 重新分配「查询 ↔ URL」的进度：`let customers adopt` 是否从 L40 迁到 L42
- 全量推广判断：若 24 页 CTR 有可测提升，再铺满 188 页

## 可复现命令

```bash
# 关号对照
for n in 40 41 42 43 44 45 46 47 48 49 50; do
  printf "L%-3s " $n
  grep -h 'const title' src/pages/brain-puzzle-3-level-$n/index.astro | sed 's/.*Answer: //;s/";//'
done

# 重排前后对比（需 gsc_client + KEY_GRIDPAW）
python3 ~/.hermes/cache/scratch/gp_post_renumber.py

# 加指纹卡（幂等，可重跑）
python3 ~/.hermes/cache/scratch/add_level_id.py 36 44 81 ...
```
