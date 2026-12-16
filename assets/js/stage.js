const stageLevels = { deep: 200 };

const stageTiming = { leave: 1600, back: 2400, rebuild: 2200, typing: 70, bow: 11000, credits: 900, scroll: 900, creditsWait: 4000 };

const stageTap = { double: 400, reach: 40, slop: 12 };

const stageCreditsFloor = 0.62;

const stageCreditsComfort = 0.85;

const stageSvg = "http://www.w3.org/2000/svg";

const stageSprites = {
	"common/tentacles": { frames: 28, cols: 7, rows: 4, time: 2.24 },
	"common/eye": { frames: 21, cols: 7, rows: 3, time: 1.89 },
	"common/dreamsFly": { frames: 38, cols: 8, rows: 5, time: 3.04 },
	"common/kevinGrab": { frames: 7, cols: 7, rows: 1, time: 0.91 },
	"common/watcherEye": { frames: 11, cols: 11, rows: 1, time: 2.93 },
};

const stageCirclesURL = "assets/images/stage/common/circles.json";

const stageCircleDefault = { x: 0.5, y: 0.5, size: 1 };

let stageCircles = null;

const stageEyes = { lust: [0.48, 0.495, 0.5, 0.18, -4], lux: [0.395, 0.51, 0.46, 0.18, 6] };

const stagePolaroid = { image: "DrivingIntoStarlight/disPolaroid", ratio: 0.7524, window: [0.0759, 0.0381, 0.9272, 0.6762] };

const stageCar = { image: "DrivingIntoStarlight/disMinicar", ratio: 1.0361 };

const stageScenes = {
	stars: { every: 650, spawn: spawnStageTwinkle },
	road: { every: 110, spawn: spawnStageStreak },
	wires: { every: 1100, spawn: spawnStageWire },
	embers: { every: 150, spawn: spawnStageEmber },
	spores: { every: 240, spawn: spawnStageSpore },
	watchers: { every: 1400, spawn: spawnStageWatcher },
	petals: { every: 280, spawn: spawnStagePetal },
	notes: { every: 900, spawn: spawnStageNote },
	hearts: { every: 850, spawn: spawnStageHeart },
	tentacles: { every: 7500, spawn: sweepStageTentacles },
	constellation: { every: 2600, spawn: spawnStageConstellation },
	debris: { every: 220, spawn: spawnStageDebris },
	film: { build: buildStageFilm },
	skyline: { build: buildStageSkyline },
	grid: { build: buildStageGrid },
	rays: { build: buildStageRays },
	eye: { build: buildStageEye },
	sins: { build: buildStageOrbit },
	cloudbank: { build: buildStageCloudbank },
	perch: { build: buildStagePerch },
};

const stageFalling = ".site-logo, .site-nav > a, .site-tools, .section-title, .latest-release > *, .section-subtitle, #discography > li, .link-group";

const stageVanishing = ".site-logo, .site-nav > a, .site-tools, .section-title, .latest-release > *, .section-subtitle, #discography > li";

const stageLayers = { back: null, front: null, mid: null, cast: null, over: null, info: null };

let stageMode = false;
let stageScene = null;
let stageBack = null;
let stageOrbit = null;
let stageCast = null;
let stageWord = null;
let stageTimers = [];
let stageTitle = null;
let stageTitleShown = "";
let stageTitleTimer = 0;
let stageReturnTimer = 0;
let stageThemeTimer = 0;
let isStageDark = false;
let stageCollapseTimer = 0;
let stageRun = 0;
let isStageDeep = false;
let isStageBowed = false;
let stageBowUntil = 0;
let stageBowSong = null;
let stageBowCast = [];
let stageBowTimer = 0;
let stageBowLeft = 0;
let stageShownSong = null;
let stageBigUntil = 0;
let isStageLive = false;
let stageFollowFrame = 0;
let stageHeartSeen = "";
let stageMeet = null;
let stageCursorTimer = 0;
let stageSingerShown = null;
let stageBuiltData = null;
const stageBackdropFailed = new Set();

const stagePageAnimations = new Set();

const stageBowHolds = new Set();

let stageBowTap = null;

let stageBowPress = null;

const stageLives = new WeakMap();

const stageBackdrops = new WeakMap();

const stageMeetMoves = new WeakMap();

const stageHolds = new WeakMap();

const stageRangeShown = new Map();

let stageRangeData = null;

let stageOrbitKey = "";

let stageAdopted = [];

function laterStage(callback, delay) {
	const run = stageRun;
	setTimeout(() => {
		if (run === stageRun) callback();
	}, delay);
}

function getStageRandom(min, max) {
	return min + Math.random() * (max - min);
}

function getStageUrl(name) {
	return new URL(`assets/images/stage/${name}.webp`, document.baseURI).href;
}

function getStageImage(name) {
	return `url("${getStageUrl(name)}")`;
}

function getStageCharacterColor(id) {
	return getComputedStyle(document.documentElement).getPropertyValue(`--stage-${id}`).trim();
}

function getStagePair(cue, stage = getStageData()) {
	const named = getStageList(cue && cue.who);
	return (named.length ? named : getStageList(stage.cameo)).slice(0, 2);
}

function getStageData() {
	const stage = lyricsData && lyricsData.stage;
	return stage && typeof stage === "object" ? stage : {};
}

function getStageList(value) {
	if (Array.isArray(value)) return value;
	return value ? [value] : [];
}

function isSongCalm() {
	const palette = getPalette();
	return Boolean(rhythmSong && lyricsData && lyricsData.name === rhythmSong.name && typeof palette.accent === "string") && !getStageData().wild;
}

function isStageCalm() {
	return stageMode && isSongCalm();
}

function getStageAccent() {
	const palette = getPalette();
	return typeof palette.accent === "string" ? palette.accent : getHeartColor(0);
}

function addStageOutline() {
	if (document.getElementById("stage-outline")) return;
	const svg = document.createElementNS(stageSvg, "svg");
	svg.setAttribute("width", "0");
	svg.setAttribute("height", "0");
	svg.setAttribute("aria-hidden", "true");
	svg.style.position = "absolute";
	svg.innerHTML = `<filter id="stage-outline" x="-5%" y="-10%" width="110%" height="120%"><feMorphology in="SourceGraphic" operator="dilate" radius="2" result="grown"/><feComposite in="grown" in2="SourceAlpha" operator="out"/></filter>`;
	document.body.appendChild(svg);
}

function getStageLayer(kind) {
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

function addStagePiece(parent, className, life) {
	const piece = createElement("span", className);
	parent.appendChild(piece);
	if (life) setTimeout(() => piece.remove(), life);
	return piece;
}

function leaveStagePiece(piece) {
	if (!piece) return;
	piece.classList.remove("is-on");
	piece.classList.add("is-leaving");
	setTimeout(() => piece.remove(), 1200);
}

function showStagePiece(piece) {
	requestAnimationFrame(() => requestAnimationFrame(() => piece.classList.add("is-on")));
	return piece;
}

function placeStageAtHeart(element) {
	const center = getHeartCenter();
	element.dataset.heart = "true";
	element.style.left = `${center.x.toFixed(1)}px`;
	element.style.top = `${center.y.toFixed(1)}px`;
	askStageHeart();
}

function followStageHeart() {
	stageFollowFrame = 0;
	if (!heartButton || !heartButton.isConnected) return;
	const pieces = document.querySelectorAll(".stage [data-heart], .stage .stage-cameo");
	if (!pieces.length) {
		stageHeartSeen = "";
		return;
	}
	const center = getHeartCenter();
	const seen = `${center.x.toFixed(1)} ${center.y.toFixed(1)}`;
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

function askStageHeart() {
	if (stageFollowFrame) return;
	stageFollowFrame = requestAnimationFrame(followStageHeart);
}

function animateStagePage(element, frames, options) {
	const animation = element.animate(frames, element.classList.contains("stage-cameo") ? { ...options, composite: "add" } : options);
	stagePageAnimations.add(animation);
	element.classList.add("is-bending");
	const done = () => {
		stagePageAnimations.delete(animation);
		if (![...stagePageAnimations].some((item) => item.effect && item.effect.target === element)) element.classList.remove("is-bending");
	};
	animation.addEventListener("finish", done);
	animation.addEventListener("cancel", done);
	return animation;
}

function cancelStagePage(isGentle) {
	[...stagePageAnimations].forEach((animation) => {
		const target = animation.effect && animation.effect.target;
		if (isGentle && target && target.isConnected && !reducedMotion && animation.playState === "running") {
			const style = getComputedStyle(target);
			const from = { transform: style.transform, filter: style.filter, opacity: style.opacity };
			animation.cancel();
			target.animate([from, { transform: "none", filter: "none", opacity: 1 }], { duration: 500, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
			return;
		}
		animation.cancel();
	});
	stagePageAnimations.clear();
	document.querySelectorAll(".is-bending").forEach((element) => element.classList.remove("is-bending"));
	const speaker = document.getElementById("preview-speaker");
	if (speaker) speaker.classList.remove("is-calling");
}

function quietStage() {
	stageRun++;
	clearTimeout(stageBowTimer);
	stageBowUntil = 0;
	stageBowSong = null;
	stageBowCast = [];
	stageBowHolds.clear();
	if (stageScene) stageScene.classList.remove("is-bowing");
	if (rhythmBox) rhythmBox.classList.remove("is-credits");
	unlinkStageCast();
	stageMeet = null;
	stageSingerShown = null;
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

function createStageSvg(parent, className) {
	const svg = document.createElementNS(stageSvg, "svg");
	svg.setAttribute("class", className);
	svg.setAttribute("viewBox", `0 0 ${window.innerWidth} ${window.innerHeight}`);
	svg.setAttribute("preserveAspectRatio", "none");
	parent.appendChild(svg);
	return svg;
}

function addStagePath(svg, path, className) {
	const element = document.createElementNS(stageSvg, "path");
	element.setAttribute("d", path);
	element.setAttribute("pathLength", "1");
	element.setAttribute("class", className);
	svg.appendChild(element);
	return element;
}

function getStageFolder(song) {
	return song.folder || getSongFile(song.name);
}

function getStageLogo(stage) {
	return typeof stage.logo === "number" && stage.logo > 0 ? stage.logo : 0;
}

function preloadStage(data, song) {
	const stage = data.stage && typeof data.stage === "object" ? data.stage : {};
	const names = new Set();
	names.add(`${getStageFolder(song)}/aura`);
	if (getStageLogo(stage)) names.add(`${getStageFolder(song)}/logo`);
	if (stage.backdrop) names.add(stage.backdrop);
	if (typeof stage.cover === "string") names.add(stage.cover);
	getStageList(stage.ambient).forEach((name) => {
		if (name === "tentacles" || name === "eye") names.add(`common/${name}`);
		if (name === "watchers") names.add("common/watcherEye");
		if (name === "skyline") ["common/building1", "common/building2", "common/building3"].forEach((building) => names.add(building));
		if (name === "cloudbank") getStageList(stage.clouds).concat(stage.clouds ? [] : ["common/cloudPink", "common/cloudWhite", "common/cloudBlue"]).forEach((cloud) => names.add(cloud));
		if (name === "perch") names.add("common/estrellitaYami");
	});
	(data.cues || []).forEach((cue) => {
		if (cue.image && cue.image !== "heart") names.add(cue.image);
		if (cue.effect === "heartbeat") names.add(cue.image || "common/memoriaHeart");
		if (cue.effect === "tentacles" || cue.effect === "eye") names.add(`common/${cue.effect}`);
		if (cue.effect === "flyby") names.add("common/dreamsFly");
		if (cue.effect === "grab") names.add("common/kevinGrab");
		if (cue.effect === "watchers") names.add("common/watcherEye");
		if (cue.effect === "polaroid") names.add(stagePolaroid.image);
		if (cue.effect === "drive") names.add(stageCar.image);
		if (cue.effect === "meet" || cue.effect === "connect") getStagePair(cue, stage).forEach((id) => names.add(`common/circle${getCharacterFile(id)}`));
		if (cue.effect === "clouds") getStageList(stage.clouds).concat(stage.clouds ? [] : ["common/cloudPink", "common/cloudWhite", "common/cloudBlue"]).forEach((cloud) => names.add(cloud));
		if (cue.effect === "skyline") ["common/building1", "common/building2", "common/building3"].forEach((building) => names.add(building));
	});
	getStageList(stage.cameo).concat((data.cues || []).map((cue) => cue.who).filter(Boolean)).forEach((id) => names.add(`common/circle${getCharacterFile(id)}`));
	(data.lines || []).forEach((line) => getStageList(line.singers).forEach((id) => names.add(`common/circle${getCharacterFile(id)}`)));
	names.forEach((name) => {
		const image = new Image();
		image.src = `assets/images/stage/${name}.webp`;
		if (image.decode) image.decode().catch(() => {});
	});
}

function getStageHeartImage() {
	const image = heartButton && heartButton.querySelector("img");
	return image ? image.src : "assets/images/hearts/pink.png";
}

function createStageBadge(id, className) {
	const character = characterData.find((item) => item.id === id);
	const badge = createElement("span", className);
	badge.dataset.id = id;
	badge.style.backgroundImage = getStageImage(`common/circle${getCharacterFile(id)}`);
	const color = getStageCharacterColor(id) || (character && character.color);
	if (color) badge.style.setProperty("--badge-color", color);
	return badge;
}

function playStageSprite(element, name, options = {}) {
	const sprite = stageSprites[name];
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

function spawnStageTwinkle(scene) {
	const star = addStagePiece(scene, "stage-twinkle", 3200);
	star.style.setProperty("--icon", getLyricsIcon(Math.random() < 0.5 ? "star" : "sparkle"));
	star.style.left = `${getStageRandom(3, 97).toFixed(1)}%`;
	star.style.top = `${getStageRandom(5, 95).toFixed(1)}%`;
	star.style.setProperty("--size", `${getStageRandom(1, 2.8).toFixed(2)}rem`);
	star.style.setProperty("--time", `${getStageRandom(1.8, 3).toFixed(2)}s`);
}

function spawnStageStreak(scene) {
	const center = getHeartCenter();
	const streak = addStagePiece(scene, "stage-streak", 1000);
	streak.style.left = `${center.x.toFixed(0)}px`;
	streak.style.top = `${center.y.toFixed(0)}px`;
	streak.style.setProperty("--angle", `${Math.round(Math.random() * 360)}deg`);
	streak.style.setProperty("--reach", `${Math.round(getScreenReach(center))}px`);
	streak.style.setProperty("--time", `${getStageRandom(0.45, 0.9).toFixed(2)}s`);
}

function drawStageWire(parent, life) {
	const center = getHeartCenter();
	const svg = createStageSvg(parent, "stage-wires");
	const sideX = Math.random() < 0.5 ? -1 : 1;
	const sideY = Math.random() < 0.5 ? -1 : 1;
	const points = [];
	let x = center.x + sideX * 24;
	let y = center.y;
	let isAcross = Math.random() < 0.5;

	points.push(`M${x.toFixed(0)} ${y.toFixed(0)}`);
	for (let index = 0; index < 6; index++) {
		const step = getStageRandom(50, 180);
		if (isAcross) {
			x += sideX * step;
		} else {
			y += sideY * step * 0.6;
		}
		points.push(`L${x.toFixed(0)} ${y.toFixed(0)}`);
		isAcross = !isAcross;
	}
	addStagePath(svg, points.join(" "), "stage-wire");
	addStagePath(svg, points.join(" "), "stage-wire is-pulse");
	const node = document.createElementNS(stageSvg, "circle");
	node.setAttribute("cx", x.toFixed(0));
	node.setAttribute("cy", y.toFixed(0));
	node.setAttribute("r", "4");
	node.setAttribute("class", "stage-node");
	svg.appendChild(node);
	setTimeout(() => svg.remove(), life);
}

function spawnStageWire(scene) {
	drawStageWire(scene, 2600);
}

function spawnStageEmber(scene) {
	const ember = addStagePiece(scene, "stage-ember", 6200);
	ember.style.left = `${getStageRandom(0, 100).toFixed(1)}%`;
	ember.style.setProperty("--size", `${getStageRandom(0.22, 0.6).toFixed(2)}rem`);
	ember.style.setProperty("--flicker", `${getStageRandom(0.25, 0.6).toFixed(2)}s`);
	ember.style.setProperty("--time", `${getStageRandom(3.5, 6).toFixed(2)}s`);
	ember.style.setProperty("--sway", `${getStageRandom(-5, 5).toFixed(1)}rem`);
}

function spawnStageWatcher(scene) {
	const sprite = stageSprites["common/watcherEye"];
	const life = sprite.time * 1000 + 300;
	const watcher = addStagePiece(scene, "stage-sprite stage-watcher", life);
	const heart = (getHeartCenter().y / window.innerHeight) * 100;
	const above = Math.max(0, heart - 16 - 10);
	const below = Math.max(0, 90 - (heart + 16));
	const size = isStageNarrow() ? getStageRandom(3.6, 5.4) : getStageRandom(6, 9.5);
	const half = (size * parseFloat(getComputedStyle(document.documentElement).fontSize)) / 2 + 12;
	const busy = [...document.querySelectorAll(".stage-cameo, .stage-watcher")].filter((piece) => piece !== watcher).map((piece) => piece.getBoundingClientRect());
	let place = null;
	for (let attempt = 0; attempt < 6 && !place; attempt++) {
		const isLeft = Math.random() < 0.5;
		const pick = getStageRandom(0, above + below);
		const x = Math.min(window.innerWidth - half, Math.max(half, ((isLeft ? getStageRandom(5, 22) : getStageRandom(78, 95)) / 100) * window.innerWidth));
		const y = ((pick < above ? 10 + pick : heart + 16 + (pick - above)) / 100) * window.innerHeight;
		if (!busy.some((box) => x + half > box.left && x - half < box.right && y + half / 1.9 > box.top && y - half / 1.9 < box.bottom)) place = { x, y };
	}
	if (!place) {
		watcher.remove();
		return;
	}
	watcher.style.left = `${((place.x / window.innerWidth) * 100).toFixed(1)}%`;
	watcher.style.top = `${((place.y / window.innerHeight) * 100).toFixed(1)}%`;
	watcher.style.setProperty("--size", `${size.toFixed(2)}rem`);
	watcher.style.setProperty("--tilt", `${Math.round(getStageRandom(-10, 10))}deg`);
	playStageSprite(watcher, "common/watcherEye");
	watcher.animate([{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 1, offset: 0.92 }, { opacity: 0 }], { duration: life, fill: "forwards" });
}

function spawnStageSpore(scene) {
	const spore = addStagePiece(scene, "stage-ember is-spore", 9200);
	spore.style.left = `${getStageRandom(0, 100).toFixed(1)}%`;
	spore.style.setProperty("--size", `${getStageRandom(0.18, 0.7).toFixed(2)}rem`);
	spore.style.setProperty("--time", `${getStageRandom(6, 9).toFixed(2)}s`);
	spore.style.setProperty("--sway", `${getStageRandom(-6, 6).toFixed(1)}rem`);
}

function spawnStagePetal(scene) {
	const petal = addStagePiece(scene, "lyrics-drop is-petal", 5200);
	petal.style.setProperty("--rain-color", "#f4b6cf");
	petal.style.setProperty("--left", `${getStageRandom(0, 100).toFixed(1)}%`);
	petal.style.setProperty("--size", `${getStageRandom(1, 2.2).toFixed(2)}rem`);
	petal.style.setProperty("--time", `${getStageRandom(3.5, 5).toFixed(2)}s`);
	petal.style.setProperty("--wait", "0s");
	petal.style.setProperty("--spin", `${Math.round(getStageRandom(-240, 240))}deg`);
	petal.style.setProperty("--sway", `${getStageRandom(-6, 6).toFixed(1)}rem`);
}

function spawnStageNote(scene) {
	const center = getHeartCenter();
	const note = addStagePiece(scene, "stage-note", 4400);
	const names = ["noteEighth", "noteDouble", "notesTwo"];
	note.style.setProperty("--icon", getLyricsIcon(names[Math.floor(Math.random() * names.length)]));
	note.style.left = `${(center.x + getStageRandom(-0.42, 0.42) * window.innerWidth).toFixed(0)}px`;
	note.style.top = `${(center.y + getStageRandom(-60, 140)).toFixed(0)}px`;
	note.style.setProperty("--size", `${getStageRandom(1.1, 2).toFixed(2)}rem`);
	note.style.setProperty("--sway", `${getStageRandom(-3, 3).toFixed(1)}rem`);
}

function getStageClouds() {
	const own = getStageList(getStageData().clouds);
	return own.length ? own : ["common/cloudPink", "common/cloudWhite", "common/cloudBlue"];
}

function buildStageCloudbank(scene) {
	const bank = createElement("div", "stage-cloudbank");
	const isOwn = getStageList(getStageData().clouds).length > 0;
	getStageClouds().forEach((kind, index) => {
		const layer = createElement("span", "stage-cloudbank-layer");
		layer.style.backgroundImage = getStageImage(kind);
		layer.style.setProperty("--depth", index);
		if (isOwn) layer.style.backgroundPositionX = `${index * 41}%`;
		bank.appendChild(layer);
	});
	scene.appendChild(bank);
}

function canPlayStageVideo() {
	const video = document.createElement("video");
	return video.canPlayType('video/webm; codecs="vp9"') !== "" && !/^((?!chrome|android).)*safari/i.test(navigator.userAgent);
}

function buildStagePerch(scene) {
	const perch = createElement("span", "stage-perch");
	const art = createElement("span", "stage-perch-art");
	art.style.backgroundImage = getStageImage("common/estrellitaYami");
	perch.appendChild(art);
	scene.appendChild(perch);
}

function spawnStageHeart(scene) {
	const heart = addStagePiece(scene, "stage-heart", 5400);
	heart.style.backgroundImage = `url("${getStageHeartImage()}")`;
	heart.style.left = `${getStageRandom(2, 98).toFixed(1)}%`;
	heart.style.setProperty("--size", `${getStageRandom(1.2, 2.6).toFixed(2)}rem`);
	heart.style.setProperty("--time", `${getStageRandom(4, 5).toFixed(2)}s`);
	heart.style.setProperty("--sway", `${getStageRandom(-4, 4).toFixed(1)}rem`);
}

function sweepStageTentacles(parent) {
	const sweep = addStagePiece(parent, "stage-sprite is-tentacles", stageSprites["common/tentacles"].time * 1000 + 200);
	playStageSprite(sweep, "common/tentacles");
	sweep.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1 }], { duration: stageSprites["common/tentacles"].time * 1000, fill: "forwards" });
}

function spawnStageConstellation() {
	const center = getHeartCenter();
	const isTop = Math.random() < 0.5;
	const x = getStageRandom(0.12, 0.88) * window.innerWidth;
	const y = isTop ? getStageRandom(0.08, 0.3) * window.innerHeight : Math.min(window.innerHeight * 0.9, center.y + getStageRandom(0.22, 0.4) * window.innerHeight);
	addCueConstellation(x, y);
}

function spawnStageDebris(scene) {
	const piece = addStagePiece(scene, "stage-debris", 3200);
	piece.style.left = `${getStageRandom(0, 100).toFixed(1)}%`;
	piece.style.setProperty("--size", `${getStageRandom(0.3, 1.1).toFixed(2)}rem`);
	piece.style.setProperty("--time", `${getStageRandom(1.6, 2.8).toFixed(2)}s`);
	piece.style.setProperty("--spin", `${Math.round(getStageRandom(-540, 540))}deg`);
}

function getStageCovers() {
	const covers = [...document.querySelectorAll("#discography img")].map((image) => image.currentSrc || image.src).filter(Boolean);
	return covers.length ? covers : ["assets/images/covers/AnimaMemoria.jpg"];
}

function buildStageFilm(scene) {
	const covers = getStageCovers();
	[0, 1].forEach((row) => {
		const film = createElement("div", row ? "stage-film is-reverse" : "stage-film");
		const track = createElement("div", "stage-film-track");
		[...covers, ...covers].forEach((cover) => {
			const frame = createElement("span", "stage-film-frame");
			frame.style.backgroundImage = `url("${cover}")`;
			track.appendChild(frame);
		});
		film.appendChild(track);
		scene.appendChild(film);
	});
}

function buildStageSkyline(scene) {
	const skyline = createElement("div", "stage-skyline");
	const count = 7;
	for (let index = 0; index < count; index++) {
		const building = createElement("span", "stage-building");
		building.style.backgroundImage = getStageImage(`common/building${(index % 3) + 1}`);
		building.style.left = `${((index / (count - 1)) * 100).toFixed(1)}%`;
		building.style.setProperty("--height", `${Math.round(getStageRandom(26, 44))}vh`);
		building.style.setProperty("--delay", `${(Math.abs(index - (count - 1) / 2) * 0.14).toFixed(2)}s`);
		skyline.appendChild(building);
	}
	scene.appendChild(skyline);
}

function buildStageGrid(scene) {
	scene.appendChild(createElement("div", "stage-grid"));
}

function flingStageColors(parent) {
	const colors = getPaletteColors();
	for (let index = 0; index < 18; index++) {
		laterStage(() => {
			const center = getHeartCenter();
			const streak = addStagePiece(parent, "stage-streak", 1100);
			streak.style.left = `${center.x.toFixed(0)}px`;
			streak.style.top = `${center.y.toFixed(0)}px`;
			streak.style.setProperty("--stage-color", colors[index % colors.length]);
			streak.style.setProperty("--angle", `${Math.round(Math.random() * 360)}deg`);
			streak.style.setProperty("--reach", `${Math.round(getScreenReach(center))}px`);
			streak.style.setProperty("--time", `${getStageRandom(0.7, 1.05).toFixed(2)}s`);
		}, index * 45);
	}
}

function buildStageRays(scene) {
	scene.appendChild(createElement("div", "stage-rays"));
}

function buildStageEye(scene) {
	const eye = createElement("span", "stage-sprite is-eye");
	placeStageAtHeart(eye);
	scene.appendChild(eye);
	playStageSprite(eye, "common/eye", { delay: 300 });
	return eye;
}

function buildStageOrbit(scene) {
	stageOrbit = createElement("div", "stage-orbit");
	placeStageAtHeart(stageOrbit);
	getStageCastParent(scene).appendChild(stageOrbit);
}

function showStageSingers(singers) {
	if (!stageOrbit || !stageOrbit.isConnected) return;
	const ids = (singers || []).filter((id) => characterData.some((item) => item.id === id));

	[...stageOrbit.children].forEach((badge) => {
		if (!ids.includes(badge.dataset.id) && !badge.classList.contains("is-leaving")) leaveStagePiece(badge);
	});
	ids.forEach((id, index) => {
		let badge = [...stageOrbit.children].find((item) => item.dataset.id === id && !item.classList.contains("is-leaving"));
		if (!badge) {
			badge = createStageBadge(id, "stage-badge");
			badge.style.animationDelay = `${-(performance.now() % 26000).toFixed(0)}ms`;
			stageOrbit.appendChild(badge);
			showStagePiece(badge);
		}
		badge.style.setProperty("--angle", `${((index / ids.length) * 360).toFixed(1)}deg`);
	});
}

function settleStageCameos() {
	["left", "right"].forEach((side) => {
		[...document.querySelectorAll(`.stage .stage-cameo[data-side="${side}"]:not(.is-leaving, [data-row])`)].forEach((cameo, index) => {
			if (index) {
				cameo.style.setProperty("--stack", `${(index * cameo.offsetWidth * 1.08).toFixed(0)}px`);
			} else {
				cameo.style.removeProperty("--stack");
			}
		});
	});
}

function getStageCastParent(parent) {
	if (parent === stageScene && stageCast) return stageCast;
	if (parent === stageLayers.mid) return getStageLayer("cast");
	return parent;
}

function showStageCameo(parent, id, side, life, isFixed) {
	const cameo = createStageBadge(id, "stage-cameo");
	document.querySelectorAll(`.stage .stage-cameo[data-id="${id}"]:not(.is-leaving)`).forEach(leaveStagePiece);
	const others = [...document.querySelectorAll(".stage .stage-cameo:not(.is-leaving)")];
	const other = side === "left" ? "right" : "left";
	const place = !isFixed && others.some((item) => item.dataset.side === side) && !others.some((item) => item.dataset.side === other) ? other : side;
	cameo.dataset.side = place;
	cameo.style.top = `${getHeartCenter().y.toFixed(0)}px`;
	getStageCastParent(parent).appendChild(cameo);
	settleStageCameos();
	showStagePiece(cameo);
	askStageHeart();
	if (life) keepStageCameo(cameo, life);
	return cameo;
}

function findStageCameo(id) {
	const cameo = [...document.querySelectorAll(`.stage .stage-cameo[data-id="${id}"]:not(.is-leaving)`)].pop();
	if (!cameo) return null;
	const scene = cameo.closest(".stage-scene");
	if (scene && scene !== stageCast && !scene.classList.contains("is-on")) {
		const from = parseFloat(getComputedStyle(scene).opacity);
		getStageLayer("cast").appendChild(cameo);
		keepStageCameo(cameo, 1500);
		if (!reducedMotion) cameo.animate([{ opacity: from }, { opacity: 1 }], { duration: 500, easing: "ease-out" });
	}
	return cameo;
}

function keepStageCameo(cameo, life) {
	if (isStageHeld(cameo)) return;
	const until = performance.now() + life;
	const previous = stageLives.get(cameo);
	if (previous && previous.until > until) return;
	if (previous) clearTimeout(previous.timer);
	stageLives.set(cameo, { until, timer: setTimeout(() => {
		leaveStagePiece(cameo);
		settleStageCameos();
	}, life) });
}

function isStageHeld(cameo) {
	const holders = stageHolds.get(cameo);
	return Boolean(holders && holders.size);
}

function holdStageCameo(cameo, holder) {
	let holders = stageHolds.get(cameo);
	if (!holders) {
		holders = new Set();
		stageHolds.set(cameo, holders);
	}
	holders.add(holder);
	const life = stageLives.get(cameo);
	if (life) clearTimeout(life.timer);
	stageLives.delete(cameo);
}

function releaseStageCameo(cameo, holder) {
	const holders = stageHolds.get(cameo);
	if (holders) holders.delete(holder);
	if (isStageHeld(cameo) || !cameo.isConnected || cameo.classList.contains("is-leaving")) return;
	leaveStagePiece(cameo);
	settleStageCameos();
}

function isStageGone(id, time) {
	const farewell = getStageData().farewell;
	return Boolean(farewell && farewell.who === id && Number.isFinite(farewell.at) && time >= farewell.at);
}

function isStageShown(element) {
	return Boolean(element && element.isConnected && !element.classList.contains("is-leaving") && !element.dataset.fading);
}

function lookStageCameo(cameo, cue) {
	if (cue.row === "top" || cue.row === "bottom") {
		cameo.dataset.row = cue.row;
		cameo.style.removeProperty("--stack");
	} else {
		delete cameo.dataset.row;
	}
	const eyes = stageEyes[cue.who];
	if (cue.look === "blind" && eyes) {
		cameo.dataset.look = "blind";
		["--eyes-x", "--eyes-y", "--eyes-w", "--eyes-h"].forEach((name, index) => cameo.style.setProperty(name, eyes[index]));
		cameo.style.setProperty("--eyes-turn", `${eyes[4]}deg`);
	} else {
		delete cameo.dataset.look;
	}
}

function forgetStageRanges() {
	stageRangeShown.forEach((cameo, cue) => releaseStageCameo(cameo, cue));
	stageRangeShown.clear();
	stageOrbitKey = "";
}

function followStageRanges(time) {
	if (stageRangeData !== lyricsData) {
		forgetStageRanges();
		stageRangeData = lyricsData;
	}
	if (!lyricsData) return;
	const isEarned = isStageEarned();
	(lyricsData.cues || []).forEach((cue) => {
		if (cue.effect !== "cameo" || typeof cue.who !== "string") return;
		const isDue = cue.start <= time && time < cue.end && !isStageGone(cue.who, time) && (!cue.scene || isEarned);
		const cameo = stageRangeShown.get(cue);
		if (isDue && isStageShown(cameo)) {
			const scene = cameo.closest(".stage-scene");
			if (scene && scene !== stageCast && !scene.classList.contains("is-on")) findStageCameo(cue.who);
			return;
		}
		if (isDue) {
			const present = findStageCameo(cue.who);
			const next = present || showStageCameo(stageScene || getStageLayer("mid"), cue.who, cue.side === "left" ? "left" : "right", 0, Boolean(cue.row));
			if (present && !reducedMotion && time - cue.start < 1) {
				present.animate([{ scale: 1, filter: "brightness(1)" }, { scale: 1.14, filter: "brightness(1.35)", offset: 0.3 }, { scale: 1, filter: "brightness(1)" }], { duration: 900, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", composite: "add" });
			}
			lookStageCameo(next, cue);
			holdStageCameo(next, cue);
			stageRangeShown.set(cue, next);
			settleStageCameos();
			return;
		}
		if (!cameo) return;
		stageRangeShown.delete(cue);
		releaseStageCameo(cameo, cue);
	});
	followStageOrbit(time);
}

function getStageSingers(line, time) {
	const ids = getStageList(line && line.singers).slice();
	((lyricsData && lyricsData.cues) || []).forEach((cue) => {
		if (cue.effect === "join" && typeof cue.who === "string" && cue.start <= time && time < cue.end && !ids.includes(cue.who)) ids.push(cue.who);
	});
	return ids.filter((id) => !isStageGone(id, time));
}

function followStageOrbit(time) {
	if (!stageOrbit || !stageOrbit.isConnected || !lyricsData || lyricsLine < 0) return;
	const ids = getStageSingers(lyricsData.lines[lyricsLine], time);
	const key = ids.join(" ");
	if (key === stageOrbitKey) return;
	stageOrbitKey = key;
	showStageSingers(ids);
}

function syncStageData() {
	if (!stageMode || !lyricsData || stageBuiltData === lyricsData) return;
	leaveStage();
	enterStage();
}

function showStageBowCover() {
	if (!stageBowSong || !stageBack) return;
	const data = lyricsData && lyricsData.name === stageBowSong.name ? getStageData() : {};
	const plain = typeof data.cover === "string" && !stageBackdropFailed.has(data.cover) ? data.cover : "";
	const cover = typeof stageBowSong.cover === "string" && !stageBackdropFailed.has(stageBowSong.cover) ? stageBowSong.cover : "";
	if (plain) showStageBackdrop(stageBack, plain).classList.add("is-cover");
	else if (cover) showStageBackdrop(stageBack, cover, new URL(cover, document.baseURI).href).classList.add("is-cover");
}

function ensureStageBackdrop() {
	if (!stageMode || !stageBack) return;
	if (isStageBowing()) {
		showStageBowCover();
		return;
	}
	if (!rhythmSong) return;
	const time = getSongTime(performance.now());
	const current = stageBackdrops.get(stageBack);
	const isShown = current && current.isConnected && !current.classList.contains("is-leaving");
	if (isShown && [time - 0.5, time, time + 0.5].some((near) => getStageBackdropAt(near) === current.dataset.name)) return;
	const name = getStageBackdropAt(time);
	if (stageBackdropFailed.has(name)) return;
	if (name) {
		showStageBackdrop(stageBack, name);
	} else if (isShown) {
		leaveStagePiece(current);
	}
}

function showStageBackdrop(parent, name, url = getStageUrl(name)) {
	const current = stageBackdrops.get(parent);
	if (current && current.isConnected && !current.classList.contains("is-leaving") && current.dataset.name === name) return current;
	const backdrop = createElement("div", "stage-backdrop");
	backdrop.dataset.name = name;
	backdrop.style.backgroundImage = `url("${url}")`;
	parent.appendChild(backdrop);
	stageBackdrops.set(parent, backdrop);
	const image = new Image();
	const show = () => {
		if (!backdrop.isConnected || backdrop.classList.contains("is-leaving")) return;
		if (stageBackdrops.get(parent) !== backdrop) {
			backdrop.remove();
			return;
		}
		parent.querySelectorAll(":scope > .stage-backdrop:not(.is-leaving)").forEach((old) => {
			if (old === backdrop) return;
			old.classList.remove("is-on");
			old.classList.add("is-leaving", "is-replaced");
			setTimeout(() => old.remove(), ((parseFloat(getComputedStyle(old).getPropertyValue("--backdrop-fade")) || 1.6) + 0.4) * 1000);
		});
		showStagePiece(backdrop);
	};
	image.src = url;
	(image.decode ? image.decode() : Promise.resolve()).then(show, () => {
		if (image.complete && image.naturalWidth) {
			show();
			return;
		}
		stageBackdropFailed.add(name);
		backdrop.remove();
	});
	return backdrop;
}

const stageNarrow = window.matchMedia("(max-width: 699px), (max-width: 1200px) and (orientation: portrait)");

function isStageNarrow() {
	return stageNarrow.matches;
}

function placeStageArt(ratio, scale, side) {
	const center = getHeartCenter();
	const fontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
	const line = lyricsCurrent && lyricsCurrent.element.isConnected ? lyricsCurrent.element.getBoundingClientRect() : null;
	const sign = side === "left" ? -1 : 1;
	if (isStageNarrow()) {
		const width = Math.min(fontSize * 6.5 * scale * Math.sqrt(ratio), window.innerWidth * 0.4);
		const height = width / ratio;
		const below = (line && line.height ? line.bottom : center.y + fontSize * 3) + fontSize * 1.4;
		return { x: window.innerWidth * (sign < 0 ? 0.28 : 0.72), y: Math.min(window.innerHeight * 0.93 - height / 2 - 8, below + height / 2), width, height };
	}
	const half = Math.max(line && line.width ? line.width / 2 : 0, fontSize * 13);
	const cameo = stageMode ? window.innerWidth * 0.06 + Math.min(Math.max(fontSize * 5.5, window.innerWidth * 0.16), fontSize * 13) : 0;
	const inner = center.x + sign * (half + fontSize * 1.2);
	const outer = sign < 0 ? cameo + 12 : window.innerWidth - cameo - 12;
	const band = sign * (outer - inner);
	let width = Math.min(fontSize * 10 * scale, window.innerWidth * 0.26) * Math.sqrt(ratio);
	if (band >= width * 0.7) {
		width = Math.min(width, band);
		const height = width / ratio;
		const y = line && line.height ? line.top + line.height / 2 : center.y + fontSize * 2.5;
		return { x: inner + sign * width / 2, y: Math.min(window.innerHeight - height / 2 - 12, Math.max(height / 2 + 12, y)), width, height };
	}
	width = Math.min(width, fontSize * 7 * Math.sqrt(ratio), window.innerWidth * 0.34);
	const height = width / ratio;
	const x = center.x + sign * (fontSize * 5 + width / 2);
	return { x: Math.min(window.innerWidth - width / 2 - 8, Math.max(width / 2 + 8, x)), y: Math.max(height / 2 + 12, center.y - fontSize * 1.4 - height / 2), width, height };
}

function getStageSide(cue) {
	if (cue.side === "left" || cue.side === "right") return cue.side;
	return getLyricsSeed(`${cue.image}|${cue.start}`) % 2 ? "left" : "right";
}

function leaveStageArt(element, tilt) {
	if (!element.isConnected || element.dataset.fading) return;
	element.dataset.fading = "true";
	const animation = element.animate([
		{ opacity: 1, transform: `translateY(0) rotate(${tilt}deg) scale(1)` },
		{ opacity: 0, transform: `translateY(-1.6rem) rotate(${tilt * 0.4}deg) scale(0.86)` },
	], { duration: 700, easing: "cubic-bezier(0.45, 0, 0.55, 1)", fill: "forwards" });
	animation.addEventListener("finish", () => element.remove());
}

function showStageSticker(cue, hold) {
	const isHeart = cue.image === "heart";
	const ratio = isHeart ? 164 / 192 : typeof cue.ratio === "number" && cue.ratio > 0 ? cue.ratio : 1;
	const layer = getStageLayer("mid");
	const sticker = createElement("span", "stage-sticker");
	sticker.style.backgroundImage = isHeart ? `url("${getStageHeartImage()}")` : getStageImage(cue.image);
	if (cue.side === "across") {
		const center = getHeartCenter();
		sticker.classList.add("is-across");
		const size = { width: Math.min(parseFloat(getComputedStyle(document.documentElement).fontSize) * 13, window.innerWidth * 0.32) };
		size.height = size.width / ratio;
		const duration = Math.max(2.6, hold) * 1000;
		sticker.style.width = `${size.width.toFixed(0)}px`;
		sticker.style.aspectRatio = ratio;
		sticker.style.left = "0";
		sticker.style.top = `${Math.max(size.height, center.y - window.innerHeight * 0.2).toFixed(0)}px`;
		layer.appendChild(sticker);
		sticker.animate([
			{ transform: `translate(${(-size.width).toFixed(0)}px, 2.4rem) rotate(-8deg)` },
			{ transform: `translate(${((window.innerWidth - size.width) / 2).toFixed(0)}px, -1.2rem) rotate(-2deg)`, offset: 0.5 },
			{ transform: `translate(${window.innerWidth.toFixed(0)}px, -3.6rem) rotate(-10deg)` },
		], { duration, easing: "cubic-bezier(0.37, 0, 0.63, 1)", fill: "forwards" }).addEventListener("finish", () => sticker.remove());
		return;
	}
	const side = getStageSide(cue);
	const spot = placeStageArt(ratio, 1, side);
	const tilt = (side === "left" ? -1 : 1) * getStageRandom(4, 9);
	sticker.dataset.tilt = tilt.toFixed(1);
	sticker.style.width = `${spot.width.toFixed(0)}px`;
	sticker.style.aspectRatio = ratio;
	sticker.style.left = `${(spot.x - spot.width / 2).toFixed(0)}px`;
	sticker.style.top = `${(spot.y - spot.height / 2).toFixed(0)}px`;
	layer.appendChild(sticker);
	sticker.animate([
		{ opacity: 0, transform: `translateY(1.2rem) rotate(${tilt * 3}deg) scale(0.35)` },
		{ opacity: 1, transform: `translateY(-0.3rem) rotate(${-tilt * 0.4}deg) scale(1.08)`, offset: 0.55 },
		{ opacity: 1, transform: `translateY(0) rotate(${tilt}deg) scale(1)` },
	], { duration: 650, easing: "cubic-bezier(0.34, 1.4, 0.64, 1)", fill: "forwards" });
	setTimeout(() => leaveStageArt(sticker, tilt), Math.max(1.6, hold) * 1000);
}

function showStagePolaroid(cue, hold) {
	const layer = getStageLayer("mid");
	const side = getStageSide(cue);
	const spot = placeStageArt(stagePolaroid.ratio, 1.05, side);
	const tilt = (side === "left" ? -1 : 1) * getStageRandom(5, 10);
	const [left, top, right, bottom] = stagePolaroid.window;
	const card = createElement("span", "stage-polaroid");
	const photo = createElement("span", "stage-polaroid-photo");
	const frame = createElement("span", "stage-polaroid-frame");
	card.dataset.tilt = tilt.toFixed(1);
	card.style.width = `${spot.width.toFixed(0)}px`;
	card.style.aspectRatio = stagePolaroid.ratio;
	card.style.left = `${(spot.x - spot.width / 2).toFixed(0)}px`;
	card.style.top = `${(spot.y - spot.height / 2).toFixed(0)}px`;
	photo.style.left = `${(left * 100).toFixed(2)}%`;
	photo.style.top = `${(top * 100).toFixed(2)}%`;
	photo.style.width = `${((right - left) * 100).toFixed(2)}%`;
	photo.style.height = `${((bottom - top) * 100).toFixed(2)}%`;
	photo.style.backgroundImage = getStageImage(cue.image);
	if (typeof cue.focus === "string") photo.style.backgroundPosition = cue.focus;
	frame.style.backgroundImage = getStageImage(stagePolaroid.image);
	card.append(photo, frame);
	layer.appendChild(card);
	card.animate([
		{ opacity: 0, transform: `translateY(-55vh) rotate(${tilt * -3}deg)` },
		{ opacity: 1, transform: `translateY(0.5rem) rotate(${tilt * 1.3}deg)`, offset: 0.72 },
		{ opacity: 1, transform: `translateY(0) rotate(${tilt}deg)` },
	], { duration: 900, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "forwards" });
	photo.animate([
		{ filter: "brightness(2.4) saturate(0) sepia(0.35) blur(2px)" },
		{ filter: "brightness(1.35) saturate(0.6) sepia(0.15) blur(0.5px)", offset: 0.45 },
		{ filter: "brightness(1) saturate(1) sepia(0) blur(0)" },
	], { duration: 2200, delay: 500, easing: "ease-out", fill: "both" });
	setTimeout(() => leaveStageArt(card, tilt), Math.max(2.4, hold) * 1000);
}

function driveStageCar(hold) {
	const divider = heartButton.parentElement;
	const car = createElement("span", "stage-drive");
	car.style.backgroundImage = getStageImage(stageCar.image);
	car.style.aspectRatio = stageCar.ratio;
	divider.appendChild(car);
	const travel = divider.offsetWidth + car.offsetWidth;
	const period = rhythmSong ? getPeriod(getSongTime(performance.now())) * 1000 : 500;
	const bump = car.animate([
		{ transform: "translateY(0) rotate(0deg)" },
		{ transform: "translateY(-14%) rotate(3deg)", offset: 0.3 },
		{ transform: "translateY(0) rotate(0deg)", offset: 0.6 },
		{ transform: "translateY(0) rotate(0deg)" },
	], { duration: period, iterations: Infinity, easing: "ease-out" });
	const drive = car.animate([
		{ translate: `${divider.offsetWidth.toFixed(0)}px 0`, opacity: 0 },
		{ opacity: 1, offset: 0.08 },
		{ opacity: 1, offset: 0.92 },
		{ translate: `${(divider.offsetWidth - travel).toFixed(0)}px 0`, opacity: 0 },
	], { duration: Math.max(2.8, hold) * 1000, easing: "cubic-bezier(0.4, 0.1, 0.6, 0.9)", fill: "forwards" });
	drive.addEventListener("finish", () => {
		bump.cancel();
		car.remove();
	});
}

function getStageMeetReach(cue, fontSize) {
	const heart = heartButton.getBoundingClientRect();
	const line = lyricsCurrent && lyricsCurrent.element.isConnected ? lyricsCurrent.element.getBoundingClientRect() : null;
	const letters = lyricsCurrent ? Math.max(1, lyricsCurrent.words.map((item) => item.word.text).join(" ").length) : 1;
	const lines = ((lyricsData && lyricsData.lines) || []).filter((entry) => entry.start < cue.end && entry.end > cue.start);
	const longest = Math.max(letters, ...lines.map((entry) => entry.words.map((word) => word.text).join(" ").length));
	const text = line && line.width ? (line.width / letters) * longest : 0;
	return Math.max(heart.width / 2 + fontSize * 3, text / 2 + fontSize);
}

function restoreStageCursor() {
	clearTimeout(stageCursorTimer);
	document.documentElement.style.removeProperty("cursor");
	heartButton.style.removeProperty("cursor");
}

function setStageCursor(hold) {
	const image = new Image();
	const run = stageRun;
	image.onload = () => {
		if (run !== stageRun) return;
		const canvas = document.createElement("canvas");
		canvas.width = 32;
		canvas.height = Math.round((32 * image.naturalHeight) / image.naturalWidth);
		canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
		const cursor = `url("${canvas.toDataURL()}") 16 ${Math.round(canvas.height / 2)}, auto`;
		document.documentElement.style.cursor = cursor;
		heartButton.style.cursor = cursor;
		clearTimeout(stageCursorTimer);
		stageCursorTimer = setTimeout(restoreStageCursor, hold * 1000);
	};
	image.src = getStageHeartImage();
}

function getStageSingerSide(id) {
	const order = [];
	((lyricsData && lyricsData.lines) || []).forEach((line) => {
		const singers = getStageList(line.singers);
		if (singers.length === 1 && !order.includes(singers[0])) order.push(singers[0]);
	});
	return order.indexOf(id) % 2 ? "right" : "left";
}

function followStageSingers(line) {
	if (!getStageData().singerCameos || !line) return;
	const time = rhythmSong ? getSongTime(performance.now()) : line.start;
	const singers = getStageList(line.singers).filter((id) => !isStageGone(id, time));
	if (singers.length !== 1 || singers[0] === stageSingerShown) return;
	stageSingerShown = singers[0];
	const present = findStageCameo(singers[0]);
	if (present) {
		if (stageLives.has(present)) keepStageCameo(present, 3500);
		return;
	}
	showStageCameo(stageScene || getStageLayer("mid"), singers[0], getStageSingerSide(singers[0]), 3500);
}

function connectStageLine(hold, cue) {
	const glow = createElement("span", "stage-connect");
	const duration = Math.max(1.8, hold) * 1000;
	glow.style.setProperty("--connect-color", getStageAccent());
	heartButton.parentElement.appendChild(glow);
	glow.animate([
		{ clipPath: "inset(-2rem 100% -2rem -2rem)", opacity: 1 },
		{ clipPath: "inset(-2rem)", opacity: 1, offset: 0.4 },
		{ clipPath: "inset(-2rem)", opacity: 1, offset: 0.8 },
		{ clipPath: "inset(-2rem)", opacity: 0 },
	], { duration, easing: "ease-in-out", fill: "forwards" }).addEventListener("finish", () => glow.remove());
	getStagePair(cue).forEach((id, index) => {
		const present = findStageCameo(id);
		if (!present) showStageCameo(stageScene || getStageLayer("mid"), id, index ? "right" : "left", duration);
		else if (stageLives.has(present)) keepStageCameo(present, duration);
	});
}

function meetStageCircles(cue, isResume) {
	const layer = stageScene || getStageLayer("mid");
	const center = getHeartCenter();
	const fontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
	const left = rhythmSong ? cue.end - getSongTime(performance.now()) : getCueHold(cue);
	const duration = Math.max(isResume ? 0.8 : 2.6, Math.min(getCueHold(cue), left)) * 1000;
	const arrive = Math.min(1000, duration * 0.3);
	const part = Math.min(900, duration * 0.25);
	const half = getStageMeetReach(cue, fontSize);
	const colors = [];
	document.querySelectorAll(".stage-mid > .stage-sticker:not(.is-across), .stage-mid > .stage-polaroid").forEach((piece) => leaveStageArt(piece, Number(piece.dataset.tilt) || 0));
	getStagePair(cue).forEach((id, index) => {
		const side = index ? "right" : "left";
		const present = findStageCameo(id);
		const cameo = present || showStageCameo(layer, id, side, duration);
		if (present && stageLives.has(present)) keepStageCameo(present, duration);
		const edge = window.innerWidth * 0.06 + cameo.offsetWidth / 2;
		const rest = cameo.dataset.side === "left" ? edge : window.innerWidth - edge;
		const sign = rest < center.x ? -1 : 1;
		const near = center.x + sign * (half + cameo.offsetWidth / 2);
		const shift = sign * Math.min(0, sign * (near - rest));
		colors.push(getComputedStyle(cameo).getPropertyValue("--badge-color").trim() || getStageAccent());
		if (stageMeetMoves.has(cameo)) stageMeetMoves.get(cameo).cancel();
		stageMeetMoves.set(cameo, cameo.animate([
			{ translate: "0 0", easing: "cubic-bezier(0.22, 1, 0.36, 1)" },
			{ translate: `${shift.toFixed(0)}px 0`, offset: arrive / duration },
			{ translate: `${shift.toFixed(0)}px 0`, offset: 1 - part / duration, easing: "cubic-bezier(0.45, 0, 0.55, 1)" },
			{ translate: "0 0" },
		], { duration, composite: "add" }));
	});
	stageMeet = { cue, song: rhythmSong };
	if (isResume) return;
	laterStage(() => {
		pulseHeart();
		burstRhythm(rhythmParticles.burst, colors);
	}, arrive);
}

const stageQuiet = new Set(["the", "and", "you", "your", "with", "that", "this", "through", "we'll", "i'll", "you'll", "it's", "i'm", "down", "again", "into", "from", "when", "what", "will", "just", "like", "there", "where", "here", "they", "them", "their", "never", "always", "every", "about", "would", "could", "should", "been", "have", "dont", "don't", "can't", "que", "por", "para", "como", "pero", "una", "los", "las", "del", "con"]);

function getStageHero(line) {
	const clean = (text) => text.replace(/[^\p{L}\p{N}'-]/gu, "").replace(/^[-']+|[-']+$/g, "");
	const words = line.words.filter((word) => word.voice !== 2 && !stageQuiet.has(clean(word.text).toLowerCase()));
	const special = words.find((word) => word.motif || word.effect || word.act);
	const longest = [...words].sort((first, second) => clean(second.text).length - clean(first.text).length)[0];
	const hero = special || longest;
	return hero ? { text: clean(hero.text), start: hero.start } : { text: "", start: 0 };
}

function showStageWord(text, parent, life) {
	if (stageWord) leaveStagePiece(stageWord);
	addStageOutline();
	const word = createElement("span", "stage-word", text.toUpperCase());
	word.dataset.side = getLyricsSeed(text) % 2 ? "left" : "right";
	word.style.setProperty("--word-size", `${Math.min(15, 128 / Math.max(1, [...text].length)).toFixed(2)}vw`);
	parent.appendChild(word);
	stageWord = showStagePiece(word);
	if (life) setTimeout(() => leaveStagePiece(word), life);
}

function followStageLine(line) {
	if (!stageMode || !stageScene || !line) return;
	ensureStageBackdrop();
	ensureStageLasting();
	getStageLayer("front");
	if (stageOrbit) {
		stageOrbitKey = "";
		followStageOrbit(rhythmSong ? getSongTime(performance.now()) : line.start);
	}
	if (reducedMotion) return;
	if (performance.now() < stageBigUntil) return;
	const hero = getStageHero(line);
	const isWide = /[\u3040-\u30ff\u4e00-\u9fff]/.test(hero.text);
	if ([...hero.text].length < (isWide ? 2 : 3)) {
		if (stageWord) leaveStagePiece(stageWord);
		stageWord = null;
		return;
	}
	const wait = rhythmSong ? Math.max(0, hero.start - getSongTime(performance.now())) * 1000 : 0;
	laterStage(() => {
		if (stageMode && stageScene && performance.now() >= stageBigUntil) showStageWord(hero.text, stageScene);
	}, wait);
	const rest = rhythmSong ? Math.max(0, line.end + 3 - getSongTime(performance.now())) * 1000 : 0;
	laterStage(() => {
		const current = lyricsData && lyricsData.lines[lyricsLine];
		if (!stageWord || !lyricsData || (current && current !== line)) return;
		const next = lyricsData.lines[lyricsData.lines.indexOf(line) + 1];
		if (next && next.start - getSongTime(performance.now()) < 1.5) return;
		leaveStagePiece(stageWord);
		stageWord = null;
	}, rest);
}

function getStageBackdropAt(time) {
	let name = getStageData().backdrop || null;
	let active = null;
	((lyricsData && lyricsData.cues) || []).forEach((cue) => {
		if (cue.effect === "backdrop" && cue.stay && cue.start <= time) name = cue.image || null;
		if (cue.effect === "backdrop" && !cue.stay && cue.image && cue.start <= time && time < cue.end) active = cue.image;
	});
	return active || name;
}

function isStageEarned() {
	if (!isRhythmActive || hasFinished || !rhythmSong) return false;
	return rhythmCount >= rhythmGoal;
}

function isStageDataKnown() {
	const name = rhythmSong && rhythmSong.name;
	return !name || lyricsCache.has(name) || lyricsFailed.has(name);
}

function isStageWanted() {
	if (!isStageEarned() || !isStageDataKnown()) return false;
	const start = getStageData().start;
	return !Number.isFinite(start) || getSongTime(performance.now()) >= start;
}

function getStageCastBox(parent) {
	const probe = createElement("span", "stage-cameo is-on");
	probe.dataset.side = "left";
	probe.style.transition = "none";
	probe.style.animation = "none";
	probe.style.visibility = "hidden";
	probe.style.top = `${getHeartCenter().y.toFixed(0)}px`;
	parent.appendChild(probe);
	const box = probe.getBoundingClientRect();
	probe.remove();
	return box.width ? box : null;
}

function showStageBow(text, parent, life, logo, reserve = 0) {
	const center = getHeartCenter();
	const ratio = logo ? logo.ratio : 0;
	const title = createElement("span", ratio ? "stage-bow is-logo" : "stage-bow", ratio ? "" : text);
	const textTop = Math.max(64, center.y - Math.min(window.innerHeight * 0.24, 210) - reserve);
	let top = textTop;
	if (ratio) {
		const image = new Image();
		image.addEventListener("error", () => {
			title.classList.remove("is-logo");
			title.style.removeProperty("width");
			title.style.removeProperty("aspect-ratio");
			title.style.removeProperty("background-image");
			title.textContent = text;
			title.style.setProperty("--bow-gap", `${(textTop - center.y).toFixed(0)}px`);
		}, { once: true });
		image.src = getStageUrl(logo.image);
		const fontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
		const band = getStageBand();
		const room = center.y - heartButton.getBoundingClientRect().height / 2 - fontSize * 1.2 - reserve;
		const cast = getStageCastBox(parent);
		const gap = fontSize * 2.4;
		const besideWidth = cast ? Math.max(0, window.innerWidth - 2 * (cast.right + gap)) : window.innerWidth;
		const besideHeight = Math.max(fontSize * 4, Math.min(window.innerHeight * 0.3, fontSize * 15, room - band - 12));
		const beside = { width: Math.min(window.innerWidth * 0.84, fontSize * 36, besideHeight * ratio, besideWidth), bottom: room };
		const aboveBottom = cast ? Math.min(cast.top - gap, room) : room;
		const aboveHeight = Math.min(window.innerHeight * 0.3, fontSize * 15, aboveBottom - band - 24);
		const above = { width: Math.min(window.innerWidth * 0.84, fontSize * 36, aboveHeight * ratio), bottom: aboveBottom };
		const smallest = fontSize * 4 * ratio * 0.6;
		const spot = aboveHeight >= fontSize * 5 || above.width > Math.max(beside.width, smallest) ? above : beside;
		const width = Math.max(smallest, spot.width);
		title.style.width = `${width.toFixed(0)}px`;
		title.style.aspectRatio = ratio;
		title.style.backgroundImage = getStageImage(logo.image);
		top = Math.max(band + width / ratio / 2 + 12, spot.bottom - width / ratio / 2);
	}
	title.style.setProperty("--bow-gap", `${(top - center.y).toFixed(0)}px`);
	parent.appendChild(title);
	placeStageAtHeart(title);
	showStagePiece(title);
	if (life) setTimeout(() => leaveStagePiece(title), life);
}

function getCreditGroups(credits) {
	if (!credits || typeof credits !== "object") return [];
	return ["music", "art"].map((group) => (Array.isArray(credits[group]) ? credits[group] : []).map((item) => ({
		role: item && typeof item.role === "string" ? item.role : "",
		people: (item && Array.isArray(item.people) ? item.people : []).map((id) => peopleData[id]).filter(Boolean),
	})).filter((item) => item.role && item.people.length)).filter((items) => items.length);
}

function getStageCredits(song) {
	return song && getCreditGroups(song.credits).length ? song.credits : null;
}

function buildStageCredits(credits) {
	const box = createElement("div", "stage-credits");
	const top = createElement("div", "stage-credits-top");
	const close = createElement("button", "stage-credits-close");
	close.type = "button";
	close.dataset.label = "closeCredits";
	close.setAttribute("aria-label", getText("closeCredits"));
	close.appendChild(createIcon("close"));
	close.addEventListener("click", closeStageBow);
	top.append(createElement("span", "stage-credits-timer"), close);
	box.appendChild(top);
	getCreditGroups(credits).forEach((items) => {
		const list = createElement("ul", "stage-credits-list");
		items.forEach((item) => {
			const row = createElement("li", "stage-credit");
			const role = createElement("span", "stage-credit-role", hasText(item.role) ? getText(item.role) : item.role);
			const names = createElement("span", "stage-credit-names");
			if (hasText(item.role)) role.dataset.text = item.role;
			item.people.forEach((person, index) => {
				const name = createElement(person.link ? "a" : "span", "stage-credit-name", person.name);
				if (person.link) {
					name.href = person.link;
					name.target = "_blank";
					name.rel = "noopener";
				}
				if (index) names.append(index === item.people.length - 1 ? " & " : ", ");
				names.appendChild(name);
			});
			row.append(role, names);
			list.appendChild(row);
		});
		box.appendChild(list);
	});
	return box;
}

function getStageLyricLines() {
	return lyricsBox ? [...lyricsBox.children].filter((line) => !line.classList.contains("is-leaving")) : [];
}

function getStageCreditsSpot(isAfterLyrics) {
	const fontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
	const heart = heartButton.getBoundingClientRect();
	const cast = getStageCastBox(getStageLayer("cast"));
	const lines = isAfterLyrics ? getStageLyricLines().map((line) => line.getBoundingClientRect().bottom) : [];
	const top = Math.max(heart.bottom, ...lines) + fontSize * 1.2;
	if (!cast || cast.bottom <= top) return { top, width: 0 };
	const width = window.innerWidth - 2 * (cast.right + fontSize * 1.5);
	if (width >= fontSize * 30) return { top, width };
	return { top: cast.bottom + fontSize * 1.2, width: 0 };
}

function sizeStageCredits(box, spot) {
	box.style.removeProperty("width");
	box.style.removeProperty("--credits-scale");
	if (spot.width) box.style.width = `${Math.min(spot.width, box.getBoundingClientRect().width).toFixed(0)}px`;
}

function getStageBand() {
	const bars = stageScene && stageScene.querySelector(".stage-bars");
	return bars ? parseFloat(getComputedStyle(bars, "::after").height) || 0 : 0;
}

function getStageCreditsRoom(top) {
	const fontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
	return window.innerHeight - top - getStageBand() - fontSize * 0.8;
}

function getStageBowShift(credits) {
	const fontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
	const center = getHeartCenter();
	const cast = getStageCastBox(getStageLayer("cast"));
	const half = heartButton.getBoundingClientRect().height / 2;
	const highest = (cast ? center.y - cast.top + fontSize * 2.4 : half + fontSize * 1.2) + getStageBand() + fontSize * 7;
	const tightest = half + getStageBand() + fontSize * 6;
	let lowest = window.innerHeight - getStageBand() - fontSize * 2;
	let floor = lowest;
	if (credits) {
		const box = buildStageCredits(credits);
		const spot = getStageCreditsSpot(true);
		const room = getStageCreditsRoom(spot.top);
		box.style.visibility = "hidden";
		getStageLayer("info").appendChild(box);
		sizeStageCredits(box, spot);
		box.style.setProperty("--credits-scale", stageCreditsComfort);
		lowest = center.y - (box.offsetHeight - room);
		box.style.setProperty("--credits-scale", stageCreditsFloor);
		floor = center.y - (box.offsetHeight - room);
		box.remove();
	}
	const wanted = highest <= lowest ? Math.min(Math.max(center.y, highest), lowest) : highest <= floor ? highest : Math.max(floor, tightest);
	const shift = Math.max(-window.scrollY, Math.min(document.documentElement.scrollHeight - window.innerHeight - window.scrollY, center.y - wanted));
	return Math.abs(shift) < fontSize ? 0 : shift;
}

function fitStageCredits(box, top) {
	const room = getStageCreditsRoom(top);
	box.style.removeProperty("--credits-scale");
	if (box.offsetHeight <= room) return true;
	let low = stageCreditsFloor;
	let high = 1;
	for (let step = 0; step < 6; step++) {
		const middle = (low + high) / 2;
		box.style.setProperty("--credits-scale", middle.toFixed(3));
		if (box.offsetHeight <= room) {
			low = middle;
		} else {
			high = middle;
		}
	}
	box.style.setProperty("--credits-scale", low.toFixed(3));
	return box.offsetHeight <= room;
}

function showStageCredits(credits) {
	if (rhythmBox) rhythmBox.classList.add("is-credits");
	const box = buildStageCredits(credits);
	box.style.transition = "none";
	getStageLayer("info").appendChild(box);
	let spot = getStageCreditsSpot(true);
	sizeStageCredits(box, spot);
	if (!fitStageCredits(box, spot.top)) {
		spot = getStageCreditsSpot(false);
		sizeStageCredits(box, spot);
		fitStageCredits(box, spot.top);
	}
	box.style.setProperty("--credits-gap", `${(spot.top - getHeartCenter().y).toFixed(0)}px`);
	box.style.setProperty("--credits-time", `${Math.max(0, stageBowUntil - performance.now()).toFixed(0)}ms`);
	box.getBoundingClientRect();
	box.style.removeProperty("transition");
	box.addEventListener("pointerenter", (event) => {
		if (event.pointerType === "mouse") holdStageBow("hover");
	});
	box.addEventListener("pointerleave", (event) => {
		if (event.pointerType === "mouse") freeStageBow("hover");
	});
	box.addEventListener("pointerdown", () => holdStageBow("pin"));
	box.addEventListener("focusin", () => holdStageBow("focus"));
	box.addEventListener("focusout", (event) => {
		if (!box.contains(event.relatedTarget)) freeStageBow("focus");
	});
	placeStageAtHeart(box);
	showStagePiece(box);
	linkStageCast();
	showStagePlatforms();
}

function showStagePlatforms() {
	if (!stageBowSong || !platformKeys.some((key) => stageBowSong[key])) return;
	const layer = getStageLayer("info");
	const list = createPlatformList(stageBowSong, true);
	list.classList.add("stage-platforms");
	list.addEventListener("pointerenter", (event) => {
		if (event.pointerType === "mouse") holdStageBow("platforms");
	});
	list.addEventListener("pointerleave", (event) => {
		if (event.pointerType === "mouse") freeStageBow("platforms");
	});
	list.addEventListener("focusin", () => holdStageBow("focus"));
	list.addEventListener("focusout", (event) => {
		if (!list.contains(event.relatedTarget)) freeStageBow("focus");
	});
	layer.appendChild(list);
	const follow = () => {
		if (!list.isConnected) return;
		const heart = heartButton.getBoundingClientRect();
		const origin = layer.getBoundingClientRect();
		const fontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
		const title = document.querySelector(".stage-bow:not(.is-leaving)");
		const lowest = heart.top - fontSize * 1.2 - list.offsetHeight;
		const top = title ? Math.min(lowest, title.getBoundingClientRect().bottom + fontSize * 0.8) : lowest;
		list.style.left = `${(heart.left + heart.width / 2 - origin.left).toFixed(1)}px`;
		list.style.top = `${(top - origin.top).toFixed(1)}px`;
		requestAnimationFrame(follow);
	};
	follow();
}

function isStageFraction(value, top) {
	return typeof value === "number" && Number.isFinite(value) && value > 0 && value <= top;
}

function loadStageCircles() {
	if (stageCircles) return;
	stageCircles = {};
	fetch(stageCirclesURL)
		.then((response) => (response.ok ? response.json() : {}))
		.then((data) => {
			Object.entries(data && typeof data === "object" ? data : {}).forEach(([name, circle]) => {
				if (circle && isStageFraction(circle.x, 1) && isStageFraction(circle.y, 1) && isStageFraction(circle.size, 1.5)) stageCircles[name] = circle;
			});
		})
		.catch(() => {});
}

function getStageCircle(id) {
	return (stageCircles && stageCircles[getCharacterFile(id)]) || stageCircleDefault;
}

function linkStageCast() {
	const layer = getStageLayer("info");
	loadStageCircles();
	stageBowCast.forEach((id) => {
		const character = characterData.find((item) => item.id === id);
		const cameo = findStageCameo(id);
		if (!character || !cameo) return;
		const link = createElement("a", "stage-cameo-link");
		link.href = `yamiproject.html#${id}`;
		link.dataset.id = id;
		link.setAttribute("aria-label", hasText("characterLink") ? getText("characterLink", { name: character.name }) : character.name);
		const hover = (isOn, reason) => {
			cameo.classList.toggle("is-hovered", isOn);
			if (isOn) holdStageBow(reason);
			else freeStageBow(reason);
		};
		link.addEventListener("pointerenter", () => hover(true, "cameo"));
		link.addEventListener("pointerleave", () => hover(false, "cameo"));
		link.addEventListener("focus", () => hover(true, "focus"));
		link.addEventListener("blur", () => hover(false, "focus"));
		layer.appendChild(link);
		const follow = () => {
			if (!link.isConnected) return;
			if (!cameo.isConnected || cameo.classList.contains("is-leaving")) {
				link.remove();
				return;
			}
			const box = cameo.getBoundingClientRect();
			const origin = layer.getBoundingClientRect();
			const circle = getStageCircle(id);
			const size = box.width * circle.size;
			link.style.left = `${(box.left - origin.left + box.width * circle.x - size / 2).toFixed(1)}px`;
			link.style.top = `${(box.top - origin.top + box.height * circle.y - size / 2).toFixed(1)}px`;
			link.style.width = `${size.toFixed(1)}px`;
			link.style.height = `${size.toFixed(1)}px`;
			requestAnimationFrame(follow);
		};
		follow();
	});
}

function unlinkStageCast() {
	document.querySelectorAll(".stage-cameo-link, .stage-platforms").forEach((link) => link.remove());
	document.querySelectorAll(".stage-cameo.is-hovered").forEach((cameo) => cameo.classList.remove("is-hovered"));
}

function waitStageCredits(credits, since) {
	if (!isStageBowing()) return;
	if (getStageLyricLines().length && performance.now() - since < stageTiming.creditsWait) {
		stretchStageBow(150);
		laterStage(() => waitStageCredits(credits, since), 150);
		return;
	}
	const meeting = partStageMeet();
	if (meeting) {
		stretchStageBow(meeting);
		laterStage(() => waitStageCredits(credits, since), meeting);
		return;
	}
	showStageCredits(credits);
}

function partStageMeet() {
	let left = 0;
	document.querySelectorAll(".stage .stage-cameo").forEach((cameo) => {
		const move = stageMeetMoves.get(cameo);
		if (!move || move.playState !== "running") return;
		const length = move.effect.getComputedTiming().duration;
		const frames = move.effect.getKeyframes();
		const back = frames.length > 2 ? frames[frames.length - 2].computedOffset * length : length;
		move.currentTime = Math.max(move.currentTime, back);
		left = Math.max(left, length - move.currentTime + 50);
	});
	stageMeet = null;
	return left;
}

function stretchStageBow(time) {
	if (stageBowUntil === Infinity) return;
	stageBowUntil += time;
	clearTimeout(stageBowTimer);
	stageBowTimer = setTimeout(endStageBow, stageBowUntil - performance.now());
}

function isStageBowing() {
	if (!stageBowSong || performance.now() >= stageBowUntil) return false;
	if (!previewSource) return true;
	return previewSource === stageBowSong.audio && previewAudio.currentTime >= stageBowSong.finalHit - 1;
}

function holdStageBow(reason) {
	if (!isStageBowing() || stageBowHolds.has(reason)) return;
	if (!stageBowHolds.size) {
		clearTimeout(stageBowTimer);
		stageBowLeft = stageBowUntil - performance.now();
		stageBowUntil = Infinity;
		document.querySelectorAll(".stage-credits").forEach((box) => box.classList.add("is-held"));
	}
	stageBowHolds.add(reason);
}

function freeStageBow(reason) {
	if (!stageBowHolds.delete(reason) || stageBowHolds.size || !stageBowSong) return;
	stageBowUntil = performance.now() + stageBowLeft;
	stageBowTimer = setTimeout(endStageBow, stageBowLeft);
	document.querySelectorAll(".stage-credits").forEach((box) => box.classList.remove("is-held"));
}

function endStageBow() {
	const cast = stageBowCast;
	clearTimeout(stageBowTimer);
	stageBowUntil = 0;
	stageBowSong = null;
	stageBowTap = null;
	stageBowPress = null;
	stageBowCast = [];
	stageBowHolds.clear();
	if (stageScene) stageScene.classList.remove("is-bowing");
	if (rhythmBox) rhythmBox.classList.remove("is-credits");
	unlinkStageCast();
	document.querySelectorAll(".stage-bow, .stage-credits").forEach(leaveStagePiece);
	cast.forEach((id, index) => {
		const cameo = findStageCameo(id);
		if (cameo) setTimeout(() => releaseStageCameo(cameo, "bow"), index * 250);
	});
	if (rhythmBox && rhythmBox.classList.contains("is-ending")) holdRhythm(0);
	followStage();
}

function cutStageBow() {
	if (stageBowSong && !isStageBowing()) endStageBow();
}

function closeStageBow() {
	if (stageBowSong) endStageBow();
}

function closeStageBowFrom(event) {
	if (!stageBowSong || event.target.closest(".stage-credits, .stage-cameo-link, .stage-platforms, .divider, .lyrics, .preview-volume")) return;
	if (event.type === "wheel") {
		endStageBow();
		return;
	}
	if (event.type === "touchmove") {
		if (event.touches.length !== 1) {
			stageBowPress = null;
			return;
		}
		const touch = event.touches[0];
		if (stageBowPress && Math.hypot(touch.clientX - stageBowPress.x, touch.clientY - stageBowPress.y) > stageTap.slop) endStageBow();
		return;
	}
	if (!event.isPrimary) return;
	const now = performance.now();
	const isDouble = Boolean(stageBowTap) && now - stageBowTap.time < stageTap.double && Math.hypot(event.clientX - stageBowTap.x, event.clientY - stageBowTap.y) < stageTap.reach;
	stageBowPress = { x: event.clientX, y: event.clientY };
	stageBowTap = isDouble ? null : { time: now, x: event.clientX, y: event.clientY };
	if (!isDouble) return;
	endStageBow();
	setTimeout(() => window.getSelection().removeAllRanges(), 0);
}

function showStageBowing(credits) {
	if (!isStageBowing()) return;
	if (stageScene) stageScene.classList.add("is-bowing");
	showStageBowCover();
	const data = getStageData();
	const front = getStageLayer("over");
	const time = rhythmSong ? getSongTime(performance.now()) : 0;
	const cast = (data.bow ? getStageList(data.bow) : getStageList(data.cameo).filter((id) => !isStageGone(id, time))).slice(0, 2);
	stageBowCast = cast;
	stageBigUntil = Math.max(stageBigUntil, stageBowUntil);
	if (stageWord) leaveStagePiece(stageWord);
	stageWord = null;
	const name = (lyricsData && lyricsData.name) || stageBowSong.name;
	const ratio = getStageLogo(data);
	const reserve = platformKeys.some((key) => stageBowSong[key]) ? parseFloat(getComputedStyle(document.documentElement).fontSize) * 3.6 : 0;
	if (name) showStageBow(name, front, 0, ratio ? { image: `${getStageFolder(stageBowSong)}/logo`, ratio } : null, reserve);
	cast.forEach((id, index) => {
		const present = findStageCameo(id);
		if (present) {
			if (present.closest(".stage-scene")) getStageLayer("cast").appendChild(present);
			holdStageCameo(present, "bow");
			return;
		}
		laterStage(() => {
			if (!isStageBowing()) return;
			holdStageCameo(findStageCameo(id) || showStageCameo(getStageLayer("cast"), id, index ? "right" : "left", 0), "bow");
		}, 500 + index * 250);
	});
	if (!credits) return;
	laterStage(() => waitStageCredits(credits, performance.now()), stageTiming.credits);
}

function bowStage() {
	const credits = getStageCredits(rhythmSong);
	const shift = getStageBowShift(credits);
	stageBowUntil = performance.now() + stageTiming.bow;
	stageBowSong = rhythmSong;
	stageBowTap = null;
	stageBowPress = null;
	clearTimeout(stageBowTimer);
	stageBowTimer = setTimeout(endStageBow, stageTiming.bow);
	if (!shift) {
		showStageBowing(credits);
		return;
	}
	let isShown = false;
	const show = () => {
		if (isShown) return;
		isShown = true;
		showStageBowing(credits);
	};
	window.addEventListener("scrollend", show, { once: true });
	setTimeout(show, stageTiming.scroll);
	window.scrollBy({ top: shift, behavior: reducedMotion ? "instant" : "smooth" });
}

function followStage() {
	if (hasFinished && isRhythmActive && rhythmCount >= rhythmGoal && !isStageBowed && rhythmSong) {
		isStageBowed = true;
		stageShownSong = null;
		bowStage();
	}
	if (!isRhythmActive && !hasFinished) stageShownSong = null;
	if (!hasFinished) isStageBowed = false;
	const isLive = isRhythmActive && rhythmCount >= rhythmGoal;
	if (!isLive) stageSingerShown = null;
	if (!isLive && isStageLive && !hasFinished) quietStage();
	isStageLive = isLive;
	const isWanted = isStageWanted();
	if (isWanted && !stageMode) enterStage();
	if (!isWanted && stageMode && !isStageBowing()) leaveStage();
	syncStageData();
	ensureStageLasting();
	ensureStageBackdrop();
	const isDeep = stageMode && rhythmCount >= stageLevels.deep;
	if (isDeep && !isStageDeep && !reducedMotion) {
		if (isStageCalm()) {
			const center = getHeartCenter();
			pulseSky(center.x, center.y, 1, getScreenReach(center), getStageAccent(), 0, null, "");
		} else {
			pulseRainbow();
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
	stageBack = createElement("div", "stage-scene");
	stageScene = createElement("div", "stage-scene");
	stageCast = createElement("div", "stage-scene");
	getStageLayer("back").appendChild(stageBack);
	getStageLayer("front").appendChild(stageScene);
	getStageLayer("cast").appendChild(stageCast);
	stageScene.appendChild(createElement("span", "stage-bars"));
	const scrim = createElement("span", "stage-scrim");
	placeStageAtHeart(scrim);
	stageScene.appendChild(scrim);
	stageShownSong = rhythmSong;
	if (rhythmSong) {
		const aura = createElement("span", "stage-aura");
		aura.style.backgroundImage = getStageImage(`${getStageFolder(rhythmSong)}/aura`);
		stageBack.prepend(aura);
	}
	const backdrop = getStageBackdropAt(getSongTime(performance.now()));
	if (data.wild) stageBack.classList.add("is-wild");
	if (Number.isFinite(data.backdropOpacity)) stageBack.style.setProperty("--backdrop-opacity", data.backdropOpacity);
	if (typeof data.backdropPosition === "string") stageBack.style.setProperty("--backdrop-position", data.backdropPosition);
	if (Number.isFinite(data.backdropFade)) stageBack.style.setProperty("--backdrop-fade", `${data.backdropFade}s`);
	if (Number.isFinite(data.backdropBrightness)) stageBack.style.setProperty("--backdrop-brightness", data.backdropBrightness);
	if (backdrop) showStageBackdrop(stageBack, backdrop);
	if (isStageCalm() && !isGradeHeld()) stopGrade();
	const time = rhythmSong ? getSongTime(performance.now()) : 0;
	stageAdopted = [];
	getStageList(data.cameo).slice(0, 2).forEach((id, index) => {
		if (isStageGone(id, time)) return;
		const present = findStageCameo(id);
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
	const meetTime = rhythmSong ? getSongTime(performance.now()) : 0;
	if (stageMeet && stageMeet.song === rhythmSong && stageMeet.cue.start <= meetTime && meetTime < stageMeet.cue.end - 1.5 && !reducedMotion) meetStageCircles(stageMeet.cue, true);
	if (lyricsData && lyricsLine >= 0 && lyricsData.lines[lyricsLine]) followStageLine(lyricsData.lines[lyricsLine]);
}

function leaveStage() {
	const scenes = [stageScene, stageBack, stageCast];

	stageAdopted.forEach((cameo) => releaseStageCameo(cameo, "stage"));
	stageAdopted = [];

	stageMode = false;
	stageScene = null;
	stageBack = null;
	stageCast = null;
	stageOrbit = null;
	stageWord = null;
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
	clearTimeout(stageBowTimer);
	stageBowUntil = 0;
	stageBowSong = null;
	stageBowCast = [];
	stageBowHolds.clear();
	isStageLive = false;
	stageShownSong = null;
	cancelAnimationFrame(stageFollowFrame);
	stageFollowFrame = 0;
	cancelStagePage();
	stageScene = null;
	stageBack = null;
	stageCast = null;
	stageOrbit = null;
	stageWord = null;
	stageMeet = null;
	stageSingerShown = null;
	stageAdopted = [];
	stageRangeShown.clear();
	stageRangeData = null;
	stageOrbitKey = "";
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

function collapseStagePage(isDown) {
	if (isDown) {
		if (document.body.classList.contains("is-collapsed")) return;
		clearTimeout(stageCollapseTimer);
		document.querySelectorAll(stageFalling).forEach((element) => {
			const box = element.getBoundingClientRect();
			const shift = parseFloat(getComputedStyle(element).translate.split(" ")[1]) || 0;
			const turn = Math.round(getStageRandom(-35, 35));
			const lift = (box.width / 2) * Math.sin((Math.abs(turn) * Math.PI) / 180);
			element.style.setProperty("--fall-y", `${Math.round(Math.max(window.innerHeight - box.top + shift, 0) + box.height + lift + 160)}px`);
			element.style.setProperty("--fall-x", `${getStageRandom(-6, 6).toFixed(1)}rem`);
			element.style.setProperty("--fall-turn", `${turn}deg`);
			element.style.setProperty("--fall-delay", `${getStageRandom(0, 0.6).toFixed(2)}s`);
		});
		document.body.classList.remove("is-rebuilding");
		document.body.classList.add("is-collapsed");
		return;
	}
	if (!document.body.classList.contains("is-collapsed")) return;
	clearTimeout(stageCollapseTimer);
	document.body.classList.remove("is-collapsed");
	document.body.classList.add("is-rebuilding");
	stageCollapseTimer = setTimeout(() => document.body.classList.remove("is-rebuilding"), stageTiming.rebuild);
}

function showStageTitle(text, hold) {
	if (!text) return;
	if (stageTitle === null || document.title !== stageTitleShown) stageTitle = document.title;
	clearTimeout(stageTitleTimer);
	let shown = 0;
	const type = () => {
		if (shown > 0 && document.title !== stageTitleShown) {
			stageTitle = null;
			stageTitleShown = "";
			return;
		}
		shown++;
		document.title = text.slice(0, shown);
		stageTitleShown = document.title;
		stageTitleTimer = shown < text.length ? setTimeout(type, stageTiming.typing) : setTimeout(restoreStageTitle, hold * 1000);
	};
	type();
}

function restoreStageTitle() {
	clearTimeout(stageTitleTimer);
	if (stageTitle !== null && document.title === stageTitleShown) document.title = stageTitle;
	stageTitle = null;
	stageTitleShown = "";
}

function pullStageStrings(hold, who) {
	const line = lyricsCurrent;
	if (!line || reducedMotion) return;
	const svg = createStageSvg(getStageLayer("over"), "stage-strings");
	const puppeteer = who ? document.querySelector(`.stage .stage-cameo[data-id="${who}"]:not(.is-leaving)`) : null;
	const victims = [...document.querySelectorAll(".stage .stage-cameo:not(.is-leaving)")].filter((cameo) => cameo !== puppeteer);
	const items = line.words.filter((item) => !item.isSecond).concat(puppeteer ? victims.map((element) => ({ element, isCameo: true })) : []);
	const strings = items.map(() => {
		const string = document.createElementNS(stageSvg, "line");
		svg.appendChild(string);
		return string;
	});
	const swings = items.filter((item) => !item.isCameo).map((item, index) => {
		item.element.style.transformOrigin = "50% -1.6em";
		return item.element.animate([{ rotate: "-5deg" }, { rotate: "5deg" }], { duration: 1300, delay: -index * 260, direction: "alternate", iterations: Infinity, easing: "ease-in-out", composite: "add" });
	});
	const end = performance.now() + hold * 1000;
	const tick = () => {
		if (performance.now() > end || !line.element.isConnected || lyricsCurrent !== line) {
			swings.forEach((swing) => swing.cancel());
			items.forEach((item) => {
				if (!item.isCameo) item.element.style.removeProperty("transform-origin");
			});
			svg.classList.add("is-leaving");
			setTimeout(() => svg.remove(), 500);
			return;
		}
		const anchor = puppeteer && puppeteer.isConnected ? puppeteer.getBoundingClientRect() : null;
		const heart = anchor ? { x: anchor.left + anchor.width / 2, y: anchor.top + 8 - 14 } : getHeartCenter();
		items.forEach((item, index) => {
			const box = item.element.getBoundingClientRect();
			strings[index].setAttribute("x1", heart.x.toFixed(1));
			strings[index].setAttribute("y1", (heart.y + 14).toFixed(1));
			strings[index].setAttribute("x2", (box.left + box.width / 2).toFixed(1));
			strings[index].setAttribute("y2", (box.top - 2).toFixed(1));
		});
		requestAnimationFrame(tick);
	};
	tick();
}

function crackStageScreen(hold) {
	const svg = createStageSvg(getStageLayer("over"), "stage-cracks");
	const center = getHeartCenter();
	const reach = getScreenReach(center);
	const count = 8;

	svg.style.setProperty("--hold", `${hold.toFixed(2)}s`);
	for (let index = 0; index < count; index++) {
		const upward = [-0.4, -0.75, -1.1, -1.45, -1.75, -2.1, -2.45, -2.75];
		let angle = upward[index % upward.length] + getStageRandom(-0.12, 0.12);
		const aim = angle;
		let x = center.x + Math.cos(angle) * 44;
		let y = center.y + Math.sin(angle) * 44;
		let travelled = 0;
		const points = [`M${x.toFixed(0)} ${y.toFixed(0)}`];
		while (travelled < reach) {
			const step = getStageRandom(30, 90);
			angle = Math.min(-0.2, aim + 0.55, Math.max(-Math.PI + 0.2, aim - 0.55, angle + getStageRandom(-0.5, 0.5)));
			x += Math.cos(angle) * step;
			y += Math.sin(angle) * step;
			travelled += step;
			points.push(`L${x.toFixed(0)} ${y.toFixed(0)}`);
		}
		addStagePath(svg, points.join(" "), "stage-crack").style.setProperty("--delay", `${(index * 0.03).toFixed(2)}s`);
	}
	setTimeout(() => svg.remove(), (hold + 1.2) * 1000);
	shakeScreen();
}

function alignStageStars() {
	const center = getHeartCenter();
	const lift = Math.min(window.innerHeight * 0.22, 200);
	const spread = Math.min(window.innerWidth * 0.28, 420);
	[[center.x - spread, center.y - lift], [center.x + spread, center.y - lift], [center.x, center.y - lift * 1.5]].forEach(([x, y], index) => {
		laterStage(() => addCueConstellation(x, y), index * 260);
	});
}

function getStageTargets() {
	if (stageMode && stageScene) return [stageBack, ...(stageCast ? stageCast.querySelectorAll(".stage-cameo") : [])].filter(Boolean);
	return [...document.querySelectorAll(".site-header, main > .section, .site-footer")];
}

function bendStagePage(kind, hold) {
	const duration = Math.max(1.2, hold + 0.8) * 1000;
	const frames = {
		mirror: [
			{ transform: "perspective(1600px) rotateY(0deg)" },
			{ transform: "perspective(1600px) rotateY(180deg)", offset: 0.18 },
			{ transform: "perspective(1600px) rotateY(180deg)", offset: 0.82 },
			{ transform: "perspective(1600px) rotateY(360deg)" },
		],
		sink: [
			{ transform: "translateY(0)", filter: "brightness(1) blur(0)" },
			{ transform: "translateY(32vh)", filter: "brightness(0.35) blur(3px)", offset: 0.35 },
			{ transform: "translateY(32vh)", filter: "brightness(0.35) blur(3px)", offset: 0.75 },
			{ transform: "translateY(0)", filter: "brightness(1) blur(0)" },
		],
		focus: [
			{ filter: "blur(0) brightness(1)" },
			{ filter: "blur(5px) brightness(0.8)", offset: 0.3 },
			{ filter: "blur(5px) brightness(0.8)", offset: 0.5 },
			{ filter: "blur(0) brightness(1)" },
		],
	}[kind];
	if (kind === "sink" && stageMode && stageBack) {
		animateStagePage(stageBack, [
			{ transform: "translateY(0) scale(1)", filter: "brightness(1)" },
			{ transform: "translateY(12vh) scale(1.16)", filter: "brightness(0.55)", offset: 0.35 },
			{ transform: "translateY(12vh) scale(1.16)", filter: "brightness(0.55)", offset: 0.75 },
			{ transform: "translateY(0) scale(1)", filter: "brightness(1)" },
		].map((frame) => ({ ...frame, easing: "cubic-bezier(0.65, 0, 0.35, 1)" })), { duration });
		stageBack.style.transformOrigin = "50% 100%";
		const back = stageBack;
		setTimeout(() => back.style.removeProperty("transform-origin"), duration);
		return;
	}
	getStageTargets().filter((element) => !(kind === "mirror" && element === stageBack)).forEach((element, index) => {
		animateStagePage(element, frames.map((frame) => ({ ...frame, easing: "cubic-bezier(0.65, 0, 0.35, 1)" })), { duration, delay: index * 70 });
	});
}

function showStageDepths(hold, image) {
	const duration = Math.max(1.2, hold + 0.8) * 1000;
	const depths = createElement("div", image ? "stage-depths is-art" : "stage-depths");
	if (image) depths.style.setProperty("--depths-image", getStageImage(image));
	for (let index = 0; index < 16; index++) {
		const bubble = createElement("span", "stage-ember is-spore");
		bubble.style.left = `${getStageRandom(4, 96).toFixed(1)}%`;
		bubble.style.setProperty("--size", `${getStageRandom(0.2, 0.75).toFixed(2)}rem`);
		bubble.style.setProperty("--time", `${getStageRandom(2.6, 4.2).toFixed(2)}s`);
		bubble.style.setProperty("--sway", `${getStageRandom(-3, 3).toFixed(1)}rem`);
		bubble.style.animationDelay = `${getStageRandom(0, duration / 2000).toFixed(2)}s`;
		depths.appendChild(bubble);
	}
	if (stageMode && stageScene) {
		depths.classList.remove("is-art");
		depths.classList.add("is-bubbles");
		stageScene.prepend(depths);
	} else {
		getStageLayer("back").appendChild(depths);
	}
	depths.animate([
		{ opacity: 0, transform: "translateY(-6vh)" },
		{ opacity: 1, transform: "translateY(0)", offset: 0.35 },
		{ opacity: 1, transform: "translateY(0)", offset: 0.75 },
		{ opacity: 0, transform: "translateY(-6vh)" },
	], { duration, easing: "cubic-bezier(0.65, 0, 0.35, 1)", fill: "forwards" }).finished.then(() => depths.remove(), () => depths.remove());
}

function strikeStageFrame() {
	if (reducedMotion) return;
	if (!canFlash()) {
		burstShapes(["lines"]);
		return;
	}
	const center = getHeartCenter();
	const frame = createElement("div", "stage-impact");
	rhythmFlashAt = performance.now();
	frame.style.setProperty("--x", `${center.x.toFixed(0)}px`);
	frame.style.setProperty("--y", `${center.y.toFixed(0)}px`);
	frame.style.setProperty("--impact-color", getStageAccent());
	document.body.appendChild(frame);
	setTimeout(() => frame.classList.add("is-second"), 75);
	setTimeout(() => frame.remove(), 165);
	burstShapes(["lines", "halo"]);
	shakeScreen();
}

function closeStageEyes(hold) {
	if (!canFlash()) return;
	const center = getHeartCenter();
	const box = lyricsBox ? lyricsBox.getBoundingClientRect() : null;
	const top = Math.max(0, center.y - window.innerHeight * 0.07);
	const bottom = Math.min(window.innerHeight, Math.max(center.y + window.innerHeight * 0.07, box && box.height ? box.bottom + 12 : 0));
	const duration = Math.max(1.8, hold + 1.2) * 1000;
	const close = 600 / duration;
	rhythmFlashAt = performance.now() + duration;
	laterStage(() => {
		rhythmFlashAt = performance.now();
	}, duration);
	const middle = (top + bottom) / 2;
	if (stageOrbit && stageOrbit.isConnected && stageOrbit.childElementCount) {
		stageOrbit.animate([
			{ opacity: 1, easing: "ease-in-out" },
			{ opacity: 0, offset: close, easing: "linear" },
			{ opacity: 0, offset: 1 - close, easing: "ease-in-out" },
			{ opacity: 1 },
		], { duration });
	}
	document.querySelectorAll(".stage .stage-cameo:not(.is-leaving)").forEach((cameo) => {
		const rect = cameo.getBoundingClientRect();
		if (!rect.height) return;
		const scale = Math.min(1, ((bottom - top) * 0.86) / rect.height);
		const shift = middle - (rect.top + rect.height / 2);
		if (scale > 0.98 && Math.abs(shift) < 4 && rect.top >= top && rect.bottom <= bottom) return;
		const fitted = `translateY(${shift.toFixed(0)}px) scale(${scale.toFixed(3)})`;
		cameo.animate([
			{ transform: "translateY(0) scale(1)", easing: "cubic-bezier(0.65, 0, 0.35, 1)" },
			{ transform: fitted, offset: close, easing: "linear" },
			{ transform: fitted, offset: 1 - close, easing: "cubic-bezier(0.65, 0, 0.35, 1)" },
			{ transform: "translateY(0) scale(1)" },
		], { duration, composite: "add" });
	});
	[["top", top], ["bottom", window.innerHeight - bottom]].forEach(([side, size]) => {
		const lid = addStagePiece(getStageLayer("over"), `stage-lid is-${side}`, duration + 100);
		lid.style.height = `${Math.round(size)}px`;
		const away = side === "top" ? "translateY(-101%)" : "translateY(101%)";
		lid.animate([
			{ transform: away, easing: "cubic-bezier(0.65, 0, 0.35, 1)" },
			{ transform: "translateY(0)", offset: close, easing: "linear" },
			{ transform: "translateY(0)", offset: 1 - close, easing: "cubic-bezier(0.65, 0, 0.35, 1)" },
			{ transform: away },
		], { duration, fill: "forwards" });
	});
}

function turnStagePage() {
	const targets = getStageTargets();
	targets.forEach((element, index) => {
		animateStagePage(element, [
			{ transform: "perspective(1800px) rotateY(0deg) translateX(0)", opacity: 1, filter: "brightness(1)" },
			{ transform: "perspective(1800px) rotateY(-24deg) translateX(-1.5%)", opacity: 0.55, filter: "brightness(0.8)", offset: 0.45 },
			{ transform: "perspective(1800px) rotateY(-24deg) translateX(-1.5%)", opacity: 0.55, filter: "brightness(0.8)", offset: 0.6 },
			{ transform: "perspective(1800px) rotateY(0deg) translateX(0)", opacity: 1, filter: "brightness(1)" },
		], { duration: 1800, delay: index * 90, easing: "cubic-bezier(0.45, 0, 0.55, 1)" });
		element.style.transformOrigin = "0 50%";
		setTimeout(() => element.style.removeProperty("transform-origin"), 1800 + index * 90);
	});
}

function vanishStagePage(hold) {
	if (stageMode) return;
	const elements = [...document.querySelectorAll(stageVanishing)];
	const duration = (hold + 1.4) * 1000;
	elements.forEach((element, index) => {
		animateStagePage(element, [
			{ opacity: 1, filter: "blur(0)" },
			{ opacity: 0, filter: "blur(6px)", offset: 0.2 },
			{ opacity: 0, filter: "blur(6px)", offset: 0.82 },
			{ opacity: 1, filter: "blur(0)" },
		], { duration, delay: index * 90, easing: "ease-in-out" });
	});
}

function moveStageWords(kind) {
	if (!lyricsCurrent || reducedMotion) return;
	const box = lyricsCurrent.element.getBoundingClientRect();
	lyricsCurrent.words.filter((item) => item.isShown).forEach((item, index) => {
		const word = item.element.getBoundingClientRect();
		const toX = box.left + box.width / 2 - (word.left + word.width / 2);
		const toY = box.top + box.height / 2 - (word.top + word.height / 2);
		if (kind === "puzzle") {
			item.element.animate([
				{ translate: `${getStageRandom(-1.6, 1.6).toFixed(2)}em ${getStageRandom(-1.2, 1.2).toFixed(2)}em`, rotate: `${Math.round(getStageRandom(-30, 30))}deg` },
				{ translate: "0 0", rotate: "0deg" },
			], { duration: 700, delay: index * 60, easing: "cubic-bezier(0.34, 1.5, 0.64, 1)", composite: "add" });
		} else {
			item.element.animate([
				{ translate: "0 0", scale: 1, rotate: "0deg" },
				{ translate: `${toX.toFixed(0)}px ${toY.toFixed(0)}px`, scale: 0.1, rotate: "220deg", offset: 0.55 },
				{ translate: `${toX.toFixed(0)}px ${toY.toFixed(0)}px`, scale: 0.1, rotate: "260deg", offset: 0.7 },
				{ translate: "0 0", scale: 1, rotate: "360deg" },
			], { duration: 1600, delay: index * 40, easing: "cubic-bezier(0.65, 0, 0.35, 1)" });
		}
	});
}

function ensureStageLasting() {
	if (!stageMode || !stageScene || !rhythmSong || reducedMotion) return;
	const time = getSongTime(performance.now());
	const due = new Set();
	const kept = new Set();
	((lyricsData && lyricsData.cues) || []).forEach((cue) => {
		if (!cue.stay || !stageScenes[cue.effect] || !stageScenes[cue.effect].build) return;
		if (cue.start <= time) due.add(cue.effect);
		if (cue.start <= time + 0.5) kept.add(cue.effect);
	});
	stageScene.querySelectorAll(":scope > [data-lasting]:not(.is-leaving)").forEach((holder) => {
		if (!kept.has(holder.dataset.lasting)) leaveStagePiece(holder);
	});
	due.forEach(showStageLasting);
}

function showStageLasting(kind) {
	if (!stageScene || reducedMotion || stageScene.querySelector(`:scope > [data-lasting="${kind}"]:not(.is-leaving)`)) return;
	const holder = createElement("div", "stage-scene");
	holder.dataset.lasting = kind;
	stageScene.appendChild(holder);
	stageScenes[kind].build(holder);
	showStagePiece(holder);
}

function showStageTemporary(builder, hold, isBack) {
	const holder = createElement("div", "stage-scene");
	if (isBack) {
		(stageBack || getStageLayer("back")).appendChild(holder);
	} else {
		(stageScene || getStageLayer("front")).appendChild(holder);
	}
	builder(holder);
	showStagePiece(holder);
	setTimeout(() => leaveStagePiece(holder), hold * 1000);
	return holder;
}

function playStageCue(cue) {
	const hold = getCueHold(cue);
	const front = stageScene || getStageLayer("front");

	if (cue.effect === "title") showStageTitle(cue.text || (lyricsCurrent && lyricsCurrent.words.filter((item) => !item.isSecond).map((item) => item.word.text).join(" ")), hold);
	if (cue.effect === "backdrop" && cue.image && cue.stay && stageMode && stageBack) showStageBackdrop(stageBack, cue.image);
	if (cue.effect === "backdrop" && !cue.image && cue.stay && stageMode && stageBack) {
		const current = stageBackdrops.get(stageBack);
		if (current && current.isConnected && !current.classList.contains("is-leaving")) leaveStagePiece(current);
	}
	if (cue.effect === "backdrop" && cue.image && !cue.stay && stageMode) {
		const parent = stageBack || getStageLayer("back");
		const backdrop = showStageBackdrop(parent, cue.image);
		laterStage(() => {
			if (!backdrop.isConnected || backdrop.classList.contains("is-leaving")) return;
			const resting = getStageBackdropAt(getSongTime(performance.now()));
			if (stageMode && parent === stageBack && resting) {
				showStageBackdrop(parent, resting);
			} else {
				leaveStagePiece(backdrop);
			}
		}, hold * 1000);
	}
	const isRange = cue.effect === "cameo" && Boolean(lyricsData && (lyricsData.cues || []).includes(cue));
	const present = cue.effect === "cameo" && cue.who && !isRange ? findStageCameo(cue.who) : null;
	if (present && !reducedMotion) {
		present.animate([{ scale: 1, filter: "brightness(1)" }, { scale: 1.14, filter: "brightness(1.35)", offset: 0.3 }, { scale: 1, filter: "brightness(1)" }], { duration: 900, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", composite: "add" });
	}
	if (present && stageLives.has(present)) keepStageCameo(present, hold * 1000);
	if (cue.effect === "cameo" && cue.who && !present && !isRange) showStageCameo(stageScene || getStageLayer("mid"), cue.who, cue.side === "left" ? "left" : "right", hold * 1000);
	if (cue.effect === "bigword" && cue.text && stageMode) {
		stageBigUntil = performance.now() + hold * 1000;
		showStageWord(cue.text, front, hold * 1000);
	}
	if (reducedMotion) return;
	if (cue.effect === "sticker" && cue.image) showStageSticker(cue, hold);
	if (cue.effect === "polaroid" && cue.image) showStagePolaroid(cue, hold);
	if (cue.effect === "drive") driveStageCar(hold);
	if (cue.effect === "meet") meetStageCircles(cue, false);
	if (cue.effect === "connect") connectStageLine(hold, cue);
	if (cue.effect === "cursor") setStageCursor(hold);
	if (cue.effect === "tentacles") sweepStageTentacles(getStageLayer("mid"));
	if (cue.effect === "frame") strikeStageFrame();
	if (cue.effect === "watchers") {
		const parent = stageScene || getStageLayer("mid");
		const count = Math.max(3, Math.round(hold * 1.5));
		for (let index = 0; index < count; index++) laterStage(() => spawnStageWatcher(parent), (index / count) * hold * 1000);
	}
	if (cue.effect === "flyby") {
		const time = stageSprites["common/dreamsFly"].time * 1000;
		const parent = stageBack || getStageLayer("mid");
		let fly;
		if (canPlayStageVideo()) {
			fly = createElement("video", "stage-sprite is-flyby is-video");
			fly.muted = true;
			fly.playsInline = true;
			fly.src = new URL("assets/images/stage/common/dreamsFly.webm", document.baseURI).href;
			parent.appendChild(fly);
			fly.play().catch(() => {});
			setTimeout(() => fly.remove(), time + 200);
		} else {
			fly = addStagePiece(parent, "stage-sprite is-flyby", time + 200);
			playStageSprite(fly, "common/dreamsFly");
		}
		fly.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: time, fill: "forwards" });
	}
	if (cue.effect === "eye") {
		const holder = showStageTemporary((parent) => {
			buildStageEye(parent);
			const scrim = createElement("span", "stage-scrim");
			placeStageAtHeart(scrim);
			parent.appendChild(scrim);
		}, hold + 1.9, true);
		const eye = holder.firstElementChild;
		laterStage(() => eye.isConnected && playStageSprite(eye, "common/eye", { direction: "reverse" }), hold * 1000);
	}
	const isShown = (className) => Boolean(stageScene && stageScene.querySelector(`.${className}`));
	const isLasting = Boolean(cue.stay && stageScenes[cue.effect] && stageScenes[cue.effect].build);
	if (isLasting && stageMode) showStageLasting(cue.effect);
	if (cue.effect === "film" && !isLasting && stageMode && !isShown("stage-film")) showStageTemporary(buildStageFilm, hold);
	if (cue.effect === "skyline" && !isLasting && stageMode && !isShown("stage-skyline")) showStageTemporary(buildStageSkyline, Math.max(hold, 3.5));
	if (cue.effect === "grid" && !isLasting && stageMode && !isShown("stage-grid")) showStageTemporary(buildStageGrid, hold);
	if (cue.effect === "rays" && !isLasting && stageMode && !isShown("stage-rays")) showStageTemporary(buildStageRays, hold);
	if (cue.effect === "clouds" && stageMode && !isShown("stage-cloudbank")) showStageTemporary(buildStageCloudbank, Math.max(hold, 3.5));
	if (cue.effect === "heartbeat") {
		const heart = addStagePiece(front, "stage-heartbeat", (hold + 1) * 1000);
		placeStageAtHeart(heart);
		heart.style.backgroundImage = getStageImage(cue.image || "common/memoriaHeart");
		heart.classList.add("is-art");
		heart.style.setProperty("--period", `${(rhythmSong ? getPeriod(getSongTime(performance.now())) : 0.5).toFixed(3)}s`);
		heart.style.setProperty("--hold", `${hold.toFixed(2)}s`);
	}
	if (cue.effect === "paint") flingStageColors(front);
	if (cue.effect === "embers") {
		for (let index = 0; index < 28; index++) laterStage(() => spawnStageEmber(front), index * hold * 30);
	}
	if (cue.effect === "road") {
		for (let index = 0; index < Math.round(hold * 9); index++) laterStage(() => spawnStageStreak(front), index * 110);
	}
	if (cue.effect === "wires") {
		for (let index = 0; index < 8; index++) laterStage(() => drawStageWire(getStageLayer("over"), 2400), index * 120);
	}
	if (cue.effect === "puppet") pullStageStrings(hold, cue.who);
	if (cue.effect === "grab") {
		const time = stageSprites["common/kevinGrab"].time * 1000;
		const grab = addStagePiece(getStageLayer("mid"), "stage-sprite is-grab", time * 3 + 900);
		playStageSprite(grab, "common/kevinGrab", { iterations: 3 });
		grab.animate([{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: time * 3 + 800, fill: "forwards" });
	}
	if (cue.effect === "crack") crackStageScreen(hold);
	if (cue.effect === "align") alignStageStars();
	if (cue.effect === "page") turnStagePage();
	if (cue.effect === "sink") showStageDepths(hold, cue.image);
	if (cue.effect === "mirror" || cue.effect === "sink" || cue.effect === "focus") bendStagePage(cue.effect, hold);
	if (cue.effect === "blink") closeStageEyes(hold);
	if (cue.effect === "speaker") restartClass(document.getElementById("preview-speaker"), "is-calling");
	if (cue.effect === "vanish") vanishStagePage(hold);
	if (cue.effect === "collapse" && !document.body.classList.contains("is-collapsed")) {
		collapseStagePage(true);
		laterStage(() => {
			if (!stageMode || !getStageData().collapse) collapseStagePage(false);
		}, hold * 1000);
	}
	if (cue.effect === "puzzle" || cue.effect === "blackhole") moveStageWords(cue.effect);
	if (cue.effect === "prism" && lyricsBox) {
		if (cue.hold) {
			lyricsBox.style.setProperty("--prism-time", `${Math.max(1.6, hold).toFixed(2)}s`);
		} else {
			lyricsBox.style.removeProperty("--prism-time");
		}
		restartClass(lyricsBox, "is-prism");
		burstShapes(["beam"]);
	}
}

function cheerStage() {
	if (!stageMode || !stageScene || reducedMotion) return;
	if (stageWord && stageWord.isConnected && !stageWord.classList.contains("is-leaving")) stageWord.animate([{ opacity: 0.38 }, { opacity: 0.5 }, { opacity: 0.38 }], { duration: 320, easing: "ease-out" });
	if (rhythmCount % 10 !== 0 || !stageCast) return;
	stageCast.querySelectorAll(".stage-cameo.is-on, .stage-badge.is-on").forEach((piece, index) => {
		piece.animate([{ translate: "0 0" }, { translate: "0 -1.1rem" }, { translate: "0 0" }], { duration: 420, delay: index * 60, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", composite: "add" });
	});
}

function initStage(signal) {
	window.addEventListener("scroll", askStageHeart, { passive: true, signal });
	window.addEventListener("resize", askStageHeart, { signal });
	["play", "seeked", "loadstart"].forEach((name) => previewAudio.addEventListener(name, cutStageBow, { signal }));
	document.addEventListener("pointerdown", closeStageBowFrom, { signal });
	window.addEventListener("wheel", closeStageBowFrom, { passive: true, signal });
	window.addEventListener("touchmove", closeStageBowFrom, { passive: true, signal });
	document.addEventListener("keydown", (event) => {
		if (event.key === "Escape") closeStageBow();
	}, { signal });
	signal.addEventListener("abort", stopStage);
}
