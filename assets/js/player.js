const playerKey = "yamikadesu-player";
const mutedKey = "yamikadesu-muted";
const effectsKey = "yamikadesu-effects";
const playerMemoryTime = 15000;

const previewAudio = new Audio();
const previewVolume = document.querySelector(".preview-volume");
const previewSpeaker = document.getElementById("preview-speaker");
const previewMute = document.getElementById("preview-mute");
const previewEffects = document.getElementById("preview-effects");
const previewStop = document.getElementById("preview-stop");
const previewVolumeRange = document.getElementById("preview-volume-range");
const canChangeVolume = checkVolumeSupport();
const opensVolumePanel = !window.matchMedia("(hover: hover)").matches;

let previewButton = null;
let previewSource = "";
let previewRequest = 0;
let pendingSeek = null;
let pendingResume = null;
let isMasterMuted = false;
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
	return isMasterMuted ? 0 : previewVolumeRange.value / 100;
}

function updatePreviewVolume() {
	const value = previewVolumeRange.value;
	const isSilent = getMasterVolume() === 0;
	const icon = isSilent ? speakerIcons.muted : speakerIcons.normal;

	previewAudio.volume = value / 100;
	previewAudio.muted = isSilent;
	previewVolumeRange.style.setProperty("--value", `${value}%`);
	previewSpeaker.querySelector("svg").innerHTML = icon;
	previewMute.querySelector("svg").innerHTML = icon;
	previewSpeaker.setAttribute("aria-label", getText(opensVolumePanel ? "volume" : isSilent ? "unmute" : "mute"));
	previewMute.setAttribute("aria-label", getText(isSilent ? "unmute" : "mute"));
	previewEffects.classList.toggle("is-off", !areEffectsOn);
	previewEffects.setAttribute("aria-pressed", areEffectsOn);
}

function loadAudioSettings() {
	isMasterMuted = loadSetting(mutedKey) === "on";
	areEffectsOn = loadSetting(effectsKey) !== "off";
}

function toggleMasterMute() {
	isMasterMuted = getMasterVolume() !== 0;
	if (!isMasterMuted && Number(previewVolumeRange.value) === 0) previewVolumeRange.value = loadVolume();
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

function stopPreview() {
	clearPending();
	previewRequest++;
	previewAudio.pause();
	previewVolume.classList.remove("is-playing");
	if (previewButton) setPreviewState(previewButton, false);
	previewButton = null;
	previewSource = "";
}

function playPreview(source, button, onBlocked = stopPreview) {
	const request = ++previewRequest;
	previewAudio.src = source;
	previewSource = source;
	previewButton = button;
	if (button) setPreviewState(button, true);
	previewVolume.classList.add("is-playing");
	previewAudio.play().catch(() => {
		if (request === previewRequest) onBlocked();
	});
}

function togglePreview(item, button) {
	const isSameSong = previewSource === item.audio;
	stopPreview();
	if (!isSameSong) playPreview(item.audio, button);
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
	setPreviewState(button, true);
}

function rememberPreview() {
	try {
		if (previewAudio.paused || !previewSource) {
			sessionStorage.removeItem(playerKey);
			return;
		}
		sessionStorage.setItem(playerKey, JSON.stringify({ source: previewSource, time: previewAudio.currentTime, savedAt: Date.now() }));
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

	const time = memory.time + (Date.now() - memory.savedAt) / 1000;
	pendingSeek = () => {
		previewAudio.currentTime = time;
		pendingSeek = null;
	};
	previewAudio.addEventListener("loadedmetadata", pendingSeek, { once: true });
	playPreview(memory.source, null, waitForGesture);
}

previewVolumeRange.addEventListener("input", () => {
	isMasterMuted = false;
	saveSetting(mutedKey, null);
	saveVolume(previewVolumeRange.value);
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
previewStop.addEventListener("click", stopPreview);

document.addEventListener("click", (event) => {
	if (!previewVolume.contains(event.target)) previewVolume.classList.remove("is-open");
});

previewAudio.addEventListener("pause", () => {
	if (previewAudio.paused && previewSource) stopPreview();
});

window.addEventListener("pagehide", rememberPreview);

window.addEventListener("pageshow", (event) => {
	if (!event.persisted) return;
	stopPreview();
	loadAudioSettings();
	previewVolumeRange.value = canChangeVolume ? loadVolume() : 100;
	updatePreviewVolume();
	resumePreview();
});

document.addEventListener("translate", updatePreviewVolume);

previewVolume.classList.toggle("is-touch", opensVolumePanel);
loadAudioSettings();
if (!canChangeVolume) previewVolume.querySelector(".preview-volume-slider").remove();
previewVolumeRange.value = canChangeVolume ? loadVolume() : 100;
updatePreviewVolume();
resumePreview();
