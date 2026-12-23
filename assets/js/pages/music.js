import "./play.js?v=4471e01d";
import { formatDate, getText, setTextAttribute } from "../core/language.js?v=f72adf9a";
import { rhythm, router, stageShow } from "../core/hooks.js?v=8071e840";
import { afterLoad, createElement, createIcon, focusHeading, forgetReveal, getSongPlatforms, isFocusVisible, observeReveal, revealInstantly, warmImages } from "../core/main.js?v=ca7c558b";
import { attachPreviewButton, isMusicPlaying, isWarming, previewAudio, previewSource, stopPreview, togglePreview } from "../player/player.js?v=8d530a4b";
import { releaseData, releasedData, upcomingData } from "../data/releases.js?v=bf387c88";
import { createSocialLink, socialData } from "../data/people.js?v=bfdd0750";
import { isPerfectSong } from "../player/records.js?v=6c41ea4f";

const heartKey = "yamikadesu-heart";
export const heartData = [
	{ name: "pink", color: "" },
	{ name: "magenta", color: "#ff4fe2" },
	{ name: "purple", color: "#d657fe" },
	{ name: "blue", color: "#696eff" },
	{ name: "sky", color: "#84b5ff" },
	{ name: "cyan", color: "#55fffe" },
	{ name: "green", color: "#52ff7e" },
	{ name: "yellow", color: "#feff51" },
	{ name: "orange", color: "#ffa851" },
	{ name: "red", color: "#ff6a50" },
	{ name: "rose", color: "#fec8fe" },
];

const crownIcon = `<svg viewBox="0 -0.5 40 22.5" aria-hidden="true"><path d="M0 22V3.2Q0 1.6 1.5 1.8L11.3 8.1L18.7 0.6Q19.9-0.4 21.1 0.6L28.7 8.1L38.5 1.8Q40 1.6 40 3.2V22Z"/></svg>`;

const heartJumpIcon = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.5 5 12.5l1.6 1.6 4.3-4.3V19h2.2V9.8l4.3 4.3 1.6-1.6z"/></svg>`;

export let heartButton = null;
let heartImage = null;
let heartJump = null;
let heartJumpFrame = 0;
let focusedSong = null;
let shownSong = null;
let focusedSource = "";
let songChoice = null;
let isFocusQueued = false;
let focusCoverSize = null;
let focusTransition = null;
let centerRun = 0;
let centerActive = 0;
let heldArea = null;
let resizeTimer = 0;
let pageAnchor = null;
let anchorFrame = 0;
const anchorBlocks = ".site-header, main .section-title, #focused-song, main .divider, main .section-subtitle, #discography > li, .site-footer";

const centerTolerance = { least: 12, share: 0.04, settle: 4, warmup: 300, longest: 1500, resize: 180 };
export const scrollKeys = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"];

function createCover(item, canPreview, hasStop = true) {
	const cover = createElement(canPreview ? "button" : "div", "cover");
	const image = createElement("img");

	cover.dataset.sky = "";
	if (canPreview) cover.dataset.sound = "";

	image.src = item.cover;
	image.alt = item.name;
	image.decoding = "async";
	cover.appendChild(image);

	if (canPreview) {
		const badge = createElement("span", "cover-badge");
		badge.appendChild(createIcon("media-play"));
		cover.appendChild(badge);
		cover.type = "button";
		cover.dataset.name = item.name;
		setTextAttribute(cover, "aria-label", "listenTo");
		cover.setAttribute("aria-pressed", false);
		cover.addEventListener("click", (event) => {
			songChoice = { item, cover, isKeyboard: event.detail === 0 };
			togglePreview(item);
		});
		attachPreviewButton(item, cover);
		return createCoverFrame(cover, hasStop);
	}

	return cover;
}

function createCoverFrame(cover, hasStop) {
	const frame = createElement("div", "cover-frame");
	frame.appendChild(cover);
	if (!hasStop) return frame;
	const stop = createElement("button", "cover-stop");

	stop.type = "button";
	stop.dataset.sound = "";
	stop.dataset.tooltip = "";
	setTextAttribute(stop, "aria-label", "stopSong");
	stop.appendChild(createIcon("media-stop"));
	stop.addEventListener("click", stopSong);
	frame.appendChild(stop);
	return frame;
}

function createCrown() {
	const crown = createElement("span", "cover-crown");
	crown.innerHTML = crownIcon;
	return crown;
}

export function showCrowns() {
	document.querySelectorAll(".cover-frame").forEach((frame) => {
		const cover = frame.querySelector(".cover[data-audio]");
		const item = cover && releaseData.find((entry) => entry.audio === cover.dataset.audio);
		const crown = frame.querySelector(".cover-crown");
		const isPerfect = isPerfectSong(item);

		if (isPerfect && !crown) frame.appendChild(createCrown());
		if (!isPerfect && crown) crown.remove();
	});
}

export function createPlatformList(item, showNames) {
	const list = createElement("ul", showNames ? "platform-links" : "platform-icons");

	getSongPlatforms(item).forEach((key) => {
		const listItem = createElement("li");
		const link = createSocialLink(key, item[key], item.name);

		link.dataset.sound = "";
		link.dataset.sky = "";
		if (showNames) link.appendChild(createElement("span", "", socialData[key].name));
		else link.dataset.tooltip = "";
		listItem.appendChild(link);
		list.appendChild(listItem);
	});

	return list;
}

function getDefaultSong() {
	return upcomingData.length ? upcomingData[0] : releasedData[releasedData.length - 1] || null;
}

function getSongFromHash() {
	let folder = "";
	try {
		folder = decodeURIComponent(location.hash.slice(1));
	} catch (error) {
		return null;
	}
	const key = folder.toLowerCase();
	return (key && releasedData.find((item) => item.folder.toLowerCase() === key)) || null;
}

function getPlayingRelease() {
	return releasedData.find((item) => item.audio === previewSource) || null;
}

function stopSong() {
	if (rhythm.isWatching()) rhythm.setRhythmWatching(false);
	stopPreview();
}

export function getMusicHash() {
	const song = getPlayingRelease() || focusedSong;
	return song ? `#${song.folder}` : "";
}

export function renderHomeRelease() {
	const container = document.getElementById("home-release");
	const item = releasedData[releasedData.length - 1];
	if (!container || !item) return;
	const cover = createCover(item, true, false);
	const info = createElement("div", "home-release-info");
	const label = createElement("p", "eyebrow", getText("latestRelease"));
	const title = createElement("a", "home-release-title", item.name);

	cover.querySelector("img").fetchPriority = "low";
	label.dataset.text = "latestRelease";
	title.href = `music.html#${item.folder}`;
	info.append(label, title, createPlatformList(item, false));
	container.replaceChildren(cover, info);
}

function getFocusLabel(item) {
	if (!focusedSong) return upcomingData.includes(item) ? "comingSoon" : "latestRelease";
	const hasSounded = isMusicPlaying() || isWarming || previewAudio.played.length > 0;
	return item.audio === previewSource && hasSounded ? "nowPlaying" : "selectedSong";
}

function createSongParts(item, isFocus) {
	const isUpcoming = upcomingData.includes(item);
	const title = createElement(isFocus ? "h2" : "p", isFocus ? "focused-title" : "release-name", item.name);
	const date = createElement("p", isFocus ? "focused-date" : "release-date", isUpcoming ? getText("outOn", { date: formatDate(item.date) }) : formatDate(item.date));

	date.dataset.date = item.date;
	if (isUpcoming) date.dataset.text = "outOn";
	return { cover: createCover(item, !isUpcoming), title, date, platforms: isUpcoming ? null : createPlatformList(item, isFocus) };
}

function getFocusedPart(container) {
	const active = document.activeElement;
	if (!active || !container.contains(active)) return "";
	const link = active.closest(".platform-links a");
	return link ? `.platform-links a.${link.classList[0]}` : "button.cover";
}

function restoreFocus(container, part, title) {
	const target = container.querySelector(part) || container.querySelector("button.cover");
	if (target) {
		target.focus({ preventScroll: true });
	} else {
		focusHeading(title);
	}
}

function sizeFocusCover(image) {
	if (!shownSong || !shownSong.coverLarge || !image.offsetWidth) return;
	image.sizes = `${image.offsetWidth}px`;
	if (!image.srcset) image.srcset = `${shownSong.cover} 800w, ${shownSong.coverLarge} 1600w`;
}

function renderFocusedSong(isFirst = false) {
	const container = document.getElementById("focused-song");
	const item = focusedSong || getDefaultSong();
	const part = getFocusedPart(container);
	shownSong = item;
	focusCoverSize.disconnect();
	forgetReveal(container);
	if (!item) {
		container.replaceChildren();
		return;
	}
	const parts = createSongParts(item, true);
	const info = createElement("div");
	const label = createElement("p", "eyebrow");
	const image = parts.cover.querySelector("img");

	image.fetchPriority = "high";
	info.append(label, parts.title, parts.date);
	if (parts.platforms) info.appendChild(parts.platforms);
	container.replaceChildren(parts.cover, info);
	if (item.coverLarge) {
		sizeFocusCover(image);
		focusCoverSize.observe(image);
	}
	if (part) restoreFocus(container, part, parts.title);
	labelFocusedSong();
	if (!isFirst) return;
	parts.cover.dataset.reveal = "fade-in";
	label.dataset.reveal = "fade-left";
	parts.title.dataset.reveal = "fade-left";
	parts.title.dataset.delay = "250";
	parts.date.dataset.reveal = "fade-left";
	parts.date.dataset.delay = "500";
	if (parts.platforms) {
		parts.platforms.dataset.stagger = "fade-up";
		parts.platforms.dataset.delay = "750";
	}
	observeReveal(container);
}

function keepPageBelow(change) {
	const container = document.getElementById("focused-song");
	const before = container.getBoundingClientRect();
	change();
	if (before.top >= 0) return;
	const shift = container.getBoundingClientRect().bottom - before.bottom;
	if (shift) window.scrollBy({ top: shift, behavior: "instant" });
}

function labelFocusedSong() {
	const label = document.querySelector("#focused-song .eyebrow");
	if (!label || !shownSong) return;
	label.dataset.text = getFocusLabel(shownSong);
	label.textContent = getText(label.dataset.text);
}

function renderDiscography() {
	const container = document.getElementById("discography");

	forgetReveal(container);
	container.innerHTML = "";
	releasedData.slice().reverse().forEach((item) => {
		const card = createElement("li", "release-card");
		const parts = createSongParts(item, false);

		card.dataset.folder = item.folder;
		card.append(parts.cover, parts.title, parts.date, parts.platforms);
		container.appendChild(card);
	});

	markFocusedSong();
	observeReveal(container);
}

function markFocusedSong() {
	document.querySelectorAll(".release-card").forEach((card) => card.classList.toggle("is-focused", Boolean(focusedSong) && card.dataset.folder === focusedSong.folder));
}

function getFocusBottom() {
	const hint = heartButton.parentElement.querySelector(".heart-hint");
	const heart = heartButton.getBoundingClientRect();
	const card = hint ? hint.getBoundingClientRect() : null;
	return Math.max(heart.bottom, card && card.height ? card.bottom : 0);
}

function scrollToFocus(behavior) {
	releaseCenter();
	const margin = getRootFont() * 1.5;
	const block = document.getElementById("focused-song");
	const bottom = getFocusBottom() + margin;
	const tops = [block.closest(".section").querySelector(".section-title"), block].map((element) => element.getBoundingClientRect().top - margin);
	const top = tops.find((edge) => bottom - edge <= window.innerHeight);
	window.scrollBy({ top: top === undefined ? bottom - window.innerHeight : top, behavior });
}

function showFocusedSong(choice) {
	const isGrid = Boolean(choice) && Boolean(choice.cover.closest(".release-grid"));
	function update() {
		keepPageBelow(() => {
			if (shownSong !== (focusedSong || getDefaultSong())) renderFocusedSong();
			labelFocusedSong();
		});
		markFocusedSong();
		showCrowns();
		if (isGrid) scrollToFocus(reducedMotion || document.startViewTransition ? "instant" : "smooth");
		if (isGrid && choice.isKeyboard) document.querySelector("#focused-song .cover").focus({ preventScroll: true });
	}
	const flying = isGrid && !reducedMotion && document.startViewTransition ? choice.cover : null;
	if (!flying || focusTransition) {
		if (focusTransition) focusTransition.skipTransition();
		update();
		if (isGrid && reducedMotion) document.getElementById("focused-song").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 400, easing: "ease-out" });
		return;
	}
	flying.style.viewTransitionName = "focused-cover";
	document.documentElement.classList.add("is-focusing");
	const transition = document.startViewTransition(() => {
		flying.style.viewTransitionName = "";
		update();
		const cover = document.querySelector("#focused-song .cover");
		cover.style.viewTransitionName = "focused-cover";
		return Promise.race([cover.querySelector("img").decode().catch(() => null), new Promise((resolve) => setTimeout(resolve, 600))]);
	});
	focusTransition = transition;
	transition.ready.catch(() => null);
	transition.finished.catch(() => null).then(() => {
		focusTransition = null;
		document.querySelectorAll(".cover").forEach((cover) => cover.style.removeProperty("view-transition-name"));
		document.documentElement.classList.remove("is-focusing");
	});
}

function setSongHash(song) {
	const hash = song ? `#${song.folder}` : "";
	if (router.isPageAtLocation() && location.hash !== hash) history.replaceState(history.state, "", `${location.pathname}${location.search}${hash}`);
}

function followFocusedSong() {
	isFocusQueued = false;
	const choice = songChoice;
	const playing = getPlayingRelease();
	const isChosen = Boolean(choice) && choice.item === playing && playing !== focusedSong;
	songChoice = null;
	if (previewSource === focusedSource && !isChosen) {
		keepPageBelow(labelFocusedSong);
		return;
	}
	focusedSource = previewSource;
	if (!playing) {
		keepPageBelow(labelFocusedSong);
		return;
	}
	focusedSong = playing;
	setSongHash(playing);
	showFocusedSong(choice && choice.item === playing ? choice : null);
}

function queueFocusedSong() {
	if (isFocusQueued) return;
	isFocusQueued = true;
	queueMicrotask(followFocusedSong);
}

function getStartSong() {
	return getSongFromHash() || getPlayingRelease();
}

function followSongHash() {
	if (!router.isPageAtLocation()) return;
	const song = getStartSong();
	setSongHash(song);
	if (song === focusedSong) return;
	focusedSong = song;
	showFocusedSong(null);
}

function initFocusedSong(signal) {
	focusedSource = previewSource;
	songChoice = null;
	focusedSong = getStartSong();
	setSongHash(focusedSong);
	focusCoverSize = new ResizeObserver((entries) => entries.forEach((entry) => sizeFocusCover(entry.target)));
	signal.addEventListener("abort", () => focusCoverSize.disconnect());
	document.addEventListener("preview", queueFocusedSong, { signal });
	window.addEventListener("popstate", followSongHash, { signal });
	window.addEventListener("hashchange", followSongHash, { signal });
}

function loadHeart() {
	const name = loadSetting(heartKey);
	return Math.max(0, heartData.findIndex((heart) => heart.name === name));
}

function saveHeart(index) {
	saveSetting(heartKey, index === 0 ? null : heartData[index].name);
}

function showHeart(index) {
	const heart = heartData[index];
	const divider = heartButton.parentElement;

	heartImage.src = `assets/images/hearts/${heart.name}.webp`;
	if (heart.color) {
		divider.style.setProperty("--divider-color", heart.color);
		divider.style.setProperty("--heart-color", heart.color);
	} else {
		divider.style.removeProperty("--divider-color");
		divider.style.removeProperty("--heart-color");
	}
}

function getHeartIndex() {
	return Math.max(0, heartData.findIndex((heart) => heartImage.src.endsWith(`/${heart.name}.webp`)));
}

export function getHeartColor(step) {
	const heart = heartData[(getHeartIndex() + step) % heartData.length];
	return heart.color || getComputedStyle(document.documentElement).getPropertyValue("--color-pink").trim();
}

export function getHeartCenter() {
	const heart = heartButton.getBoundingClientRect();
	return { x: heart.left + heart.width / 2, y: heart.top + heart.height / 2 };
}

export function getScreenReach(center) {
	return Math.hypot(Math.max(center.x, window.innerWidth - center.x), Math.max(center.y, window.innerHeight - center.y));
}

function changeHeart() {
	if (!isMusicPlaying() && !isWarming) {
		const index = (getHeartIndex() + 1) % heartData.length;
		showHeart(index);
		saveHeart(index);
	}
	heartButton.classList.remove("is-popping");
	void heartButton.offsetWidth;
	heartButton.classList.add("is-popping");
}

function getVisibleBox() {
	const view = window.visualViewport;
	return view ? { top: view.offsetTop, height: view.height } : { top: 0, height: window.innerHeight };
}

function getHeartArea() {
	return heartButton.getBoundingClientRect();
}

function getCenterOffset(area) {
	const view = getVisibleBox();
	return (area.top + area.bottom) / 2 - view.top - view.height / 2;
}

function isCentered(offset) {
	return Math.abs(offset) <= Math.max(centerTolerance.least, getVisibleBox().height * centerTolerance.share);
}

function centerArea(getArea, behavior = reducedMotion ? "instant" : "smooth") {
	const run = ++centerRun;
	const offset = getCenterOffset(getArea());
	heldArea = getArea;
	if (isCentered(offset)) return Promise.resolve(true);
	centerActive = run;
	window.scrollBy({ top: offset, behavior });
	return new Promise((resolve) => {
		const start = performance.now();
		let last = window.scrollY;
		let still = 0;
		function finish(isDone) {
			if (centerActive === run) centerActive = 0;
			resolve(isDone);
		}
		function watch() {
			if (run !== centerRun) {
				finish(false);
				return;
			}
			const elapsed = performance.now() - start;
			still = window.scrollY === last ? still + 1 : 0;
			last = window.scrollY;
			if ((still < centerTolerance.settle || elapsed < centerTolerance.warmup) && elapsed < centerTolerance.longest) {
				requestAnimationFrame(watch);
				return;
			}
			const rest = getCenterOffset(getArea());
			if (!isCentered(rest)) window.scrollBy({ top: rest, behavior: "instant" });
			finish(true);
		}
		requestAnimationFrame(watch);
	});
}

export function releaseCenter() {
	heldArea = null;
	centerRun++;
}

function releaseOnManualScroll(event) {
	if (event.type === "keydown" && !scrollKeys.includes(event.key)) return;
	if (event.type === "pointerdown" && event.target !== document.documentElement) return;
	if (event.type === "keydown" && event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]")) return;
	if (rhythm.isScrollLocked()) return;
	releaseCenter();
}

function getRootFont() {
	return parseFloat(getComputedStyle(document.documentElement).fontSize);
}

function getBlockBox(element) {
	let top = 0;
	for (let node = element; node; node = node.offsetParent) top += node.offsetTop;
	return { top: top - window.scrollY, height: element.offsetHeight };
}

function getLayoutWidth() {
	return document.documentElement.clientWidth;
}

function notePageAnchor() {
	anchorFrame = 0;
	if (resizeTimer) return;
	if (heldArea && !centerActive && !rhythm.isScrollLocked() && heartButton && heartButton.isConnected && !isCentered(getCenterOffset(heldArea()))) releaseCenter();
	const top = getVisibleBox().top;
	const element = [...document.querySelectorAll(anchorBlocks)].find((block) => {
		const box = getBlockBox(block);
		return box.height > 0 && box.top + box.height > top + 1;
	});
	if (!element) {
		pageAnchor = null;
		return;
	}
	const box = getBlockBox(element);
	pageAnchor = { element, isScrolled: window.scrollY > 1, width: getLayoutWidth(), font: getRootFont(), part: box.top < top ? (top - box.top) / box.height : 0, gap: Math.max(0, box.top - top) };
}

function askPageAnchor() {
	if (!anchorFrame) anchorFrame = requestAnimationFrame(notePageAnchor);
}

function keepPageAnchor() {
	const anchor = pageAnchor;
	if (!anchor || !anchor.isScrolled || !anchor.element.isConnected || stageShow.getBowSong()) return;
	if (anchor.width === getLayoutWidth() && anchor.font === getRootFont()) return;
	const box = getBlockBox(anchor.element);
	if (!box.height) return;
	const shift = box.top - (getVisibleBox().top + anchor.gap - anchor.part * box.height);
	if (Math.abs(shift) > 1) window.scrollBy({ top: shift, behavior: "instant" });
}

function keepHeldCenter() {
	clearTimeout(resizeTimer);
	resizeTimer = setTimeout(() => {
		resizeTimer = 0;
		if (window.visualViewport && window.visualViewport.scale > 1.01) return;
		if (heldArea && heartButton && heartButton.isConnected) {
			centerArea(heldArea, "instant").then(() => {
				if (stageShow.getBowSong()) stageShow.relayoutStageCredits();
			});
		} else {
			keepPageAnchor();
		}
		notePageAnchor();
		stageShow.askStageArt();
	}, centerTolerance.resize);
}

function isKeyboardAway() {
	const active = document.activeElement;
	return active instanceof Element && active !== heartButton && isFocusVisible(active) && !active.closest(".divider, .preview-volume, .watch-stop");
}

export function snapHeart() {
	if (!heartButton || !heartButton.isConnected || isKeyboardAway()) return;
	const offset = getCenterOffset(getHeartArea());
	if (!isCentered(offset)) window.scrollBy({ top: offset, behavior: "instant" });
}

export function centerHeart(behavior) {
	if (!heartButton || !heartButton.isConnected) return Promise.resolve();
	return centerArea(getHeartArea, behavior);
}

function getJumpTarget() {
	const block = document.getElementById("focused-song");
	return getPlayingRelease() && block && block.childElementCount ? block : heartButton;
}

function followHeartJump() {
	heartJumpFrame = 0;
	if (!heartJump || !heartButton) return;
	const target = getJumpTarget();
	const box = target.getBoundingClientRect();
	const view = getVisibleBox();
	const label = target === heartButton ? "heartJump" : "songJump";
	if (heartJump.dataset.label !== label) setTextAttribute(heartJump, "aria-label", label);
	heartJump.classList.toggle("is-shown", !rhythm.isScrollLocked() && box.top + box.height / 2 - view.top < view.height * 0.22);
}

export function askHeartJump() {
	if (!heartJumpFrame) heartJumpFrame = requestAnimationFrame(followHeartJump);
}

function jumpToTarget() {
	const target = getJumpTarget();
	if (target === heartButton) {
		centerHeart();
		return;
	}
	centerArea(() => {
		const box = target.getBoundingClientRect();
		const view = getVisibleBox();
		const room = view.height - getRootFont() * 2;
		return box.height > room ? { top: box.top - getRootFont(), bottom: box.top - getRootFont() + view.height } : box;
	});
}

function initHeartJump(signal) {
	heartJump = createElement("button", "float-button heart-jump");
	heartJump.type = "button";
	heartJump.dataset.tooltip = "";
	setTextAttribute(heartJump, "aria-label", "heartJump");
	heartJump.innerHTML = heartJumpIcon;
	heartJump.addEventListener("click", jumpToTarget);
	heartButton.closest("main").appendChild(heartJump);
	window.addEventListener("scroll", askHeartJump, { passive: true, signal });
	window.addEventListener("scroll", askPageAnchor, { passive: true, signal });
	window.addEventListener("resize", askHeartJump, { signal });
	document.addEventListener("preview", askHeartJump, { signal });
	["wheel", "touchmove", "keydown", "pointerdown"].forEach((name) => window.addEventListener(name, releaseOnManualScroll, { passive: true, signal }));
	window.addEventListener("resize", keepHeldCenter, { signal });
	if (window.visualViewport) window.visualViewport.addEventListener("resize", keepHeldCenter, { signal });
	signal.addEventListener("abort", () => {
		cancelAnimationFrame(heartJumpFrame);
		cancelAnimationFrame(anchorFrame);
		clearTimeout(resizeTimer);
		resizeTimer = 0;
		anchorFrame = 0;
		pageAnchor = null;
		releaseCenter();
		heartJumpFrame = 0;
		heartJump = null;
	});
	askHeartJump();
	notePageAnchor();
}

function refreshReleases() {
	renderFocusedSong(true);
	renderDiscography();
	showCrowns();
	revealInstantly(document.getElementById("focused-song"));
	revealInstantly(document.getElementById("discography"));
}

export function initMusic(signal) {
	heartButton = document.getElementById("heart-button");
	heartImage = heartButton.querySelector("img");
	heartButton.addEventListener("click", changeHeart);
	rhythm.initRhythm(signal);
	initHeartJump(signal);
	if (isMusicPlaying()) rhythm.callHeart();
	window.addEventListener("pageshow", (event) => {
		if (event.persisted) refreshReleases();
	}, { signal });

	showHeart(loadHeart());
	initFocusedSong(signal);
	renderFocusedSong(true);
	renderDiscography();
	showCrowns();
	afterLoad(() => warmImages(heartData.map((heart) => `assets/images/hearts/${heart.name}.webp`)));
}
