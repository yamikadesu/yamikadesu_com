import "./stageCues.js?v=71a62799";
import { getDataURL, getText, hasText, setTextAttribute } from "../core/language.js?v=f72adf9a";
import { rhythm, stageShow } from "../core/hooks.js?v=8071e840";
import { createElement, createIcon, getPointerDistance, getSongPlatforms } from "../core/main.js?v=ca7c558b";
import { previewAudio, previewSource } from "../player/player.js?v=8d530a4b";
import { peopleData } from "../data/people.js?v=bfdd0750";
import { findCharacter, getCharacterFile } from "../data/characters.js?v=a49b7938";
import { getLoadedSong, getSongTime } from "../player/tempo.js?v=24a47ade";
import { centerHeart, createPlatformList, getHeartCenter, heartButton, releaseCenter } from "../pages/music.js?v=c1a5f7e5";
import { loadLyrics, lyricsBox, lyricsData } from "./lyrics.js?v=9a149ddd";
import { getStageBand, getStageData, getStageFolder, getStageImage, getStageLayer, getStageList, getStageLogo, getStageUrl, isStageDataKnown, isStageFraction, laterStage, leaveStagePiece, placeStageAtHeart, setStageBigUntil, setStageWord, showStagePiece, stageBack, stageBigUntil, stageTiming, stageWord } from "./stageCore.js?v=82b749a5";
import { bringStageCameo, holdStageCameo, isStageGone, partStageMeet, releaseStageCameo, showStageCameo } from "./stageCast.js?v=02251f2b";
import { showStageBackdrop, stageBackdropFailed } from "./stageScenes.js?v=37ac398e";

const stageTap = { double: 400, reach: 40, slop: 12 };

const stageCreditsFloor = 0.62;

const stageCreditsComfort = 0.85;

const stageCirclesURL = "assets/images/stage/common/circles.json";

const stageCircleDefault = { x: 0.5, y: 0.5, size: 1 };

let stageCircles = null;

let stageBowUntil = 0;
export let stageBowSong = null;
export let stageBowManual = false;
let stageBowCast = [];
let stageBowTimer = 0;
let stageBowLeft = 0;

const stageBowHolds = new Set();

let stageBowTap = null;

let stageBowPress = null;

export function resetStageBow() {
	clearTimeout(stageBowTimer);
	stageBowUntil = 0;
	stageBowSong = null;
	stageBowManual = false;
	stageBowTap = null;
	stageBowPress = null;
	stageBowCast = [];
	stageBowHolds.clear();
	rhythm.followScrollLock();
	if (stageShow.getScene()) stageShow.getScene().classList.remove("is-bowing");
	if (rhythm.getBox()) rhythm.getBox().classList.remove("is-credits");
}

export function showStageBowCover() {
	if (!stageBowSong || !stageBack) return;
	const data = lyricsData && lyricsData.name === stageBowSong.name ? getStageData() : {};
	const plain = typeof data.cover === "string" && !stageBackdropFailed.has(data.cover) ? data.cover : "";
	const cover = typeof stageBowSong.cover === "string" && !stageBackdropFailed.has(stageBowSong.cover) ? stageBowSong.cover : "";
	if (plain) showStageBackdrop(stageBack, plain).classList.add("is-cover");
	else if (cover) showStageBackdrop(stageBack, cover, new URL(cover, document.baseURI).href).classList.add("is-cover");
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
	close.dataset.sound = "";
	close.dataset.tooltip = "";
	setTextAttribute(close, "aria-label", "closeCredits");
	close.appendChild(createIcon("close"));
	close.addEventListener("click", dismissStageBow);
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

function layoutStageCredits(box) {
	let spot = getStageCreditsSpot(true);
	sizeStageCredits(box, spot);
	if (!fitStageCredits(box, spot.top)) {
		spot = getStageCreditsSpot(false);
		sizeStageCredits(box, spot);
		fitStageCredits(box, spot.top);
	}
	box.style.setProperty("--credits-gap", `${(spot.top - getHeartCenter().y).toFixed(0)}px`);
}

function placeStageCredits(boxes) {
	boxes.forEach((box) => {
		box.style.transition = "none";
		layoutStageCredits(box);
		box.getBoundingClientRect();
		box.style.removeProperty("transition");
		placeStageAtHeart(box);
	});
}

function isStageCreditsInView(box) {
	const rect = box.getBoundingClientRect();
	return rect.top >= 0 && rect.bottom <= window.innerHeight;
}

export function relayoutStageCredits() {
	const boxes = [...document.querySelectorAll(".stage-credits:not(.is-leaving)")];
	if (!boxes.length || !stageBowSong) return;
	placeStageCredits(boxes);
	if (boxes.every(isStageCreditsInView)) return;
	const shift = getStageBowShift(getStageCredits(stageBowSong));
	if (!shift) return;
	window.scrollBy({ top: shift, behavior: "instant" });
	placeStageCredits(boxes);
}

function showStageCredits(credits) {
	if (rhythm.getBox()) rhythm.getBox().classList.add("is-credits");
	const box = buildStageCredits(credits);
	box.style.transition = "none";
	getStageLayer("info").appendChild(box);
	layoutStageCredits(box);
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
	if (stageBowManual) holdStageBow("manual");
}

function showStagePlatforms() {
	if (!stageBowSong || !getSongPlatforms(stageBowSong).length) return;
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
	function follow() {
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
	}
	follow();
}

function loadStageCircles() {
	if (stageCircles) return;
	stageCircles = {};
	fetch(getDataURL(stageCirclesURL))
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
		const character = findCharacter(id);
		const cameo = bringStageCameo(id);
		if (!character || !cameo) return;
		const link = createElement("a", "stage-cameo-link");
		link.href = `yamiproject.html#${character.id}`;
		link.dataset.sound = "";
		link.dataset.tooltip = "";
		link.dataset.id = id;
		link.dataset.name = character.name;
		link.setAttribute("aria-label", character.name);
		setTextAttribute(link, "aria-label", "characterLink");
		function hover(isOn, reason) {
			cameo.classList.toggle("is-hovered", isOn);
			if (isOn) holdStageBow(reason);
			else freeStageBow(reason);
		}
		link.addEventListener("pointerenter", () => hover(true, "cameo"));
		link.addEventListener("pointerleave", () => hover(false, "cameo"));
		link.addEventListener("focus", () => hover(true, "focus"));
		link.addEventListener("blur", () => hover(false, "focus"));
		layer.appendChild(link);
		function follow() {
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
		}
		follow();
	});
}

export function unlinkStageCast() {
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

function stretchStageBow(time) {
	if (stageBowUntil === Infinity) return;
	stageBowUntil += time;
	clearTimeout(stageBowTimer);
	stageBowTimer = setTimeout(endStageBow, stageBowUntil - performance.now());
}

export function isStageBowing() {
	if (stageBowManual && stageBowSong) return !previewSource || previewSource === stageBowSong.audio;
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
	resetStageBow();
	unlinkStageCast();
	document.querySelectorAll(".stage-bow, .stage-credits").forEach(leaveStagePiece);
	cast.forEach((id, index) => {
		const cameo = bringStageCameo(id);
		if (cameo) setTimeout(() => releaseStageCameo(cameo, "bow"), index * 250);
	});
	if (rhythm.getBox() && rhythm.getBox().classList.contains("is-ending")) rhythm.holdRhythm(0);
	stageShow.followStage();
}

export function cutStageBow() {
	if (stageBowSong && !isStageBowing()) endStageBow();
}

export function closeStageBow() {
	if (stageBowSong) endStageBow();
}

export function dismissStageBow() {
	const isManual = stageBowManual;
	closeStageBow();
	if (isManual) rhythm.recallHeart();
}

function canOpenStageCredits() {
	const song = getLoadedSong();
	return Boolean(song) && Boolean(getStageCredits(song)) && !stageBowSong && Boolean(heartButton) && heartButton.isConnected;
}

export function openStageCreditsCentered() {
	if (!canOpenStageCredits()) return;
	if (rhythm.isWatching()) rhythm.setRhythmWatching(false);
	centerHeart().then(openStageCredits);
}

function openStageCredits() {
	if (!canOpenStageCredits()) return;
	const song = getLoadedSong();
	if (rhythm.isWatching()) rhythm.setRhythmWatching(false);
	rhythm.stopHeartCall();
	rhythm.prepareRhythmSong(song);
	loadLyrics(song);
	let tries = 0;
	function start() {
		if (getLoadedSong() !== song || stageBowSong || rhythm.getCount() || rhythm.isWatching() || !heartButton.isConnected) return;
		if (!isStageDataKnown() && tries++ < 40) {
			setTimeout(start, 100);
			return;
		}
		stageBowManual = true;
		if (!stageShow.isOn()) stageShow.enterStage();
		bowStage();
	}
	start();
}

export function closeStageBowFrom(event) {
	if (!stageBowSong || event.target.closest(".stage-credits, .stage-cameo-link, .stage-platforms, .divider, .lyrics, .preview-volume, .watch-stop")) return;
	if (event.type === "wheel") {
		dismissStageBow();
		return;
	}
	if (event.type === "touchmove") {
		if (event.touches.length !== 1) {
			stageBowPress = null;
			return;
		}
		const touch = event.touches[0];
		if (stageBowPress && getPointerDistance(stageBowPress, touch) > stageTap.slop) dismissStageBow();
		return;
	}
	if (!event.isPrimary) return;
	const now = performance.now();
	const isDouble = Boolean(stageBowTap) && now - stageBowTap.time < stageTap.double && getPointerDistance(stageBowTap, event) < stageTap.reach;
	stageBowPress = { x: event.clientX, y: event.clientY };
	stageBowTap = isDouble ? null : { time: now, x: event.clientX, y: event.clientY };
	if (!isDouble) return;
	dismissStageBow();
	setTimeout(() => window.getSelection().removeAllRanges(), 0);
}

function showStageBowing(credits) {
	if (!isStageBowing()) return;
	if (stageShow.getScene()) stageShow.getScene().classList.add("is-bowing");
	showStageBowCover();
	const data = getStageData();
	const front = getStageLayer("over");
	const time = rhythm.getSong() ? getSongTime(performance.now()) : 0;
	const cast = (data.bow ? getStageList(data.bow) : getStageList(data.cameo).filter((id) => !isStageGone(id, time))).slice(0, 2);
	stageBowCast = cast;
	setStageBigUntil(Math.max(stageBigUntil, stageBowUntil));
	if (stageWord) leaveStagePiece(stageWord);
	setStageWord(null);
	const name = (lyricsData && lyricsData.name) || stageBowSong.name;
	const ratio = getStageLogo(data);
	const reserve = getSongPlatforms(stageBowSong).length ? parseFloat(getComputedStyle(document.documentElement).fontSize) * 3.6 : 0;
	if (name) showStageBow(name, front, 0, ratio ? { image: `${getStageFolder(stageBowSong)}/logo`, ratio } : null, reserve);
	cast.forEach((id, index) => {
		const present = bringStageCameo(id);
		if (present) {
			if (present.closest(".stage-scene")) getStageLayer("cast").appendChild(present);
			holdStageCameo(present, "bow");
			return;
		}
		laterStage(() => {
			if (!isStageBowing()) return;
			holdStageCameo(bringStageCameo(id) || showStageCameo(getStageLayer("cast"), id, index ? "right" : "left", 0), "bow");
		}, 500 + index * 250);
	});
	if (!credits) return;
	laterStage(() => waitStageCredits(credits, performance.now()), stageTiming.credits);
}

export function bowStage() {
	const credits = getStageCredits(rhythm.getSong());
	const shift = getStageBowShift(credits);
	stageBowUntil = performance.now() + stageTiming.bow;
	stageBowSong = rhythm.getSong();
	rhythm.followScrollLock();
	stageBowTap = null;
	stageBowPress = null;
	clearTimeout(stageBowTimer);
	if (!stageBowManual) stageBowTimer = setTimeout(endStageBow, stageTiming.bow);
	if (!shift) {
		showStageBowing(credits);
		return;
	}
	let isShown = false;
	function show() {
		if (isShown) return;
		isShown = true;
		showStageBowing(credits);
	}
	window.addEventListener("scrollend", show, { once: true });
	setTimeout(show, stageTiming.scroll);
	releaseCenter();
	window.scrollBy({ top: shift, behavior: reducedMotion ? "instant" : "smooth" });
}
