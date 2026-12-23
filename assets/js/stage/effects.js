import { getHeartCenter, getHeartColor, getScreenReach } from "../pages/music.js?v=c1a5f7e5";
import { lyrics, rhythm, stageShow } from "../core/hooks.js?v=8071e840";
import { createElement } from "../core/main.js?v=ca7c558b";
import { getHue } from "../core/color.js?v=d44276c2";
import { addSkyShape, isSkyActive, launchShootingStar, pulseSky, skyStreak } from "../core/sky.js?v=897cd44f";
import { rhythmTiming } from "../player/tempo.js?v=24a47ade";

const rainIconSets = {
	star: ["star", "sparkleSmall"],
	sparkle: ["sparkle", "sparkleSmall", "sparkleThin"],
	note: ["noteEighth", "noteDouble", "notesTwo"],
	wind: ["wind"],
	petal: [],
};

const cueShapes = { reticle: ["reticle", "halo"], spark: ["spark", "halo"], bolt: ["bolt", "halo"], beam: ["beam"], glitch: ["lines"] };
const flashCues = { frame: () => true, blink: () => true, bloom: () => true, invert: () => !stageShow.isOn(), impact: () => !stageShow.isSongCalm() };

let gradeUntil = 0;
let glitchTimer = 0;
export let isCuePlaying = false;

export function setGradeUntil(value) {
	gradeUntil = value;
}

export function getPalette() {
	const palette = lyrics.getData() && lyrics.getData().palette;
	return palette && typeof palette === "object" ? palette : {};
}

export function hasSongPalette() {
	return typeof getPalette().accent === "string";
}

export function paintPalette(element) {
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

function showTint(cue, isHush) {
	showLayer(isHush ? "lyrics-tint is-hush" : "lyrics-tint", cue, (layer) => {
		if (cue.color) layer.style.setProperty("--tint", cue.color);
		placeHole(layer);
	});
}

export function getCueHold(cue) {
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
	const names = rainIconSets[cue.icon] || rainIconSets.star;
	const hold = getCueHold(cue);
	showLayer("lyrics-rain", cue, (layer) => {
		layer.style.setProperty("--rain-color", getHeartColor(0));
		for (let index = 0; index < 16; index++) {
			const drop = createElement("span", names.length ? "lyrics-drop" : "lyrics-drop is-petal");
			if (names.length) drop.style.setProperty("--icon", lyrics.getLyricsIcon(names[index % names.length]));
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
	const box = lyrics.getBox() ? lyrics.getBox().getBoundingClientRect() : null;
	if (!box) return;
	layer.style.setProperty("--cx", `${(box.left + box.width / 2).toFixed(0)}px`);
	layer.style.setProperty("--cy", `${(box.top + box.height * 0.3).toFixed(0)}px`);
}

function spotlight(cue) {
	showLayer("lyrics-tint is-spotlight", cue, placeHole);
}

export function fadeLayers(isNow) {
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

export function restartClass(element, className) {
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

export function shakeScreen() {
	restartClass(document.querySelector("main"), "is-shaking");
}

export function isFlashCue(cue) {
	if (Object.prototype.hasOwnProperty.call(cueShapes, cue.effect)) return getShapesTime(cueShapes[cue.effect]) > 0;
	return Object.prototype.hasOwnProperty.call(flashCues, cue.effect) && flashCues[cue.effect]();
}

export function playCue(cue) {
	isCuePlaying = true;
	try {
		runCue(cue);
	} finally {
		isCuePlaying = false;
	}
}

const effectCuesAlways = {
	tint: (cue) => showTint(cue, false),
	hush: (cue) => showTint(cue, true),
	spotlight: (cue) => spotlight(cue),
};

const effectCuesMotion = {
	bloom: (cue) => {
		if (claimFlash(getCueHold(cue) * 1000)) showLayer("lyrics-tint is-bloom", cue, (layer) => layer.style.setProperty("--tint", stageShow.getStageAccent()));
	},
	rain: (cue) => rainIcons(cue),
	invert: () => rhythm.sweepInvert(),
	comet: () => {
		burstShapes(["comet"]);
		lyrics.laterLyrics(() => burstShapes(["comet"]), 220);
	},
	shake: () => shakeScreen(),
	zoom: () => restartClass(lyrics.getBox(), "is-zoom"),
	warp: (cue, center, color) => {
		restartClass(lyrics.getBox(), "is-warp");
		pulseSky(center.x, center.y, 0.6, getScreenReach(center), color, 0);
	},
	duotone: (cue) => {
		if (rhythm.isCrazy()) return;
		gradeUntil = performance.now() + getCueHold(cue) * 1000;
		rhythm.startGrade();
		lyrics.laterLyrics(() => {
			if (!isGradeHeld() && !rhythm.isCrazy()) rhythm.stopGrade();
		}, getCueHold(cue) * 1000 + 50);
	},
	impact: () => {
		if (stageShow.isSongCalm()) {
			burstShapes(["spark", "halo"]);
		} else {
			rhythm.flashImpact();
		}
	},
	rainbow: () => rhythm.pulseRainbow(),
	wave: (cue, center, color) => pulseSky(center.x, center.y, 1, getScreenReach(center), color, 0, stageShow.isOn() || stageShow.isSongCalm() ? null : getHue(color), stageShow.isOn() || stageShow.isSongCalm() ? "" : "screen"),
	stars: () => {
		rhythm.burstRhythm(rhythmParticles.burst);
		for (let index = 0; index < 3; index++) lyrics.laterLyrics(() => launchShootingStar(index === 2 && !hasSongPalette()), index * 160);
	},
	glitch: () => {
		if (!lyrics.getBox()) return;
		const box = lyrics.getBox();
		box.classList.remove("is-glitch");
		void box.offsetWidth;
		box.classList.add("is-glitch");
		clearTimeout(glitchTimer);
		glitchTimer = setTimeout(() => box.classList.remove("is-glitch"), 1150);
	},
};

function runCue(cue) {
	const center = getHeartCenter();
	const color = getHeartColor(0);
	const always = Object.prototype.hasOwnProperty.call(effectCuesAlways, cue.effect) && effectCuesAlways[cue.effect];
	if (always) always(cue);
	stageShow.playStageCue(cue);
	if (reducedMotion) return;
	if (Object.prototype.hasOwnProperty.call(cueShapes, cue.effect)) burstShapes(cueShapes[cue.effect]);
	const motion = Object.prototype.hasOwnProperty.call(effectCuesMotion, cue.effect) && effectCuesMotion[cue.effect];
	if (motion) motion(cue, center, color);
}

export function isGradeHeld() {
	return performance.now() < gradeUntil && lyrics.isLyricsOn();
}

export const rhythmParticles = {
	hit: 7,
	burst: 16,
	record: 24,
	finale: 40,
	finaleStars: 4,
	distance: 2.5,
	spread: 3,
	lift: 1.2,
};

const flashShapes = ["bolt", "lines"];

let flashFree = -Infinity;

export function getShapesTime(types) {
	if (!isSkyActive()) return 0;
	return types.reduce((end, type, index) => flashShapes.includes(type) ? Math.max(end, index * rhythmTiming.shapeDelay + skyStreak[`${type}Life`]) : end, 0);
}

export function burstShapes(types, isClaimed = false) {
	const center = getHeartCenter();
	const glow = getHeartColor(1);
	if (center.y < 0 || center.y > window.innerHeight) return;
	const flashTime = getShapesTime(types);
	const canShow = isClaimed || !flashTime || claimFlash(flashTime);
	const shapes = canShow ? types : types.filter((type) => !flashShapes.includes(type));
	shapes.forEach((type, index) => addSkyShape(type, center.x, center.y, type === "comet" ? glow : undefined, index * rhythmTiming.shapeDelay, glow));
}

export function canFlash() {
	return !reducedMotion && performance.now() >= flashFree;
}

export function claimFlash(duration) {
	const hold = duration + rhythmTiming.flashGap;
	if (!canFlash() || lyrics.isFlashCueAhead(hold / 1000)) return false;
	flashFree = performance.now() + hold;
	return true;
}
