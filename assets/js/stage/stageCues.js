import { buildStageCloudbank, buildStageEye, buildStageFilm, buildStageGrid, buildStageRays, buildStageSkyline, drawStageWire, ensureStageBackdrop, ensureStageLasting, getStageBackdropAt, showStageBackdrop, showStageLasting, showStageTemporary, spawnStageEmber, spawnStageStreak, spawnStageWatcher, stageBackdrops, stageScenes, sweepStageTentacles } from "./stageScenes.js?v=37ac398e";
import { rhythm, stageShow } from "../core/hooks.js?v=8071e840";
import { createElement } from "../core/main.js?v=ca7c558b";
import { addCueConstellation } from "../core/sky.js?v=897cd44f";
import { getPeriod, getSongTime } from "../player/tempo.js?v=24a47ade";
import { getHeartCenter, getScreenReach, heartButton } from "../pages/music.js?v=c1a5f7e5";
import { burstShapes, claimFlash, getCueHold, getShapesTime, restartClass, shakeScreen } from "./effects.js?v=c6263163";
import { getLyricsSeed, lyricsBox, lyricsCurrent, lyricsData, lyricsLine } from "./lyrics.js?v=9a149ddd";
import { addStageOutline, addStagePath, addStagePiece, canPlayStageVideo, createStageSvg, getStageAccent, getStageArt, getStageBand, getStageCameoShift, getStageCameoTop, getStageCar, getStageData, getStageHeartImage, getStageImage, getStageLayer, getStagePolaroid, getStageRandom, getStageSpriteTime, getStageUrl, isStageNarrow, laterStage, leaveStageArt, leaveStagePiece, placeStageAtHeart, playStageSprite, setStageArtFrame, setStageBigUntil, setStageOrbitKey, setStageWord, showStagePiece, stageArtFrame, stageBack, stageBigUntil, stageOrbit, stageSvg, stageTiming, stageWord } from "./stageCore.js?v=82b749a5";
import { bringStageCameo, connectStageLine, followStageOrbit, getStageHero, keepStageCameo, meetStageCircles, showStageCameo, stageLives } from "./stageCast.js?v=02251f2b";

const stageFalling = ".site-logo, .site-nav > a, .site-tools, .section-title, .focused-song > *, .section-subtitle, #discography > li, .link-group";

const stageVanishing = ".site-logo, .site-nav > a, .site-tools, .section-title, .focused-song > *, .section-subtitle, #discography > li";

let stageTitle = null;
let stageTitleShown = "";
let stageTitleTimer = 0;
let stageCursorTimer = 0;
export let stageCollapseTimer = 0;

const stagePageAnimations = new Set();

function animateStagePage(element, frames, options) {
	const animation = element.animate(frames, element.classList.contains("stage-cameo") ? { ...options, composite: "add" } : options);
	stagePageAnimations.add(animation);
	element.classList.add("is-bending");
	function done() {
		stagePageAnimations.delete(animation);
		if (![...stagePageAnimations].some((item) => item.effect && item.effect.target === element)) element.classList.remove("is-bending");
	}
	animation.addEventListener("finish", done);
	animation.addEventListener("cancel", done);
	return animation;
}

export function cancelStagePage(isGentle) {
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

function flingStageColors(parent) {
	const colors = rhythm.getPaletteColors();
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

function placeStageArt(ratio, scale, side, wasAbove = false) {
	const center = getHeartCenter();
	const fontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
	const line = lyricsCurrent && lyricsCurrent.element.isConnected ? lyricsCurrent.element.getBoundingClientRect() : null;
	const sign = side === "left" ? -1 : 1;
	if (isStageNarrow()) {
		const width = Math.min(fontSize * 6.5 * scale * Math.sqrt(ratio), window.innerWidth * 0.4);
		const height = width / ratio;
		const x = window.innerWidth * (sign < 0 ? 0.28 : 0.72);
		const below = (line && line.height ? line.bottom : center.y + fontSize * 3) + fontSize * 1.4;
		const floor = window.innerHeight * 0.93 - 8;
		const shift = getStageCameoShift(center.y);
		const above = Math.min(floor, [...document.querySelectorAll(`.stage .stage-cameo[data-side="${side}"]:not(.is-leaving)`)].reduce((top, cameo) => Math.min(top, cameo.getBoundingClientRect().top, center.y + getStageCameoTop(cameo) + shift), center.y - heartButton.offsetHeight / 2) - fontSize * 1.4);
		const room = { above: above - Math.max(fontSize * 4.5, getStageBand() + 8), below: floor - below };
		if (room.below >= height + (wasAbove && room.above >= height ? fontSize * 5 : 0)) return { x, y: below + height / 2, width, height, isAbove: false };
		const isAbove = room.above >= height || room.above > room.below;
		const fit = Math.min(height, Math.max(0, isAbove ? room.above : room.below));
		return { x, y: isAbove ? above - fit / 2 : below + fit / 2, width: fit * ratio, height: fit, isAbove };
	}
	const half = Math.max(line && line.width ? line.width / 2 : 0, fontSize * 13);
	const cameo = stageShow.isOn() ? window.innerWidth * 0.06 + Math.min(Math.max(fontSize * 5.5, window.innerWidth * 0.16), fontSize * 13) : 0;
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

function relayoutStageArt() {
	setStageArtFrame(0);
	document.querySelectorAll(".stage-mid > .stage-sticker:not(.is-across), .stage-mid > .stage-polaroid").forEach((piece) => {
		if (!piece.dataset.side) return;
		const spot = placeStageArt(Number(piece.dataset.ratio), Number(piece.dataset.scale), piece.dataset.side, piece.dataset.above === "true");
		piece.dataset.above = Boolean(spot.isAbove);
		piece.style.width = `${spot.width.toFixed(0)}px`;
		piece.style.left = `${(spot.x - spot.width / 2).toFixed(0)}px`;
		piece.style.top = `${(spot.y - spot.height / 2).toFixed(0)}px`;
	});
}

export function askStageArt() {
	if (!stageArtFrame) setStageArtFrame(requestAnimationFrame(relayoutStageArt));
}

function noteStageArt(piece, ratio, scale, side) {
	piece.dataset.ratio = ratio;
	piece.dataset.scale = scale;
	piece.dataset.side = side;
}

function getStageSide(cue) {
	if (cue.side === "left" || cue.side === "right") return cue.side;
	return getLyricsSeed(`${cue.image}|${cue.start}`) % 2 ? "left" : "right";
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
	sticker.dataset.above = Boolean(spot.isAbove);
	const tilt = (side === "left" ? -1 : 1) * getStageRandom(4, 9);
	sticker.dataset.tilt = tilt.toFixed(1);
	noteStageArt(sticker, ratio, 1, side);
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
	const polaroid = getStagePolaroid();
	if (!polaroid) return;
	const layer = getStageLayer("mid");
	const side = getStageSide(cue);
	const spot = placeStageArt(polaroid.ratio, 1.05, side);
	const tilt = (side === "left" ? -1 : 1) * getStageRandom(5, 10);
	const [left, top, right, bottom] = polaroid.window;
	const card = createElement("span", "stage-polaroid");
	const photo = createElement("span", "stage-polaroid-photo");
	const frame = createElement("span", "stage-polaroid-frame");
	card.dataset.tilt = tilt.toFixed(1);
	noteStageArt(card, polaroid.ratio, 1.05, side);
	card.dataset.above = Boolean(spot.isAbove);
	card.style.width = `${spot.width.toFixed(0)}px`;
	card.style.aspectRatio = polaroid.ratio;
	card.style.left = `${(spot.x - spot.width / 2).toFixed(0)}px`;
	card.style.top = `${(spot.y - spot.height / 2).toFixed(0)}px`;
	photo.style.left = `${(left * 100).toFixed(2)}%`;
	photo.style.top = `${(top * 100).toFixed(2)}%`;
	photo.style.width = `${((right - left) * 100).toFixed(2)}%`;
	photo.style.height = `${((bottom - top) * 100).toFixed(2)}%`;
	photo.style.backgroundImage = getStageImage(cue.image);
	if (typeof cue.focus === "string") photo.style.backgroundPosition = cue.focus;
	frame.style.backgroundImage = getStageImage(polaroid.image);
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
	const art = getStageCar();
	if (!art) return;
	const divider = heartButton.parentElement;
	const car = createElement("span", "stage-drive");
	car.style.backgroundImage = getStageImage(art.image);
	car.style.aspectRatio = art.ratio;
	divider.appendChild(car);
	const travel = divider.offsetWidth + car.offsetWidth;
	const period = rhythm.getSong() ? getPeriod(getSongTime(performance.now())) * 1000 : 500;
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

export function restoreStageCursor() {
	clearTimeout(stageCursorTimer);
	document.documentElement.style.removeProperty("cursor");
	heartButton.style.removeProperty("cursor");
}

function setStageCursor(hold) {
	const image = new Image();
	const run = stageShow.getRun();
	image.onload = () => {
		if (run !== stageShow.getRun()) return;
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

function showStageWord(text, parent, life) {
	if (stageWord) leaveStagePiece(stageWord);
	addStageOutline();
	const word = createElement("span", "stage-word", text.toUpperCase());
	word.dataset.side = getLyricsSeed(text) % 2 ? "left" : "right";
	word.style.setProperty("--word-size", `${Math.min(15, 128 / Math.max(1, [...text].length)).toFixed(2)}vw`);
	parent.appendChild(word);
	setStageWord(showStagePiece(word));
	if (life) setTimeout(() => leaveStagePiece(word), life);
}

export function followStageLine(line) {
	if (!stageShow.isOn() || !stageShow.getScene() || !line) return;
	ensureStageBackdrop();
	ensureStageLasting();
	getStageLayer("front");
	if (stageOrbit) {
		setStageOrbitKey("");
		followStageOrbit(rhythm.getSong() ? getSongTime(performance.now()) : line.start);
	}
	if (reducedMotion) return;
	if (performance.now() < stageBigUntil) return;
	const hero = getStageHero(line);
	const isWide = /[\u3040-\u30ff\u4e00-\u9fff]/.test(hero.text);
	if ([...hero.text].length < (isWide ? 2 : 3)) {
		if (stageWord) leaveStagePiece(stageWord);
		setStageWord(null);
		return;
	}
	const wait = rhythm.getSong() ? Math.max(0, hero.start - getSongTime(performance.now())) * 1000 : 0;
	laterStage(() => {
		if (stageShow.isOn() && stageShow.getScene() && performance.now() >= stageBigUntil) showStageWord(hero.text, stageShow.getScene());
	}, wait);
	const rest = rhythm.getSong() ? Math.max(0, line.end + 3 - getSongTime(performance.now())) * 1000 : 0;
	laterStage(() => {
		const current = lyricsData && lyricsData.lines[lyricsLine];
		if (!stageWord || !lyricsData || (current && current !== line)) return;
		const next = lyricsData.lines[lyricsData.lines.indexOf(line) + 1];
		if (next && next.start - getSongTime(performance.now()) < 1.5) return;
		leaveStagePiece(stageWord);
		setStageWord(null);
	}, rest);
}

export function collapseStagePage(isDown) {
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
	function type() {
		if (shown > 0 && document.title !== stageTitleShown) {
			stageTitle = null;
			stageTitleShown = "";
			return;
		}
		shown++;
		document.title = text.slice(0, shown);
		stageTitleShown = document.title;
		stageTitleTimer = shown < text.length ? setTimeout(type, stageTiming.typing) : setTimeout(restoreStageTitle, hold * 1000);
	}
	type();
}

export function restoreStageTitle() {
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
	function tick() {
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
	}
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
	if (stageShow.isOn() && stageShow.getScene()) return [stageBack, ...(stageShow.getCast() ? stageShow.getCast().querySelectorAll(".stage-cameo") : [])].filter(Boolean);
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
	if (kind === "sink" && stageShow.isOn() && stageBack) {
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
	if (stageShow.isOn() && stageShow.getScene()) {
		depths.classList.remove("is-art");
		depths.classList.add("is-bubbles");
		stageShow.getScene().prepend(depths);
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
	shakeScreen();
	if (!claimFlash(Math.max(stageTiming.impact, getShapesTime(["lines", "halo"])))) {
		burstShapes(["halo"]);
		return;
	}
	const center = getHeartCenter();
	const frame = createElement("div", "stage-impact");
	frame.style.setProperty("--x", `${center.x.toFixed(0)}px`);
	frame.style.setProperty("--y", `${center.y.toFixed(0)}px`);
	frame.style.setProperty("--impact-color", getStageAccent());
	document.body.appendChild(frame);
	setTimeout(() => frame.classList.add("is-second"), stageTiming.impactSecond);
	setTimeout(() => frame.remove(), stageTiming.impact);
	burstShapes(["lines", "halo"], true);
}

function closeStageEyes(hold) {
	const duration = Math.max(1.8, hold + 1.2) * 1000;
	if (!claimFlash(duration)) return;
	const center = getHeartCenter();
	const box = lyricsBox ? lyricsBox.getBoundingClientRect() : null;
	const top = Math.max(0, center.y - window.innerHeight * 0.07);
	const bottom = Math.min(window.innerHeight, Math.max(center.y + window.innerHeight * 0.07, box && box.height ? box.bottom + 12 : 0));
	const close = 600 / duration;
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

function vanishStagePage(hold) {
	if (stageShow.isOn()) return;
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

function playStageBackdropCue(cue, hold) {
	if (cue.image && cue.stay && stageShow.isOn() && stageBack) showStageBackdrop(stageBack, cue.image);
	if (!cue.image && cue.stay && stageShow.isOn() && stageBack) {
		const current = stageBackdrops.get(stageBack);
		if (current && current.isConnected && !current.classList.contains("is-leaving")) leaveStagePiece(current);
	}
	if (cue.image && !cue.stay && stageShow.isOn()) {
		const parent = stageBack || getStageLayer("back");
		const backdrop = showStageBackdrop(parent, cue.image);
		laterStage(() => {
			if (!backdrop.isConnected || backdrop.classList.contains("is-leaving")) return;
			const resting = getStageBackdropAt(getSongTime(performance.now()));
			if (stageShow.isOn() && parent === stageBack && resting) {
				showStageBackdrop(parent, resting);
			} else {
				leaveStagePiece(backdrop);
			}
		}, hold * 1000);
	}
}

function playStageCameoCue(cue, hold) {
	const isRange = Boolean(lyricsData && (lyricsData.cues || []).includes(cue));
	const present = cue.who && !isRange ? bringStageCameo(cue.who) : null;
	if (present && !reducedMotion) {
		present.animate([{ scale: 1, filter: "brightness(1)" }, { scale: 1.14, filter: "brightness(1.35)", offset: 0.3 }, { scale: 1, filter: "brightness(1)" }], { duration: 900, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", composite: "add" });
	}
	if (present && stageLives.has(present)) keepStageCameo(present, hold * 1000);
	if (cue.who && !present && !isRange) showStageCameo(stageShow.getScene() || getStageLayer("mid"), cue.who, cue.side === "left" ? "left" : "right", hold * 1000);
}

function playStageWatchersCue(hold) {
	const parent = stageShow.getScene() || getStageLayer("mid");
	const count = Math.max(3, Math.round(hold * 1.5));
	for (let index = 0; index < count; index++) laterStage(() => spawnStageWatcher(parent), (index / count) * hold * 1000);
}

function playStageFlybyCue() {
	const [image] = getStageArt("flyby");
	const time = getStageSpriteTime(image);
	if (!time) return;
	const parent = stageBack || getStageLayer("mid");
	let fly;
	if (canPlayStageVideo()) {
		fly = createElement("video", "stage-sprite is-flyby is-video");
		fly.muted = true;
		fly.playsInline = true;
		fly.src = getStageUrl(image).replace(/\.webp$/, ".webm");
		parent.appendChild(fly);
		fly.play().catch(() => {});
		setTimeout(() => fly.remove(), time + 200);
	} else {
		fly = addStagePiece(parent, "stage-sprite is-flyby", time + 200);
		playStageSprite(fly, image);
	}
	fly.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.85 }, { opacity: 0 }], { duration: time, fill: "forwards" });
}

function playStageEyeCue(hold) {
	const holder = showStageTemporary((parent) => {
		buildStageEye(parent);
		if (stageShow.isOn()) return;
		const scrim = createElement("span", "stage-scrim");
		placeStageAtHeart(scrim);
		parent.appendChild(scrim);
	}, hold + 1.9, true);
	const eye = holder.firstElementChild;
	laterStage(() => eye.isConnected && playStageSprite(eye, getStageArt("eye")[0], { direction: "reverse" }), hold * 1000);
}

function hasStageScene(className) {
	return Boolean(stageShow.getScene() && stageShow.getScene().querySelector(`.${className}`));
}

function showStageSceneCue(className, build, hold, isLasting) {
	if (!isLasting && stageShow.isOn() && !hasStageScene(className)) showStageTemporary(build, hold);
}

function playStageHeartbeatCue(cue, hold, front) {
	const heart = addStagePiece(front, "stage-heartbeat", (hold + 1) * 1000);
	placeStageAtHeart(heart);
	const image = cue.image || getStageArt("heartbeat")[0];
	if (image) heart.style.backgroundImage = getStageImage(image);
	heart.classList.add("is-art");
	heart.style.setProperty("--period", `${(rhythm.getSong() ? getPeriod(getSongTime(performance.now())) : 0.5).toFixed(3)}s`);
	heart.style.setProperty("--hold", `${hold.toFixed(2)}s`);
}

function playStageGrabCue() {
	const [image] = getStageArt("grab");
	const time = getStageSpriteTime(image);
	if (!time) return;
	const grab = addStagePiece(getStageLayer("mid"), "stage-sprite is-grab", time * 3 + 900);
	playStageSprite(grab, image, { iterations: 3 });
	grab.animate([{ opacity: 0 }, { opacity: 1, offset: 0.1 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: time * 3 + 800, fill: "forwards" });
}

function playStageCollapseCue(hold) {
	if (document.body.classList.contains("is-collapsed")) return;
	collapseStagePage(true);
	laterStage(() => {
		if (!stageShow.isOn() || !getStageData().collapse) collapseStagePage(false);
	}, hold * 1000);
}

function playStagePrismCue(cue, hold) {
	if (!lyricsBox) return;
	if (cue.hold) {
		lyricsBox.style.setProperty("--prism-time", `${Math.max(1.6, hold).toFixed(2)}s`);
	} else {
		lyricsBox.style.removeProperty("--prism-time");
	}
	restartClass(lyricsBox, "is-prism");
	burstShapes(["beam"]);
}

const stageCuesAlways = {
	title: (cue, hold) => showStageTitle(cue.text || (lyricsCurrent && lyricsCurrent.words.filter((item) => !item.isSecond).map((item) => item.word.text).join(" ")), hold),
	backdrop: playStageBackdropCue,
	cameo: playStageCameoCue,
	bigword: (cue, hold, front) => {
		if (!cue.text || !stageShow.isOn()) return;
		setStageBigUntil(performance.now() + hold * 1000);
		showStageWord(cue.text, front, hold * 1000);
	},
};

const stageCuesBeforeScenes = {
	sticker: (cue, hold) => cue.image && showStageSticker(cue, hold),
	polaroid: (cue, hold) => cue.image && showStagePolaroid(cue, hold),
	drive: (cue, hold) => driveStageCar(hold),
	meet: (cue) => meetStageCircles(cue, false),
	connect: (cue, hold) => connectStageLine(hold, cue),
	cursor: (cue, hold) => setStageCursor(hold),
	tentacles: () => sweepStageTentacles(getStageLayer("mid")),
	frame: () => strikeStageFrame(),
	watchers: (cue, hold) => playStageWatchersCue(hold),
	flyby: () => playStageFlybyCue(),
	eye: (cue, hold) => playStageEyeCue(hold),
};

const stageCuesAfterScenes = {
	film: (cue, hold, front, isLasting) => showStageSceneCue("stage-film", buildStageFilm, hold, isLasting),
	skyline: (cue, hold, front, isLasting) => showStageSceneCue("stage-skyline", buildStageSkyline, Math.max(hold, 3.5), isLasting),
	grid: (cue, hold, front, isLasting) => showStageSceneCue("stage-grid", buildStageGrid, hold, isLasting),
	rays: (cue, hold, front, isLasting) => showStageSceneCue("stage-rays", buildStageRays, hold, isLasting),
	clouds: (cue, hold) => showStageSceneCue("stage-cloudbank", buildStageCloudbank, Math.max(hold, 3.5), false),
	heartbeat: playStageHeartbeatCue,
	paint: (cue, hold, front) => flingStageColors(front),
	embers: (cue, hold, front) => {
		for (let index = 0; index < 28; index++) laterStage(() => spawnStageEmber(front), index * hold * 30);
	},
	road: (cue, hold, front) => {
		for (let index = 0; index < Math.round(hold * 9); index++) laterStage(() => spawnStageStreak(front), index * 110);
	},
	wires: () => {
		for (let index = 0; index < 8; index++) laterStage(() => drawStageWire(getStageLayer("over"), 2400), index * 120);
	},
	puppet: (cue, hold) => pullStageStrings(hold, cue.who),
	grab: () => playStageGrabCue(),
	crack: (cue, hold) => crackStageScreen(hold),
	align: () => alignStageStars(),
	sink: (cue, hold) => {
		showStageDepths(hold, cue.image);
		bendStagePage(cue.effect, hold);
	},
	mirror: (cue, hold) => bendStagePage(cue.effect, hold),
	focus: (cue, hold) => bendStagePage(cue.effect, hold),
	blink: (cue, hold) => closeStageEyes(hold),
	speaker: () => restartClass(document.getElementById("preview-speaker"), "is-calling"),
	vanish: (cue, hold) => vanishStagePage(hold),
	collapse: (cue, hold) => playStageCollapseCue(hold),
	puzzle: (cue) => moveStageWords(cue.effect),
	blackhole: (cue) => moveStageWords(cue.effect),
	prism: playStagePrismCue,
};

export function playStageCue(cue) {
	const hold = getCueHold(cue);
	const front = stageShow.getScene() || getStageLayer("front");
	const always = Object.prototype.hasOwnProperty.call(stageCuesAlways, cue.effect) && stageCuesAlways[cue.effect];
	if (always) always(cue, hold, front);
	if (reducedMotion) return;
	const before = Object.prototype.hasOwnProperty.call(stageCuesBeforeScenes, cue.effect) && stageCuesBeforeScenes[cue.effect];
	if (before) before(cue, hold, front);
	const isLasting = Boolean(cue.stay && stageScenes[cue.effect] && stageScenes[cue.effect].build);
	if (isLasting && stageShow.isOn()) showStageLasting(cue.effect);
	const after = Object.prototype.hasOwnProperty.call(stageCuesAfterScenes, cue.effect) && stageCuesAfterScenes[cue.effect];
	if (after) after(cue, hold, front, isLasting);
}
