const maxPointsPerPage = 4;
const separateLastOnOwnPage = true;
const pageFadeTime = 2000;
const timelineDelay = 4000;

const arrowIcons = {
	left: `<svg clip-rule="evenodd" fill-rule="evenodd" stroke-linejoin="round" stroke-miterlimit="2" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="m13.789 7.155c.141-.108.3-.157.456-.157.389 0 .755.306.755.749v8.501c0 .445-.367.75-.755.75-.157 0-.316-.05-.457-.159-1.554-1.203-4.199-3.252-5.498-4.258-.184-.142-.29-.36-.29-.592 0-.23.107-.449.291-.591 1.299-1.002 3.945-3.044 5.498-4.243z" fill="white"/></svg>`,
	right: `<svg clip-rule="evenodd" fill-rule="evenodd" stroke-linejoin="round" stroke-miterlimit="2" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="m10.211 7.155c-.141-.108-.3-.157-.456-.157-.389 0-.755.306-.755.749v8.501c0 .445.367.75.755.75.157 0 .316-.05.457-.159 1.554-1.203 4.199-3.252 5.498-4.258.184-.142.29-.36.29-.592 0-.23-.107-.449-.291-.591-1.299-1.002-3.945-3.044-5.498-4.243z" fill="white"/></svg>`,
};

let currentPage = 0;
let countdownRunning = true;
let countdownInterval = null;
let currentVolume = 1;
let isMuted = false;
let currentScale = 1;
let currentXOffset = -1600;
let currentYOffset = -800;
let activeAudio = null;
let shouldPlayMusic = false;

let page = null;
let backgroundMusic = null;
let backgroundImage = null;
let countdownContainer = null;
let countdownElement = null;
let timelineContainer = null;
let volumeRange = null;
let speakerSvg = null;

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
	backgroundMusic.volume = currentVolume;
	backgroundMusic.muted = isMuted;
	if (activeAudio) {
		activeAudio.volume = currentVolume;
		activeAudio.muted = isMuted;
	}
}

function updateSliderBackground(value) {
	volumeRange.style.background = `linear-gradient(to right, white 0%, white ${value}%, #444 ${value}%, #444 100%)`;
}

function updateSpeakerIcon() {
	speakerSvg.innerHTML = isMuted ? speakerIcons.muted : speakerIcons.normal;
}

function manualPause() {
	backgroundMusic.pause();
	shouldPlayMusic = false;
}

function manualPlay() {
	backgroundMusic.play();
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
		activeAudio.play();
	} else if (shouldPlayMusic) {
		backgroundMusic.play();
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
	backgroundImage.style.setProperty("--from-scale", style.getPropertyValue("--to-scale") || 1);
	backgroundImage.style.setProperty("--from-x-offset", style.getPropertyValue("--to-x-offset") || "-1600px");
	backgroundImage.style.setProperty("--from-y-offset", style.getPropertyValue("--to-y-offset") || "-800px");
	backgroundImage.style.setProperty("--to-scale", scale);
	backgroundImage.style.setProperty("--to-x-offset", `${xOffset}px`);
	backgroundImage.style.setProperty("--to-y-offset", `${yOffset}px`);
}

function hideBackground() {
	backgroundImage.style.opacity = 0;
	backgroundImage.classList.remove("start-animation-background", "animated-background");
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
	backgroundImage.classList.remove("start-animation-background", "animated-background");
	void backgroundImage.offsetWidth;
	backgroundImage.classList.add("animated-background");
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
	document.querySelectorAll(".timeline-info").forEach((element) => {
		closeWithAnimation(element, "slideDownInfo 0.5s cubic-bezier(0.56, 0, 0.89, 0.67) forwards, fadeOutOpacity 0.4s ease-out forwards");
	});
	document.querySelectorAll(".timeline-date").forEach((element) => {
		closeWithAnimation(element, "slideUpDate 0.5s cubic-bezier(0.56, 0, 0.89, 0.67) forwards, fadeOutOpacity 0.4s ease-out forwards");
	});
}

function createTimelineArrow(direction, isVisible, onClick) {
	const arrow = createElement("div", "timeline-arrow");
	if (!isVisible) return arrow;

	arrow.classList.add(`timeline-arrow-${direction}`);
	arrow.innerHTML = arrowIcons[direction];
	arrow.style.animation = `${direction === "left" ? "fadeInArrowLeft" : "fadeInArrowRight"} 2s ease-out forwards`;
	arrow.addEventListener("click", onClick);
	return arrow;
}

function createTimelinePoint(item, index, pageData) {
	const point = createElement("div", "timeline-point");
	const appearAnimation = "pointAppearFromCenter 1s ease-out forwards";

	if (pageData.length === 1) {
		point.classList.add("timeline-point-only");
		point.style.animation = appearAnimation;
	} else {
		const animationDelay = Math.abs((pageData.length - 1) / 2 - index) * 0.3;
		setTimeout(() => {
			point.style.animation = appearAnimation;
		}, animationDelay * 900);
	}

	point.addEventListener("click", () => handleTimelineClick(item, point));
	return point;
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
		line.style.animation = `${pageData.length > 1 ? "lineExpandCenter" : "lineExpandCenterOne"} 2s cubic-bezier(0.4, 0.0, 0.2, 1) forwards`;
		content.appendChild(line);
	}

	pageData.forEach((item, index) => content.appendChild(createTimelinePoint(item, index, pageData)));

	timelineContainer.append(
		createTimelineArrow("left", currentPage > 0, () => {
			currentPage--;
			createTimeline(data);
		}),
		content,
		createTimelineArrow("right", currentPage < pages.length - 1, () => {
			currentPage++;
			createTimeline(data);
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
	activeAudio.volume = currentVolume;
	activeAudio.muted = isMuted;
	imageElement.classList.add("timeline-info-audio");
	manualPause();
	activeAudio.play();
}

function createTimelineIcons(item) {
	const iconsContainer = createElement("div", "icons-container");

	platformKeys.forEach((key) => {
		const link = createSocialLink(key, item[key]);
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

	imageElement.src = item.cover || item.image;
	imageElement.alt = item.name;
	imageElement.addEventListener("click", (event) => {
		event.stopPropagation();
		toggleTimelineAudio(item, imageElement);
	});

	dateElement.append(
		createElement("div", "timeline-inner-name", item.name),
		createElement("div", "timeline-inner-date", formatDate(item.date)),
		createTimelineIcons(item),
	);

	point.append(imageElement, dateElement);
	updateBackground(item.scale, item.xOffset, item.yOffset);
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
		new Image().src = item.cover || item.image;
	});
}

function lockPage() {
	document.body.style.overflow = "hidden";
	document.querySelector("meta[name=viewport]").setAttribute("content", "width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no");
	window.addEventListener("wheel", (event) => event.preventDefault(), { passive: false });
	window.addEventListener("contextmenu", (event) => event.preventDefault());
}

function showTimeline() {
	if (updateCountdown()) {
		hideBackground();
	} else {
		backgroundImage.classList.add("start-animation-background");
	}

	backgroundImage.addEventListener("animationend", () => window.addEventListener("resize", handleResize), { once: true });
	timelineContainer.style.opacity = "1";
	createTimeline(timelineData);
}

function startCountdown() {
	moveBackground(1, -1600, -800);
	countdownElement.classList.add("start-animation");
	document.querySelectorAll(".release-control").forEach((control) => control.classList.add("is-visible"));

	updateCountdown();
	countdownInterval = setInterval(() => {
		if (!updateCountdown()) clearInterval(countdownInterval);
	}, 500);

	setTimeout(showTimeline, timelineDelay);
}

function showRelease() {
	page.hidden = true;
	stopSky();
	countdownContainer.style.display = "flex";
	lockPage();
	preloadImages();
	countdownContainer.addEventListener("animationend", startCountdown, { once: true });
}

function loadReleaseVolume() {
	volumeRange.value = loadVolume();
	currentVolume = volumeRange.value / 100;
	isMuted = currentVolume === 0 || getMasterVolume() === 0;
	updateSliderBackground(volumeRange.value);
	updateSpeakerIcon();
	updateAllVolumes();
}

function startRelease() {
	stopPreview();
	loadReleaseVolume();
	backgroundMusic.src = backgroundMusicURL;
	backgroundImage.src = backgroundImageURL;
	backgroundMusic.play();
	page.inert = true;
	page.classList.add("fade-out");
	setTimeout(showRelease, pageFadeTime);
}

function initRelease(signal) {
	page = document.getElementById("page");
	backgroundMusic = document.getElementById("background-music");
	backgroundImage = document.getElementById("background-image");
	countdownContainer = document.getElementById("countdown-container");
	countdownElement = document.getElementById("countdown");
	timelineContainer = document.getElementById("timeline-container");
	volumeRange = document.getElementById("volume-range");
	speakerSvg = document.getElementById("speaker-svg");

	loadReleaseVolume();

	document.getElementById("speaker-icon").addEventListener("click", () => {
		isMuted = !isMuted;
		isMasterMuted = isMuted;
		saveSetting(mutedKey, isMuted ? "on" : null);
		updateSpeakerIcon();
		updateAllVolumes();
	});

	volumeRange.addEventListener("input", (event) => {
		const value = event.target.value;
		updateSliderBackground(value);
		currentVolume = value / 100;
		isMuted = currentVolume === 0;
		isMasterMuted = false;
		saveSetting(mutedKey, null);
		saveVolume(value);
		updateSpeakerIcon();
		updateAllVolumes();
	});

	document.getElementById("reload-icon").addEventListener("click", () => location.reload());
	document.getElementById("latest-release-button").addEventListener("click", startRelease, { once: true });
	window.addEventListener("pageshow", loadReleaseVolume, { signal });
	window.addEventListener("focus", resumeMusic, { signal });
	document.addEventListener("visibilitychange", resumeMusic, { signal });
}
