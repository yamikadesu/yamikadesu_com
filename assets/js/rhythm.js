const rhythmKey = "yamikadesu-rhythm";
const rhythmGoal = 3;
const rhythmMilestone = 10;

const rhythmLevels = {
	streak: 15,
	aura: 10,
	hype: 100,
	shooting: 2,
	rainbow: 30,
	rainbowEvery: 8,
	wash: 50,
	crazy: 150,
	phrase: 8,
	shiftEvery: 4,
	sweepEvery: 8,
	chorusSweep: 4,
	chorusImpact: 16,
};

const rhythmHarmonies = [[0, 30, -30], [0, 120, 240], [0, 180, 20], [0, 150, 210], [0, 90, 180, 270], [0, 60, 120]];

const rhythmShades = {
	dark: { saturation: 90, lightness: 68, gradeLightness: 62 },
	light: { saturation: 85, lightness: 52, gradeLightness: 42 },
};

const rhythmGrades = {
	dark: ["#c6ff3d", "#3dfcff", "#ff4fe2", "#ffd23d", "#9d8bff"],
	light: ["#2f2bff", "#ff2d7a", "#008f8f", "#ff5a00", "#7b2cff"],
};

const rhythmWaves = {
	growth: 40,
	delay: 140,
	strength: 0.6,
	guideStrength: 0.4,
	guideRange: 2.2,
	minRange: 4,
	maxRange: 32,
	chorusRange: 14,
	chorusStrength: 0.5,
	chorusLead: 12,
	bassRange: 7,
	bassStrength: 0.45,
	bassFast: 140,
	dropReach: 0.5,
	finaleDelay: 160,
};

const rhythmTiming = {
	margin: 0.15,
	marginShare: 0.3,
	zoneMargin: 0.22,
	zoneMarginShare: 0.4,
	finalMargin: 0.18,
	idleBeats: 8,
	resync: 0.08,
	smoothing: 0.1,
	grace: 0.05,
	maxGap: 2,
	finaleTime: 2400,
	impactFrame: 70,
	flashGap: 1000,
	sweepTime: 1100,
	gradeFade: 600,
	hold: 4000,
	finaleHold: 6000,
	finaleStars: 180,
};

const rhythmParticles = {
	hit: 7,
	burst: 16,
	record: 24,
	finale: 40,
	finaleStars: 4,
	distance: 2.5,
	spread: 3,
	lift: 1.2,
};

const rhythmClock = { time: 0, now: 0, seen: -1 };
const rhythmPerfect = new Map();
const rhythmPerfectGap = 2;
const rhythmPerfectStart = 1.5;

let rhythmBox = null;
let isFlashNoticed = false;
let isHeartCalled = false;
let rhythmBar = null;
let rhythmScore = null;
let rhythmRecord = null;
let rhythmSong = null;
let rhythmSegments = [];
let rhythmZones = [];
let rhythmCount = 0;
let rhythmBest = 0;
let rhythmLastBeat = null;
let rhythmLastTap = 0;
let rhythmFrame = 0;
let rhythmBeatSeen = null;
let rhythmHold = 0;
let rhythmGrade = null;
let rhythmGradeLeaving = null;
let rhythmGradeTimer = 0;
let rhythmGradeIndex = 0;
let rhythmCrazyBeat = null;
let rhythmFlashAt = -Infinity;
let rhythmDropNext = null;
let rhythmHarmony = 0;
let rhythmPalette = [];
let rhythmChorusBeat = null;
let isBassNow = false;
let isRhythmActive = false;
let hasNewRecord = false;
let isResuming = false;
let isChorusNow = false;
let hasFinished = false;

function getRecordKey(name) {
	return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function loadRecords() {
	try {
		const saved = JSON.parse(localStorage.getItem(rhythmKey)) || {};
		const records = {};
		Object.entries(saved).forEach(([name, value]) => {
			const key = getRecordKey(name);
			records[key] = Math.max(records[key] || 0, Number(value) || 0);
		});
		return records;
	} catch (error) {
		return null;
	}
}

function getRecord(name) {
	const records = loadRecords();
	return records ? records[getRecordKey(name)] || 0 : 0;
}

function saveRecord(name, value) {
	const records = loadRecords();
	if (!records) return;
	const key = getRecordKey(name);
	records[key] = Math.max(records[key] || 0, value);
	try {
		localStorage.setItem(rhythmKey, JSON.stringify(records));
	} catch (error) {
		return;
	}
}

function getMaxStreak(song) {
	if (rhythmPerfect.has(song.name)) return rhythmPerfect.get(song.name);

	const saved = [rhythmSegments, rhythmZones];
	let total = 0;
	try {
		rhythmSegments = buildSegments(song);
		rhythmZones = buildZones(song);
		total = Math.round(getBeat(song.finalHit)) - Math.ceil(getBeat(rhythmPerfectStart)) + 1;
	} finally {
		[rhythmSegments, rhythmZones] = saved;
	}
	rhythmPerfect.set(song.name, total);
	return total;
}

function isPerfectSong(song) {
	if (!song || !song.bpm || !song.finalHit) return false;
	const best = Math.max(getRecord(song.name), song === rhythmSong ? rhythmBest : 0);
	return best >= getMaxStreak(song) - rhythmPerfectGap;
}

function getPlayingSong() {
	if (!isMusicPlaying()) return null;
	return releaseData.find((item) => item.audio === previewSource && item.bpm) || null;
}

function getSongTime(now) {
	const current = performance.now();
	const time = previewAudio.currentTime;
	const guess = rhythmClock.time + (current - rhythmClock.now) / 1000;

	if (previewAudio.seeking || previewAudio.readyState < 3) {
		rhythmClock.seen = time;
		rhythmClock.time = time;
	} else if (time !== rhythmClock.seen) {
		rhythmClock.seen = time;
		rhythmClock.time = Math.abs(time - guess) > rhythmTiming.resync ? time : guess + (time - guess) * rhythmTiming.smoothing;
	} else {
		rhythmClock.time = guess;
	}
	rhythmClock.now = current;
	return rhythmClock.time - (current - now) / 1000;
}

function buildSegments(song) {
	const segments = [{ start: 0, bpm: song.bpm, beatOffset: song.beatOffset, base: 0 }];

	(song.tempoChanges || []).forEach((change) => {
		const last = segments[segments.length - 1];
		const lastBeat = last.base + ((change.start - last.beatOffset) * last.bpm) / 60;
		const firstBeat = ((change.start - change.beatOffset) * change.bpm) / 60;
		segments.push({ start: change.start, bpm: change.bpm, beatOffset: change.beatOffset, base: Math.ceil(lastBeat) - Math.ceil(firstBeat) });
	});
	return segments;
}

function getSegment(time) {
	return rhythmSegments.reduce((found, segment) => (time >= segment.start ? segment : found), rhythmSegments[0]);
}

function getGridBeat(time) {
	const segment = getSegment(time);
	return segment.base + ((time - segment.beatOffset) * segment.bpm) / 60;
}

function getGridTime(beat, near) {
	const segment = getSegment(near);
	return segment.beatOffset + ((beat - segment.base) * 60) / segment.bpm;
}

function buildZones(song) {
	let shift = 0;

	return (song.transitions || []).filter((zone) => zone.beats && zone.beats.length).map((zone) => {
		const first = Math.floor(Math.min(getGridBeat(zone.start), getGridBeat(zone.beats[0]) - 0.5));
		const knots = [{ time: getGridTime(first, zone.start), beat: first + shift }];
		zone.beats.forEach((time, index) => knots.push({ time, beat: first + shift + index + 1 }));

		const last = knots[knots.length - 1];
		const after = Math.max(zone.end, last.time);
		const next = Math.ceil(Math.max(getGridBeat(zone.end), getGridBeat(last.time) + 0.5));
		knots.push({ time: getGridTime(next, after), beat: last.beat + 1 });
		shift = last.beat + 1 - next;
		return { start: knots[0].time, end: knots[knots.length - 1].time, knots, shift };
	});
}

function getZone(time) {
	return rhythmZones.find((zone) => time >= zone.start && time < zone.end) || null;
}

function getKnot(zone, time) {
	let index = 0;
	while (index < zone.knots.length - 2 && time >= zone.knots[index + 1].time) index++;
	return [zone.knots[index], zone.knots[index + 1]];
}

function getShift(time) {
	return rhythmZones.reduce((shift, zone) => (time >= zone.end ? zone.shift : shift), 0);
}

function getPeriod(time) {
	const zone = getZone(time);
	if (!zone) return 60 / getSegment(time).bpm;
	const [from, to] = getKnot(zone, time);
	return to.time - from.time;
}

function getBeat(time) {
	const zone = getZone(time);
	if (!zone) return getGridBeat(time) + getShift(time);
	const [from, to] = getKnot(zone, time);
	return from.beat + (time - from.time) / (to.time - from.time);
}

function isTransition(time) {
	return (rhythmSong.transitions || []).some((zone) => time >= zone.start && time < zone.end);
}

function getMargin(time) {
	if (isTransition(time)) return Math.min(rhythmTiming.zoneMargin, getPeriod(time) * rhythmTiming.zoneMarginShare);
	return Math.min(rhythmTiming.margin, getPeriod(time) * rhythmTiming.marginShare);
}

function isInside(spans, time) {
	return (spans || []).some(([start, end]) => time >= start && time < end);
}

function isChorus(time) {
	return isInside(rhythmSong.choruses, time);
}

function isFinalHit(time) {
	if (!isRhythmActive || hasFinished || !rhythmSong.finalHit) return false;
	return Math.abs(getBeat(time) - Math.round(getBeat(rhythmSong.finalHit))) * getPeriod(time) <= rhythmTiming.finalMargin;
}

function getRainbow() {
	if (hasSongPalette()) {
		const palette = getPalette();
		const second = palette.second || palette.accent;
		return [palette.accent, second, getHeartColor(0), `color-mix(in srgb, ${palette.accent} 60%, #ffffff)`, `color-mix(in srgb, ${second} 60%, #ffffff)`];
	}
	return heartData.filter((item) => item.color).map((item) => item.color);
}

function setNumber(element, value, effect = "") {
	while (element.children.length > 1) element.firstElementChild.remove();

	const current = element.firstElementChild;
	const next = createElement("span", "rhythm-value", String(value));

	if (current && effect) {
		current.className = effect === "miss" ? "rhythm-value is-falling" : "rhythm-value is-leaving";
	} else if (current) {
		current.remove();
	}
	if (effect) next.classList.add(effect === "miss" ? "is-rising" : "is-entering");
	if (effect === "up" || effect === "big") element.appendChild(createElement("span", effect === "big" ? "rhythm-echo is-big" : "rhythm-echo", String(value)));
	element.appendChild(next);
}

function isStreak() {
	return isRhythmActive && rhythmCount > rhythmLevels.streak;
}

function isAura() {
	return isRhythmActive && rhythmCount >= rhythmLevels.aura;
}

function isCrazy() {
	return isRhythmActive && rhythmCount >= rhythmLevels.crazy;
}

function isWash() {
	return isRhythmActive && rhythmCount >= rhythmLevels.wash;
}

function getShades() {
	return rhythmShades[document.documentElement.dataset.theme === "dark" ? "dark" : "light"];
}

function hasSongPalette() {
	return typeof getPalette().accent === "string";
}

function buildPalette() {
	if (hasSongPalette()) {
		const palette = getPalette();
		const hues = [palette.accent, palette.second || palette.accent, getHeartColor(0)].map(getHue);
		rhythmPalette = isSongCalm() ? hues : [...hues, hues[0] + 28, hues[1] - 28];
		rhythmHarmony++;
		return;
	}
	const hue = getHue(getHeartColor(0));
	const offsets = rhythmHarmonies[rhythmHarmony % rhythmHarmonies.length];
	rhythmPalette = offsets.map((offset) => hue + offset);
	rhythmHarmony++;
}

function getPaletteColors() {
	if (!rhythmPalette.length) buildPalette();
	const shades = getShades();
	return rhythmPalette.map((hue) => hslToHex(hue, shades.saturation, shades.lightness));
}

function getPaletteColor(index) {
	const colors = getPaletteColors();
	return colors[((index % colors.length) + colors.length) % colors.length];
}

function getGradeColor() {
	const palette = getPalette();
	if (stageMode && typeof palette.accent === "string") return rhythmGradeIndex % 2 && palette.second ? palette.second : palette.accent;
	if (isChorusNow && rhythmPalette.length) {
		const shades = getShades();
		return hslToHex(rhythmPalette[rhythmGradeIndex % rhythmPalette.length], 100, shades.gradeLightness);
	}
	const colors = rhythmGrades[document.documentElement.dataset.theme === "dark" ? "dark" : "light"];
	return colors[rhythmGradeIndex % colors.length];
}

function startGrade() {
	if (rhythmGrade) return;
	clearTimeout(rhythmGradeTimer);
	rhythmGrade = rhythmGradeLeaving || [createElement("div", "rhythm-grade"), createElement("div", "rhythm-grade is-color")];
	rhythmGradeLeaving = null;
	rhythmGrade[1].style.setProperty("--grade-color", getGradeColor());
	rhythmGrade.forEach((layer) => {
		if (!layer.isConnected) document.body.appendChild(layer);
	});
	requestAnimationFrame(() => rhythmGrade && rhythmGrade.forEach((layer) => layer.classList.add("is-on")));
}

function shiftGrade() {
	if (!rhythmGrade) return;
	rhythmGradeIndex++;
	rhythmGrade[1].style.setProperty("--grade-color", getGradeColor());
}

function stopGrade() {
	if (!rhythmGrade) return;
	rhythmGradeLeaving = rhythmGrade;
	rhythmGrade = null;
	rhythmGradeLeaving.forEach((layer) => layer.classList.remove("is-on"));
	clearTimeout(rhythmGradeTimer);
	rhythmGradeTimer = setTimeout(() => {
		if (rhythmGradeLeaving) rhythmGradeLeaving.forEach((layer) => layer.remove());
		rhythmGradeLeaving = null;
	}, rhythmTiming.gradeFade);
}

function placeEffect(element) {
	const center = getHeartCenter();
	element.style.setProperty("--x", `${center.x}px`);
	element.style.setProperty("--y", `${center.y}px`);
	element.style.setProperty("--reach", `${getScreenReach(center)}px`);
	document.body.appendChild(element);
}

function burstShapes(types) {
	const center = getHeartCenter();
	const glow = getHeartColor(1);
	if (center.y < 0 || center.y > window.innerHeight) return;
	types.forEach((type, index) => addSkyShape(type, center.x, center.y, type === "comet" ? glow : undefined, index * 60, glow));
}

function canFlash() {
	return !reducedMotion && performance.now() - rhythmFlashAt >= rhythmTiming.flashGap;
}

function flashImpact() {
	if (!canFlash()) return;
	if (stageMode) {
		burstShapes(["lines", "bolt"]);
		shakeScreen();
		return;
	}
	const impact = createElement("div", "rhythm-impact");
	const main = document.querySelector("main");

	rhythmFlashAt = performance.now();
	burstShapes(["lines", "bolt", "reticle"]);
	placeEffect(impact);
	setTimeout(() => impact.classList.add("is-negative"), rhythmTiming.impactFrame);
	setTimeout(() => impact.remove(), rhythmTiming.impactFrame * 2);
	main.classList.remove("is-shaking");
	void main.offsetWidth;
	main.classList.add("is-shaking");
}

function sweepInvert() {
	if (!canFlash() || stageMode) return;
	const sweep = createElement("div", "rhythm-sweep");
	const back = createElement("div", "rhythm-sweep is-back");

	rhythmFlashAt = performance.now();
	burstShapes(["halo", "reticle"]);
	placeEffect(sweep);
	placeEffect(back);
	setTimeout(() => {
		sweep.remove();
		back.remove();
	}, rhythmTiming.sweepTime);
}

function followCrazy() {
	const past = rhythmCount - rhythmLevels.crazy;

	if (past === 0) {
		rhythmCrazyBeat = rhythmBeatSeen === null ? 0 : rhythmBeatSeen;
		startGrade();
		flashImpact();
		return;
	}
	burstShapes(isChorusNow && past % 2 === 0 ? ["spark", "reticle"] : ["spark"]);
	if (past % (isChorusNow ? 4 : 8) === (isChorusNow ? 2 : 4)) burstShapes(["comet"]);
	if (rhythmGrade && past % (isChorusNow ? rhythmLevels.chorusSweep : rhythmLevels.sweepEvery) === 0) sweepInvert();
}

function followPhrase(beat) {
	if (rhythmCrazyBeat === null) rhythmCrazyBeat = beat;
	const step = beat - rhythmCrazyBeat;

	if (rhythmGrade) rhythmGrade[1].style.setProperty("--grade-color", getGradeColor());
	if (reducedMotion) {
		startGrade();
		return;
	}

	if (isChorusNow && !stageMode) {
		if (!rhythmGrade) {
			startGrade();
			flashImpact();
		} else if (step > 0 && step % rhythmLevels.chorusImpact === 0) {
			flashImpact();
		}
		if (step % rhythmLevels.shiftEvery === 0) shiftGrade();
		return;
	}

	const isMono = Math.floor(step / rhythmLevels.phrase) % 2 === 0;
	if (isMono && !rhythmGrade) {
		startGrade();
		flashImpact();
	} else if (!isMono && rhythmGrade) {
		stopGrade();
	} else if (isMono && step % rhythmLevels.shiftEvery === 0 && step % rhythmLevels.phrase !== 0) {
		shiftGrade();
	}
}

function isHype() {
	return isRhythmActive && (isChorusNow || (hasNewRecord && rhythmCount > rhythmLevels.hype));
}

function showRecordState() {
	const divider = rhythmBox.parentElement;

	rhythmScore.classList.toggle("is-hot", rhythmCount >= rhythmMilestone);
	rhythmRecord.classList.toggle("is-new", hasNewRecord);
	divider.classList.toggle("is-streak", isStreak());
	divider.classList.toggle("is-aura", isAura());
	divider.classList.toggle("is-record", isHype());
	setSkyStreak(isStreak());
	if (!isCrazy() || isSongCalm()) {
		if (!isGradeHeld()) stopGrade();
		rhythmCrazyBeat = null;
	}
	if (!isStreak()) setSkyBeat(0);
	if (!isAura()) divider.style.removeProperty("--beat");
	followStage();
}

function getHeartCenter() {
	const heart = heartButton.getBoundingClientRect();
	return { x: heart.left + heart.width / 2, y: heart.top + heart.height / 2 };
}

function getScreenReach(center) {
	return Math.hypot(Math.max(center.x, window.innerWidth - center.x), Math.max(center.y, window.innerHeight - center.y));
}

function getChorusNear(time) {
	const next = (rhythmSong.choruses || []).map(([start]) => start).filter((start) => start > time).sort((a, b) => a - b)[0];
	if (next === undefined) return 0;
	return Math.max(0, Math.min(1, 1 - (next - time) / rhythmWaves.chorusLead));
}

function getWash() {
	if (!isWash() || stageMode) return "";
	return isChorusNow ? "screen" : "inside";
}

function pulseHeart() {
	if (reducedMotion) return;

	const center = getHeartCenter();
	const isFull = isHype();
	const waves = isFull ? 2 : 1;
	const growth = isAura() ? Math.min(1, (rhythmCount - rhythmLevels.aura) / rhythmWaves.growth) : 0;
	const size = (isAura() ? rhythmWaves.minRange + growth * (rhythmWaves.maxRange - rhythmWaves.minRange) : rhythmWaves.guideRange) * 16 * skyScale;
	const near = isWash() ? getChorusNear(getSongTime(performance.now())) : 0;
	const range = isFull ? getScreenReach(center) : size + (getScreenReach(center) - size) * near;
	const strength = isFull ? 1 : isAura() ? rhythmWaves.strength + growth * 0.3 : rhythmWaves.guideStrength;
	const color = isStageCalm() ? getStageAccent() : isChorusNow ? getPaletteColor(rhythmCount) : getHeartColor(1);
	const tintHue = isFull && !stageMode ? getHue(color) : null;

	for (let index = 0; index < waves; index++) {
		pulseSky(center.x, center.y, strength, range, color, index * rhythmWaves.delay, tintHue, getWash());
	}
}

function pulseChorus(beat) {
	if (reducedMotion) return;

	const center = getHeartCenter();
	const color = isStageCalm() ? getStageAccent() : getPaletteColor(beat);
	pulseSky(center.x, center.y, rhythmWaves.chorusStrength, rhythmWaves.chorusRange * 16 * skyScale, color, 0, stageMode ? null : getHue(color), getWash());
}

function pulseRainbow() {
	if (reducedMotion) return;

	const center = getHeartCenter();
	getRainbow().forEach((color, index) => pulseSky(center.x, center.y, 1, getScreenReach(center), color, index * rhythmWaves.finaleDelay));
	for (let index = 0; index < rhythmParticles.finaleStars; index++) {
		setTimeout(() => launchShootingStar(!hasSongPalette()), index * rhythmTiming.finaleStars);
	}
}

function dropRhythm() {
	if (reducedMotion) return;
	const center = getHeartCenter();
	const color = getHeartColor(0);

	burstShapes(["bolt", "halo"]);
	burstRhythm(rhythmParticles.burst);
	pulseSky(center.x, center.y, 1, getScreenReach(center), color, 0, stageMode ? null : getHue(color), stageMode ? "" : "screen");
	if (isCrazy() && !isSongCalm()) flashImpact();
}

function followDrops(time) {
	const drops = rhythmSong.drops || [];

	if (rhythmDropNext === null) rhythmDropNext = drops.filter((drop) => drop <= time).length;
	while (rhythmDropNext < drops.length && time >= drops[rhythmDropNext]) {
		if (time - drops[rhythmDropNext] < rhythmWaves.dropReach) dropRhythm();
		rhythmDropNext++;
	}
}

function pulseBass() {
	if (reducedMotion) return;
	const center = getHeartCenter();
	pulseSky(center.x, center.y, rhythmWaves.bassStrength, rhythmWaves.bassRange * 16 * skyScale, getHeartColor(0));
}

function followBeat(beat, time) {
	const whole = Math.floor(beat);
	const level = Math.pow(1 - (beat - whole), 3);
	const isChorusTime = isChorus(time);
	const isBassTime = !hasFinished && isInside(rhythmSong.bassy, time);

	if (!hasFinished) followDrops(time);
	if (isBassTime !== isBassNow) {
		isBassNow = isBassTime;
		rhythmBox.parentElement.classList.toggle("is-bass", isBassNow);
		if (!isBassNow && !isAura()) rhythmBox.parentElement.style.removeProperty("--beat");
	}

	if (isChorusTime !== isChorusNow) {
		isChorusNow = isChorusTime;
		if (isChorusNow) {
			rhythmChorusBeat = whole;
			buildPalette();
		}
		showRecordState();
		if (isChorusNow && isAura() && !hasFinished) burstShapes(["beam"]);
	}
	if ((isAura() || isBassNow) && !reducedMotion) rhythmBox.parentElement.style.setProperty("--beat", level.toFixed(3));
	setSkyBeat(isStreak() || isBassNow ? level : 0);
	if (whole === rhythmBeatSeen) return;
	rhythmBeatSeen = whole;
	if (isBassNow && whole % (getSegment(time).bpm > rhythmWaves.bassFast ? 2 : 1) === 0) pulseBass();
	if (isChorusNow && whole !== rhythmChorusBeat && (whole - rhythmChorusBeat) % rhythmLevels.phrase === 0) buildPalette();
	if (isChorusNow && !hasFinished) pulseChorus(whole);
	if (isCrazy() && !hasFinished && !isSongCalm()) followPhrase(whole);
	if (!isStreak() || whole % rhythmLevels.shooting !== 0) return;
	launchShootingStar(!hasSongPalette() && rhythmCount >= rhythmLevels.rainbow && whole % rhythmLevels.rainbowEvery === 0);
}

function burstRhythm(amount, colors = null) {
	if (reducedMotion) return;
	for (let index = 0; index < amount; index++) {
		const particle = createElement("span", index % 2 ? "rhythm-particle" : "rhythm-particle is-star");
		const angle = Math.random() * Math.PI * 2;
		const distance = rhythmParticles.distance + Math.random() * rhythmParticles.spread;

		particle.style.setProperty("--x", `${Math.cos(angle) * distance}rem`);
		particle.style.setProperty("--y", `${Math.sin(angle) * distance * 0.6 - rhythmParticles.lift}rem`);
		particle.style.setProperty("--size", `${index % 2 ? 0.2 + Math.random() * 0.2 : 0.45 + Math.random() * 0.4}rem`);
		particle.style.setProperty("--time", `${0.6 + Math.random() * 0.5}s`);
		particle.style.setProperty("--spin", `${Math.round(Math.random() * 180 - 90)}deg`);
		if (colors) particle.style.background = colors[index % colors.length];
		particle.addEventListener("animationend", () => particle.remove());
		rhythmBox.appendChild(particle);
	}
}

function resetRhythm() {
	hideLyrics();
	cancelAnimationFrame(rhythmFrame);
	clearTimeout(rhythmHold);
	rhythmFrame = 0;
	rhythmCount = 0;
	rhythmLastBeat = null;
	rhythmBeatSeen = null;
	hasNewRecord = false;
	isRhythmActive = false;
	isResuming = false;
	isChorusNow = false;
	hasFinished = false;
	rhythmDropNext = null;
	isBassNow = false;
	if (!rhythmBox) return;
	rhythmBox.parentElement.classList.remove("is-bass");
	rhythmBox.classList.remove("is-active", "is-ending", "is-guide");
	showRecordState();
}

function endRhythm() {
	const hold = hasFinished ? rhythmTiming.finaleHold : rhythmTiming.hold;

	cancelAnimationFrame(rhythmFrame);
	clearTimeout(rhythmHold);
	rhythmFrame = 0;
	isRhythmActive = false;
	hideLyrics();
	rhythmLastBeat = null;
	isResuming = false;
	isBassNow = false;
	rhythmBox.parentElement.classList.remove("is-bass");
	rhythmBox.classList.add("is-ending");
	showRecordState();
	if (!isStageBowing()) holdRhythm(hold);
}

function holdRhythm(time) {
	clearTimeout(rhythmHold);
	rhythmHold = setTimeout(() => {
		resetRhythm();
		rhythmSong = null;
	}, time);
}

function allowFlashNotice() {
	isFlashNoticed = false;
	isHeartCalled = false;
	stopHeartCall();
}

function callHeart() {
	const song = getPlayingSong();
	if (isHeartCalled || !song || isRhythmActive || rhythmCount > 0 || !heartButton || !heartButton.isConnected) return;
	isHeartCalled = true;
	const time = 60 / song.bpm;
	const phase = (((previewAudio.currentTime - (song.beatOffset || 0)) % time) + time) % time;
	const divider = heartButton.parentElement;
	divider.style.setProperty("--call-time", `${time.toFixed(3)}s`);
	divider.style.setProperty("--call-delay", `${(-phase).toFixed(3)}s`);
	divider.classList.add("is-calling");
}

function stopHeartCall() {
	if (heartButton && heartButton.isConnected) heartButton.parentElement.classList.remove("is-calling");
}

function showFlashNotice() {
	if (isFlashNoticed) return;
	isFlashNoticed = true;
	document.querySelectorAll(".flash-notice").forEach((old) => old.remove());
	const notice = createElement("p", "flash-notice", getText("flashWarning"));
	notice.style.setProperty("--notice-glow", getHeartColor(0));
	notice.dataset.text = "flashWarning";
	notice.setAttribute("role", "status");
	notice.addEventListener("animationend", (event) => {
		if (event.animationName === "flash-notice") notice.remove();
	});
	const header = document.querySelector(".site-header");
	const bottom = header ? header.getBoundingClientRect().bottom : 0;
	if (bottom > 0) notice.style.top = `${Math.round(bottom + 8)}px`;
	document.body.appendChild(notice);
	const volume = document.querySelector(".preview-volume");
	if (!volume) return;
	const parts = [volume, volume.querySelector(".preview-volume-panel")].filter((part) => part && part.getBoundingClientRect().width && getComputedStyle(part).visibility !== "hidden" && getComputedStyle(part).opacity !== "0");
	if (!parts.length) return;
	const box = notice.getBoundingClientRect();
	const left = Math.min(...parts.map((part) => part.getBoundingClientRect().left));
	const right = Math.max(...parts.map((part) => part.getBoundingClientRect().right));
	const lowest = Math.max(...parts.map((part) => part.getBoundingClientRect().bottom));
	if (box.right > left && box.left < right && notice.offsetTop < lowest + 8) notice.style.top = `${Math.round(lowest + 8)}px`;
}

function startRhythm() {
	isRhythmActive = true;
	setNumber(rhythmScore, rhythmCount);
	setNumber(rhythmRecord, rhythmBest);
	showRecordState();
	rhythmBox.classList.add("is-active");
	pulseHeart();
	burstRhythm(rhythmParticles.burst);
	playRhythmStart();
}

function isRhythmGrace(time) {
	const song = rhythmSong;
	if (!song || !song.tempoChanges) return false;
	return song.tempoChanges.some((change) => {
		if ((song.transitions || []).some((zone) => change.start >= zone.start && change.start <= zone.end)) return false;
		const beat = 60 / change.bpm;
		return time >= change.start - beat && time <= change.start + beat * 3;
	});
}

function forgiveRhythm() {
	isResuming = rhythmCount > 0;
}

function missRhythm() {
	const hadStreak = rhythmCount > 0;
	rhythmCount = 0;
	rhythmLastBeat = null;
	hasNewRecord = false;
	isResuming = false;
	if (!isRhythmActive) return;
	showRecordState();
	if (!hadStreak) return;
	setNumber(rhythmScore, 0, "miss");
	playRhythmMiss();
}

function countHit() {
	const isRecord = rhythmCount > rhythmBest;
	const isNewRecord = isRecord && !hasNewRecord;

	if (isRecord) {
		rhythmBest = rhythmCount;
		hasNewRecord = true;
		saveRecord(rhythmSong.name, rhythmBest);
		if (rhythmBest >= getMaxStreak(rhythmSong) - rhythmPerfectGap) showCrowns();
	}
	return { isRecord, isNewRecord };
}

function hitRhythm(beat) {
	const isNext = rhythmLastBeat === null ? isResuming : beat > rhythmLastBeat && (beat - rhythmLastBeat <= rhythmTiming.maxGap || isResuming);
	rhythmCount = isNext ? rhythmCount + 1 : 1;
	rhythmLastBeat = beat;
	isResuming = false;
	if (rhythmCount >= rhythmGoal) showFlashNotice();
	if (!isRhythmActive && rhythmCount < rhythmGoal) {
		pulseHeart();
		return;
	}

	const isStart = !isRhythmActive;
	const isMilestone = rhythmCount % rhythmMilestone === 0;
	const { isRecord, isNewRecord } = countHit();

	if (isStart) {
		startRhythm();
		return;
	}

	hitCue(rhythmLastTap);

	setNumber(rhythmScore, rhythmCount, isMilestone ? "big" : "up");
	if (isRecord) setNumber(rhythmRecord, rhythmBest, isNewRecord ? "big" : "up");
	showRecordState();
	burstRhythm(isHype() ? rhythmParticles.record : isMilestone ? rhythmParticles.burst : rhythmParticles.hit, isStageCalm() ? [getStageAccent(), getHeartColor(0)] : isChorusNow ? getPaletteColors() : null);
	pulseHeart();
	if (isMilestone && isWash()) burstShapes(["beam"]);
	if (isChorusNow && isWash() && !isCrazy() && rhythmCount % 4 === 0) burstShapes(["comet"]);
	if (isCrazy() && !isSongCalm()) followCrazy();
	if (isMilestone) {
		playRhythmMilestone();
	} else {
		playRhythmHit(rhythmCount);
	}
	if (isNewRecord) playRhythmRecord();
}

function finishRhythm() {
	const divider = rhythmBox.parentElement;

	hasFinished = true;
	rhythmCount++;
	rhythmLastBeat = null;
	isResuming = true;
	const { isRecord } = countHit();

	setNumber(rhythmScore, rhythmCount, "big");
	if (isRecord) setNumber(rhythmRecord, rhythmBest, "big");
	showRecordState();
	stopGrade();
	divider.classList.add("is-finale");
	setTimeout(() => divider.classList.remove("is-finale"), rhythmTiming.finaleTime);
	burstRhythm(rhythmParticles.finale, getRainbow());
	pulseRainbow();
	playRhythmFinale();
}

function tapRhythm(now) {
	const song = getPlayingSong();
	if (!song) return;
	isHeartCalled = true;
	stopHeartCall();
	if (!(now <= performance.now()) || performance.now() - now > 1000) now = performance.now();

	startSound();
	loadLyrics(song);
	if (song !== rhythmSong || rhythmBox.classList.contains("is-ending")) {
		resetRhythm();
		rhythmSong = song;
		rhythmSegments = buildSegments(song);
		rhythmZones = buildZones(song);
		rhythmBest = getRecord(song.name);
	}

	const time = getSongTime(now);
	const beat = getBeat(time);
	const nearest = Math.round(beat);

	rhythmLastTap = time;
	if (isFinalHit(time)) {
		finishRhythm();
	} else if (!hasFinished) {
		const isGrace = isRhythmGrace(time);
		if (Math.abs(beat - nearest) * getPeriod(time) <= getMargin(time) && nearest !== rhythmLastBeat && !(isGrace && rhythmLastBeat !== null && nearest < rhythmLastBeat)) {
			hitRhythm(nearest);
		} else if (isGrace) {
			forgiveRhythm();
		} else {
			missRhythm();
		}
	}
	if (!rhythmFrame) rhythmFrame = requestAnimationFrame(updateRhythm);
}

function moveBar(beat) {
	const swing = ((beat + 0.5) % 2 + 2) % 2;
	const position = swing <= 1 ? swing : 2 - swing;
	rhythmBar.style.transform = `translateX(${position * rhythmBox.clientWidth}px)`;
}

function updateRhythm(now) {
	rhythmFrame = 0;
	if (!rhythmSong || getPlayingSong() !== rhythmSong) {
		if (isRhythmActive) {
			endRhythm();
		} else {
			resetRhythm();
		}
		return;
	}

	const time = getSongTime(now);
	const beat = getBeat(time);

	if (isRhythmActive && !hasFinished && (time - rhythmLastTap) / getPeriod(time) > rhythmTiming.idleBeats) {
		endRhythm();
		return;
	}
	if (rhythmLastBeat !== null && (beat - rhythmLastBeat - rhythmTiming.maxGap) * getPeriod(time) > getMargin(time) + rhythmTiming.grace) {
		if (isRhythmGrace(time)) {
			forgiveRhythm();
		} else {
			missRhythm();
		}
	}
	const isGuide = !isRhythmActive && rhythmLastBeat !== null && rhythmCount > 0;
	rhythmBox.classList.toggle("is-guide", isGuide);
	if (isGuide) moveBar(beat);
	if (!isRhythmActive && rhythmLastBeat === null) return;
	if (isRhythmActive) {
		moveBar(beat);
		followBeat(beat, time);
		followLyrics(time);
	}
	rhythmFrame = requestAnimationFrame(updateRhythm);
}

function initRhythm(signal) {
	const track = createElement("div", "rhythm-track");

	resetRhythm();
	rhythmSong = null;
	rhythmBox = createElement("div", "rhythm");
	rhythmBar = createElement("span", "rhythm-bar");
	rhythmScore = createElement("span", "rhythm-number rhythm-score");
	rhythmRecord = createElement("span", "rhythm-number rhythm-record");
	rhythmBox.setAttribute("aria-hidden", "true");
	track.appendChild(rhythmBar);
	rhythmBox.append(track, rhythmScore, rhythmRecord);
	heartButton.parentElement.appendChild(rhythmBox);
	initLyrics(signal);

	heartButton.addEventListener("pointerdown", (event) => {
		if (event.button === 0) tapRhythm(event.timeStamp);
	}, { signal });
	heartButton.addEventListener("keydown", (event) => {
		if (!event.repeat && (event.key === "Enter" || event.key === " ")) tapRhythm(event.timeStamp);
	}, { signal });
	signal.addEventListener("abort", () => {
		resetRhythm();
		document.querySelectorAll(".flash-notice").forEach((notice) => notice.remove());
	});
}

previewAudio.addEventListener("loadstart", allowFlashNotice);
previewAudio.addEventListener("playing", callHeart);
previewAudio.addEventListener("pause", stopHeartCall);
previewAudio.addEventListener("ended", stopHeartCall);
previewAudio.addEventListener("seeked", () => {
	if (previewAudio.currentTime < 0.5) allowFlashNotice();
});
