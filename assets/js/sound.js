const soundSelector = ".button, button.cover, .site-nav a, .theme-toggle, .language-toggle, .social-icons a, .platform-links a, .platform-icons a, .back-link, .character-link, .character-nav a, .song-card a, .heart-button, .preview-panel-button, .preview-speaker";
const soundNotes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];

const soundLevels = {
	press: 0.015,
	link: 0.024,
	chime: 0.014,
	heart: 0.0085,
	duck: 0.7,
};

const soundTiming = {
	press: 0.22,
	chime: 0.35,
	step: 0.06,
	link: 0.1,
	leave: 110,
};

let soundContext = null;

function startSound() {
	if (!soundContext) {
		const AudioContext = window.AudioContext || window.webkitAudioContext;
		if (!AudioContext) return;
		soundContext = new AudioContext();
	}
	if (soundContext.state !== "running") soundContext.resume().catch(() => null);
}

function isMusicPlaying() {
	return Boolean(previewSource) && !previewAudio.paused;
}

function getSoundVolume() {
	return areEffectsOn ? getMasterVolume() : 0;
}

function isSoundBlocked() {
	return !soundContext || soundContext.state === "closed" || document.getElementById("page").inert;
}

function playTone(frequency, level, duration, delay = 0) {
	const volume = level * getSoundVolume() * (isMusicPlaying() ? soundLevels.duck : 1);
	if (isSoundBlocked() || volume <= 0) return;

	const start = soundContext.currentTime + delay;
	const oscillator = soundContext.createOscillator();
	const gain = soundContext.createGain();

	oscillator.type = "sine";
	oscillator.frequency.setValueAtTime(frequency, start);
	gain.gain.setValueAtTime(0.0001, start);
	gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
	gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
	oscillator.connect(gain);
	gain.connect(soundContext.destination);
	oscillator.start(start);
	oscillator.stop(start + duration + 0.05);
}

function playNotes(notes, level, duration) {
	notes.forEach((note, index) => playTone(soundNotes[note], level, duration, index * soundTiming.step));
}

function playPress(target) {
	if (target.id === "theme-toggle") {
		playNotes(document.documentElement.dataset.theme === "dark" ? [0, 3] : [3, 0], soundLevels.chime, soundTiming.chime);
	} else if (target.id === "language-toggle") {
		playNotes([2, 4], soundLevels.chime, soundTiming.chime);
	} else if (target.id === "heart-button") {
		playNotes([4, 6, 8], soundLevels.heart, soundTiming.chime);
	} else {
		playNotes([2, 5], soundLevels.press, soundTiming.press);
	}
}

function isPageLink(link, event) {
	if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
	if (link.target || link.hasAttribute("download") || link.protocol !== location.protocol) return false;
	return link.origin === location.origin && link.pathname !== location.pathname;
}

document.addEventListener("pointerdown", startSound, { passive: true });
document.addEventListener("keydown", startSound);

document.addEventListener("click", (event) => {
	const target = event.target.closest(soundSelector);
	if (!target) return;
	startSound();

	if (target.matches("a[href]") && isPageLink(target, event) && getSoundVolume() > 0 && !isSoundBlocked()) {
		event.preventDefault();
		playNotes([5], soundLevels.link, soundTiming.link);
		setTimeout(() => { location.href = target.href; }, soundTiming.leave);
		return;
	}

	playPress(target);
});
