const playerKey = "yamikadesu-player";
const mutedKey = "yamikadesu-muted";
const effectsKey = "yamikadesu-effects";
const playerMemoryTime = 15000;

const previewAudio = new Audio();
const previewVolume = document.querySelector(".preview-volume");
const previewSpeaker = document.getElementById("preview-speaker");
const previewMute = document.getElementById("preview-mute");
const previewEffects = document.getElementById("preview-effects");
const previewPause = document.getElementById("preview-pause");
const playerIcons = {
	play: `<path d="M8 5.5v13l10.5-6.5z"/>`,
	pause: `<path d="M7 6h3.5v12H7zM13.5 6H17v12h-3.5z"/>`,
};
const previewVolumeRange = document.getElementById("preview-volume-range");
const canChangeVolume = checkVolumeSupport();
const opensVolumePanel = !window.matchMedia("(hover: hover)").matches;

let previewButton = null;
let previewSource = "";
let previewRequest = 0;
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
	const icon = isSilent ? speakerIcons.muted : speakerIcons.normal;

	previewAudio.volume = masterLevel / 100;
	previewAudio.muted = isSilent;
	previewVolumeRange.value = shownLevel;
	previewVolumeRange.style.setProperty("--value", `${shownLevel}%`);
	previewSpeaker.querySelector("svg").innerHTML = icon;
	previewMute.querySelector("svg").innerHTML = icon;
	previewSpeaker.setAttribute("aria-label", getText(opensVolumePanel ? "volume" : isSilent ? "unmute" : "mute"));
	previewMute.setAttribute("aria-label", getText(isSilent ? "unmute" : "mute"));
	previewEffects.classList.toggle("is-off", !areEffectsOn);
	previewEffects.setAttribute("aria-pressed", areEffectsOn);
	previewEffects.dataset.tooltip = getText(areEffectsOn ? "effectsOff" : "effectsOn");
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
	const isPaused = previewAudio.paused;

	previewVolume.classList.toggle("is-playing", hasSong);
	previewVolume.classList.toggle("is-paused", hasSong && isPaused);
	previewPause.querySelector("svg").innerHTML = isPaused ? playerIcons.play : playerIcons.pause;
	previewPause.setAttribute("aria-label", getText(isPaused ? "playSong" : "pauseSong"));
	if (previewButton) setPreviewState(previewButton, hasSong && !isPaused);
}

function stopPreview() {
	clearPending();
	previewRequest++;
	previewAudio.pause();
	if (previewButton) setPreviewState(previewButton, false);
	previewButton = null;
	previewSource = "";
	updatePreviewState();
}

function playPreview(source, button, onBlocked = stopPreview) {
	const request = ++previewRequest;
	previewAudio.src = source;
	previewSource = source;
	previewButton = button;
	previewAudio.play().catch(() => {
		if (request === previewRequest) onBlocked();
	});
	updatePreviewState();
}

function togglePause() {
	if (!previewSource) return;
	if (previewAudio.paused) {
		previewAudio.play().catch(() => null);
	} else {
		previewAudio.pause();
	}
	updatePreviewState();
}

function togglePreview(item, button) {
	if (previewSource !== item.audio) {
		stopPreview();
		playPreview(item.audio, button);
		return;
	}
	if (previewButton && previewButton !== button) setPreviewState(previewButton, false);
	previewButton = button;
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
	if (item.audio !== previewSource || (previewButton && previewButton.isConnected)) return;
	previewButton = button;
	setPreviewState(button, !previewAudio.paused);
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
	playPreview(memory.source, null, waitForGesture);
}

previewVolumeRange.addEventListener("input", () => {
	masterLevel = Number(previewVolumeRange.value);
	isMasterMuted = false;
	saveSetting(mutedKey, null);
	saveVolume(masterLevel);
	updatePreviewVolume();
});

previewSpeaker.addEventListener("click", () => {
	if (opensVolumePanel) {
		previewVolume.classList.toggle("is-open");
	} else {
		toggleMasterMute();
	}
});

previewMute.addEventListener("click", toggleMasterMute);
previewEffects.addEventListener("click", toggleEffects);
previewPause.addEventListener("click", togglePause);

document.addEventListener("click", (event) => {
	if (!previewVolume.contains(event.target)) previewVolume.classList.remove("is-open");
});

previewAudio.addEventListener("play", updatePreviewState);
previewAudio.addEventListener("pause", updatePreviewState);
previewAudio.addEventListener("ended", stopPreview);

window.addEventListener("pagehide", rememberPreview);

window.addEventListener("pageshow", (event) => {
	if (!event.persisted) return;
	stopPreview();
	loadAudioSettings();
	masterLevel = canChangeVolume ? loadVolume() : 100;
	updatePreviewVolume();
	resumePreview();
});

document.addEventListener("translate", () => {
	updatePreviewVolume();
	updatePreviewState();
});

previewVolume.classList.toggle("no-slider", !canChangeVolume);
loadAudioSettings();
if (!canChangeVolume) previewVolume.querySelector(".preview-volume-slider").remove();
masterLevel = canChangeVolume ? loadVolume() : 100;
updatePreviewVolume();
updatePreviewState();
resumePreview();
