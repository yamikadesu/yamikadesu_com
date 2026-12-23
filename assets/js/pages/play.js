import "../player/records.js?v=6c41ea4f";
import { formatDate, languageReady, setTextAttribute, translatePage } from "../core/language.js?v=f72adf9a";
import { router } from "../core/hooks.js?v=8071e840";
import { createElement, getSongPlatforms } from "../core/main.js?v=ca7c558b";
import { showSky, stopSky } from "../core/sky.js?v=897cd44f";
import { applyVolume, closePreviewPanel, previewVolume, stopPreview } from "../player/player.js?v=8d530a4b";
import { songsReady, timelineData } from "../data/releases.js?v=bf387c88";
import { createSocialLink } from "../data/people.js?v=bfdd0750";

const targetDateUTC = Date.UTC(2026, 0, 28, 23, 0, 0);

const logoImgURL = "assets/images/play/logo.webp";
const backgroundMusicURL = "assets/songs/WeWillMeetAgain/WeWillMeetAgainSlowerInstrumental.mp3";
const backgroundImageURL = "assets/images/play/background.webp";
const backgroundImageSize = 3000;

const maxPointsPerPage = 4;
const separateLastOnOwnPage = true;
const pageFadeTime = 2000;
const timelineDelay = 4000;
const defaultScale = 1;
const defaultXOffset = -1600;
const defaultYOffset = -800;
const releaseClickGuard = 400;
const releaseSkipKeys = ["Enter", " ", "ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"];

const arrowIcons = {
	left: `<svg clip-rule="evenodd" fill-rule="evenodd" stroke-linejoin="round" stroke-miterlimit="2" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="m13.789 7.155c.141-.108.3-.157.456-.157.389 0 .755.306.755.749v8.501c0 .445-.367.75-.755.75-.157 0-.316-.05-.457-.159-1.554-1.203-4.199-3.252-5.498-4.258-.184-.142-.29-.36-.29-.592 0-.23.107-.449.291-.591 1.299-1.002 3.945-3.044 5.498-4.243z" fill="white"/></svg>`,
	right: `<svg clip-rule="evenodd" fill-rule="evenodd" stroke-linejoin="round" stroke-miterlimit="2" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="m10.211 7.155c-.141-.108-.3-.157-.456-.157-.389 0-.755.306-.755.749v8.501c0 .445.367.75.755.75.157 0 .316-.05.457-.159 1.554-1.203 4.199-3.252 5.498-4.258.184-.142.29-.36.29-.592 0-.23-.107-.449-.291-.591-1.299-1.002-3.945-3.044-5.498-4.243z" fill="white"/></svg>`,
};

let currentPage = 0;
let countdownRunning = true;
let countdownInterval = null;
let currentScale = defaultScale;
let currentXOffset = defaultXOffset;
let currentYOffset = defaultYOffset;
let activeAudio = null;
let shouldPlayMusic = false;
let releaseStep = "";
let releaseTimers = [];
let releaseTemplates = [];
let releaseHome = null;
let releaseStartedAt = 0;
let releaseScroll = 0;

let page = null;
let backgroundMusic = null;
let backgroundImage = null;
let countdownContainer = null;
let countdownElement = null;
let timelineContainer = null;

function paginateData(data) {
	const pages = [];

	if (!separateLastOnOwnPage) {
		for (let i = 0; i < data.length; i += maxPointsPerPage) {
			pages.push(data.slice(i, i + maxPointsPerPage));
		}
		return pages;
	}

	if (data.length === 0) return pages;
	if (data.length <= maxPointsPerPage) return [data.slice()];

	const rest = data.slice(0, -1);
	for (let i = 0; i < rest.length; i += maxPointsPerPage) {
		pages.push(rest.slice(i, i + maxPointsPerPage));
	}
	pages.push([data[data.length - 1]]);

	return pages;
}

function updateAllVolumes() {
	[backgroundMusic, activeAudio].forEach((audio) => audio && applyVolume(audio));
}

function manualPause() {
	backgroundMusic.pause();
	shouldPlayMusic = false;
}

function manualPlay() {
	backgroundMusic.play().catch(() => null);
	shouldPlayMusic = true;
}

function stopActiveAudio() {
	if (!activeAudio) return;
	activeAudio.pause();
	activeAudio = null;
}

function pauseForLink() {
	if (activeAudio && !activeAudio.paused) {
		activeAudio.pause();
	} else if (!backgroundMusic.paused) {
		shouldPlayMusic = true;
		backgroundMusic.pause();
	}
}

function resumeMusic() {
	if (document.visibilityState !== "visible") return;
	if (activeAudio && activeAudio.paused) {
		activeAudio.play().catch(() => null);
	} else if (shouldPlayMusic) {
		backgroundMusic.play().catch(() => null);
	}
}

function clampBackgroundOffset(xOffset, yOffset) {
	const minXOffset = -window.innerWidth / 2;
	const minYOffset = -window.innerHeight / 2;
	const maxXOffset = window.innerWidth / 2 - backgroundImageSize;
	const maxYOffset = window.innerHeight / 2 - backgroundImageSize;

	return {
		x: Math.min(minXOffset, Math.max(xOffset, maxXOffset)),
		y: Math.min(minYOffset, Math.max(yOffset, maxYOffset)),
	};
}

function moveBackground(scale, xOffset, yOffset) {
	const style = getComputedStyle(backgroundImage);
	backgroundImage.style.setProperty("--from-scale", style.getPropertyValue("--to-scale") || defaultScale);
	backgroundImage.style.setProperty("--from-x-offset", style.getPropertyValue("--to-x-offset") || `${defaultXOffset}px`);
	backgroundImage.style.setProperty("--from-y-offset", style.getPropertyValue("--to-y-offset") || `${defaultYOffset}px`);
	backgroundImage.style.setProperty("--to-scale", scale);
	backgroundImage.style.setProperty("--to-x-offset", `${xOffset}px`);
	backgroundImage.style.setProperty("--to-y-offset", `${yOffset}px`);
}

function hideBackground() {
	backgroundImage.style.opacity = 0;
	backgroundImage.classList.remove("is-fading-in", "is-panning");
}

function updateBackground(scale, xOffset, yOffset) {
	if (countdownRunning) {
		hideBackground();
		return;
	}

	const offset = clampBackgroundOffset(xOffset, yOffset);
	currentScale = scale;
	currentXOffset = offset.x;
	currentYOffset = offset.y;

	moveBackground(scale, offset.x, offset.y);
	backgroundImage.style.opacity = 0.8;
	backgroundImage.classList.remove("is-fading-in", "is-panning");
	void backgroundImage.offsetWidth;
	backgroundImage.classList.add("is-panning");
}

function handleResize() {
	const offset = clampBackgroundOffset(currentXOffset, currentYOffset);
	updateBackground(currentScale, offset.x, offset.y);
}

function closeWithAnimation(element, animation) {
	element.style.pointerEvents = "none";
	element.style.animation = animation;
	element.addEventListener("animationend", () => element.remove(), { once: true });
}

function closeAllPoints() {
	stopActiveAudio();
	document.querySelectorAll(".timeline-point-button").forEach((handle) => handle.setAttribute("aria-expanded", "false"));
	document.querySelectorAll(".timeline-info").forEach((element) => {
		closeWithAnimation(element, "release-slide-down 0.5s cubic-bezier(0.56, 0, 0.89, 0.67) forwards, release-fade-away 0.4s ease-out forwards");
	});
	document.querySelectorAll(".timeline-date").forEach((element) => {
		closeWithAnimation(element, "release-slide-up 0.5s cubic-bezier(0.56, 0, 0.89, 0.67) forwards, release-fade-away 0.4s ease-out forwards");
	});
}

function createTimelineArrow(direction, isVisible, onClick) {
	if (!isVisible) return createElement("div", "timeline-arrow");
	const arrow = createElement("button", "timeline-arrow");
	arrow.type = "button";
	arrow.dataset.sound = "";
	setTextAttribute(arrow, "aria-label", direction === "left" ? "timelinePrevious" : "timelineNext");
	arrow.classList.add(`timeline-arrow-${direction}`);
	arrow.innerHTML = arrowIcons[direction];
	arrow.style.animation = `${direction === "left" ? "release-arrow-left-in" : "release-arrow-right-in"} 2s ease-out forwards`;
	arrow.addEventListener("click", onClick);
	return arrow;
}

function createTimelinePoint(item, index, pageData) {
	const point = createElement("div", "timeline-point");
	point.dataset.sound = "";
	const appearAnimation = "release-point-in 1s ease-out forwards";

	if (pageData.length === 1) {
		point.classList.add("timeline-point-only");
		point.style.animation = appearAnimation;
	} else {
		const animationDelay = Math.abs((pageData.length - 1) / 2 - index) * 0.3;
		setTimeout(() => {
			point.style.animation = appearAnimation;
		}, animationDelay * 900);
	}

	const handle = createElement("button", "timeline-point-button");
	handle.type = "button";
	handle.setAttribute("aria-label", item.name);
	handle.setAttribute("aria-expanded", "false");
	point.appendChild(handle);
	point.addEventListener("click", () => handleTimelineClick(item, point));
	return point;
}

function focusTimeline(direction) {
	const point = timelineContainer.querySelector(".timeline-point-button");
	const arrow = timelineContainer.querySelector(`button.timeline-arrow-${direction}`);
	if (point) point.focus({ preventScroll: true });
	if (!arrow) return;
	arrow.addEventListener("animationend", () => {
		if (!point || document.activeElement === point) arrow.focus({ preventScroll: true });
	}, { once: true });
}

function createTimeline(data) {
	const pages = paginateData(data);
	currentPage = Math.min(currentPage, Math.max(0, pages.length - 1));
	const pageData = pages[currentPage] || [];
	const content = createElement("div", "timeline-content");

	timelineContainer.innerHTML = "";
	stopActiveAudio();
	manualPlay();

	if (data.length > 1) {
		const line = createElement("div", "timeline-line");
		line.style.animation = `${pageData.length > 1 ? "release-line-grow" : "release-line-grow-one"} 2s cubic-bezier(0.4, 0.0, 0.2, 1) forwards`;
		content.appendChild(line);
	}

	pageData.forEach((item, index) => content.appendChild(createTimelinePoint(item, index, pageData)));

	timelineContainer.append(
		createTimelineArrow("left", currentPage > 0, () => {
			currentPage--;
			createTimeline(data);
			focusTimeline("left");
		}),
		content,
		createTimelineArrow("right", currentPage < pages.length - 1, () => {
			currentPage++;
			createTimeline(data);
			focusTimeline("right");
		}),
	);
}

function toggleTimelineAudio(item, imageElement) {
	if (activeAudio) {
		stopActiveAudio();
		imageElement.classList.remove("timeline-info-audio");
		manualPlay();
		return;
	}

	activeAudio = new Audio(item.audio);
	activeAudio.loop = true;
	updateAllVolumes();
	imageElement.classList.add("timeline-info-audio");
	manualPause();
	activeAudio.play().catch(() => null);
}

function createTimelineIcons(item) {
	const iconsContainer = createElement("div", "icons-container");

	getSongPlatforms(item).forEach((key) => {
		const link = createSocialLink(key, item[key], item.name);
		link.addEventListener("click", (event) => {
			event.stopPropagation();
			pauseForLink();
		});
		iconsContainer.appendChild(link);
	});

	return iconsContainer;
}

function handleTimelineClick(item, point) {
	const isOpen = point.querySelector(".timeline-info, .timeline-date") !== null;

	closeAllPoints();
	manualPlay();
	if (isOpen) return;

	const imageElement = createElement("img", "timeline-info");
	const dateElement = createElement("div", "timeline-date");

	imageElement.src = item.cover;
	imageElement.alt = item.name;
	imageElement.tabIndex = 0;
	imageElement.setAttribute("role", "button");
	imageElement.dataset.name = item.name;
	imageElement.setAttribute("aria-label", item.name);
	setTextAttribute(imageElement, "aria-label", "timelineSnippet");
	imageElement.addEventListener("click", (event) => {
		event.stopPropagation();
		toggleTimelineAudio(item, imageElement);
	});
	imageElement.addEventListener("keydown", (event) => {
		if (event.key !== "Enter" && event.key !== " ") return;
		event.preventDefault();
		event.stopPropagation();
		toggleTimelineAudio(item, imageElement);
	});

	dateElement.append(
		createElement("div", "timeline-inner-name", item.name),
		createElement("div", "timeline-inner-date", formatDate(item.date)),
		createTimelineIcons(item),
	);

	point.append(imageElement, dateElement);
	point.querySelector(".timeline-point-button").setAttribute("aria-expanded", "true");
	updateBackground(item.scale ?? defaultScale, item.xOffset ?? defaultXOffset, item.yOffset ?? defaultYOffset);
}

function updateCountdown() {
	const difference = targetDateUTC - Date.now();

	if (difference < 0) {
		countdownRunning = false;
		if (!countdownElement.querySelector(".countdown-image")) {
			countdownElement.innerHTML = `<img class="countdown-image" src="${logoImgURL}" alt="" />`;
		}
		return false;
	}

	const days = Math.floor(difference / (1000 * 60 * 60 * 24));
	const hours = Math.floor((difference / (1000 * 60 * 60)) % 24);
	const minutes = Math.floor((difference / (1000 * 60)) % 60);
	const seconds = Math.floor((difference / 1000) % 60);

	countdownRunning = true;
	hideBackground();
	countdownElement.textContent = [days, hours, minutes, seconds].map((value) => value.toString().padStart(2, "0")).join(":");
	return true;
}

function preloadImages() {
	new Image().src = logoImgURL;
	timelineData.forEach((item) => {
		new Image().src = item.cover;
	});
}

function laterRelease(callback, delay) {
	releaseTimers.push(setTimeout(callback, delay));
}

function showTimeline() {
	if (releaseStep !== "counting") return;
	releaseStep = "timeline";
	if (updateCountdown()) {
		hideBackground();
	} else {
		backgroundImage.classList.add("is-fading-in");
	}

	backgroundImage.addEventListener("animationend", () => window.addEventListener("resize", handleResize), { once: true });
	timelineContainer.style.opacity = "1";
	Promise.all([languageReady, songsReady]).then(() => {
		if (releaseStep === "timeline") createTimeline(timelineData);
	});
}

function startCountdown() {
	if (releaseStep !== "opening") return;
	releaseStep = "counting";
	moveBackground(defaultScale, defaultXOffset, defaultYOffset);
	countdownElement.classList.add("is-starting");
	document.querySelectorAll(".release-control").forEach((control) => control.classList.add("is-visible"));

	updateCountdown();
	countdownInterval = setInterval(() => {
		if (!updateCountdown()) clearInterval(countdownInterval);
	}, 500);

	laterRelease(showTimeline, reducedMotion ? 0 : timelineDelay);
}

function showRelease() {
	if (releaseStep !== "fading") return;
	releaseStep = "opening";
	releaseHome = { parent: previewVolume.parentElement, next: previewVolume.nextSibling };
	document.body.appendChild(previewVolume);
	previewVolume.classList.add("is-release");
	page.hidden = true;
	stopSky();
	countdownContainer.style.display = "flex";
	document.body.style.overflow = "hidden";
	songsReady.then(preloadImages);
	countdownContainer.addEventListener("animationend", startCountdown, { once: true });
}

function skipReleaseWait(event) {
	if (!releaseStep || releaseStep === "timeline") return;
	if (event.type === "keydown" && (event.repeat || !releaseSkipKeys.includes(event.key))) return;
	if (event.type === "click" && performance.now() - releaseStartedAt < releaseClickGuard) return;
	if (event.target instanceof Element && event.target.closest(".release-control, .preview-volume")) return;
	releaseTimers.forEach(clearTimeout);
	releaseTimers = [];
	showRelease();
	startCountdown();
	showTimeline();
	countdownContainer.getAnimations({ subtree: true }).forEach((animation) => animation.finish());
}

function leaveRelease() {
	if (!releaseStep) return;
	releaseTimers.forEach(clearTimeout);
	releaseTimers = [];
	clearInterval(countdownInterval);
	window.removeEventListener("resize", handleResize);
	stopActiveAudio();
	backgroundMusic.pause();
	releaseStep = "";
	shouldPlayMusic = false;
	currentPage = 0;
	countdownRunning = true;
	currentScale = defaultScale;
	currentXOffset = defaultXOffset;
	currentYOffset = defaultYOffset;
	document.querySelectorAll("[data-page-only]").forEach((element) => element.remove());
	const fresh = releaseTemplates.map((element) => element.cloneNode(true));
	fresh.forEach(translatePage);
	page.after(...fresh);
	if (releaseHome) releaseHome.parent.insertBefore(previewVolume, releaseHome.next);
	releaseHome = null;
	previewVolume.classList.remove("is-release");
	document.body.style.overflow = "";
	page.hidden = false;
	page.inert = false;
	page.classList.remove("is-fading-out");
	window.scrollTo({ top: releaseScroll, behavior: "instant" });
	showSky();
	findReleaseElements();
	updateAllVolumes();
	if (!reducedMotion) page.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 600, easing: "ease-out" });
	const button = document.getElementById("latest-release-button");
	if (button) button.focus({ preventScroll: true });
	router.followLocation();
}

function findReleaseElements() {
	page = document.getElementById("page");
	backgroundMusic = document.getElementById("background-music");
	backgroundImage = document.getElementById("background-image");
	countdownContainer = document.getElementById("countdown-container");
	countdownElement = document.getElementById("countdown");
	timelineContainer = document.getElementById("timeline-container");
}

function startRelease() {
	if (releaseStep) return;
	releaseTemplates = [...document.querySelectorAll("[data-page-only]")].map((element) => element.cloneNode(true));
	releaseStep = "fading";
	releaseStartedAt = performance.now();
	releaseScroll = window.scrollY;
	closePreviewPanel();
	findReleaseElements();
	stopPreview();
	updateAllVolumes();
	backgroundMusic.src = backgroundMusicURL;
	backgroundImage.src = backgroundImageURL;
	backgroundMusic.play().catch(() => null);
	page.inert = true;
	page.classList.add("is-fading-out");
	laterRelease(showRelease, reducedMotion ? 0 : pageFadeTime);
}

document.addEventListener("volume", updateAllVolumes);

document.addEventListener("click", (event) => {
	if (event.target.closest("#latest-release-button")) {
		startRelease();
	} else if (event.target.closest("#release-back")) {
		leaveRelease();
	} else {
		skipReleaseWait(event);
	}
});

document.addEventListener("keydown", (event) => {
	if (event.repeat && event.target instanceof Element && event.target.closest("#latest-release-button")) event.preventDefault();
	if (!releaseStep) return;
	if (event.key !== "Escape") {
		skipReleaseWait(event);
	} else if (!event.defaultPrevented) {
		leaveRelease();
	}
});

export function initRelease(signal) {
	findReleaseElements();
	updateAllVolumes();
	window.addEventListener("focus", resumeMusic, { signal });
	document.addEventListener("visibilitychange", resumeMusic, { signal });
}
