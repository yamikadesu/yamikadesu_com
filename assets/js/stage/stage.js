import { bowStage, closeStageBowFrom, cutStageBow, dismissStageBow, isStageBowing, relayoutStageCredits, resetStageBow, showStageBowCover, stageBowSong, unlinkStageCast } from "./stageBow.js?v=16b60381";
import { rhythm, setStageShow } from "../core/hooks.js?v=8071e840";
import { createElement } from "../core/main.js?v=ca7c558b";
import { pulseSky } from "../core/sky.js?v=897cd44f";
import { previewAudio } from "../player/player.js?v=8d530a4b";
import { getSongTime, rhythmGoal } from "../player/tempo.js?v=24a47ade";
import { getHeartCenter, getHeartColor, getScreenReach } from "../pages/music.js?v=c1a5f7e5";
import { burstShapes, isGradeHeld } from "./effects.js?v=c6263163";
import { lyricsBox, lyricsData, lyricsLine } from "./lyrics.js?v=9a149ddd";
import { askStageHeart, getStageAccent, getStageData, getStageFolder, getStageImage, getStageLayer, getStageList, isSongCalm, isStageCalm, isStageDataKnown, isStageEarned, loadStageCommon, placeStageAtHeart, preloadStage, setStageArtFrame, setStageBack, setStageBigUntil, setStageMeet, setStageOrbit, setStageOrbitKey, setStageRangeData, setStageSingerShown, setStageWord, showStagePiece, stageArtFrame, stageBack, stageLayers, stageMeet, stageRangeShown, stageTiming, stopStageHeart } from "./stageCore.js?v=82b749a5";
import { bringStageCameo, cheerStage, followStageRanges, followStageSingers, holdStageCameo, isStageGone, meetStageCircles, releaseStageCameo, showStageCameo } from "./stageCast.js?v=02251f2b";
import { ensureStageBackdrop, ensureStageLasting, getStageBackdropAt, showStageBackdrop, stageScenes } from "./stageScenes.js?v=37ac398e";
import { askStageArt, cancelStagePage, collapseStagePage, followStageLine, playStageCue, restoreStageCursor, restoreStageTitle, stageCollapseTimer } from "./stageCues.js?v=71a62799";

const stageLevels = { deep: 200 };

let stageTimers = [];
let stageReturnTimer = 0;
let stageThemeTimer = 0;
let isStageDark = false;
let isStageDeep = false;
let isStageBowed = false;
let stageShownSong = null;
let isStageLive = false;
let stageBuiltData = null;
export let stageMode = false;
let stageScene = null;
let stageCast = null;
let stageRun = 0;

let stageAdopted = [];

function quietStage() {
	stageRun++;
	resetStageBow();
	unlinkStageCast();
	setStageMeet(null);
	setStageSingerShown(null);
	restoreStageCursor();
	cancelStagePage(true);
	collapseStagePage(false);
	restoreStageTitle();
	Object.values(stageLayers).forEach((layer) => {
		if (!layer) return;
		[...layer.children].forEach((piece) => {
			if (piece === stageScene || piece === stageBack || piece === stageCast || piece.dataset.fading) return;
			piece.dataset.fading = "true";
			piece.animate([{ opacity: getComputedStyle(piece).opacity }, { opacity: 0 }], { duration: 400, fill: "forwards" });
			setTimeout(() => piece.remove(), 420);
		});
	});
	document.querySelectorAll(".stage-drive, .stage-connect").forEach((car) => {
		car.animate([{ opacity: getComputedStyle(car).opacity }, { opacity: 0 }], { duration: 400, fill: "forwards" });
		setTimeout(() => car.remove(), 420);
	});
}

function syncStageData() {
	if (!stageMode || !lyricsData || stageBuiltData === lyricsData || isStageBowing()) return;
	leaveStage();
	enterStage();
}

function isStageWanted() {
	if (!isStageEarned() || !isStageDataKnown()) return false;
	const start = getStageData().start;
	return !Number.isFinite(start) || getSongTime(performance.now()) >= start;
}

export function followStage() {
	if (rhythm.hasFinished() && rhythm.isActive() && rhythm.getCount() >= rhythmGoal && !isStageBowed && rhythm.getSong()) {
		isStageBowed = true;
		stageShownSong = null;
		bowStage();
	}
	if (!rhythm.isActive() && !rhythm.hasFinished()) stageShownSong = null;
	if (!rhythm.hasFinished()) isStageBowed = false;
	const isLive = rhythm.isActive() && rhythm.getCount() >= rhythmGoal;
	if (!isLive) setStageSingerShown(null);
	if (!isLive && isStageLive && !rhythm.hasFinished()) quietStage();
	isStageLive = isLive;
	const isWanted = isStageWanted();
	if (isWanted && !stageMode) enterStage();
	if (!isWanted && stageMode && !isStageBowing()) leaveStage();
	syncStageData();
	ensureStageLasting();
	ensureStageBackdrop();
	const isDeep = stageMode && rhythm.getCount() >= stageLevels.deep;
	if (isDeep && !isStageDeep && !reducedMotion) {
		if (isStageCalm()) {
			const center = getHeartCenter();
			pulseSky(center.x, center.y, 1, getScreenReach(center), getStageAccent(), 0, null, "");
		} else {
			rhythm.pulseRainbow();
		}
		burstShapes(["beam", "halo"]);
	}
	isStageDeep = isDeep;
}

function darkenStage(data) {
	clearTimeout(stageThemeTimer);
	const wanted = data.wild ? "dark" : data.bright ? "light" : "";
	if (!wanted || document.documentElement.dataset.theme === wanted) return;
	stageThemeTimer = setTimeout(() => {
		if (!stageMode) return;
		isStageDark = true;
		if (lyricsBox && !reducedMotion) lyricsBox.animate([{ opacity: 1 }, { opacity: 0.15, offset: 0.4 }, { opacity: 1 }], { duration: 700, easing: "ease-in-out" });
		setTimeout(() => {
			if (isStageDark) document.documentElement.dataset.theme = wanted;
		}, reducedMotion ? 0 : 280);
	}, 900);
}

function lightenStage() {
	clearTimeout(stageThemeTimer);
	if (!isStageDark) return;
	isStageDark = false;
	applyTheme();
}

function enterStage() {
	const data = getStageData();
	const center = getHeartCenter();

	stageBuiltData = lyricsData;
	stageMode = true;
	clearTimeout(stageReturnTimer);
	document.body.classList.remove("is-stage-return");
	document.body.classList.add("is-stage");
	darkenStage(data);
	if (data.collapse) collapseStagePage(true);
	setStageBack(createElement("div", "stage-scene"));
	stageScene = createElement("div", "stage-scene");
	stageCast = createElement("div", "stage-scene");
	getStageLayer("back").appendChild(stageBack);
	getStageLayer("front").appendChild(stageScene);
	getStageLayer("cast").appendChild(stageCast);
	stageScene.appendChild(createElement("span", "stage-bars"));
	const scrim = createElement("span", "stage-scrim");
	placeStageAtHeart(scrim);
	stageScene.appendChild(scrim);
	stageShownSong = rhythm.getSong();
	if (rhythm.getSong()) {
		const aura = createElement("span", "stage-aura");
		aura.style.backgroundImage = getStageImage(`${getStageFolder(rhythm.getSong())}/aura`);
		stageBack.prepend(aura);
	}
	const backdrop = getStageBackdropAt(getSongTime(performance.now()));
	if (data.wild) stageBack.classList.add("is-wild");
	if (Number.isFinite(data.backdropOpacity)) stageBack.style.setProperty("--backdrop-opacity", data.backdropOpacity);
	if (typeof data.backdropPosition === "string") stageBack.style.setProperty("--backdrop-position", data.backdropPosition);
	if (Number.isFinite(data.backdropFade)) stageBack.style.setProperty("--backdrop-fade", `${data.backdropFade}s`);
	if (Number.isFinite(data.backdropBrightness)) stageBack.style.setProperty("--backdrop-brightness", data.backdropBrightness);
	if (backdrop) showStageBackdrop(stageBack, backdrop);
	if (isStageCalm() && !isGradeHeld()) rhythm.stopGrade();
	const time = rhythm.getSong() ? getSongTime(performance.now()) : 0;
	stageAdopted = [];
	getStageList(data.cameo).slice(0, 2).forEach((id, index) => {
		if (isStageGone(id, time)) return;
		const present = bringStageCameo(id);
		if (present && !present.closest(".stage-scene")) {
			holdStageCameo(present, "stage");
			stageAdopted.push(present);
			return;
		}
		const cameo = showStageCameo(stageScene, id, index ? "right" : "left", 0);
		holdStageCameo(cameo, "stage");
		stageAdopted.push(cameo);
	});
	if (!reducedMotion) {
		getStageList(data.ambient || "stars").forEach((name) => {
			const scene = stageScenes[name];
			if (!scene) return;
			if (scene.build) scene.build(scene.isBack ? stageBack : stageScene);
			if (scene.spawn) {
				stageTimers.push(setInterval(() => {
					if (stageScene && stageScene.childElementCount < 70 && !document.hidden) scene.spawn(stageScene);
				}, scene.every));
			}
		});
		pulseSky(center.x, center.y, 1, getScreenReach(center), getHeartColor(0), 0, null, "");
		burstShapes(["halo", "beam"]);
	}
	ensureStageLasting();
	showStagePiece(stageScene);
	showStagePiece(stageBack);
	showStagePiece(stageCast);
	const meetTime = rhythm.getSong() ? getSongTime(performance.now()) : 0;
	if (stageMeet && stageMeet.song === rhythm.getSong() && stageMeet.cue.start <= meetTime && meetTime < stageMeet.cue.end - 1.5 && !reducedMotion) meetStageCircles(stageMeet.cue, true);
	if (lyricsData && lyricsLine >= 0 && lyricsData.lines[lyricsLine]) followStageLine(lyricsData.lines[lyricsLine]);
}

function leaveStage() {
	const scenes = [stageScene, stageBack, stageCast];

	stageAdopted.forEach((cameo) => releaseStageCameo(cameo, "stage"));
	stageAdopted = [];

	stageRun++;
	setStageBigUntil(0);
	stageMode = false;
	stageScene = null;
	setStageBack(null);
	stageCast = null;
	setStageOrbit(null);
	setStageWord(null);
	stageTimers.forEach(clearInterval);
	stageTimers = [];
	document.body.classList.remove("is-stage");
	lightenStage();
	document.body.classList.add("is-stage-return");
	clearTimeout(stageReturnTimer);
	stageReturnTimer = setTimeout(() => document.body.classList.remove("is-stage-return"), stageTiming.back);
	collapseStagePage(false);
	scenes.forEach((scene) => {
		if (!scene) return;
		scene.classList.remove("is-on");
		setTimeout(() => scene.remove(), stageTiming.leave);
	});
}

function stopStage() {
	stageTimers.forEach(clearInterval);
	stageTimers = [];
	stageMode = false;
	isStageDeep = false;
	isStageBowed = false;
	resetStageBow();
	setStageBigUntil(0);
	isStageLive = false;
	stageShownSong = null;
	stopStageHeart();
	cancelAnimationFrame(stageArtFrame);
	setStageArtFrame(0);
	cancelStagePage();
	stageScene = null;
	setStageBack(null);
	stageCast = null;
	setStageOrbit(null);
	setStageWord(null);
	setStageMeet(null);
	setStageSingerShown(null);
	stageAdopted = [];
	stageRangeShown.clear();
	setStageRangeData(null);
	setStageOrbitKey("");
	restoreStageCursor();
	clearTimeout(stageReturnTimer);
	clearTimeout(stageCollapseTimer);
	lightenStage();
	document.body.classList.remove("is-stage", "is-stage-return", "is-collapsed", "is-rebuilding");
	stageRun++;
	Object.keys(stageLayers).forEach((kind) => {
		if (stageLayers[kind]) stageLayers[kind].remove();
		stageLayers[kind] = null;
	});
	restoreStageTitle();
}

function initStage(signal) {
	window.addEventListener("scroll", askStageHeart, { passive: true, signal });
	window.addEventListener("resize", askStageHeart, { signal });
	window.addEventListener("resize", relayoutStageCredits, { signal });
	window.addEventListener("resize", askStageArt, { signal });
	document.addEventListener("translate", relayoutStageCredits, { signal });
	["play", "seeked", "loadstart"].forEach((name) => previewAudio.addEventListener(name, cutStageBow, { signal }));
	document.addEventListener("pointerdown", closeStageBowFrom, { signal });
	window.addEventListener("wheel", closeStageBowFrom, { passive: true, signal });
	window.addEventListener("touchmove", closeStageBowFrom, { passive: true, signal });
	document.addEventListener("keydown", (event) => {
		if (event.key === "Escape" && !event.defaultPrevented) dismissStageBow();
	}, { signal });
	signal.addEventListener("abort", stopStage);
}

setStageShow({
	isOn: () => stageMode,
	getBowSong: () => stageBowSong,
	getCast: () => stageCast,
	getRun: () => stageRun,
	getScene: () => stageScene,
	askStageArt,
	cheerStage,
	enterStage,
	followStage,
	followStageLine,
	followStageRanges,
	followStageSingers,
	getStageAccent,
	initStage,
	isSongCalm,
	isStageBowing,
	loadStageCommon,
	playStageCue,
	preloadStage,
	relayoutStageCredits,
	showStageBowCover,
	syncStageData,
});
