import { askStageHeart, getStageAccent, getStageCharacterColor, getStageCircleImage, getStageData, getStageImage, getStageLayer, getStageList, getStagePair, isStageEarned, laterStage, leaveStageArt, leaveStagePiece, placeStageAtHeart, setStageMeet, setStageOrbit, setStageOrbitKey, setStageRangeData, setStageSingerShown, showStagePiece, stageCameoShift, stageCommon, stageLayers, stageOrbit, stageOrbitKey, stageRangeData, stageRangeShown, stageSingerShown, stageWord } from "./stageCore.js?v=82b749a5";
import { rhythm, stageShow } from "../core/hooks.js?v=8071e840";
import { createElement } from "../core/main.js?v=ca7c558b";
import { findCharacter } from "../data/characters.js?v=a49b7938";
import { getSongTime } from "../player/tempo.js?v=24a47ade";
import { getHeartCenter, heartButton } from "../pages/music.js?v=c1a5f7e5";
import { getCueHold, rhythmParticles } from "./effects.js?v=c6263163";
import { lyricsCurrent, lyricsData, lyricsLine } from "./lyrics.js?v=9a149ddd";

const stageMeetMoves = new WeakMap();

const stageHolds = new WeakMap();

export const stageLives = new WeakMap();

let stageRangeCues = [];

function createStageBadge(id, className) {
	const character = findCharacter(id);
	const badge = createElement("span", className);
	badge.dataset.id = id;
	badge.style.backgroundImage = getStageImage(getStageCircleImage(id));
	const color = getStageCharacterColor(id) || (character && character.color);
	if (color) badge.style.setProperty("--badge-color", color);
	return badge;
}

export function buildStageOrbit(scene) {
	setStageOrbit(createElement("div", "stage-orbit"));
	placeStageAtHeart(stageOrbit);
	getStageCastParent(scene).appendChild(stageOrbit);
}

function showStageSingers(singers) {
	if (!stageOrbit || !stageOrbit.isConnected) return;
	const ids = (singers || []).filter((id) => findCharacter(id));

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
	if (parent === stageShow.getScene() && stageShow.getCast()) return stageShow.getCast();
	if (parent === stageLayers.mid) return getStageLayer("cast");
	return parent;
}

export function showStageCameo(parent, id, side, life, isFixed) {
	const cameo = createStageBadge(id, "stage-cameo");
	document.querySelectorAll(`.stage .stage-cameo[data-id="${id}"]:not(.is-leaving)`).forEach(leaveStagePiece);
	const others = [...document.querySelectorAll(".stage .stage-cameo:not(.is-leaving)")];
	const other = side === "left" ? "right" : "left";
	const place = !isFixed && others.some((item) => item.dataset.side === side) && !others.some((item) => item.dataset.side === other) ? other : side;
	cameo.dataset.side = place;
	cameo.style.top = `${getHeartCenter().y.toFixed(0)}px`;
	cameo.style.setProperty("--cameo-shift", `${stageCameoShift}px`);
	getStageCastParent(parent).appendChild(cameo);
	settleStageCameos();
	showStagePiece(cameo);
	askStageHeart();
	if (life) keepStageCameo(cameo, life);
	return cameo;
}

function findStageCameo(id) {
	return [...document.querySelectorAll(`.stage .stage-cameo[data-id="${id}"]:not(.is-leaving)`)].pop() || null;
}

export function bringStageCameo(id) {
	const cameo = findStageCameo(id);
	if (!cameo) return null;
	const scene = cameo.closest(".stage-scene");
	if (scene && scene !== stageShow.getCast() && !scene.classList.contains("is-on")) {
		const from = parseFloat(getComputedStyle(scene).opacity);
		getStageLayer("cast").appendChild(cameo);
		keepStageCameo(cameo, 1500);
		if (!reducedMotion) cameo.animate([{ opacity: from }, { opacity: 1 }], { duration: 500, easing: "ease-out" });
	}
	return cameo;
}

export function keepStageCameo(cameo, life) {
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

export function holdStageCameo(cameo, holder) {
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

export function releaseStageCameo(cameo, holder) {
	const holders = stageHolds.get(cameo);
	if (holders) holders.delete(holder);
	if (isStageHeld(cameo) || !cameo.isConnected || cameo.classList.contains("is-leaving")) return;
	leaveStagePiece(cameo);
	settleStageCameos();
}

export function isStageGone(id, time) {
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
	const eyes = stageCommon.eyes[cue.who];
	if (cue.look === "blind" && eyes) {
		cameo.dataset.look = "blind";
		cameo.style.setProperty("--eyes-x", eyes.x);
		cameo.style.setProperty("--eyes-y", eyes.y);
		cameo.style.setProperty("--eyes-w", eyes.width);
		cameo.style.setProperty("--eyes-h", eyes.height);
		cameo.style.setProperty("--eyes-turn", `${eyes.turn}deg`);
	} else {
		delete cameo.dataset.look;
	}
}

function forgetStageRanges() {
	stageRangeShown.forEach((cameo, cue) => releaseStageCameo(cameo, cue));
	stageRangeShown.clear();
	setStageOrbitKey("");
}

export function followStageRanges(time) {
	if (stageRangeData !== lyricsData) {
		forgetStageRanges();
		setStageRangeData(lyricsData);
		stageRangeCues = ((lyricsData && lyricsData.cues) || []).filter((cue) => cue.effect === "cameo" && typeof cue.who === "string");
	}
	if (!lyricsData) return;
	const isEarned = isStageEarned();
	stageRangeCues.forEach((cue) => {
		const isDue = cue.start <= time && time < cue.end && !isStageGone(cue.who, time) && (!cue.scene || isEarned);
		const cameo = stageRangeShown.get(cue);
		if (isDue && isStageShown(cameo)) {
			const scene = cameo.closest(".stage-scene");
			if (scene && scene !== stageShow.getCast() && !scene.classList.contains("is-on")) bringStageCameo(cue.who);
			return;
		}
		if (isDue) {
			const present = bringStageCameo(cue.who);
			const next = present || showStageCameo(stageShow.getScene() || getStageLayer("mid"), cue.who, cue.side === "left" ? "left" : "right", 0, Boolean(cue.row));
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

export function followStageOrbit(time) {
	if (!stageOrbit || !stageOrbit.isConnected || !lyricsData || lyricsLine < 0) return;
	const ids = getStageSingers(lyricsData.lines[lyricsLine], time);
	const key = ids.join(" ");
	if (key === stageOrbitKey) return;
	setStageOrbitKey(key);
	showStageSingers(ids);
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

function getStageSingerSide(id) {
	const order = [];
	((lyricsData && lyricsData.lines) || []).forEach((line) => {
		const singers = getStageList(line.singers);
		if (singers.length === 1 && !order.includes(singers[0])) order.push(singers[0]);
	});
	return order.indexOf(id) % 2 ? "right" : "left";
}

export function followStageSingers(line) {
	if (!getStageData().singerCameos || !line) return;
	const time = rhythm.getSong() ? getSongTime(performance.now()) : line.start;
	const singers = getStageList(line.singers).filter((id) => !isStageGone(id, time));
	if (singers.length !== 1 || singers[0] === stageSingerShown) return;
	setStageSingerShown(singers[0]);
	const present = bringStageCameo(singers[0]);
	if (present) {
		if (stageLives.has(present)) keepStageCameo(present, 3500);
		return;
	}
	showStageCameo(stageShow.getScene() || getStageLayer("mid"), singers[0], getStageSingerSide(singers[0]), 3500);
}

export function connectStageLine(hold, cue) {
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
		const present = bringStageCameo(id);
		if (!present) showStageCameo(stageShow.getScene() || getStageLayer("mid"), id, index ? "right" : "left", duration);
		else if (stageLives.has(present)) keepStageCameo(present, duration);
	});
}

export function meetStageCircles(cue, isResume) {
	const layer = stageShow.getScene() || getStageLayer("mid");
	const center = getHeartCenter();
	const fontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
	const left = rhythm.getSong() ? cue.end - getSongTime(performance.now()) : getCueHold(cue);
	const duration = Math.max(isResume ? 0.8 : 2.6, Math.min(getCueHold(cue), left)) * 1000;
	const arrive = Math.min(1000, duration * 0.3);
	const part = Math.min(900, duration * 0.25);
	const half = getStageMeetReach(cue, fontSize);
	const colors = [];
	document.querySelectorAll(".stage-mid > .stage-sticker:not(.is-across), .stage-mid > .stage-polaroid").forEach((piece) => leaveStageArt(piece, Number(piece.dataset.tilt) || 0));
	getStagePair(cue).forEach((id, index) => {
		const side = index ? "right" : "left";
		const present = bringStageCameo(id);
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
	setStageMeet({ cue, song: rhythm.getSong() });
	if (isResume) return;
	laterStage(() => {
		rhythm.pulseHeart();
		rhythm.burstRhythm(rhythmParticles.burst, colors);
	}, arrive);
}

const stageQuiet = new Set(["the", "and", "you", "your", "with", "that", "this", "through", "we'll", "i'll", "you'll", "it's", "i'm", "down", "again", "into", "from", "when", "what", "will", "just", "like", "there", "where", "here", "they", "them", "their", "never", "always", "every", "about", "would", "could", "should", "been", "have", "dont", "don't", "can't", "que", "por", "para", "como", "pero", "una", "los", "las", "del", "con"]);

export function getStageHero(line) {
	function clean(text) {
		return text.replace(/[^\p{L}\p{N}'-]/gu, "").replace(/^[-']+|[-']+$/g, "");
	}

	const words = line.words.filter((word) => word.voice !== 2 && !stageQuiet.has(clean(word.text).toLowerCase()));
	const special = words.find((word) => word.motif || word.effect || word.act);
	const longest = [...words].sort((first, second) => clean(second.text).length - clean(first.text).length)[0];
	const hero = special || longest;
	return hero ? { text: clean(hero.text), start: hero.start } : { text: "", start: 0 };
}

export function partStageMeet() {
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
	setStageMeet(null);
	return left;
}

export function cheerStage() {
	if (!stageShow.isOn() || !stageShow.getScene() || reducedMotion) return;
	if (stageWord && stageWord.isConnected && !stageWord.classList.contains("is-leaving")) stageWord.animate([{ opacity: 0.38 }, { opacity: 0.5 }, { opacity: 0.38 }], { duration: 320, easing: "ease-out" });
	if (rhythm.getCount() % 10 !== 0 || !stageShow.getCast()) return;
	stageShow.getCast().querySelectorAll(".stage-cameo.is-on, .stage-badge.is-on").forEach((piece, index) => {
		piece.animate([{ translate: "0 0" }, { translate: "0 -1.1rem" }, { translate: "0 0" }], { duration: 420, delay: index * 60, easing: "cubic-bezier(0.34, 1.56, 0.64, 1)", composite: "add" });
	});
}
