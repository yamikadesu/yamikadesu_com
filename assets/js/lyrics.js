const lyricsTiming = {
	near: 3.5,
	hold: 2.5,
	rest: 0.6,
	gap: 2.2,
	late: 0.3,
	minWord: 0.12,
	duet: 0.12,
	pass: 2.4,
	motif: 1.5,
	opening: 900,
	retry: 10000,
};

const lyricsParticles = {
	star: { amount: 5, colors: null, star: true, distance: 1.1, spread: 0.9, lift: 0.5 },
	spark: { amount: 7, colors: ["#ffd36e", "#ff9a5a", "#ff6b8b"], star: false, distance: 1, spread: 1, lift: 0.7 },
	lily: { amount: 5, colors: ["#ffffff", "#f7c6da", "#e9a3c4"], star: false, distance: 0.9, spread: 0.6, lift: -1.1, petal: true },
	free: { amount: 9, colors: null, star: false, distance: 1.4, spread: 1.2, lift: 0.3 },
};

const lyricsMotifs = {
	book: { frames: ["book1", "book2", "book3", "book4", "book5"], place: "flank", size: 2.2, time: 0.8 },
	"bookClosed": { frames: ["book1"], place: "flank", size: 2.2 },
	feather: { frames: ["feather"], place: "flank", size: 1.9, move: "write" },
	door: { frames: ["door1", "door2", "door3", "door4"], place: "flank", size: 2.1, time: 1, knock: true },
	lighthouse: { frames: ["lighthouse", "lighthouseBeam"], place: "flank", size: 2.2, time: 0.9, loop: true, move: "rise" },
	unlock: { frames: ["lock", "lockOpen"], place: "flank", size: 1.7, time: 0.6 },
	bars: { frames: ["bars"], place: "around", size: 1.4, move: "drop" },
	key: { frames: ["key"], place: "flank", size: 1.9, move: "turn" },
	flame: { frames: ["flame1", "flame2", "flame3", "flame4", "flame5"], place: "flank", size: 1.9, time: 0.6, loop: true },
	wings: { frames: ["wing1", "wing2"], place: "around", size: 2.3, time: 0.45, loop: true },
	shooting: { frames: ["shootingStar"], place: "pass", size: 1.6, variants: ["pass", "over"] },
	constellation: { frames: ["constellation"], place: "flank", size: 2.2, move: "draw" },
	moon: { frames: ["moonFull", "moonGibbous", "moonCrescent", "moonGibbous"], place: "flank", size: 1.8, time: 1.6, loop: true },
	sun: { frames: ["sun"], place: "around", size: 1.8, move: "rise" },
	planet: { frames: ["ringedPlanet"], place: "orbit", size: 0.9 },
	"blackHole": { frames: ["blackHole"], place: "around", size: 2, move: "spin" },
	waves: { frames: ["waves"], place: "under", size: 1.8, move: "drift" },
	wind: { frames: ["wind"], place: "pass", size: 2.4 },
	notes: { frames: ["noteEighth", "noteDouble", "notesTwo"], place: "notes", size: 0.75 },
	signal: { frames: ["signal"], place: "flank", size: 1.7, move: "pulse" },
	"heartLock": { frames: ["heartLock"], place: "flank", size: 1.7, move: "pop" },
	star: { frames: ["star"], place: "corner", size: 0.85, move: "twinkle", variants: ["corner", "over"] },
	"starSide": { frames: ["star"], place: "flank", size: 1.5, move: "twinkle" },
	sparkle: { frames: ["sparkle"], place: "corner", size: 0.95, move: "twinkle", variants: ["corner", "over"] },
	spiral: { frames: ["spiral"], place: "flank", size: 1.7, move: "rewind" },
	check: { frames: ["check"], place: "flank", size: 1.6, move: "draw" },
};

const lyricsLetterActs = new Set(["spectrum", "fall", "rise", "break", "burn", "wave", "blow", "fade", "scatter", "together", "free", "remember", "open", "write", "shine", "twinkle", "pull", "bounce", "flip", "zoomin", "spiral", "neon", "rainbow", "scramble", "explode", "dissolve", "crack", "broken1", "broken2", "broken3"]);

const lyricsRain = {
	star: ["star", "sparkleSmall"],
	sparkle: ["sparkle", "sparkleSmall", "sparkleThin"],
	note: ["noteEighth", "noteDouble", "notesTwo"],
	wind: ["wind"],
	petal: [],
};

const lyricsGlyphs = "#@$%&*!?<>/+=01ABCDEFXYZ";

const lyricsMarks = {
	circle: "M50 6C78 5 96 13 96 22C96 33 75 39 48 38C22 37 4 31 4 21C5 11 24 5 55 4",
	strike: "M2 26L14 18L26 27L38 17L50 26L62 16L74 25L86 16L98 24",
	underline: "M2 34Q14 28 26 34T50 34T74 34T98 33",
};

const lyricsPasses = { shooting: "bump", wind: "lean" };

const lyricsPitch = [0, -2, 1, -1, 2, -3, 0, 1];

const lyricsCueTiming = { early: 0.15, late: 0.35 };

const lyricsCache = new Map();
const lyricsLoaded = new Set();
const lyricsCueSeen = new Set();
const lyricsFailed = new Map();
const lyricsLoading = new Set();
const lyricsWarmed = new Set();

let lyricsBox = null;
let lyricsData = null;
let lyricsName = null;
let lyricsLine = -1;
let lyricsCurrent = null;
let isLyricsShown = false;
let lyricsCueTime = 0;
let lyricsShownAt = 0;
let lyricsGradeUntil = 0;
let lyricsGlitchTimer = 0;

function isLyricsWord(word) {
	return Boolean(word) && typeof word.text === "string" && Number.isFinite(word.start) && Number.isFinite(word.end)
		&& (word.singers === undefined || (Array.isArray(word.singers) && word.singers.every((singer) => typeof singer === "string")));
}

function isLyricsLine(line) {
	return Number.isFinite(line.start) && Number.isFinite(line.end)
		&& Array.isArray(line.words) && line.words.length > 0 && line.words.every(isLyricsWord)
		&& line.words.every((word) => ["motif", "act", "mark", "mood", "glow"].every((key) => word[key] === undefined || typeof word[key] === "string"))
		&& (line.style === undefined || typeof line.style === "string")
		&& (line.singers === undefined || (Array.isArray(line.singers) && line.singers.every((singer) => typeof singer === "string")))
		&& (line.echo === undefined || (Array.isArray(line.echo) && line.echo.every(isLyricsWord)));
}

function isLyricsCue(cue) {
	return Boolean(cue) && Number.isFinite(cue.start) && Number.isFinite(cue.end) && typeof cue.effect === "string";
}

function isLyricsData(data) {
	return Boolean(data) && Array.isArray(data.lines) && data.lines.every(isLyricsLine)
		&& (data.cues === undefined || (Array.isArray(data.cues) && data.cues.every(isLyricsCue)));
}

function loadLyrics(song) {
	if (!song) return;
	if (lyricsName !== song.name) {
		lyricsCueSeen.clear();
		lyricsName = song.name;
		lyricsData = lyricsCache.get(song.name) || null;
		lyricsLine = -1;
		clearLyrics();
		warmLyrics(song, lyricsData);
	}
	fetchLyrics(song);
}

function warmLyrics(song, data) {
	if (!data || lyricsWarmed.has(song.name)) return;
	lyricsWarmed.add(song.name);
	preloadMotifs(data);
	preloadStage(data, song);
}

function fetchLyrics(song) {
	if (!song || lyricsCache.has(song.name) || lyricsLoading.has(song.name) || performance.now() < (lyricsFailed.get(song.name) || 0)) return;
	lyricsLoading.add(song.name);
	fetch(`assets/songs/${song.folder || getSongFile(song.name)}/karaoke.json`)
		.then((response) => {
			if (response.status === 404) return null;
			if (!response.ok) throw new Error("lyrics");
			return response.json();
		})
		.then((data) => {
			const valid = isLyricsData(data) ? data : null;
			lyricsCache.set(song.name, valid);
			if (lyricsName === song.name) {
				lyricsData = valid;
				warmLyrics(song, valid);
				syncStageData();
			}
		})
		.catch(() => lyricsFailed.set(song.name, performance.now() + lyricsTiming.retry))
		.finally(() => lyricsLoading.delete(song.name));
}

function getLyricsIcon(name) {
	return `url("${new URL(`assets/images/lyrics/${name}.png`, document.baseURI).href}")`;
}

function preloadMotifs(data) {
	data.lines.forEach((line) => line.words.forEach((word) => {
		const setting = lyricsMotifs[word.motif];
		if (!setting) return;
		setting.frames.forEach((frame) => {
			if (lyricsLoaded.has(frame)) return;
			lyricsLoaded.add(frame);
			new Image().src = `assets/images/lyrics/${frame}.png`;
		});
	}));
}

function isLyricsOn() {
	return Boolean(lyricsData && lyricsData.lines.length) && isRhythmActive && rhythmCount >= rhythmGoal;
}

function getLineHold(index) {
	const lines = lyricsData.lines;
	const next = lines[index + 1];
	return !next || getLineShow(next) - lines[index].end >= lyricsTiming.gap ? lyricsTiming.rest : lyricsTiming.hold;
}

function getLineShow(line) {
	return Number.isFinite(line.show) ? line.show : line.start;
}

function findLine(time) {
	const lines = lyricsData.lines;
	let index = lyricsLine >= 0 && lyricsLine < lines.length && getLineShow(lines[lyricsLine]) <= time ? lyricsLine : -1;

	if (index === -1) {
		let low = 0;
		let high = lines.length - 1;
		while (low <= high) {
			const middle = (low + high) >> 1;
			if (getLineShow(lines[middle]) <= time) {
				index = middle;
				low = middle + 1;
			} else {
				high = middle - 1;
			}
		}
	}
	while (index + 1 < lines.length && getLineShow(lines[index + 1]) <= time) index++;
	return index;
}

function isLineNear(index, time) {
	const lines = lyricsData.lines;
	if (index >= 0 && time <= lines[index].end + getLineHold(index)) return true;
	return index + 1 < lines.length && lines[index + 1].start - time <= lyricsTiming.near;
}

function buildLayer(className, word, isTyped) {
	const layer = createElement("span", className);
	if (!isTyped && !lyricsLetterActs.has(word.act)) {
		layer.textContent = word.text;
		return layer;
	}
	[...word.text].forEach((letter, index) => {
		const span = createElement("span", "lyrics-letter", letter);
		span.style.setProperty("--i", index);
		span.style.setProperty("--r", ((index * 37) % 11) - 5);
		span.style.setProperty("--q", ((index * 53) % 9) - 4);
		layer.appendChild(span);
	});
	return layer;
}

function buildWord(word, parent, isSecond, index, isTyped) {
	const element = createElement("span", isSecond ? "lyrics-word is-second" : "lyrics-word");
	const fill = buildLayer("lyrics-fill", word, isTyped);
	const edge = buildLayer("lyrics-edge", word, isTyped);

	element.append(edge, buildLayer("lyrics-text", word, isTyped), fill);
	element.style.setProperty("--i", index);
	element.style.setProperty("--pitch", lyricsPitch[index % lyricsPitch.length]);
	element.style.setProperty("--letters", Math.max(1, [...word.text].length));
	if (word.act) element.dataset.act = word.act;
	if (lyricsLetterActs.has(word.act) || isTyped) element.dataset.letters = "true";
	if (word.mood) element.dataset.mood = word.mood;
	if (typeof word.glow === "string") {
		element.dataset.glow = "true";
		element.style.setProperty("--glow-word", word.glow);
	}
	if (typeof word.ink === "string") {
		element.dataset.ink = "true";
		element.style.setProperty("--ink-word", word.ink);
	}
	if (word.mark) element.dataset.mark = word.mark;
	if (word.float === true) element.dataset.float = "true";
	if (word.singers) {
		element.classList.add("is-voiced");
		paintSingers(element, word.singers);
	}
	edge.setAttribute("aria-hidden", "true");
	fill.setAttribute("aria-hidden", "true");
	element.style.setProperty("--duration", `${Math.max(lyricsTiming.minWord, word.end - word.start).toFixed(2)}s`);
	if (word.effect) element.dataset.effect = word.effect;
	if (lyricsMotifs[word.motif]) element.dataset.motif = word.motif;
	parent.appendChild(element);
	return { element, word, isSecond, isShown: false };
}

function getSingerColor(id) {
	const character = characterData.find((item) => item.id === id);
	return character ? character.color : null;
}

function getLineColor(color) {
	if (CSS.supports("color", "oklch(from red l c h)")) return `oklch(from ${color} clamp(var(--lyrics-floor), l, var(--lyrics-ceil)) c h)`;
	return `color-mix(in srgb, ${color} var(--lyrics-mix), var(--color-text))`;
}

function paintSingers(element, singers) {
	const colors = (singers || []).map(getSingerColor).filter(Boolean);
	if (!colors.length) return;
	element.style.setProperty("--heart-color", colors[0]);
	if (colors.length < 2) return;
	const stops = [...colors, colors[0]].map(getLineColor).join(", ");
	element.classList.add("is-group");
	element.style.setProperty("--singers", `linear-gradient(90deg, ${stops})`);
	element.style.setProperty("--singer-a", getLineColor(colors[0]));
	element.style.setProperty("--singer-b", getLineColor(colors[1]));
}

function buildLine(line) {
	const element = createElement("p", "lyrics-line");
	const main = createElement("span", "lyrics-main");
	const words = [];

	paintSingers(element, line.singers);
	if (line.section) element.dataset.section = line.section;
	if (line.backing) element.classList.add("is-backing");
	if (line.lang) element.lang = line.lang;
	if (line.style) element.dataset.style = line.style;
	if (lyricsData && lyricsData.voices) element.classList.add("is-voices");
	element.style.setProperty("--line-time", `${Math.max(0.5, line.end - line.start).toFixed(2)}s`);
	line.words.forEach((word, index) => words.push(buildWord(word, main, word.voice === 2, index, line.style === "typewriter")));
	element.appendChild(main);
	if (line.echo) {
		const echo = createElement("span", "lyrics-echo");
		line.echo.forEach((word, index) => {
			const item = buildWord(word, echo, true, index);
			if (word.voice === 2) item.element.classList.add("is-answer");
			if (word.carry) item.element.classList.add("is-carry");
			words.push(item);
		});
		element.appendChild(echo);
	}
	const voices = line.words.filter((word) => word.voice === 2).concat((line.echo || []).filter((word) => !word.carry));
	const isDuet = line.words.some((word) => word.voice !== 2 && voices.some((other) => word.start < other.end + lyricsTiming.duet && other.start < word.end + lyricsTiming.duet));
	element.classList.toggle("is-duet", isDuet);
	return { element, words, isDuet };
}

function leaveLine(element) {
	if (!element) return;
	element.classList.add("is-leaving");
	setTimeout(() => element.remove(), 600);
}

function clearLyrics() {
	if (!lyricsBox) return;
	lyricsCurrent = null;
	lyricsBox.querySelectorAll(".lyrics-line").forEach((element) => leaveLine(element));
}

function getPalette() {
	const palette = lyricsData && lyricsData.palette;
	return palette && typeof palette === "object" ? palette : {};
}

function paintPalette(element) {
	const palette = getPalette();
	["accent", "second"].forEach((key) => {
		const name = key === "accent" ? "--accent" : "--accent-2";
		if (typeof palette[key] === "string") {
			element.style.setProperty(name, palette[key]);
		} else {
			element.style.removeProperty(name);
		}
	});
}

function switchLine(index) {
	if (lyricsCurrent) leaveLine(lyricsCurrent.element);
	lyricsLine = index;
	lyricsCurrent = null;
	if (index === -1) return;
	lyricsCurrent = buildLine(lyricsData.lines[index]);
	lyricsBox.style.setProperty("--heart-color", getHeartColor(0));
	paintPalette(lyricsBox);
	lyricsBox.appendChild(lyricsCurrent.element);
	followStageLine(lyricsData.lines[index]);
	followStageSingers(lyricsData.lines[index]);
}

function burstWord(element, effect) {
	const setting = lyricsParticles[effect];
	if (!setting || reducedMotion || !lyricsCurrent) return;

	const line = lyricsCurrent.element;
	const box = line.getBoundingClientRect();
	const word = element.getBoundingClientRect();
	const zoom = getLineZoom(line, box);
	const left = `${((word.left - box.left + word.width / 2) / zoom).toFixed(1)}px`;
	const top = `${((word.top - box.top + word.height / 2) / zoom).toFixed(1)}px`;

	for (let index = 0; index < setting.amount; index++) {
		const particle = createElement("span", setting.star ? "rhythm-particle is-star" : setting.petal ? "rhythm-particle is-petal" : "rhythm-particle");
		const angle = setting.petal ? Math.PI * (0.15 + Math.random() * 0.7) : Math.random() * Math.PI * 2;
		const distance = setting.distance + Math.random() * setting.spread;

		particle.style.setProperty("--x", `${Math.cos(angle) * distance}rem`);
		particle.style.setProperty("--y", `${Math.sin(angle) * distance * 0.6 - setting.lift}rem`);
		particle.style.setProperty("--size", `${setting.star ? 0.4 + Math.random() * 0.35 : 0.18 + Math.random() * 0.18}rem`);
		particle.style.setProperty("--time", `${0.7 + Math.random() * 0.5}s`);
		particle.style.setProperty("--spin", `${Math.round(Math.random() * 240 - 120)}deg`);
		particle.style.left = left;
		particle.style.top = top;
		if (setting.colors) particle.style.background = setting.colors[index % setting.colors.length];
		particle.addEventListener("animationend", () => particle.remove());
		line.appendChild(particle);
	}
}

function drawMark(item) {
	const path = lyricsMarks[item.word.mark];
	if (!path) return;
	const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	const stroke = document.createElementNS("http://www.w3.org/2000/svg", "path");
	svg.setAttribute("class", "lyrics-mark");
	svg.setAttribute("viewBox", "0 0 100 40");
	svg.setAttribute("preserveAspectRatio", "none");
	svg.setAttribute("aria-hidden", "true");
	svg.dataset.mark = item.word.mark;
	stroke.setAttribute("d", path);
	stroke.setAttribute("pathLength", "1");
	svg.appendChild(stroke);
	item.element.appendChild(svg);
}

function passWords(kind, setting, box) {
	if (!kind || !lyricsCurrent) return;
	const width = box.width + setting.size * parseFloat(getComputedStyle(lyricsCurrent.element).fontSize);
	lyricsCurrent.words.forEach((item) => {
		if (item.isSecond) return;
		const word = item.element.getBoundingClientRect();
		const delay = ((word.left - box.left + word.width / 2) / width) * lyricsTiming.pass;
		const frames = kind === "bump" ? [{ translate: "0 0" }, { translate: "0 -0.22em" }, { translate: "0 0" }] : [{ rotate: "0deg" }, { rotate: "-7deg" }, { rotate: "0deg" }];
		item.element.animate(frames, { duration: 520, delay: delay * 1000, easing: "ease-out", composite: "add" });
	});
}

function getLineZoom(line, box) {
	return line.offsetWidth ? box.width / line.offsetWidth : 1;
}

function dropMeteor(line, box, word, place, fontSize) {
	const meteor = createElement("span", "lyrics-meteor");
	const isPass = place === "pass";
	const zoom = getLineZoom(line, box);
	const wordLeft = (word.left - box.left) / zoom;
	const wordTop = (word.top - box.top) / zoom;
	const fromX = (isPass ? -2.5 * fontSize : wordLeft - 2.4 * fontSize);
	const fromY = wordTop - (isPass ? 1.6 : 2.2) * fontSize;
	const toX = isPass ? line.offsetWidth + 1.5 * fontSize : wordLeft + word.width / zoom + 0.6 * fontSize;
	const toY = wordTop + (word.height / zoom) * (isPass ? 0.9 : 0.7);
	const angle = Math.atan2(toY - fromY, toX - fromX);
	const turn = `${angle.toFixed(3)}rad`;
	const duration = isPass ? 1500 : 950;

	line.appendChild(meteor);
	meteor.animate([
		{ transform: `translate(${fromX.toFixed(1)}px, ${fromY.toFixed(1)}px) rotate(${turn}) scaleX(0.3)`, opacity: 0 },
		{ opacity: 1, offset: 0.15 },
		{ transform: `translate(${((fromX + toX) / 2).toFixed(1)}px, ${((fromY + toY) / 2).toFixed(1)}px) rotate(${turn}) scaleX(1)`, opacity: 1, offset: 0.6 },
		{ transform: `translate(${toX.toFixed(1)}px, ${toY.toFixed(1)}px) rotate(${turn}) scaleX(0.6)`, opacity: 0 },
	], { duration, easing: "cubic-bezier(0.45, 0, 0.75, 1)", fill: "forwards" }).addEventListener("finish", () => meteor.remove());
}

function getLyricsSeed(text) {
	let seed = 7;
	for (const letter of text.toLowerCase()) seed = (seed * 31 + letter.charCodeAt(0)) % 1000003;
	return seed;
}

function spawnMotif(item) {
	const setting = lyricsMotifs[item.word.motif];
	if (!setting || reducedMotion || !lyricsCurrent) return;

	const line = lyricsCurrent.element;
	const box = line.getBoundingClientRect();
	const word = item.element.getBoundingClientRect();
	const parts = setting.place === "notes" ? setting.frames.map((frame) => [frame]) : [setting.frames];
	const fontSize = parseFloat(getComputedStyle(line).fontSize);
	const zoom = getLineZoom(line, box);
	const spot = { x: (word.left - box.left) / zoom, y: (word.top - box.top) / zoom, width: word.width / zoom, height: word.height / zoom };
	const isLeft = typeof item.word.motifSide === "string" ? item.word.motifSide === "left" : spot.x + spot.width / 2 < line.offsetWidth / 2;
	const reach = fontSize * (setting.size / 2 + 0.4);
	const sideAt = isLeft ? -reach : line.offsetWidth + reach;
	const side = box.left + sideAt * zoom;
	const half = (fontSize * setting.size * zoom) / 2;
	const isRoom = side - half > 4 && side + half < document.documentElement.clientWidth - 4;
	const seed = getLyricsSeed(`${lyricsCurrent.words.map((entry) => entry.word.text).join(" ")}|${item.word.text}`);
	const wanted = setting.variants ? setting.variants[seed % setting.variants.length] : setting.place;
	const isHeart = wanted === "flank" && isRoom && seed % 5 < 2 && !setting.move && !setting.loop;
	const place = wanted === "flank" && !isRoom ? "corner" : wanted;
	const size = place === setting.place ? setting.size : setting.size * 0.55;

	if (place === "pass") passWords(lyricsPasses[item.word.motif], setting, box);
	if (item.word.motif === "shooting") {
		dropMeteor(line, box, word, place, fontSize);
		return;
	}
	if (item.word.motif === "lighthouse") {
		line.classList.remove("is-swept");
		void line.offsetWidth;
		line.classList.add("is-swept");
	}

	parts.forEach((frames, index) => {
		const motif = createElement("span", "lyrics-motif");
		motif.dataset.place = place;
		if (isHeart) {
			const heart = heartButton.getBoundingClientRect();
			motif.dataset.from = "heart";
			motif.style.setProperty("--from-x", `${((heart.left + heart.width / 2 - side) / zoom).toFixed(1)}px`);
			motif.style.setProperty("--from-y", `${((heart.top + heart.height / 2 - word.top - word.height / 2) / zoom).toFixed(1)}px`);
		}
		motif.style.setProperty("--side", `${sideAt.toFixed(1)}px`);
		if (setting.move) motif.dataset.move = setting.move;
		motif.style.setProperty("--x", `${spot.x.toFixed(1)}px`);
		motif.style.setProperty("--y", `${spot.y.toFixed(1)}px`);
		motif.style.setProperty("--w", `${spot.width.toFixed(1)}px`);
		motif.style.setProperty("--h", `${spot.height.toFixed(1)}px`);
		motif.style.setProperty("--line", `${line.offsetWidth.toFixed(1)}px`);
		motif.style.setProperty("--size", `${size.toFixed(2)}em`);
		motif.style.setProperty("--delay", `${(index * 0.22).toFixed(2)}s`);
		motif.style.setProperty("--drift", `${((index - 1) * 0.7).toFixed(2)}em`);
		motif.style.setProperty("--icon", getLyricsIcon(frames[0]));
		line.appendChild(motif);
		if (frames.length > 1) {
			const wait = setting.loop ? 0 : 450 + index * 220 + (setting.knock ? 640 : 0);
			if (setting.knock) motif.animate([{ rotate: "0deg" }, { rotate: "-7deg" }, { rotate: "5deg" }, { rotate: "0deg" }], { duration: 300, delay: 420, iterations: 2, easing: "ease-in-out" });
			motif.animate(frames.map((frame) => ({ maskImage: getLyricsIcon(frame), webkitMaskImage: getLyricsIcon(frame) })), {
				duration: setting.time * 1000,
				delay: wait,
				iterations: setting.loop ? Infinity : 1,
				fill: "both",
			});
		}
	});
}

function showWord(item, time) {
	const late = Math.max(0, time - item.word.start);

	const isFresh = performance.now() - lyricsShownAt > lyricsTiming.opening;

	item.isShown = true;
	item.element.style.setProperty("--late", `${(-late).toFixed(2)}s`);
	item.element.classList.add("is-sung");
	if (item.word.carry) return;
	if (late < lyricsTiming.motif && item.word.mark) drawMark(item);
	if (!isFresh) return;
	if (late < lyricsTiming.late && item.word.effect) burstWord(item.element, item.word.effect);
	if (late < lyricsTiming.motif) spawnMotif(item);
	if (late < lyricsTiming.late && item.word.act === "scramble" && !reducedMotion) scrambleWord(item);
	if (late < lyricsTiming.late && item.word.act === "stomp" && !reducedMotion) laterLyrics(shakeScreen, 220);
}

function hideCarried(item, isInstant) {
	item.isGone = true;
	const element = item.element;
	if (reducedMotion || isInstant) {
		element.style.display = "none";
		return;
	}
	element.animate([{ opacity: 1, maxWidth: `${element.offsetWidth.toFixed(0)}px` }, { opacity: 0, maxWidth: "0px" }], { duration: 450, easing: "ease-in", fill: "forwards" })
		.addEventListener("finish", () => (element.style.display = "none"));
}

function laterLyrics(callback, delay) {
	const box = lyricsBox;
	setTimeout(() => {
		if (box && box === lyricsBox && box.isConnected && isRhythmActive) callback();
	}, delay);
}

function scrambleWord(item) {
	const letters = [...item.word.text];
	const layers = [...item.element.querySelectorAll(".lyrics-edge, .lyrics-text, .lyrics-fill")].map((layer) => [...layer.querySelectorAll(".lyrics-letter")]);
	const start = performance.now();
	const total = 650;
	item.element.style.width = `${item.element.offsetWidth.toFixed(1)}px`;
	const tick = () => {
		const progress = (performance.now() - start) / total;
		letters.forEach((letter, index) => {
			const isLocked = progress >= (index + 1) / letters.length || letter === " ";
			const glyph = isLocked ? letter : lyricsGlyphs[Math.floor(Math.random() * lyricsGlyphs.length)];
			layers.forEach((spans) => {
				if (spans[index]) spans[index].textContent = glyph;
			});
		});
		if (progress < 1 && item.element.isConnected) {
			setTimeout(tick, 45);
		} else {
			item.element.style.removeProperty("width");
		}
	};
	tick();
}

function showTint(cue, isHush) {
	showLayer(isHush ? "lyrics-tint is-hush" : "lyrics-tint", cue, (layer) => {
		if (cue.color) layer.style.setProperty("--tint", cue.color);
		placeHole(layer);
	});
}

function getCueHold(cue) {
	return Math.max(0.4, cue.end - cue.start);
}

function showLayer(className, cue, setup) {
	const layer = createElement("div", `${className} is-lyrics-layer`);
	layer.style.setProperty("--hold", `${getCueHold(cue).toFixed(2)}s`);
	if (setup) setup(layer);
	layer.addEventListener("animationend", (event) => {
		if (event.target === layer) layer.remove();
	});
	document.body.appendChild(layer);
	return layer;
}

function rainIcons(cue) {
	const names = lyricsRain[cue.icon] || lyricsRain.star;
	const hold = getCueHold(cue);
	showLayer("lyrics-rain", cue, (layer) => {
		layer.style.setProperty("--rain-color", getHeartColor(0));
		for (let index = 0; index < 16; index++) {
			const drop = createElement("span", names.length ? "lyrics-drop" : "lyrics-drop is-petal");
			if (names.length) drop.style.setProperty("--icon", getLyricsIcon(names[index % names.length]));
			drop.style.setProperty("--left", `${(Math.random() * 100).toFixed(1)}%`);
			drop.style.setProperty("--size", `${(1 + Math.random() * 1.4).toFixed(2)}rem`);
			drop.style.setProperty("--time", `${(2.4 + Math.random() * 1.8).toFixed(2)}s`);
			drop.style.setProperty("--wait", `${(Math.random() * hold * 0.7).toFixed(2)}s`);
			drop.style.setProperty("--spin", `${Math.round(Math.random() * 360 - 180)}deg`);
			drop.style.setProperty("--sway", `${(Math.random() * 6 - 3).toFixed(1)}rem`);
			layer.appendChild(drop);
		}
	});
}

function placeHole(layer) {
	const box = lyricsBox ? lyricsBox.getBoundingClientRect() : null;
	if (!box) return;
	layer.style.setProperty("--cx", `${(box.left + box.width / 2).toFixed(0)}px`);
	layer.style.setProperty("--cy", `${(box.top + box.height * 0.3).toFixed(0)}px`);
}

function spotlight(cue) {
	showLayer("lyrics-tint is-spotlight", cue, placeHole);
}

function fadeLayers(isNow) {
	document.querySelectorAll(".is-lyrics-layer").forEach((layer) => {
		if (isNow) {
			layer.remove();
			return;
		}
		if (layer.dataset.fading) return;
		layer.dataset.fading = "true";
		layer.animate([{ opacity: getComputedStyle(layer).opacity }, { opacity: 0 }], { duration: 400, fill: "forwards" });
		setTimeout(() => layer.remove(), 420);
	});
}

function restartClass(element, className) {
	if (!element) return;
	element.classList.remove(className);
	void element.offsetWidth;
	element.classList.add(className);
	element.addEventListener("animationend", function clear(event) {
		if (event.target !== element) return;
		element.classList.remove(className);
		element.removeEventListener("animationend", clear);
	});
}

function shakeScreen() {
	restartClass(document.querySelector("main"), "is-shaking");
}

function playCue(cue) {
	const center = getHeartCenter();
	const color = getHeartColor(0);

	if (cue.effect === "tint") showTint(cue, false);
	if (cue.effect === "hush") showTint(cue, true);
	if (cue.effect === "spotlight") spotlight(cue);
	playStageCue(cue);
	if (reducedMotion) return;
	if (cue.effect === "bloom" && canFlash()) {
		rhythmFlashAt = performance.now();
		showLayer("lyrics-tint is-bloom", cue, (layer) => layer.style.setProperty("--tint", getStageAccent()));
	}
	if (cue.effect === "rain") rainIcons(cue);
	if (cue.effect === "invert") sweepInvert();
	if (cue.effect === "comet") {
		burstShapes(["comet"]);
		laterLyrics(() => burstShapes(["comet"]), 220);
	}
	if (cue.effect === "reticle") burstShapes(["reticle", "halo"]);
	if (cue.effect === "spark") burstShapes(["spark", "halo"]);
	if (cue.effect === "shake") shakeScreen();
	if (cue.effect === "zoom") restartClass(lyricsBox, "is-zoom");
	if (cue.effect === "warp") {
		restartClass(lyricsBox, "is-warp");
		pulseSky(center.x, center.y, 0.6, getScreenReach(center), color, 0);
	}
	if (cue.effect === "duotone" && !isCrazy()) {
		lyricsGradeUntil = performance.now() + getCueHold(cue) * 1000;
		startGrade();
		laterLyrics(() => {
			if (!isGradeHeld() && !isCrazy()) stopGrade();
		}, getCueHold(cue) * 1000 + 50);
	}
	if (cue.effect === "impact" && isSongCalm()) burstShapes(["spark", "halo"]);
	if (cue.effect === "impact" && !isSongCalm()) flashImpact();
	if (cue.effect === "bolt") burstShapes(["bolt", "halo"]);
	if (cue.effect === "beam") burstShapes(["beam"]);
	if (cue.effect === "rainbow") pulseRainbow();
	if (cue.effect === "wave") pulseSky(center.x, center.y, 1, getScreenReach(center), color, 0, stageMode || isSongCalm() ? null : getHue(color), stageMode || isSongCalm() ? "" : "screen");
	if (cue.effect === "stars") {
		burstRhythm(rhythmParticles.burst);
		for (let index = 0; index < 3; index++) laterLyrics(() => launchShootingStar(index === 2 && !hasSongPalette()), index * 160);
	}
	if (cue.effect === "glitch" && lyricsBox) {
		const box = lyricsBox;
		burstShapes(["lines"]);
		box.classList.remove("is-glitch");
		void box.offsetWidth;
		box.classList.add("is-glitch");
		clearTimeout(lyricsGlitchTimer);
		lyricsGlitchTimer = setTimeout(() => box.classList.remove("is-glitch"), 1150);
	}
}

function isGradeHeld() {
	return performance.now() < lyricsGradeUntil && isLyricsOn();
}

function followCues(time) {
	if (time < lyricsCueTime - 1) lyricsCueSeen.clear();
	lyricsCueTime = time;
	followStageRanges(time);
	(lyricsData.cues || []).forEach((cue, index) => {
		if (cue.hit || lyricsCueSeen.has(index) || time < cue.start || time >= cue.end) return;
		lyricsCueSeen.add(index);
		playCue(cue);
	});
}

function isCueOn() {
	return Boolean(lyricsData) && isRhythmActive && rhythmCount >= rhythmGoal;
}

function bumpWord(time) {
	if (!lyricsCurrent || reducedMotion) return;
	const item = lyricsCurrent.words.find((entry) => entry.isShown && time >= entry.word.start - 0.1 && time <= entry.word.end + 0.15);
	if (!item) return;
	item.element.animate([{ translate: "0 0" }, { translate: "0 -0.14em" }, { translate: "0 0" }], { duration: 240, easing: "ease-out", composite: "add" });
}

function hitCue(time) {
	if (!isCueOn()) return;
	bumpWord(time);
	cheerStage();
	(lyricsData.cues || []).forEach((cue, index) => {
		if (!cue.hit || lyricsCueSeen.has(index) || time < cue.start - lyricsCueTiming.early || time > cue.end + lyricsCueTiming.late) return;
		lyricsCueSeen.add(index);
		playCue(cue);
	});
}

function followCurrent(time) {
	if (lyricsCurrent.element.dataset.style !== "highlight") return;
	let current = null;
	lyricsCurrent.words.forEach((item) => {
		if (!item.isSecond && time >= item.word.start) current = item;
	});
	if (current && time > current.word.end + lyricsTiming.rest && !lyricsCurrent.words.some((item) => !item.isSecond && item.word.start > current.word.start)) current = null;
	if (current === lyricsCurrent.current) return;
	if (lyricsCurrent.current) lyricsCurrent.current.element.classList.remove("is-current");
	lyricsCurrent.current = current;
	if (current) current.element.classList.add("is-current");
}

function showLyrics() {
	if (isLyricsShown) return;
	isLyricsShown = true;
	lyricsShownAt = performance.now();
	lyricsBox.classList.add("is-visible");
}

function hideLyrics() {
	if (!lyricsBox) return;
	if (!isRhythmActive || rhythmCount < rhythmGoal) fadeLayers(false);
	if (!isLyricsShown) return;
	isLyricsShown = false;
	lyricsBox.classList.remove("is-visible");
	clearLyrics();
	lyricsLine = -1;
}

function followLyrics(time) {
	if (!lyricsBox) return;
	if (isCueOn()) followCues(time);
	if (!isLyricsOn()) {
		hideLyrics();
		return;
	}

	const found = findLine(time);
	const index = found >= 0 && time > lyricsData.lines[found].end + getLineHold(found) ? -1 : found;
	if (!isLyricsShown && !isLineNear(found, time)) return;
	showLyrics();
	if (index !== lyricsLine || (index !== -1 && !lyricsCurrent)) switchLine(index);
	if (!lyricsCurrent) return;
	lyricsCurrent.words.forEach((item) => {
		const wasShown = item.isShown;
		if (!item.isShown && time >= item.word.start) showWord(item, time);
		if (item.word.carry && !item.isGone && time > item.word.end + lyricsTiming.duet) hideCarried(item, !wasShown);
	});
	followCurrent(time);
}

function initLyrics(signal) {
	lyricsBox = createElement("div", "lyrics");
	lyricsBox.setAttribute("aria-hidden", "true");
	heartButton.parentElement.after(lyricsBox);
	lyricsLine = -1;
	lyricsCurrent = null;
	isLyricsShown = false;
	initStage(signal);
	signal.addEventListener("abort", () => {
		fadeLayers(true);
		lyricsGradeUntil = 0;
		lyricsBox = null;
		lyricsCurrent = null;
		isLyricsShown = false;
		lyricsLine = -1;
	});
}

previewAudio.addEventListener("play", () => fetchLyrics(releaseData.find((item) => item.audio === previewSource && item.bpm)));
