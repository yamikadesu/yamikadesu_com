import { lyricsCache, lyricsData, lyricsFailed } from "./lyrics.js?v=9a149ddd";
import { getDataURL } from "../core/language.js?v=f72adf9a";
import { rhythm, stageShow } from "../core/hooks.js?v=8071e840";
import { createElement, getSongFile } from "../core/main.js?v=ca7c558b";
import { previewAudio } from "../player/player.js?v=8d530a4b";
import { getCharacterFile } from "../data/characters.js?v=a49b7938";
import { rhythmGoal } from "../player/tempo.js?v=24a47ade";
import { getHeartCenter, getHeartColor, heartButton } from "../pages/music.js?v=c1a5f7e5";
import { getPalette } from "./effects.js?v=c6263163";

const stagePreload = { limit: 6, near: 12, wait: 8000 };

export const stageTiming = { leave: 1600, back: 2400, rebuild: 2200, typing: 70, bow: 11000, credits: 900, scroll: 900, creditsWait: 4000, impact: 165, impactSecond: 75 };

export const stageSvg = "http://www.w3.org/2000/svg";

const stageCommonURL = "assets/images/stage/common/stage.json";

export let stageCommon = { art: {}, sprites: {}, eyes: {} };

let stageCommonReady = null;
let isStageCommonKnown = false;

export const stageLayers = { back: null, front: null, mid: null, cast: null, over: null, info: null };

export let stageBack = null;
export let stageOrbit = null;
export let stageWord = null;
export let stageBigUntil = 0;
let stageFollowFrame = 0;
export let stageArtFrame = 0;
let stageHeartSeen = "";
export let stageCameoShift = 0;
export let stageMeet = null;
export let stageSingerShown = null;
export const stageRangeShown = new Map();

export let stageRangeData = null;
let stageVideoSupport = null;
let stageImages = new Map();
let stageImageEntry = [];
let stageImageCues = [];
let stageImageNear = 0;

export let stageOrbitKey = "";

export function setStageArtFrame(value) {
	stageArtFrame = value;
}

export function setStageBack(value) {
	stageBack = value;
}

export function setStageBigUntil(value) {
	stageBigUntil = value;
}

export function setStageMeet(value) {
	stageMeet = value;
}

export function setStageOrbit(value) {
	stageOrbit = value;
}

export function setStageOrbitKey(value) {
	stageOrbitKey = value;
}

export function setStageRangeData(value) {
	stageRangeData = value;
}

export function setStageSingerShown(value) {
	stageSingerShown = value;
}

export function setStageWord(value) {
	stageWord = value;
}

export function laterStage(callback, delay) {
	const run = stageShow.getRun();
	setTimeout(() => {
		if (run === stageShow.getRun()) callback();
	}, delay);
}

export function getStageRandom(min, max) {
	return min + Math.random() * (max - min);
}

export function getStageUrl(name) {
	return new URL(`assets/images/stage/${name}.webp`, document.baseURI).href;
}

export function getStageImage(name) {
	return `url("${getStageUrl(name)}")`;
}

export function getStageCharacterColor(id) {
	return getComputedStyle(document.documentElement).getPropertyValue(`--stage-${id}`).trim();
}

export function getStageData() {
	const stage = lyricsData && lyricsData.stage;
	return stage && typeof stage === "object" ? stage : {};
}

export function getStageList(value) {
	if (Array.isArray(value)) return value;
	return value ? [value] : [];
}

export function isSongCalm() {
	const palette = getPalette();
	return Boolean(rhythm.getSong() && lyricsData && lyricsData.name === rhythm.getSong().name && typeof palette.accent === "string") && !getStageData().wild;
}

export function isStageCalm() {
	return stageShow.isOn() && isSongCalm();
}

export function isStageEarned() {
	if (!rhythm.isActive() || rhythm.hasFinished() || !rhythm.getSong()) return false;
	return rhythm.getCount() >= rhythmGoal;
}

export function isStageDataKnown() {
	const name = rhythm.getSong() && rhythm.getSong().name;
	return !name || (isStageCommonKnown && (lyricsCache.has(name) || lyricsFailed.has(name)));
}

export function getStageAccent() {
	const palette = getPalette();
	return typeof palette.accent === "string" ? palette.accent : getHeartColor(0);
}

export function addStageOutline() {
	if (document.getElementById("stage-outline")) return;
	const svg = document.createElementNS(stageSvg, "svg");
	svg.setAttribute("width", "0");
	svg.setAttribute("height", "0");
	svg.setAttribute("aria-hidden", "true");
	svg.style.position = "absolute";
	svg.innerHTML = `<filter id="stage-outline" x="-5%" y="-10%" width="110%" height="120%"><feMorphology in="SourceGraphic" operator="dilate" radius="2" result="grown"/><feComposite in="grown" in2="SourceAlpha" operator="out"/></filter>`;
	document.body.appendChild(svg);
}

export function getStageLayer(kind) {
	let layer = stageLayers[kind];
	if (!layer || !layer.isConnected) {
		layer = createElement("div", `stage stage-${kind}`);
		if (kind !== "info") layer.setAttribute("aria-hidden", "true");
		const page = heartButton.closest("main");
		((kind === "mid" || kind === "cast") && page ? page : document.body).appendChild(layer);
		stageLayers[kind] = layer;
	}
	const palette = getPalette();
	layer.style.setProperty("--stage-color", getStageAccent());
	layer.style.setProperty("--stage-glow", typeof palette.second === "string" ? palette.second : getHeartColor(1));
	return layer;
}

export function getStageBand() {
	const bars = stageShow.getScene() && stageShow.getScene().querySelector(".stage-bars");
	return bars ? parseFloat(getComputedStyle(bars, "::after").height) || 0 : 0;
}

export function addStagePiece(parent, className, life) {
	const piece = createElement("span", className);
	parent.appendChild(piece);
	if (life) setTimeout(() => piece.remove(), life);
	return piece;
}

export function leaveStagePiece(piece) {
	if (!piece) return;
	piece.classList.remove("is-on");
	piece.classList.add("is-leaving");
	setTimeout(() => piece.remove(), 1200);
}

export function leaveStageArt(element, tilt) {
	if (!element.isConnected || element.dataset.fading) return;
	element.dataset.fading = "true";
	const animation = element.animate([
		{ opacity: 1, transform: `translateY(0) rotate(${tilt}deg) scale(1)` },
		{ opacity: 0, transform: `translateY(-1.6rem) rotate(${tilt * 0.4}deg) scale(0.86)` },
	], { duration: 700, easing: "cubic-bezier(0.45, 0, 0.55, 1)", fill: "forwards" });
	animation.addEventListener("finish", () => element.remove());
}

export function showStagePiece(piece) {
	requestAnimationFrame(() => requestAnimationFrame(() => piece.classList.add("is-on")));
	return piece;
}

export function placeStageAtHeart(element) {
	const center = getHeartCenter();
	element.dataset.heart = "true";
	element.style.left = `${center.x.toFixed(1)}px`;
	element.style.top = `${center.y.toFixed(1)}px`;
	askStageHeart();
}

export function getStageCameoTop(cameo) {
	return cameo.offsetWidth * ((parseFloat(getComputedStyle(cameo).getPropertyValue("--row")) || 0) / 100 - 0.5) - (parseFloat(cameo.style.getPropertyValue("--stack")) || 0);
}

export function getStageCameoShift(y) {
	let low = Infinity;
	let high = -Infinity;
	document.querySelectorAll(".stage .stage-cameo:not(.is-leaving)").forEach((cameo) => {
		const top = getStageCameoTop(cameo);
		low = Math.min(low, top);
		high = Math.max(high, top + cameo.offsetWidth);
	});
	if (low === Infinity) return stageCameoShift;
	const edge = (document.body.classList.contains("is-stage") ? getStageBand() : 0) + 8;
	const lift = parseFloat(getComputedStyle(document.documentElement).fontSize) * 1.7;
	return Math.round(Math.max(Math.min(y, window.innerHeight - edge - high), Math.min(y, edge + lift - low)) - y);
}

function followStageHeart() {
	stageFollowFrame = 0;
	if (!heartButton || !heartButton.isConnected) return;
	const pieces = document.querySelectorAll(".stage [data-heart], .stage .stage-cameo");
	if (!pieces.length) {
		stageHeartSeen = "";
		stageCameoShift = 0;
		return;
	}
	const center = getHeartCenter();
	const shift = getStageCameoShift(center.y);
	const seen = `${center.x.toFixed(1)} ${center.y.toFixed(1)}`;
	if (shift !== stageCameoShift) {
		stageCameoShift = shift;
		document.querySelectorAll(".stage .stage-cameo").forEach((cameo) => cameo.style.setProperty("--cameo-shift", `${shift}px`));
	}
	if (seen !== stageHeartSeen) {
		stageHeartSeen = "";
		pieces.forEach((element) => {
			if (element.classList.contains("stage-cameo")) {
				element.style.top = `${center.y.toFixed(0)}px`;
			} else {
				element.style.left = `${center.x.toFixed(1)}px`;
				element.style.top = `${center.y.toFixed(1)}px`;
			}
		});
		stageHeartSeen = seen;
	}
	stageFollowFrame = requestAnimationFrame(followStageHeart);
}

export function askStageHeart() {
	if (stageFollowFrame) return;
	stageFollowFrame = requestAnimationFrame(followStageHeart);
}

export function stopStageHeart() {
	cancelAnimationFrame(stageFollowFrame);
	stageFollowFrame = 0;
}

export function createStageSvg(parent, className) {
	const svg = document.createElementNS(stageSvg, "svg");
	svg.setAttribute("class", className);
	svg.setAttribute("viewBox", `0 0 ${window.innerWidth} ${window.innerHeight}`);
	svg.setAttribute("preserveAspectRatio", "none");
	parent.appendChild(svg);
	return svg;
}

export function addStagePath(svg, path, className) {
	const element = document.createElementNS(stageSvg, "path");
	element.setAttribute("d", path);
	element.setAttribute("pathLength", "1");
	element.setAttribute("class", className);
	svg.appendChild(element);
	return element;
}

export function getStageFolder(song) {
	return song.folder || getSongFile(song.name);
}

function getStageObject(value) {
	return value && typeof value === "object" && !Array.isArray(value) ? value : {};
}

function isStageImageName(value) {
	return typeof value === "string" && value !== "";
}

export function isStageFraction(value, top) {
	return typeof value === "number" && Number.isFinite(value) && value > 0 && value <= top;
}

function cleanStageCommon(data) {
	const source = getStageObject(data);
	const art = {};
	Object.entries(getStageObject(source.art)).forEach(([name, list]) => {
		const images = getStageList(list).filter(isStageImageName);
		if (images.length) art[name] = images;
	});
	const sprites = {};
	Object.entries(getStageObject(source.sprites)).forEach(([name, sprite]) => {
		if (sprite && [sprite.frames, sprite.cols, sprite.rows].every((value) => Number.isInteger(value) && value > 0) && isStageFraction(sprite.time, 60)) sprites[name] = sprite;
	});
	const eyes = {};
	Object.entries(getStageObject(source.eyes)).forEach(([id, eye]) => {
		if (eye && ["x", "y", "width", "height", "turn"].every((key) => Number.isFinite(eye[key]))) eyes[id] = eye;
	});
	return { art, sprites, eyes };
}

export function loadStageCommon() {
	if (!stageCommonReady) {
		stageCommonReady = fetch(getDataURL(stageCommonURL))
			.then((response) => (response.ok ? response.json() : {}))
			.catch(() => {
				stageCommonReady = null;
				return {};
			})
			.then((data) => {
				stageCommon = cleanStageCommon(data);
				isStageCommonKnown = true;
			});
	}
	return stageCommonReady;
}

export function getStageArt(name) {
	return stageCommon.art[name] || [];
}

function getStageSprite(name) {
	return stageCommon.sprites[name] || null;
}

export function getStageSpriteTime(name) {
	const sprite = getStageSprite(name);
	return sprite ? sprite.time * 1000 : 0;
}

export function getStagePolaroid(stage = getStageData()) {
	const polaroid = getStageObject(stage.polaroid);
	const hole = polaroid.window;
	const isHole = Array.isArray(hole) && hole.length === 4 && hole.every((value) => typeof value === "number" && value >= 0 && value <= 1);
	return isStageImageName(polaroid.image) && isStageFraction(polaroid.ratio, 10) && isHole ? polaroid : null;
}

export function getStageCar(stage = getStageData()) {
	const car = getStageObject(stage.car);
	return isStageImageName(car.image) && isStageFraction(car.ratio, 10) ? car : null;
}

export function getStageCircleImage(id) {
	return `common/circle${getCharacterFile(id)}`;
}

export function getStageClouds(stage = getStageData()) {
	const own = getStageList(stage.clouds);
	return own.length ? own : getStageArt("clouds");
}

export function getStagePair(cue, stage = getStageData()) {
	const named = getStageList(cue && cue.who);
	return (named.length ? named : getStageList(stage.cameo)).slice(0, 2);
}

function getStageNeeds(name, stage, cue = {}) {
	if (name === "cloudbank" || name === "clouds") return getStageClouds(stage);
	if (name === "heartbeat") return cue.image ? [] : getStageArt(name);
	if (name === "polaroid") return getStagePolaroid(stage) ? [getStagePolaroid(stage).image] : [];
	if (name === "drive") return getStageCar(stage) ? [getStageCar(stage).image] : [];
	if (name === "meet" || name === "connect") return getStagePair(cue, stage).map(getStageCircleImage);
	return getStageArt(name);
}

export function getStageLogo(stage) {
	return typeof stage.logo === "number" && stage.logo > 0 ? stage.logo : 0;
}

function getStagePreload(data, song) {
	const stage = data.stage && typeof data.stage === "object" ? data.stage : {};
	const entry = new Set();
	entry.add(`${getStageFolder(song)}/aura`);
	if (getStageLogo(stage)) entry.add(`${getStageFolder(song)}/logo`);
	if (stage.backdrop) entry.add(stage.backdrop);
	if (typeof stage.cover === "string") entry.add(stage.cover);
	getStageList(stage.ambient).forEach((name) => getStageNeeds(name, stage).forEach((image) => entry.add(image)));
	getStageList(stage.cameo).concat(getStageList(stage.bow), (data.cues || []).map((cue) => cue.who).filter(Boolean)).forEach((id) => entry.add(getStageCircleImage(id)));
	(data.lines || []).forEach((line) => getStageList(line.singers).forEach((id) => entry.add(getStageCircleImage(id))));
	const cues = [];
	const list = data.cues || [];
	list.forEach((cue) => {
		const names = cue.image && cue.image !== "heart" ? [cue.image] : [];
		const end = cue.stay ? Math.min(Infinity, ...list.filter((other) => other.stay && other.effect === cue.effect && other.start > cue.start).map((other) => other.start)) : cue.end;
		names.concat(getStageNeeds(cue.effect, stage, cue)).forEach((name) => {
			if (!entry.has(name)) cues.push({ name, start: cue.start, end });
		});
	});
	return { entry: [...entry], cues };
}

function getStageImageOrder() {
	const time = previewAudio.currentTime || 0;
	const ranks = new Map();
	stageImageEntry.forEach((name, index) => ranks.set(name, [0, index]));
	stageImageCues.forEach((cue) => {
		const rank = cue.start <= time && time < cue.end ? [1, 0] : cue.start > time ? [2, cue.start - time] : [3, time - cue.end];
		const known = ranks.get(cue.name);
		if (!known || rank[0] < known[0] || (rank[0] === known[0] && rank[1] < known[1])) ranks.set(cue.name, rank);
	});
	return [...ranks.entries()].filter(([name]) => !stageImages.has(name)).sort(([, first], [, second]) => first[0] - second[0] || first[1] - second[1]).map(([name, rank]) => ({ name, isNear: rank[0] < 2 || (rank[0] === 2 && rank[1] <= stagePreload.near) }));
}

function loadStageImage(name) {
	const images = stageImages;
	const image = new Image();
	images.set(name, false);
	image.src = `assets/images/stage/${name}.webp`;
	const loaded = image.decode ? image.decode() : new Promise((resolve, reject) => {
		image.addEventListener("load", resolve);
		image.addEventListener("error", reject);
	});
	const done = loaded.then(() => {
		images.set(name, true);
	}, () => {});
	return Promise.race([done, new Promise((resolve) => setTimeout(resolve, stagePreload.wait))]);
}

function pumpStageImages() {
	const order = getStageImageOrder();
	const near = order.filter((item) => item.isNear);
	const wanted = near.length || stageImageNear ? near.slice(0, Math.max(0, stagePreload.limit - stageImageNear)) : order;
	wanted.forEach((item) => {
		if (item.isNear) stageImageNear++;
		loadStageImage(item.name).then(() => {
			if (item.isNear) stageImageNear--;
			pumpStageImages();
		});
	});
}

export function preloadStage(data, song) {
	getStageImageOrder().forEach((item) => loadStageImage(item.name));
	const { entry, cues } = getStagePreload(data, song);
	stageImages = new Map();
	stageImageEntry = entry;
	stageImageCues = cues;
	pumpStageImages();
}

export function getStageHeartImage() {
	const image = heartButton && heartButton.querySelector("img");
	return image ? image.src : "assets/images/hearts/pink.webp";
}

export function playStageSprite(element, name, options = {}) {
	const sprite = getStageSprite(name);
	if (!sprite) return null;
	const frames = [];
	for (let index = 0; index <= sprite.frames; index++) {
		const frame = Math.min(index, sprite.frames - 1);
		const x = ((frame % sprite.cols) / (sprite.cols - 1)) * 100;
		const y = (Math.floor(frame / sprite.cols) / Math.max(1, sprite.rows - 1)) * 100;
		frames.push({ backgroundPosition: `${x.toFixed(3)}% ${y.toFixed(3)}%`, easing: "steps(1, end)" });
	}
	element.style.backgroundImage = getStageImage(name);
	element.style.backgroundSize = `${sprite.cols * 100}% ${sprite.rows * 100}%`;
	return element.animate(frames, { duration: sprite.time * 1000, fill: "forwards", ...options });
}

export function canPlayStageVideo() {
	if (stageVideoSupport === null) {
		const video = document.createElement("video");
		stageVideoSupport = video.canPlayType("video/webm; codecs=vp9") !== "" && !/^((?!chrome|android).)*safari/i.test(navigator.userAgent);
	}
	return stageVideoSupport;
}

const stageNarrow = window.matchMedia("(max-width: 699px), (max-width: 1200px) and (orientation: portrait)");

export function isStageNarrow() {
	return stageNarrow.matches;
}
