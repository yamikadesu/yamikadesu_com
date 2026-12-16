const soundSelector = ".button, button.cover, .site-nav a, .theme-toggle, .language-toggle, .social-icons a, .platform-links a, .platform-icons a, .back-link, .character-link, .character-nav a, .song-card a, .heart-button, .preview-panel-button, .preview-speaker, .cover-stop, .reload-icon, .timeline-point, .timeline-arrow-left, .timeline-arrow-right, .stage-credits-close, .stage-cameo-link";
const soundNotes = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98];
const rhythmNotes = [4, 5, 6, 8];

const soundLevels = {
	press: 0.095,
	chime: 0.09,
	heart: 0.053,
	pluck: 0.15,
	click: 0.065,
	miss: 0.16,
	duck: 0.7,
};

const soundTiming = {
	press: 0.22,
	chime: 0.35,
	step: 0.06,
	pluck: 0.2,
	bend: 0.03,
	click: 0.035,
	miss: 0.32,
	record: 0.12,
	strum: 0.025,
	finale: 0.5,
};

let soundContext = null;
let noiseBuffer = null;

function startSound() {
	if (!soundContext) {
		const audioContextType = window.AudioContext || window.webkitAudioContext;
		if (!audioContextType) return;
		soundContext = new audioContextType();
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
	return !soundContext || soundContext.state === "closed";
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

function getNoise() {
	if (!noiseBuffer) {
		noiseBuffer = soundContext.createBuffer(1, Math.ceil(soundContext.sampleRate * soundTiming.click), soundContext.sampleRate);
		const data = noiseBuffer.getChannelData(0);
		for (let index = 0; index < data.length; index++) data[index] = Math.random() * 2 - 1;
	}
	return noiseBuffer;
}

function startVoice(level, delay, duration) {
	const volume = level * getSoundVolume();
	if (isSoundBlocked() || volume <= 0) return null;

	const start = soundContext.currentTime + delay;
	const gain = soundContext.createGain();
	gain.gain.setValueAtTime(0.0001, start);
	gain.gain.exponentialRampToValueAtTime(volume, start + 0.004);
	gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
	gain.connect(soundContext.destination);
	return { gain, start };
}

function playPluck(frequency, delay = 0) {
	const voice = startVoice(soundLevels.pluck, delay, soundTiming.pluck);
	if (!voice) return;

	const oscillator = soundContext.createOscillator();
	oscillator.type = "triangle";
	oscillator.frequency.setValueAtTime(frequency * 2, voice.start);
	oscillator.frequency.exponentialRampToValueAtTime(frequency, voice.start + soundTiming.bend);
	oscillator.connect(voice.gain);
	oscillator.start(voice.start);
	oscillator.stop(voice.start + soundTiming.pluck + 0.05);
}

function playClick(delay = 0) {
	const voice = startVoice(soundLevels.click, delay, soundTiming.click);
	if (!voice) return;

	const source = soundContext.createBufferSource();
	const filter = soundContext.createBiquadFilter();
	source.buffer = getNoise();
	filter.type = "highpass";
	filter.frequency.value = 3500;
	source.connect(filter);
	filter.connect(voice.gain);
	source.start(voice.start);
}

function playRhythmHit(count) {
	playClick();
	playPluck(soundNotes[rhythmNotes[(count - 1) % rhythmNotes.length]] / 2);
}

function playRhythmStart() {
	playClick();
	[4, 5, 6, 7, 8].forEach((note, index) => playPluck(soundNotes[note] / 2, index * soundTiming.step));
}

function playRhythmMilestone() {
	playClick();
	[4, 6, 8].forEach((note, index) => playPluck(soundNotes[note] / 2, index * soundTiming.strum));
}

function playRhythmFinale() {
	playClick();
	[0, 2, 4, 5, 6, 7, 8].forEach((note, index) => playPluck(soundNotes[note] / 2, index * soundTiming.step));
	[4, 6, 8].forEach((note, index) => playPluck(soundNotes[note], soundTiming.finale + index * soundTiming.strum));
}

function playRhythmRecord() {
	[6, 8].forEach((note, index) => playPluck(soundNotes[note], soundTiming.record + index * soundTiming.step));
}

function playRhythmMiss() {
	const voice = startVoice(soundLevels.miss, 0, soundTiming.miss);
	if (!voice) return;

	const oscillator = soundContext.createOscillator();
	const filter = soundContext.createBiquadFilter();
	oscillator.type = "triangle";
	oscillator.frequency.setValueAtTime(220, voice.start);
	oscillator.frequency.exponentialRampToValueAtTime(90, voice.start + soundTiming.miss);
	filter.type = "lowpass";
	filter.frequency.value = 900;
	oscillator.connect(filter);
	filter.connect(voice.gain);
	oscillator.start(voice.start);
	oscillator.stop(voice.start + soundTiming.miss + 0.05);
}

function playPress(target) {
	if (target.id === "latest-release-button") return;
	if (target.id === "theme-toggle") {
		playNotes(document.documentElement.dataset.theme === "dark" ? [0, 3] : [3, 0], soundLevels.chime, soundTiming.chime);
	} else if (target.id === "language-toggle") {
		playNotes([2, 4], soundLevels.chime, soundTiming.chime);
	} else if (target.id === "heart-button") {
		if (!isMusicPlaying()) playNotes([4, 6, 8], soundLevels.heart, soundTiming.chime);
	} else {
		playNotes([2, 5], soundLevels.press, soundTiming.press);
	}
}

document.addEventListener("pointerdown", startSound, { passive: true });
document.addEventListener("keydown", startSound);

document.addEventListener("click", (event) => {
	const target = event.target.closest(soundSelector);
	if (!target) return;
	startSound();
	playPress(target);
});
