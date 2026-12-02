// crazy-cleanup 20 关可解性离线验证（不改游戏逻辑，只复刻规则跑模拟）
//
// 规则来源＝public/crazy-cleanup/assets/engine.js（逐行对照，行号固定）：
//   tap()            230-255  buried = it.b.some(j => alive[j])；有开放桶且未被压 → 收进桶；
//                             无开放桶 → 进托盘（freeSlot<0 就什么都不发生）；被压 → 抖一下拒收（钳子除外）
//   collectArrive()  184-195  have[idx]++，够 need 立刻结算
//   completeBucket() 196-205  桶完成 → done，openQ 移除，全完成=赢，否则 openNext()
//   stashArrive()    206-212  放进托盘；托盘 6 格全满 → 500ms 后 loseGame()（即第 6 件一放就死）
//   openNext()       174-183  从「未完成、未开、且 cat 与已开桶都不同」的桶里**随机**挑一个；
//                             开新桶时调 returnStashFor(cat)
//   returnStashFor() 213-229  托盘里与该 fam+cat 匹配的**一件**放回场上
//
// 结论口径：托盘实际只有 5 格可用（第 6 件判负），每关跑多轮随机桶序，
// 记录成功率 / 死时已清件数 / 托盘峰值。
//
// 用法：node scripts/verify-crazy-cleanup-solvable.mjs [--runs 200] [--level 17]

import fs from "node:fs";
import path from "node:path";

const PACK_DIR = path.join(process.cwd(), "public/crazy-cleanup/packs");
const argv = process.argv.slice(2);
const argOf = (k, d) => {
	const i = argv.indexOf(k);
	return i >= 0 ? argv[i + 1] : d;
};
const RUNS = Number(argOf("--runs", "200"));
const ONLY = argOf("--level", null);
const TRAY = 6; // engine init(): stash = new Array(CFG.tray || 6)；packs 里 config.tray 也是 6
const MAX_SAFE_TRAY = TRAY - 1; // 第 TRAY 件一进托盘就判负 → 实际可用 5

// ---------- 读取关卡 ----------
export function loadPack(seq) {
	const f = path.join(PACK_DIR, `level-${String(seq).padStart(2, "0")}.js`);
	const win = {};
	// packs 是 `window.__PACK = {...}`，锁死不给它别的全局
	new Function("window", fs.readFileSync(f, "utf8"))(win);
	return win.__PACK;
}

// ---------- 静态结构 ----------
export function buildLevel(pack) {
	const items = pack.items;
	const buckets = pack.buckets;
	const n = items.length;
	// rev[j] = 被 j 压住的件（j 移走它们才露出来）；cover[i] = 还压着 i 的活件数
	const rev = Array.from({ length: n }, () => []);
	const cover0 = new Int16Array(n);
	items.forEach((it, i) => {
		const b = it.b || [];
		cover0[i] = b.length;
		for (const j of b) rev[j].push(i);
	});
	const famBuckets = new Map(); // fam -> [bucketIdx]
	buckets.forEach((b, i) => {
		if (!famBuckets.has(b.fam)) famBuckets.set(b.fam, []);
		famBuckets.get(b.fam).push(i);
	});
	return {
		items,
		buckets,
		n,
		rev,
		cover0,
		famBuckets,
		nb: buckets.length,
		total: buckets.reduce((s, b) => s + b.need, 0),
		freeStart: items.filter((it) => !it.b || !it.b.length).length,
	};
}

// ---------- 一局的状态与规则 ----------
export function newRun(L) {
	return {
		alive: new Uint8Array(L.n).fill(1),
		cover: Int16Array.from(L.cover0),
		openQ: [],
		have: new Int16Array(L.nb),
		done: new Uint8Array(L.nb),
		doneCount: 0,
		stash: [], // 只存件下标，null 表示空槽
		pliers: 3,
		collected: 0,
		inBucket: new Set(), // 至少进过一次桶的件（被 returnStashFor 放回再收算同一件）
		trayPeak: 0,
		result: null, // 'win' | 'lose'
	};
}
const stashCount = (s) => s.stash.filter((x) => x !== null).length;

function kill(s, L, i) {
	s.alive[i] = 0;
	for (const k of L.rev[i]) s.cover[k]--;
}
function revive(s, L, i) {
	s.alive[i] = 1;
	for (const k of L.rev[i]) s.cover[k]++;
}

function returnStashFor(s, L, cat) {
	for (let k = 0; k < s.stash.length; k++) {
		const i = s.stash[k];
		if (i === null) continue;
		const it = L.items[i];
		if (s.openQ.some((bi) => L.buckets[bi].fam === it.f && L.buckets[bi].cat === cat)) {
			s.stash[k] = null;
			revive(s, L, i);
			return i;
		}
	}
	return -1;
}

function openNext(s, L, rng, chooser) {
	const usedCats = new Set(s.openQ.map((k) => L.buckets[k].cat));
	const cand = [];
	for (let i = 0; i < L.nb; i++) {
		if (s.done[i] || s.openQ.includes(i) || usedCats.has(L.buckets[i].cat)) continue;
		cand.push(i);
	}
	if (!cand.length) return null;
	const ni = chooser ? chooser(cand, s, L) : cand[Math.floor(rng() * cand.length)];
	s.openQ.push(ni);
	returnStashFor(s, L, L.buckets[ni].cat);
	return ni;
}

function complete(s, L, pos, rng, chooser) {
	const bi = s.openQ[pos];
	s.done[bi] = 1;
	s.doneCount++;
	s.openQ.splice(pos, 1);
	if (s.doneCount === L.nb) {
		s.result = "win";
		return;
	}
	openNext(s, L, rng, chooser);
}

function collect(s, L, i, rng, chooser) {
	const pos = s.openQ.findIndex((bi) => L.buckets[bi].fam === L.items[i].f);
	kill(s, L, i);
	s.collected++;
	s.inBucket.add(i);
	const bi = s.openQ[pos];
	s.have[bi]++;
	if (s.have[bi] >= L.buckets[bi].need) complete(s, L, pos, rng, chooser);
}

function toTray(s, L, i) {
	// engine: stashArrive → 放满 6 格即判负
	const slot = s.stash.indexOf(null);
	if (slot >= 0) s.stash[slot] = i;
	else s.stash.push(i);
	kill(s, L, i);
	const cnt = stashCount(s);
	s.trayPeak = Math.max(s.trayPeak, cnt);
	if (cnt >= TRAY) s.result = "lose";
}

export function startRun(s, L, rng, chooser) {
	openNext(s, L, rng, chooser);
	openNext(s, L, rng, chooser);
}

// ---------- 策略 ----------
const pickOne = (arr, rng) => arr[Math.floor(rng() * arr.length)];

function openFams(s, L) {
	const set = new Set();
	for (const bi of s.openQ) set.add(L.buckets[bi].fam);
	return set;
}

function collectibles(s, L) {
	const fams = openFams(s, L);
	const out = [];
	for (let i = 0; i < L.n; i++) {
		if (s.alive[i] && s.cover[i] === 0 && fams.has(L.items[i].f)) out.push(i);
	}
	return out;
}

function stashables(s, L) {
	const fams = openFams(s, L);
	const out = [];
	for (let i = 0; i < L.n; i++) {
		if (s.alive[i] && s.cover[i] === 0 && !fams.has(L.items[i].f)) out.push(i);
	}
	return out;
}

// 贪心：能收就收（随便收）；收不了就从能拾起的无主件里随便挑一件进托盘
function stepGreedy(s, L, rng, chooser) {
	const c = collectibles(s, L);
	if (c.length) {
		collect(s, L, pickOne(c, rng), rng, chooser);
		return true;
	}
	const st = stashables(s, L);
	// 贪心就是「有件就搬」——搬到第 6 件时引擎自己判负（这才是真实玩家里最快的一种死法）
	if (st.length) {
		toTray(s, L, pickOne(st, rng));
		return true;
	}
	return false;
}

// 启发式：能收就收（优先凑满）；必须挖时挑「露出的件最多、其中能立刻收的最多」的那件
function stepHeuristic(s, L, rng, chooser) {
	const c = collectibles(s, L);
	if (c.length) {
		const fams = openFams(s, L);
		void fams;
		let best = c[0];
		let bestScore = -1;
		for (const i of c) {
			const bi = s.openQ.find((k) => L.buckets[k].fam === L.items[i].f);
			const score =
				(s.have[bi] + 1 >= L.buckets[bi].need ? 100 : 0) +
				s.have[bi] / L.buckets[bi].need +
				rng() * 0.01;
			if (score > bestScore) {
				bestScore = score;
				best = i;
			}
		}
		collect(s, L, best, rng, chooser);
		return true;
	}
	const st = stashables(s, L);
	if (st.length && stashCount(s) < MAX_SAFE_TRAY) {
		const fams = openFams(s, L);
		const parked = new Map(); // fam -> 托盘里已停几件
		for (const idx of s.stash) {
			if (idx === null) continue;
			const f = L.items[idx].f;
			parked.set(f, (parked.get(f) || 0) + 1);
		}
		let best = st[0];
		let bestScore = Number.NEGATIVE_INFINITY;
		for (const i of st) {
			const f = L.items[i].f;
			let freed = 0;
			let freedCol = 0;
			for (const k of L.rev[i]) {
				if (s.alive[k] && s.cover[k] === 1) {
					freed++;
					if (fams.has(L.items[k].f)) freedCol++;
				}
			}
			// 这族以后还会开几次桶。returnStashFor 每次开桶只把托盘里同族的**一件**放回场上，
			// 所以「停进去之后托盘里同族件数」不能超过「还会开桶次数」，否则多出来的永远回不来、
			// 该族永远凑不满 → 这一关已经不可能赢。
			const openings = (L.famBuckets.get(f) || []).filter(
				(bi) => !s.done[bi] && !s.openQ.includes(bi),
			).length;
			const already = parked.get(f) || 0;
			const stranded = already + 1 > openings ? 1 : 0;
			const score = (stranded ? -1000 : 0) + 10 * freedCol + 2 * freed + openings + rng() * 0.5;
			if (score > bestScore) {
				bestScore = score;
				best = i;
			}
		}
		toTray(s, L, best);
		return true;
	}
	// 钳子兜底：还能塞进托盘就强搬一件被压的（engine 里钳子就是这条路）
	if (s.pliers > 0 && stashCount(s) < MAX_SAFE_TRAY) {
		const buried = [];
		for (let i = 0; i < L.n; i++) if (s.alive[i] && s.cover[i] > 0) buried.push(i);
		if (buried.length) {
			s.pliers--;
			toTray(s, L, pickOne(buried, rng));
			return true;
		}
	}
	return false;
}

// 随机基线：所有合法动作等概率
function stepRandom(s, L, rng, chooser) {
	const acts = [];
	for (const i of collectibles(s, L)) acts.push(["c", i]);
	if (stashCount(s) < MAX_SAFE_TRAY) for (const i of stashables(s, L)) acts.push(["s", i]);
	if (!acts.length) return false;
	const [t, i] = pickOne(acts, rng);
	if (t === "c") collect(s, L, i, rng, chooser);
	else toTray(s, L, i);
	return true;
}

// 神算子（上限近似）：桶序由玩家挑——每次都挑「现在能立刻收的件最多」的桶
function oracleChooser(cand, s, L) {
	let best = cand[0];
	let bestScore = -1;
	for (const bi of cand) {
		const fam = L.buckets[bi].fam;
		let now = 0;
		let rest = 0;
		for (let i = 0; i < L.n; i++) {
			if (!s.alive[i] || L.items[i].f !== fam) continue;
			rest++;
			if (s.cover[i] === 0) now++;
		}
		const score = now * 1000 + rest;
		if (score > bestScore) {
			bestScore = score;
			best = bi;
		}
	}
	return best;
}

const STEPS = { greedy: stepGreedy, heuristic: stepHeuristic, random: stepRandom };

// ---------- 跑一局 ----------
function mulberry32(a) {
	return () => {
		a |= 0;
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function play(L, policy, seed) {
	const rng = mulberry32(seed);
	const chooser = policy === "oracle" ? oracleChooser : null;
	const step = policy === "oracle" ? stepHeuristic : STEPS[policy];
	const s = newRun(L);
	startRun(s, L, rng, chooser);
	let guard = 0;
	while (!s.result && guard++ < L.n * 4) {
		if (!step(s, L, rng, chooser)) break;
	}
	return s;
}

function stats(L, policy, runs) {
	let wins = 0;
	const deadAt = [];
	const trayFullAt = [];
	let peak = 0;
	let best = 0;
	for (let k = 0; k < runs; k++) {
		const s = play(L, policy, 0x9e3779b1 ^ (k * 2654435761));
		if (s.result === "win") wins++;
		else {
			deadAt.push(s.inBucket.size);
			if (s.result === "lose") trayFullAt.push(s.inBucket.size);
		}
		best = Math.max(best, s.inBucket.size);
		peak += s.trayPeak;
	}
	deadAt.sort((a, b) => a - b);
	trayFullAt.sort((a, b) => a - b);
	return {
		winRate: wins / runs,
		avgDeadAt: deadAt.length ? deadAt.reduce((a, b) => a + b, 0) / deadAt.length : null,
		medDeadAt: deadAt.length ? deadAt[Math.floor(deadAt.length / 2)] : null,
		peak: peak / runs,
		best,
		trayFullShare: deadAt.length ? trayFullAt.length / deadAt.length : null,
		medTrayFullAt: trayFullAt.length ? trayFullAt[Math.floor(trayFullAt.length / 2)] : null,
	};
}

// ---------- 结构体检：单桶要挖几件 ----------
// 只开这一个桶、托盘先不设上限，每次只挖「最能让本族露出」的那件：
// 量的是「要把这一桶凑满，得先搬走几件别族的件」——托盘可用 5 格就是预算，超过 5 件就填不满。
export function singleBucketCost(L) {
	const out = [];
	for (let b = 0; b < L.nb; b++) {
		const fam = L.buckets[b].fam;
		const need = L.buckets[b].need;
		const alive = new Uint8Array(L.n).fill(1);
		const cover = Int16Array.from(L.cover0);
		const kill = (i) => {
			alive[i] = 0;
			for (const k of L.rev[i]) cover[k]--;
		};
		let got = 0;
		let parks = 0;
		let guard = 0;
		while (got < need && guard++ < 1000 && parks <= 60) {
			let progressed = false;
			for (let i = 0; i < L.n; i++) {
				if (alive[i] && cover[i] === 0 && L.items[i].f === fam) {
					kill(i);
					got++;
					progressed = true;
				}
			}
			if (progressed) continue;
			let best = -1;
			let bestGain = -1;
			for (let i = 0; i < L.n; i++) {
				if (!alive[i] || cover[i] !== 0 || L.items[i].f === fam) continue;
				let gain = 0;
				for (const k of L.rev[i]) if (alive[k] && cover[k] === 1 && L.items[k].f === fam) gain++;
				if (gain > bestGain) {
					bestGain = gain;
					best = i;
				}
			}
			if (best < 0) break;
			kill(best);
			parks++;
		}
		out.push({ need, got, parks, filled: got >= need });
	}
	return out;
}

// ---------- 主流程 ----------
const IS_MAIN = !process.env.CC_NO_MAIN;
const pct = (x) => `${(x * 100).toFixed(0)}%`;
const rows = [];

for (let seq = 1; seq <= 20; seq++) {
	if (ONLY && Number(ONLY) !== seq) continue;
	const pack = loadPack(seq);
	const L = buildLevel(pack);
	const g = stats(L, "greedy", RUNS);
	const h = stats(L, "heuristic", RUNS);
	const r = stats(L, "random", Math.max(50, Math.floor(RUNS / 2)));
	const sbc = singleBucketCost(L);
	const fill5 = sbc.filter((x) => x.filled && x.parks <= 5).length;
	const filled = sbc.filter((x) => x.filled).length;
	const avgParks = filled ? sbc.filter((x) => x.filled).reduce((a, b) => a + b.parks, 0) / filled : null;
	rows.push({ seq, theme: pack.themeEn, L, g, h, r, sbc, fill5, filled, avgParks });
	if (IS_MAIN) {
		console.log(
			`L${String(seq).padStart(2, "0")} ${String(pack.themeEn).padEnd(18)} 件${String(L.n).padStart(4)} 桶${String(L.nb).padStart(3)} 开局自由${pct(L.freeStart / L.n).padStart(5)}` +
				` | 贪心${pct(g.winRate).padStart(5)} 启发${pct(h.winRate).padStart(5)} 随机${pct(r.winRate).padStart(5)}` +
				` | 死时进桶 ${String(g.avgDeadAt === null ? 0 : Math.round(g.avgDeadAt)).padStart(3)}/${L.n}（最好 ${g.best}）` +
				` | 死因：托盘满 ${pct(g.trayFullShare ?? 0)} / 卡死 ${pct(1 - (g.trayFullShare ?? 0))}` +
				` | 单桶能填 ${filled}/${L.nb}（其中 ≤5 件内 ${fill5}）`,
		);
	}
}

if (IS_MAIN) {
	const md = [
		"| 关 | 主题 | 件数 | 桶数 | 开局可放件占比 | 贪心成功率 | 启发式成功率 | 随机基线 | 平均卡死在(进桶件数) | 单桶能填满 | 其中5件预算内 | 平均要挖几件 |",
		"|---|---|---|---|---|---|---|---|---|---|---|---|",
	];
	for (const { seq, theme, L, g, h, r, filled, fill5, avgParks } of rows) {
		md.push(
			`| ${seq} | ${theme} | ${L.n} | ${L.nb} | ${pct(L.freeStart / L.n)} | ${pct(g.winRate)} | ${pct(h.winRate)} | ${pct(r.winRate)} | ${g.avgDeadAt === null ? "—" : Math.round(g.avgDeadAt)}/${L.n} | ${filled}/${L.nb} | ${fill5}/${L.nb} | ${avgParks === null ? "—" : avgParks.toFixed(1)} |`,
		);
	}
	console.log(`\n${md.join("\n")}`);

	const winG = rows.filter((x) => x.g.winRate >= 0.5).length;
	const winH = rows.filter((x) => x.h.winRate >= 0.5).length;
	const anyWin = rows.filter((x) => x.h.best >= x.L.n || x.g.best >= x.L.n).length;
	console.log(
		`\n汇总：贪心 ≥50% 通关 ${winG}/20，启发式 ≥50% 通关 ${winH}/20，` +
			`任何一次跑满全场的关：${anyWin}/20（${rows.map((x) => `${x.seq}:${Math.max(x.g.best, x.h.best)}/${x.L.n}`).join(" ")}）`,
	);
}

export {
	play,
	collectibles,
	stashables,
	openFams,
	toTray,
	collect,
	oracleChooser,
	stepHeuristic,
	stepGreedy,
};
