import "../core/sound.js?v=9708e477";
import { setTextAttribute } from "../core/language.js?v=f72adf9a";
import { setPlayer } from "../core/hooks.js?v=8071e840";
import { createElement, createIcon, getInputKey, getPointerDistance } from "../core/main.js?v=ca7c558b";

const playerKey = "yamikadesu-player";
const mutedKey = "yamikadesu-muted";
const effectsKey = "yamikadesu-effects";
const volumeKey = "yamikadesu-volume";
const playerMemoryTime = 15000;

export const previewAudio = new Audio();
export const previewVolume = document.querySelector(".preview-volume");
const previewSpeaker = document.getElementById("preview-speaker");
const previewEffects = document.getElementById("preview-effects");
const previewPause = document.getElementById("preview-pause");
const previewRestart = document.getElementById("preview-restart");
const previewSilence = 1000;
const previewDragSlop = 30;
const playerIcons = {
	play: `<path d="M8 5.5v13l10.5-6.5z"/>`,
	pause: `<path d="M7 6h3.5v12H7zM13.5 6H17v12h-3.5z"/>`,
};
const speakerIcons = {
	full: `<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>`,
	normal: `<path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v8.06c1.48-.74 2.5-2.26 2.5-4.03zM3 9v6h4l5 5V4L7 9H3z"/>`,
	muted: `<path d="M3 9v6h4l5 5V4L7 9H3zM16.34 8.56l5.6 5.6-1.28 1.28-5.6-5.6zM15.06 14.16l5.6-5.6 1.28 1.28-5.6 5.6z"/>`,
};
const previewVolumeRange = document.getElementById("preview-volume-range");
const canChangeVolume = checkVolumeSupport();
const usesVolumeSlider = canChangeVolume && window.matchMedia("(hover: hover)").matches;

export let previewSource = "";
let previewRequest = 0;
let previewWarmup = 0;
export let isWarming = false;
let pendingSeek = null;
let pendingResume = null;
let isMasterMuted = false;
let masterLevel = 100;
let areEffectsOn = true;
let previewTouchStart = null;

function checkVolumeSupport() {
	const audio = new Audio();
	audio.volume = 0.5;
	return audio.volume === 0.5;
}

function getSpeakerIcon(volume) {
	if (volume <= 0) return speakerIcons.muted;
	return volume >= 1 ? speakerIcons.full : speakerIcons.normal;
}

function loadVolume() {
	const storedVolume = loadSetting(volumeKey);
	const volume = storedVolume === null ? 100 : Number(storedVolume);
	return volume > 0 && volume <= 100 ? volume : 100;
}

function saveVolume(value) {
	if (Number(value) !== 0) saveSetting(volumeKey, value);
}

function getMasterVolume() {
	return isMasterMuted ? 0 : masterLevel / 100;
}

function getSoundVolume() {
	return areEffectsOn ? getMasterVolume() : 0;
}

export function isMusicPlaying() {
	return Boolean(previewSource) && !previewAudio.paused;
}

export function applyVolume(audio) {
	audio.volume = masterLevel / 100;
	audio.muted = getMasterVolume() === 0;
}

function updatePreviewVolume() {
	const isSilent = getMasterVolume() === 0;
	const shownLevel = isMasterMuted ? 0 : masterLevel;
	const icon = getSpeakerIcon(getMasterVolume());

	applyVolume(previewAudio);
	previewVolumeRange.value = shownLevel;
	previewVolumeRange.style.setProperty("--value", `${shownLevel}%`);
	previewSpeaker.querySelector("svg").innerHTML = icon;
	setTextAttribute(previewSpeaker, "aria-label", isSilent ? "unmute" : "mute");
	previewEffects.classList.toggle("is-off", !areEffectsOn);
	previewEffects.setAttribute("aria-pressed", areEffectsOn);
	setTextAttribute(previewEffects, "data-tooltip", areEffectsOn ? "effectsOff" : "effectsOn");
	document.dispatchEvent(new Event("volume"));
}

function loadAudioSettings() {
	isMasterMuted = loadSetting(mutedKey) === "on";
	areEffectsOn = loadSetting(effectsKey) !== "off";
}

function toggleMasterMute() {
	isMasterMuted = getMasterVolume() !== 0;
	if (!isMasterMuted && masterLevel === 0) masterLevel = loadVolume();
	saveSetting(mutedKey, isMasterMuted ? "on" : null);
	updatePreviewVolume();
}

function toggleEffects() {
	areEffectsOn = !areEffectsOn;
	saveSetting(effectsKey, areEffectsOn ? null : "off");
	updatePreviewVolume();
}

function setPreviewState(button, isPlaying) {
	const badge = button.querySelector(".cover-badge");
	button.classList.toggle("is-playing", isPlaying);
	button.setAttribute("aria-pressed", isPlaying);
	badge.innerHTML = "";
	badge.appendChild(createIcon(isPlaying ? "media-pause" : "media-play"));
}

function stopWarmup() {
	clearTimeout(previewWarmup);
	isWarming = false;
	applyVolume(previewAudio);
}

function playAfterSilence(request, onBlocked, isUnlocked) {
	stopWarmup();
	isWarming = true;
	function start() {
		previewWarmup = setTimeout(() => {
			if (request !== previewRequest) return;
			stopWarmup();
			previewAudio.play().catch(() => {
				if (request === previewRequest) onBlocked();
			});
			updatePreviewState();
		}, previewSilence);
	}
	updatePreviewState();
	if (isUnlocked) {
		start();
		return;
	}
	previewAudio.muted = true;
	previewAudio.play().then(() => {
		if (request !== previewRequest) return;
		previewAudio.pause();
		previewAudio.currentTime = 0;
		applyVolume(previewAudio);
		start();
	}).catch(() => {
		stopWarmup();
		if (request === previewRequest) onBlocked();
	});
}

function clearPending() {
	if (pendingSeek) previewAudio.removeEventListener("loadedmetadata", pendingSeek);
	if (pendingResume) {
		document.removeEventListener("pointerup", pendingResume);
		document.removeEventListener("keydown", pendingResume);
	}
	pendingSeek = null;
	pendingResume = null;
}

function updatePreviewState() {
	const hasSong = Boolean(previewSource);
	const isPaused = previewAudio.paused && !isWarming;

	previewVolume.classList.toggle("is-playing", hasSong);
	previewVolume.classList.toggle("is-paused", hasSong && isPaused);
	previewPause.querySelector("svg").innerHTML = isPaused ? playerIcons.play : playerIcons.pause;
	setTextAttribute(previewPause, "aria-label", getInputKey(isPaused ? "playSong" : "pauseSong"));
	document.querySelectorAll(".cover[data-audio]").forEach((cover) => setPreviewState(cover, hasSong && !isPaused && cover.dataset.audio === previewSource));
	const focused = document.activeElement;
	if (focused && focused.matches(".cover-stop") && !focused.previousElementSibling.classList.contains("is-playing")) focused.previousElementSibling.focus({ preventScroll: true });
	document.dispatchEvent(new Event("preview"));
}

export function stopPreview() {
	clearPending();
	stopWarmup();
	previewRequest++;
	previewAudio.pause();
	previewSource = "";
	updatePreviewState();
}

function playPreview(source, onBlocked = stopPreview, hasSilence = true) {
	const request = ++previewRequest;
	previewAudio.src = source;
	previewSource = source;
	if (hasSilence) {
		playAfterSilence(request, onBlocked, false);
		return;
	}
	previewAudio.play().catch(() => {
		if (request === previewRequest) onBlocked();
	});
	updatePreviewState();
}

function restartPreview() {
	if (!previewSource) return;
	const isPlaying = !previewAudio.paused || isWarming;
	const request = ++previewRequest;
	stopWarmup();
	previewAudio.pause();
	previewAudio.currentTime = 0;
	if (isPlaying) {
		playAfterSilence(request, stopPreview, true);
	} else {
		updatePreviewState();
	}
}

function togglePause() {
	if (!previewSource) return;
	if (isWarming) {
		previewRequest++;
		stopWarmup();
		previewAudio.pause();
		updatePreviewState();
		return;
	}
	if (previewAudio.paused && previewAudio.currentTime < 0.05) {
		playAfterSilence(++previewRequest, stopPreview, true);
	} else if (previewAudio.paused) {
		previewAudio.play().catch(() => null);
	} else {
		previewAudio.pause();
	}
	updatePreviewState();
}

export function togglePreview(item) {
	if (previewSource !== item.audio) {
		stopPreview();
		playPreview(item.audio);
		return;
	}
	togglePause();
}

function isAudioControl(event) {
	if (event.type === "keydown") return event.key.toLowerCase() === "k";
	return event.target instanceof Element && Boolean(event.target.closest(".preview-volume, .cover[data-audio]"));
}

function waitForGesture(since = performance.now()) {
	pendingResume = (event) => {
		const request = previewRequest;
		document.removeEventListener("pointerup", pendingResume);
		document.removeEventListener("keydown", pendingResume);
		pendingResume = null;
		if (performance.now() - since > playerMemoryTime || isAudioControl(event)) return;
		previewAudio.play().catch(() => {
			if (request === previewRequest) waitForGesture(since);
		});
	};
	document.addEventListener("pointerup", pendingResume);
	document.addEventListener("keydown", pendingResume);
}

export function attachPreviewButton(item, button) {
	button.dataset.audio = item.audio;
	setPreviewState(button, item.audio === previewSource && !previewAudio.paused);
}

function rememberPreview() {
	try {
		if (!previewSource) {
			sessionStorage.removeItem(playerKey);
			return;
		}
		sessionStorage.setItem(playerKey, JSON.stringify({
			source: previewSource,
			time: previewAudio.currentTime,
			isPaused: previewAudio.paused,
			savedAt: Date.now(),
		}));
	} catch (error) {
		return;
	}
}

function resumePreview() {
	let memory = null;
	try {
		memory = JSON.parse(sessionStorage.getItem(playerKey));
		sessionStorage.removeItem(playerKey);
	} catch (error) {
		return;
	}
	if (!memory || typeof memory.source !== "string" || !Number.isFinite(memory.time)) return;
	if (!(Date.now() - memory.savedAt <= playerMemoryTime) || document.getElementById("page").inert) return;

	const time = memory.isPaused ? memory.time : memory.time + (Date.now() - memory.savedAt) / 1000;
	pendingSeek = () => {
		previewAudio.currentTime = time;
		pendingSeek = null;
	};
	previewAudio.addEventListener("loadedmetadata", pendingSeek, { once: true });

	if (memory.isPaused) {
		previewAudio.src = memory.source;
		previewSource = memory.source;
		updatePreviewState();
		return;
	}
	playPreview(memory.source, waitForGesture, false);
}

previewVolumeRange.addEventListener("input", () => {
	masterLevel = Number(previewVolumeRange.value);
	isMasterMuted = false;
	saveSetting(mutedKey, masterLevel === 0 ? "on" : null);
	saveVolume(masterLevel);
	updatePreviewVolume();
});

previewSpeaker.addEventListener("click", toggleMasterMute);
previewEffects.addEventListener("click", toggleEffects);
previewPause.addEventListener("click", togglePause);
document.addEventListener("keydown", (event) => {
	if (event.key.toLowerCase() !== "k" || event.repeat || event.ctrlKey || event.metaKey || event.altKey || !previewSource) return;
	if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]")) return;
	event.preventDefault();
	togglePause();
});
previewRestart.addEventListener("click", restartPreview);

previewAudio.addEventListener("play", updatePreviewState);
previewAudio.addEventListener("pause", updatePreviewState);
document.addEventListener("inputchange", updatePreviewState);
previewAudio.addEventListener("ended", stopPreview);

window.addEventListener("pagehide", rememberPreview);

window.addEventListener("pageshow", (event) => {
	if (!event.persisted) return;
	stopPreview();
	loadAudioSettings();
	masterLevel = usesVolumeSlider ? loadVolume() : 100;
	updatePreviewVolume();
	resumePreview();
});

document.addEventListener("translate", () => {
	updatePreviewVolume();
	updatePreviewState();
});

function createPreviewMore() {
	const button = createElement("button", "preview-more");
	const panel = previewVolume.querySelector(".preview-volume-panel");

	panel.id = "preview-volume-panel";
	button.type = "button";
	setTextAttribute(button, "aria-label", "audioControls");
	button.setAttribute("aria-expanded", "false");
	button.setAttribute("aria-controls", panel.id);
	button.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.4 8.6 12 13.2l4.6-4.6L18 10l-6 6-6-6z"/></svg>`;
	previewSpeaker.after(button);
	return button;
}

function isPreviewOpen() {
	return previewVolume.classList.contains("is-open");
}

function setPreviewOpen(isOpen) {
	previewVolume.classList.toggle("is-open", isOpen);
	previewMore.setAttribute("aria-expanded", isOpen);
}

export function closePreviewPanel() {
	if (isPreviewOpen()) setPreviewOpen(false);
}

const previewMore = usesVolumeSlider ? null : createPreviewMore();

if (previewMore) {
	function closeOutside(event) {
		if (!(event.target instanceof Element && event.target.closest(".preview-volume"))) closePreviewPanel();
	}
	previewMore.addEventListener("click", () => setPreviewOpen(!isPreviewOpen()));
	document.addEventListener("pointerdown", closeOutside);
	document.addEventListener("touchstart", (event) => {
		const touch = event.touches[0];
		previewTouchStart = { x: touch.clientX, y: touch.clientY };
	}, { passive: true });
	window.addEventListener("touchmove", (event) => {
		const touch = event.touches[0];
		if (previewTouchStart && getPointerDistance(previewTouchStart, touch) > previewDragSlop) closePreviewPanel();
	}, { passive: true });
	window.addEventListener("wheel", closeOutside, { passive: true });
	previewVolume.addEventListener("focusout", (event) => {
		if (event.relatedTarget instanceof Element && !previewVolume.contains(event.relatedTarget)) closePreviewPanel();
	});
	window.addEventListener("keydown", (event) => {
		if (event.key !== "Escape" || !isPreviewOpen()) return;
		const isInside = previewVolume.contains(document.activeElement);
		event.preventDefault();
		setPreviewOpen(false);
		if (isInside) previewMore.focus();
	}, true);
}

previewVolume.classList.toggle("no-slider", !usesVolumeSlider);
loadAudioSettings();
if (!usesVolumeSlider) previewVolume.querySelector(".preview-volume-slider").remove();
masterLevel = usesVolumeSlider ? loadVolume() : 100;
updatePreviewVolume();
updatePreviewState();
resumePreview();

setPlayer({
	isMusicPlaying,
	getSoundVolume,
});
