import { buildStageOrbit } from "./stageCast.js?v=02251f2b";
import { rhythm, stageShow } from "../core/hooks.js?v=8071e840";
import { createElement } from "../core/main.js?v=ca7c558b";
import { addCueConstellation } from "../core/sky.js?v=897cd44f";
import { getSongTime } from "../player/tempo.js?v=24a47ade";
import { getHeartCenter, getScreenReach } from "../pages/music.js?v=c1a5f7e5";
import { getLyricsIcon, lyricsData } from "./lyrics.js?v=9a149ddd";
import { addStagePath, addStagePiece, createStageSvg, getStageArt, getStageClouds, getStageData, getStageHeartImage, getStageImage, getStageLayer, getStageList, getStageRandom, getStageSpriteTime, getStageUrl, isStageNarrow, leaveStagePiece, placeStageAtHeart, playStageSprite, showStagePiece, stageBack, stageSvg } from "./stageCore.js?v=82b749a5";

export const stageBackdropFailed = new Set();

export const stageBackdrops = new WeakMap();

export const stageScenes = {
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

function spawnStageTwinkle(scene) {
	const star = addStagePiece(scene, "stage-twinkle", 3200);
	star.style.setProperty("--icon", getLyricsIcon(Math.random() < 0.5 ? "star" : "sparkle"));
	star.style.left = `${getStageRandom(3, 97).toFixed(1)}%`;
	star.style.top = `${getStageRandom(5, 95).toFixed(1)}%`;
	star.style.setProperty("--size", `${getStageRandom(1, 2.8).toFixed(2)}rem`);
	star.style.setProperty("--time", `${getStageRandom(1.8, 3).toFixed(2)}s`);
}

export function spawnStageStreak(scene) {
	const center = getHeartCenter();
	const streak = addStagePiece(scene, "stage-streak", 1000);
	streak.style.left = `${center.x.toFixed(0)}px`;
	streak.style.top = `${center.y.toFixed(0)}px`;
	streak.style.setProperty("--angle", `${Math.round(Math.random() * 360)}deg`);
	streak.style.setProperty("--reach", `${Math.round(getScreenReach(center))}px`);
	streak.style.setProperty("--time", `${getStageRandom(0.45, 0.9).toFixed(2)}s`);
}

export function drawStageWire(parent, life) {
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

export function spawnStageEmber(scene) {
	const ember = addStagePiece(scene, "stage-ember", 6200);
	ember.style.left = `${getStageRandom(0, 100).toFixed(1)}%`;
	ember.style.setProperty("--size", `${getStageRandom(0.22, 0.6).toFixed(2)}rem`);
	ember.style.setProperty("--flicker", `${getStageRandom(0.25, 0.6).toFixed(2)}s`);
	ember.style.setProperty("--time", `${getStageRandom(3.5, 6).toFixed(2)}s`);
	ember.style.setProperty("--sway", `${getStageRandom(-5, 5).toFixed(1)}rem`);
}

export function spawnStageWatcher(scene) {
	const [image] = getStageArt("watchers");
	const time = getStageSpriteTime(image);
	if (!time) return;
	const life = time + 300;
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
	playStageSprite(watcher, image);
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

export function buildStageCloudbank(scene) {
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

function buildStagePerch(scene) {
	const perch = createElement("span", "stage-perch");
	const art = createElement("span", "stage-perch-art");
	const [image] = getStageArt("perch");
	if (image) art.style.backgroundImage = getStageImage(image);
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

export function sweepStageTentacles(parent) {
	const [image] = getStageArt("tentacles");
	const time = getStageSpriteTime(image);
	if (!time) return;
	const sweep = addStagePiece(parent, "stage-sprite is-tentacles", time + 200);
	playStageSprite(sweep, image);
	sweep.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1 }], { duration: time, fill: "forwards" });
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
	return [...document.querySelectorAll("#discography img")].map((image) => image.currentSrc || image.src).filter(Boolean);
}

export function buildStageFilm(scene) {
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

export function buildStageSkyline(scene) {
	const buildings = getStageArt("skyline");
	const skyline = createElement("div", "stage-skyline");
	const count = 7;
	for (let index = 0; index < count; index++) {
		const building = createElement("span", "stage-building");
		if (buildings.length) building.style.backgroundImage = getStageImage(buildings[index % buildings.length]);
		building.style.left = `${((index / (count - 1)) * 100).toFixed(1)}%`;
		building.style.setProperty("--height", `${Math.round(getStageRandom(26, 44))}vh`);
		building.style.setProperty("--delay", `${(Math.abs(index - (count - 1) / 2) * 0.14).toFixed(2)}s`);
		skyline.appendChild(building);
	}
	scene.appendChild(skyline);
}

export function buildStageGrid(scene) {
	scene.appendChild(createElement("div", "stage-grid"));
}

export function buildStageRays(scene) {
	scene.appendChild(createElement("div", "stage-rays"));
}

export function buildStageEye(scene) {
	const eye = createElement("span", "stage-sprite is-eye");
	placeStageAtHeart(eye);
	scene.appendChild(eye);
	playStageSprite(eye, getStageArt("eye")[0], { delay: 300 });
	return eye;
}

export function ensureStageBackdrop() {
	if (!stageShow.isOn() || !stageBack) return;
	if (stageShow.isStageBowing()) {
		stageShow.showStageBowCover();
		return;
	}
	if (!rhythm.getSong()) return;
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

export function showStageBackdrop(parent, name, url = getStageUrl(name)) {
	const current = stageBackdrops.get(parent);
	if (current && current.isConnected && !current.classList.contains("is-leaving") && current.dataset.name === name) return current;
	const backdrop = createElement("div", "stage-backdrop");
	backdrop.dataset.name = name;
	backdrop.style.backgroundImage = `url("${url}")`;
	parent.appendChild(backdrop);
	stageBackdrops.set(parent, backdrop);
	const image = new Image();
	function show() {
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
	}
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

export function getStageBackdropAt(time) {
	let name = getStageData().backdrop || null;
	let active = null;
	((lyricsData && lyricsData.cues) || []).forEach((cue) => {
		if (cue.effect === "backdrop" && cue.stay && cue.start <= time) name = cue.image || null;
		if (cue.effect === "backdrop" && !cue.stay && cue.image && cue.start <= time && time < cue.end) active = cue.image;
	});
	return active || name;
}

export function ensureStageLasting() {
	if (!stageShow.isOn() || !stageShow.getScene() || !rhythm.getSong() || reducedMotion) return;
	const time = getSongTime(performance.now());
	const due = new Set();
	const kept = new Set();
	((lyricsData && lyricsData.cues) || []).forEach((cue) => {
		if (!cue.stay || !stageScenes[cue.effect] || !stageScenes[cue.effect].build) return;
		if (cue.start <= time) due.add(cue.effect);
		if (cue.start <= time + 0.5) kept.add(cue.effect);
	});
	stageShow.getScene().querySelectorAll(":scope > [data-lasting]:not(.is-leaving)").forEach((holder) => {
		if (!kept.has(holder.dataset.lasting)) leaveStagePiece(holder);
	});
	due.forEach(showStageLasting);
}

export function showStageLasting(kind) {
	if (!stageShow.getScene() || reducedMotion || stageShow.getScene().querySelector(`:scope > [data-lasting="${kind}"]:not(.is-leaving)`)) return;
	const holder = createElement("div", "stage-scene");
	holder.dataset.lasting = kind;
	stageShow.getScene().appendChild(holder);
	stageScenes[kind].build(holder);
	showStagePiece(holder);
}

export function showStageTemporary(builder, hold, isBack) {
	const holder = createElement("div", "stage-scene");
	if (isBack) {
		(stageBack || getStageLayer("back")).appendChild(holder);
	} else {
		(stageShow.getScene() || getStageLayer("front")).appendChild(holder);
	}
	builder(holder);
	showStagePiece(holder);
	setTimeout(() => leaveStagePiece(holder), hold * 1000);
	return holder;
}
