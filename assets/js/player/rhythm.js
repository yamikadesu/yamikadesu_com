import { followStage, stageMode } from "../stage/stage.js?v=9081dd17";
import { getText, setTextAttribute } from "../core/language.js?v=f72adf9a";
import { setRhythm } from "../core/hooks.js?v=8071e840";
import { createElement, getInputKey } from "../core/main.js?v=ca7c558b";
import { getHue, hslToHex } from "../core/color.js?v=d44276c2";
import { launchShootingStar, pulseSky, setSkyBeat, setSkyStreak, skyScale } from "../core/sky.js?v=897cd44f";
import { playRhythmFinale, playRhythmHit, playRhythmMilestone, playRhythmMiss, playRhythmRecord, playRhythmStart, startSound } from "../core/sound.js?v=9708e477";
import { isMusicPlaying, previewAudio, previewSource } from "./player.js?v=8d530a4b";
import { buildSegments, buildZones, getBeat, getLoadedSong, getPeriod, getPlayingSong, getSegment, getSongTime, rhythmGoal, rhythmTiming, setTempoSegments, setTempoZones, tempoSegments } from "./tempo.js?v=24a47ade";
import { getMaxStreak, getRecord, perfectGap, saveRecord, writeRecords } from "./records.js?v=6c41ea4f";
import { askHeartJump, centerHeart, getHeartCenter, getHeartColor, getScreenReach, heartButton, heartData, scrollKeys, showCrowns, snapHeart } from "../pages/music.js?v=c1a5f7e5";
import { burstShapes, canFlash, claimFlash, getPalette, getShapesTime, hasSongPalette, isGradeHeld, rhythmParticles, shakeScreen } from "../stage/effects.js?v=c6263163";
import { fetchLyrics, followLyrics, hideLyrics, hitCue, initLyrics, loadLyrics } from "../stage/lyrics.js?v=9a149ddd";
import { getStageAccent, isSongCalm, isStageCalm } from "../stage/stageCore.js?v=82b749a5";
import { closeStageBow, isStageBowing, openStageCreditsCentered, stageBowManual, stageBowSong } from "../stage/stageBow.js?v=16b60381";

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

let rhythmBox = null;
let isFlashNoticed = false;
let isHeartCalled = false;
let rhythmBar = null;
let rhythmWidth = null;
let rhythmScore = null;
let rhythmRecord = null;
let rhythmSong = null;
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
let isTabFocus = false;
let watchStop = null;
let isRhythmWatching = false;
let isStreakWatched = false;
let rhythmWatchTimer = 0;
let rhythmWatchBeat = null;
let isScrollLocked = false;
let scrollLockEvents = null;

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

function flashImpact() {
	const shapes = stageMode ? ["lines", "bolt"] : ["lines", "bolt", "reticle"];
	if (!claimFlash(Math.max(rhythmTiming.impactFrame * 2, getShapesTime(shapes)))) return;
	burstShapes(shapes, true);
	if (stageMode) {
		shakeScreen();
		return;
	}
	const impact = createElement("div", "rhythm-impact");
	const main = document.querySelector("main");

	placeEffect(impact);
	setTimeout(() => impact.classList.add("is-negative"), rhythmTiming.impactFrame);
	setTimeout(() => impact.remove(), rhythmTiming.impactFrame * 2);
	main.classList.remove("is-shaking");
	void main.offsetWidth;
	main.classList.add("is-shaking");
}

function sweepInvert() {
	if (stageMode || !claimFlash(rhythmTiming.sweepTime)) return;
	const sweep = createElement("div", "rhythm-sweep");
	const back = createElement("div", "rhythm-sweep is-back");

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
	if (!isAura()) setHeartBeat(null);
	followStage();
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
	const canImpact = isCrazy() && !isSongCalm() && canFlash();

	burstShapes(canImpact ? ["halo"] : ["bolt", "halo"]);
	burstRhythm(rhythmParticles.burst);
	pulseSky(center.x, center.y, 1, getScreenReach(center), color, 0, stageMode ? null : getHue(color), stageMode ? "" : "screen");
	if (canImpact) flashImpact();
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
		if (!isBassNow && !isAura()) setHeartBeat(null);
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
	if ((isAura() || isBassNow) && !reducedMotion) setHeartBeat(level.toFixed(3));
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
	cancelAnimationFrame(rhythmFrame);
	clearTimeout(rhythmHold);
	rhythmFrame = 0;
	rhythmCount = 0;
	markStreakWatched(isRhythmWatching);
	rhythmLastBeat = null;
	rhythmBeatSeen = null;
	hasNewRecord = false;
	isRhythmActive = false;
	isResuming = false;
	isChorusNow = false;
	hasFinished = false;
	rhythmDropNext = null;
	isBassNow = false;
	hideLyrics();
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
		callHeart();
	}, time);
}

function allowFlashNotice() {
	isFlashNoticed = false;
	isHeartCalled = false;
	stopHeartCall();
}

function callHeart() {
	const song = getPlayingSong();
	if (isHeartCalled || !song || isRhythmActive || rhythmCount > 0 || isRhythmWatching || stageBowSong || !heartButton || !heartButton.isConnected || rhythmBox.classList.contains("is-active")) return;
	isHeartCalled = true;
	const time = 60 / song.bpm;
	const phase = (((previewAudio.currentTime - (song.beatOffset || 0)) % time) + time) % time;
	const divider = heartButton.parentElement;
	divider.style.setProperty("--call-time", `${time.toFixed(3)}s`);
	divider.style.setProperty("--call-delay", `${(-phase).toFixed(3)}s`);
	divider.classList.add("is-calling");
}

function labelHeart() {
	if (!heartButton || !heartButton.isConnected) return;
	setTextAttribute(heartButton, "aria-label", isMusicPlaying() ? "heartRhythm" : "changeHeart");
}

function stopHeartCall() {
	if (heartButton && heartButton.isConnected) heartButton.parentElement.classList.remove("is-calling");
}

function releaseHeartCall() {
	isHeartCalled = false;
	stopHeartCall();
}

function recallHeart() {
	isHeartCalled = false;
	callHeart();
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
	if (watchStop && isRhythmWatching) parts.push(watchStop);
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
	if (!isRhythmWatching) playRhythmStart();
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
	markStreakWatched(isRhythmWatching);
	const hadStreak = rhythmCount > 0;
	rhythmCount = 0;
	rhythmLastBeat = null;
	hasNewRecord = false;
	isResuming = false;
	if (!isRhythmActive) return;
	showRecordState();
	if (!hadStreak) return;
	setNumber(rhythmScore, 0, "miss");
	if (!isRhythmWatching) playRhythmMiss();
}

function countHit() {
	const isRecord = !isStreakWatched && rhythmCount > rhythmBest;
	const isNewRecord = isRecord && !hasNewRecord;

	if (isRecord) {
		rhythmBest = rhythmCount;
		hasNewRecord = true;
		saveRecord(rhythmSong, rhythmBest);
		if (rhythmBest >= getMaxStreak(rhythmSong) - perfectGap) showCrowns();
	}
	return { isRecord, isNewRecord };
}

function hitRhythm(beat) {
	const isNext = rhythmLastBeat === null ? isResuming : beat > rhythmLastBeat && (beat - rhythmLastBeat <= rhythmTiming.maxGap || isResuming);
	rhythmCount = isNext ? rhythmCount + 1 : 1;
	if (isRhythmWatching) rhythmCount = Math.max(rhythmCount, rhythmGoal);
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
	if (isRhythmWatching) return;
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
	if (!isRhythmWatching) playRhythmFinale();
}

function tapRhythm(now) {
	if (stageBowManual) closeStageBow();
	const song = getPlayingSong();
	if (!song) return;
	isHeartCalled = true;
	stopHeartCall();
	if (!(now <= performance.now()) || performance.now() - now > 1000) now = performance.now();

	startSound();
	loadLyrics(song);
	if (song !== rhythmSong || rhythmBox.classList.contains("is-ending")) prepareRhythmSong(song);

	const time = getSongTime(now);
	const beat = getBeat(time);
	const nearest = Math.round(beat);

	rhythmLastTap = time;
	if (isFinalHit(time)) {
		finishRhythm();
	} else if (!hasFinished) {
		const isGrace = isRhythmGrace(time);
		if ((isRhythmWatching && !isRhythmActive) || (Math.abs(beat - nearest) * getPeriod(time) <= getMargin(time) && nearest !== rhythmLastBeat && !(isGrace && rhythmLastBeat !== null && nearest < rhythmLastBeat))) {
			hitRhythm(nearest);
		} else if (isGrace) {
			forgiveRhythm();
		} else {
			missRhythm();
		}
	}
	if (!rhythmFrame) rhythmFrame = requestAnimationFrame(updateRhythm);
}

function setHeartBeat(level) {
	rhythmBox.parentElement.querySelectorAll("img").forEach((image) => {
		if (level === null) {
			image.style.removeProperty("--beat");
		} else {
			image.style.setProperty("--beat", level);
		}
	});
}

function getRhythmWidth() {
	if (rhythmWidth === null) rhythmWidth = rhythmBox.clientWidth;
	return rhythmWidth;
}

function moveBar(beat) {
	const swing = ((beat + 0.5) % 2 + 2) % 2;
	const position = swing <= 1 ? swing : 2 - swing;
	rhythmBar.style.transform = `translateX(${position * getRhythmWidth()}px)`;
}

function updateRhythm(now) {
	rhythmFrame = 0;
	if (isRhythmWatching && rhythmSong && previewAudio.paused && getLoadedSong() === rhythmSong) return;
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

const heartHintIcons = {
	watch: "M12 5C6.6 5 2.8 9.2 1.5 12c1.3 2.8 5.1 7 10.5 7s9.2-4.2 10.5-7C21.2 9.2 17.4 5 12 5zm0 11.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zm0-2.3a2.2 2.2 0 1 0 0-4.4 2.2 2.2 0 0 0 0 4.4z",
	credits: "M4 5h2.5v2.5H4zM8.5 5.4H20v1.7H8.5zM4 10.75h2.5v2.5H4zM8.5 11.15H20v1.7H8.5zM4 16.5h2.5V19H4zM8.5 16.9H16v1.7H8.5z",
	stop: "M6.4 5 5 6.4l5.6 5.6L5 17.6 6.4 19l5.6-5.6 5.6 5.6 1.4-1.4-5.6-5.6L19 6.4 17.6 5 12 10.6z",
};

const heartSpaceInputs = ["range", "checkbox", "radio", "button", "submit", "reset", "color", "file", "image"];

function markStreakWatched(isWatched) {
	if (isStreakWatched && !isWatched && rhythmScore) {
		rhythmScore.replaceChildren();
		rhythmRecord.replaceChildren();
	}
	isStreakWatched = isWatched;
	document.body.classList.toggle("is-streak-watched", isWatched);
}

function setRhythmWatching(isOn) {
	if (isOn && stageBowManual) closeStageBow();
	if (!isOn && isTabFocus && watchStop && document.activeElement === watchStop && heartButton && heartButton.isConnected) heartButton.focus({ preventScroll: true });
	isRhythmWatching = isOn;
	if (isOn) markStreakWatched(true);
	rhythmWatchBeat = null;
	clearTimeout(rhythmWatchTimer);
	document.body.classList.toggle("is-watching", isOn);
	if (isOn) watchRhythm();
	followScrollLock();
}

function startRhythmWatching() {
	if (isRhythmWatching) return;
	const tap = rhythmLastTap;
	centerHeart().then((isDone) => {
		if (isDone && !isRhythmWatching && rhythmLastTap === tap && heartButton && heartButton.isConnected) setRhythmWatching(true);
	});
}

function isScrollLockWanted() {
	return isRhythmWatching && Boolean(getPlayingSong()) && !stageBowSong && Boolean(heartButton) && heartButton.isConnected;
}

function blockLockedScroll(event) {
	if (!isScrollLocked || !event.cancelable) return;
	const target = event.target instanceof Element ? event.target : null;
	if ((event.type === "wheel" && event.ctrlKey) || (event.type === "touchmove" && event.touches.length > 1)) return;
	if (event.type === "keydown" && (!scrollKeys.includes(event.key) || (target && target.closest("input, textarea, select, [contenteditable]")))) return;
	event.preventDefault();
}

function setScrollLock(isOn) {
	if (isScrollLocked === isOn) return;
	isScrollLocked = isOn;
	document.documentElement.classList.toggle("is-scroll-locked", isOn);
	askHeartJump();
	if (scrollLockEvents) scrollLockEvents.abort();
	scrollLockEvents = null;
	if (!isOn) return;
	scrollLockEvents = new AbortController();
	const options = { passive: false, signal: scrollLockEvents.signal };
	window.addEventListener("wheel", blockLockedScroll, options);
	window.addEventListener("touchmove", blockLockedScroll, options);
	window.addEventListener("keydown", blockLockedScroll, options);
	window.addEventListener("scroll", snapHeart, { passive: true, signal: scrollLockEvents.signal });
	window.addEventListener("focusin", snapHeart, { signal: scrollLockEvents.signal });
}

function followScrollLock() {
	if (!isScrollLockWanted()) {
		setScrollLock(false);
		return;
	}
	if (isScrollLocked) return;
	centerHeart().then(() => {
		if (!isScrollLockWanted()) return;
		setScrollLock(true);
		snapHeart();
	});
}

function watchRhythm() {
	clearTimeout(rhythmWatchTimer);
	if (!isRhythmWatching) return;
	if (!getPlayingSong() || previewAudio.paused || previewAudio.seeking || document.hidden || !heartButton || !heartButton.isConnected) {
		rhythmWatchTimer = setTimeout(watchRhythm, 200);
		return;
	}
	if (!tempoSegments.length || rhythmSong !== getPlayingSong()) {
		tapRhythm(performance.now());
		rhythmWatchBeat = Math.round(getBeat(rhythmLastTap));
	}
	const time = getSongTime(performance.now());
	const beat = getBeat(time);
	let target = Math.ceil(beat + 0.02);
	if (target === rhythmWatchBeat) target++;
	rhythmWatchTimer = setTimeout(() => {
		if (isRhythmWatching && !previewAudio.paused && !previewAudio.seeking) {
			tapRhythm(performance.now());
			rhythmWatchBeat = Math.round(getBeat(rhythmLastTap));
		}
		watchRhythm();
	}, Math.max(5, (target - beat) * getPeriod(time) * 1000));
}

function resumeRhythmWatching() {
	if (!isRhythmWatching || !isRhythmActive || document.hidden || getPlayingSong() !== rhythmSong) return;
	const time = getSongTime(performance.now());
	rhythmLastTap = time;
	if (rhythmLastBeat !== null) rhythmLastBeat = Math.max(rhythmLastBeat, Math.round(getBeat(time)) - 1);
	if (!rhythmFrame) rhythmFrame = requestAnimationFrame(updateRhythm);
}

function stopRhythmWatching() {
	if (!isRhythmWatching) return;
	setRhythmWatching(false);
	if (hasFinished || stageBowSong) return;
	resetRhythm();
	followStage();
}

function prepareRhythmSong(song) {
	resetRhythm();
	rhythmSong = song;
	setTempoSegments(buildSegments(song));
	setTempoZones(buildZones(song));
	rhythmBest = getRecord(song);
}

function createHeartHintButton(text, icon, onClick, signal) {
	const button = createElement("button", "heart-hint-button");
	const label = createElement("span", "", getText(text));
	button.type = "button";
	button.dataset.sound = "";
	label.dataset.text = text;
	button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${icon}"/></svg>`;
	button.appendChild(label);
	button.addEventListener("click", () => {
		const hadFocus = isTabFocus && document.activeElement === button;
		onClick();
		if (hadFocus) heartButton.focus({ preventScroll: true });
	}, { signal });
	return button;
}

function isRhythmStart() {
	return Boolean(getPlayingSong()) && !isRhythmActive && rhythmCount === 0;
}

function createWatchStop(signal) {
	const button = createElement("button", "float-button watch-stop");
	button.type = "button";
	button.dataset.sound = "";
	button.dataset.tooltip = "";
	setTextAttribute(button, "aria-label", "stopWatching");
	button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${heartHintIcons.stop}"/></svg>`;
	button.addEventListener("mousedown", (event) => event.preventDefault(), { signal });
	button.addEventListener("click", () => {
		const hadFocus = document.activeElement === button;
		stopRhythmWatching();
		if (hadFocus) heartButton.focus({ preventScroll: true });
	}, { signal });
	const volume = document.querySelector(".preview-volume");
	if (volume) volume.after(button);
	else document.getElementById("page").appendChild(button);
	watchStop = button;
	signal.addEventListener("abort", () => {
		button.remove();
		if (watchStop === button) watchStop = null;
	});
}

function releaseMouseFocus() {
	const active = document.activeElement;
	if (!isTabFocus && active instanceof HTMLElement && active.closest("button, [role='button'], summary")) active.blur();
}

function isHeartSpace(event) {
	const target = event.target instanceof Element ? event.target : document.body;
	const isKey = event.key === " " || (event.key === "Enter" && target === document.body);
	if (!isKey || event.ctrlKey || event.metaKey || event.altKey || target === heartButton) return false;
	if (target.closest("textarea, select, [contenteditable]")) return false;
	if (target instanceof HTMLInputElement && !heartSpaceInputs.includes(target.type)) return false;
	return !(isTabFocus && target.closest("button, [role='button'], summary, input"));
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
	rhythmWidth = null;
	const rhythmSize = new ResizeObserver(() => {
		rhythmWidth = null;
	});
	rhythmSize.observe(rhythmBox);
	signal.addEventListener("abort", () => rhythmSize.disconnect());
	window.addEventListener("resize", () => {
		rhythmWidth = null;
	}, { signal });
	labelHeart();
	initLyrics(signal);

	const hint = createElement("div", "heart-hint");
	const hintText = createElement("p", "heart-hint-text");
	const hintActions = createElement("div", "heart-hint-actions");
	function labelHint() {
		hintText.dataset.html = getInputKey("heartHint");
		hintText.innerHTML = getText(hintText.dataset.html);
	}
	labelHint();
	document.addEventListener("inputchange", labelHint, { signal });
	hintActions.append(
		createHeartHintButton("watchSong", heartHintIcons.watch, startRhythmWatching, signal),
		createHeartHintButton("creditsSong", heartHintIcons.credits, openStageCreditsCentered, signal),
	);
	hint.append(hintText, hintActions);
	heartButton.parentElement.appendChild(hint);
	const hintSize = new ResizeObserver(() => hint.parentElement.style.setProperty("--hint-height", `${hint.offsetHeight}px`));
	hintSize.observe(hint);
	signal.addEventListener("abort", () => hintSize.disconnect());
	createWatchStop(signal);

	heartButton.addEventListener("pointerdown", (event) => {
		if (event.button !== 0) return;
		stopRhythmWatching();
		tapRhythm(event.timeStamp);
	}, { signal });
	heartButton.addEventListener("mousedown", (event) => event.preventDefault(), { signal });
	heartButton.addEventListener("keydown", (event) => {
		if (event.repeat || (event.key !== "Enter" && event.key !== " ")) return;
		const isStart = event.key === " " && isRhythmStart();
		stopRhythmWatching();
		tapRhythm(event.timeStamp);
		if (isStart) centerHeart();
	}, { signal });
	isTabFocus = false;
	document.addEventListener("pointerdown", () => {
		isTabFocus = false;
	}, { capture: true, signal });
	document.addEventListener("keydown", (event) => {
		if (event.key === "Tab") isTabFocus = true;
		if (!isHeartSpace(event)) return;
		event.preventDefault();
		if (event.repeat) return;
		releaseMouseFocus();
		const isStart = isRhythmStart();
		stopRhythmWatching();
		tapRhythm(event.timeStamp);
		heartButton.click();
		if (isStart) centerHeart();
	}, { signal });
	document.addEventListener("keyup", (event) => {
		if (isHeartSpace(event)) event.preventDefault();
	}, { signal });
	window.addEventListener("pageshow", (event) => {
		if (event.persisted && isRhythmWatching && !previewSource) setRhythmWatching(false);
	}, { signal });
	signal.addEventListener("abort", () => {
		if (isRhythmWatching) setRhythmWatching(false);
		resetRhythm();
		document.querySelectorAll(".flash-notice").forEach((notice) => notice.remove());
	});
}

previewAudio.addEventListener("play", () => fetchLyrics(getLoadedSong()));
previewAudio.addEventListener("loadstart", allowFlashNotice);
previewAudio.addEventListener("playing", callHeart);
previewAudio.addEventListener("playing", resumeRhythmWatching);
document.addEventListener("visibilitychange", resumeRhythmWatching);
document.addEventListener("visibilitychange", writeRecords);
window.addEventListener("pagehide", writeRecords);
previewAudio.addEventListener("pause", releaseHeartCall);
previewAudio.addEventListener("ended", stopHeartCall);
["playing", "pause", "ended", "emptied"].forEach((name) => previewAudio.addEventListener(name, followScrollLock));
["playing", "pause", "ended", "emptied"].forEach((name) => previewAudio.addEventListener(name, labelHeart));
previewAudio.addEventListener("ended", () => {
	if (isRhythmWatching) setRhythmWatching(false);
});
previewAudio.addEventListener("seeked", () => {
	if (previewAudio.currentTime < 0.5) allowFlashNotice();
});
setRhythm({
	getSong: () => rhythmSong,
	getCount: () => rhythmCount,
	getBest: () => rhythmBest,
	getBox: () => rhythmBox,
	isActive: () => isRhythmActive,
	isWatching: () => isRhythmWatching,
	isScrollLocked: () => isScrollLocked,
	hasFinished: () => hasFinished,
	burstRhythm,
	callHeart,
	flashImpact,
	followScrollLock,
	getPaletteColors,
	holdRhythm,
	initRhythm,
	isCrazy,
	prepareRhythmSong,
	pulseHeart,
	pulseRainbow,
	recallHeart,
	setRhythmWatching,
	startGrade,
	stopGrade,
	stopHeartCall,
	sweepInvert,
});
