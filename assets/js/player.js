const playerKey = "yamikadesu-player";
const mutedKey = "yamikadesu-muted";
const effectsKey = "yamikadesu-effects";
const playerMemoryTime = 15000;

const previewAudio = new Audio();
const previewVolume = document.querySelector(".preview-volume");
const previewSpeaker = document.getElementById("preview-speaker");
const previewEffects = document.getElementById("preview-effects");
const previewPause = document.getElementById("preview-pause");
const previewRestart = document.getElementById("preview-restart");
const previewSilence = 1000;
const playerIcons = {
	play: `<path d="M8 5.5v13l10.5-6.5z"/>`,
	pause: `<path d="M7 6h3.5v12H7zM13.5 6H17v12h-3.5z"/>`,
};
const previewVolumeRange = document.getElementById("preview-volume-range");
const canChangeVolume = checkVolumeSupport();
const usesVolumeSlider = canChangeVolume && window.matchMedia("(hover: hover)").matches;

let previewSource = "";
let previewRequest = 0;
let previewWarmup = 0;
let isWarming = false;
let pendingSeek = null;
let pendingResume = null;
let isMasterMuted = false;
let masterLevel = 100;
let areEffectsOn = true;

function checkVolumeSupport() {
	const audio = new Audio();
	audio.volume = 0.5;
	return audio.volume === 0.5;
}

function loadSetting(key) {
	try {
		return localStorage.getItem(key);
	} catch (error) {
		return null;
	}
}

function saveSetting(key, value) {
	try {
		if (value === null) {
			localStorage.removeItem(key);
		} else {
			localStorage.setItem(key, value);
		}
	} catch (error) {
		return;
	}
}

function getMasterVolume() {
	return isMasterMuted ? 0 : masterLevel / 100;
}

function updatePreviewVolume() {
	const isSilent = getMasterVolume() === 0;
	const shownLevel = isMasterMuted ? 0 : masterLevel;
	const icon = getSpeakerIcon(getMasterVolume());

	previewAudio.volume = masterLevel / 100;
	previewAudio.muted = isSilent;
	previewVolumeRange.value = shownLevel;
	previewVolumeRange.style.setProperty("--value", `${shownLevel}%`);
	previewSpeaker.querySelector("svg").innerHTML = icon;
	previewSpeaker.setAttribute("aria-label", getText(isSilent ? "unmute" : "mute"));
	previewEffects.classList.toggle("is-off", !areEffectsOn);
	previewEffects.setAttribute("aria-pressed", areEffectsOn);
	previewEffects.dataset.tooltip = getText(areEffectsOn ? "effectsOff" : "effectsOn");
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
	previewAudio.muted = getMasterVolume() === 0;
}

function playAfterSilence(request, onBlocked, isUnlocked) {
	stopWarmup();
	isWarming = true;
	const start = () => {
		previewWarmup = setTimeout(() => {
			if (request !== previewRequest) return;
			stopWarmup();
			previewAudio.play().catch(() => {
				if (request === previewRequest) onBlocked();
			});
			updatePreviewState();
		}, previewSilence);
	};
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
		previewAudio.muted = getMasterVolume() === 0;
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
	previewPause.setAttribute("aria-label", getText(isPaused ? "playSong" : "pauseSong"));
	document.querySelectorAll(".cover[data-audio]").forEach((cover) => setPreviewState(cover, hasSong && !isPaused && cover.dataset.audio === previewSource));
}

function stopPreview() {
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

function togglePreview(item) {
	if (previewSource !== item.audio) {
		stopPreview();
		playPreview(item.audio);
		return;
	}
	togglePause();
}

function waitForGesture() {
	pendingResume = () => {
		const request = previewRequest;
		document.removeEventListener("pointerup", pendingResume);
		document.removeEventListener("keydown", pendingResume);
		pendingResume = null;
		previewAudio.play().catch(() => {
			if (request === previewRequest) stopPreview();
		});
	};
	document.addEventListener("pointerup", pendingResume);
	document.addEventListener("keydown", pendingResume);
}

function attachPreviewButton(item, button) {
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
	saveSetting(mutedKey, null);
	saveVolume(masterLevel);
	updatePreviewVolume();
});

previewSpeaker.addEventListener("click", toggleMasterMute);
previewEffects.addEventListener("click", toggleEffects);
previewPause.addEventListener("click", togglePause);
previewRestart.addEventListener("click", restartPreview);

previewAudio.addEventListener("play", updatePreviewState);
previewAudio.addEventListener("pause", updatePreviewState);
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

previewVolume.classList.toggle("no-slider", !usesVolumeSlider);
loadAudioSettings();
if (!usesVolumeSlider) previewVolume.querySelector(".preview-volume-slider").remove();
masterLevel = usesVolumeSlider ? loadVolume() : 100;
updatePreviewVolume();
updatePreviewState();
resumePreview();
