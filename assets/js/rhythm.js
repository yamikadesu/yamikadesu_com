const rhythmKey = "yamikadesu-rhythm";
const rhythmGoal = 5;
const rhythmMilestone = 10;

const rhythmLevels = {
	streak: 15,
	aura: 10,
	hype: 100,
	shooting: 2,
	rainbow: 30,
	rainbowEvery: 8,
};

const rhythmWaves = {
	growth: 40,
	delay: 140,
	strength: 0.6,
	guideStrength: 0.4,
	guideRange: 2.2,
	minRange: 4,
	maxRange: 32,
	chorusRange: 14,
	chorusStrength: 0.5,
	finaleDelay: 160,
};

const rhythmTiming = {
	margin: 0.15,
	marginShare: 0.3,
	zoneMargin: 0.22,
	zoneMarginShare: 0.4,
	finalMargin: 0.18,
	idleBeats: 8,
	resync: 0.08,
	smoothing: 0.1,
	grace: 0.05,
	maxGap: 2,
	finaleTime: 2400,
	hold: 4000,
	finaleHold: 6000,
	finaleStars: 180,
};

const rhythmParticles = {
	hit: 7,
	burst: 16,
	record: 24,
	finale: 40,
	finaleStars: 4,
	distance: 2.5,
	spread: 3,
	lift: 1.2,
};

const rhythmClock = { time: 0, now: 0, seen: -1 };

let rhythmBox = null;
let rhythmBar = null;
let rhythmScore = null;
let rhythmRecord = null;
let rhythmSong = null;
let rhythmSegments = [];
let rhythmZones = [];
let rhythmCount = 0;
let rhythmBest = 0;
let rhythmLastBeat = null;
let rhythmLastTap = 0;
let rhythmFrame = 0;
let rhythmBeatSeen = null;
let rhythmHold = 0;
let isRhythmActive = false;
let hasNewRecord = false;
let isResuming = false;
let isChorusNow = false;
let hasFinished = false;

function loadRecords() {
	try {
		return JSON.parse(localStorage.getItem(rhythmKey)) || {};
	} catch (error) {
		return {};
	}
}

function saveRecord(name, value) {
	const records = loadRecords();
	records[name] = Math.max(Number(records[name]) || 0, value);
	try {
		localStorage.setItem(rhythmKey, JSON.stringify(records));
	} catch (error) {
		return;
	}
}

function getPlayingSong() {
	if (!isMusicPlaying()) return null;
	return releaseData.find((item) => item.audio === previewSource && item.bpm) || null;
}

function getSongTime(now) {
	const current = performance.now();
	const time = previewAudio.currentTime;
	const guess = rhythmClock.time + (current - rhythmClock.now) / 1000;

	if (previewAudio.seeking || previewAudio.readyState < 3) {
		rhythmClock.seen = time;
		rhythmClock.time = time;
	} else if (time !== rhythmClock.seen) {
		rhythmClock.seen = time;
		rhythmClock.time = Math.abs(time - guess) > rhythmTiming.resync ? time : guess + (time - guess) * rhythmTiming.smoothing;
	} else {
		rhythmClock.time = guess;
	}
	rhythmClock.now = current;
	return rhythmClock.time - (current - now) / 1000;
}

function buildSegments(song) {
	const segments = [{ start: 0, bpm: song.bpm, beatOffset: song.beatOffset, base: 0 }];

	(song.tempoChanges || []).forEach((change) => {
		const last = segments[segments.length - 1];
		const lastBeat = last.base + ((change.start - last.beatOffset) * last.bpm) / 60;
		const firstBeat = ((change.start - change.beatOffset) * change.bpm) / 60;
		segments.push({ start: change.start, bpm: change.bpm, beatOffset: change.beatOffset, base: Math.ceil(lastBeat) - Math.ceil(firstBeat) });
	});
	return segments;
}

function getSegment(time) {
	return rhythmSegments.reduce((found, segment) => (time >= segment.start ? segment : found), rhythmSegments[0]);
}

function getGridBeat(time) {
	const segment = getSegment(time);
	return segment.base + ((time - segment.beatOffset) * segment.bpm) / 60;
}

function getGridTime(beat, near) {
	const segment = getSegment(near);
	return segment.beatOffset + ((beat - segment.base) * 60) / segment.bpm;
}

function buildZones(song) {
	let shift = 0;

	return (song.transitions || []).filter((zone) => zone.beats && zone.beats.length).map((zone) => {
		const first = Math.floor(Math.min(getGridBeat(zone.start), getGridBeat(zone.beats[0]) - 0.5));
		const knots = [{ time: getGridTime(first, zone.start), beat: first + shift }];
		zone.beats.forEach((time, index) => knots.push({ time, beat: first + shift + index + 1 }));

		const last = knots[knots.length - 1];
		const after = Math.max(zone.end, last.time);
		const next = Math.ceil(Math.max(getGridBeat(zone.end), getGridBeat(last.time) + 0.5));
		knots.push({ time: getGridTime(next, after), beat: last.beat + 1 });
		shift = last.beat + 1 - next;
		return { start: knots[0].time, end: knots[knots.length - 1].time, knots, shift };
	});
}

function getZone(time) {
	return rhythmZones.find((zone) => time >= zone.start && time < zone.end) || null;
}

function getKnot(zone, time) {
	let index = 0;
	while (index < zone.knots.length - 2 && time >= zone.knots[index + 1].time) index++;
	return [zone.knots[index], zone.knots[index + 1]];
}

function getShift(time) {
	return rhythmZones.reduce((shift, zone) => (time >= zone.end ? zone.shift : shift), 0);
}

function getPeriod(time) {
	const zone = getZone(time);
	if (!zone) return 60 / getSegment(time).bpm;
	const [from, to] = getKnot(zone, time);
	return to.time - from.time;
}

function getBeat(time) {
	const zone = getZone(time);
	if (!zone) return getGridBeat(time) + getShift(time);
	const [from, to] = getKnot(zone, time);
	return from.beat + (time - from.time) / (to.time - from.time);
}

function isTransition(time) {
	return (rhythmSong.transitions || []).some((zone) => time >= zone.start && time < zone.end);
}

function getMargin(time) {
	if (isTransition(time)) return Math.min(rhythmTiming.zoneMargin, getPeriod(time) * rhythmTiming.zoneMarginShare);
	return Math.min(rhythmTiming.margin, getPeriod(time) * rhythmTiming.marginShare);
}

function isInside(spans, time) {
	return (spans || []).some(([start, end]) => time >= start && time < end);
}

function isChorus(time) {
	return isInside(rhythmSong.choruses, time);
}

function isFinalHit(time) {
	return isRhythmActive && !hasFinished && Boolean(rhythmSong.finalHit) && Math.abs(time - rhythmSong.finalHit) <= rhythmTiming.finalMargin;
}

function getRainbow() {
	return heartData.filter((item) => item.color).map((item) => item.color);
}

function setNumber(element, value, effect = "") {
	while (element.children.length > 1) element.firstElementChild.remove();

	const current = element.firstElementChild;
	const next = createElement("span", "rhythm-value", String(value));

	if (current && effect) {
		current.className = effect === "miss" ? "rhythm-value is-falling" : "rhythm-value is-leaving";
	} else if (current) {
		current.remove();
	}
	if (effect) next.classList.add(effect === "miss" ? "is-rising" : "is-entering");
	if (effect === "up" || effect === "big") element.appendChild(createElement("span", effect === "big" ? "rhythm-echo is-big" : "rhythm-echo", String(value)));
	element.appendChild(next);
}

function isStreak() {
	return isRhythmActive && rhythmCount > rhythmLevels.streak;
}

function isAura() {
	return isRhythmActive && rhythmCount >= rhythmLevels.aura;
}

function isHype() {
	return isRhythmActive && (isChorusNow || (hasNewRecord && rhythmCount > rhythmLevels.hype));
}

function showRecordState() {
	const divider = rhythmBox.parentElement;

	rhythmScore.classList.toggle("is-hot", rhythmCount >= rhythmMilestone);
	rhythmRecord.classList.toggle("is-new", hasNewRecord);
	divider.classList.toggle("is-streak", isStreak());
	divider.classList.toggle("is-aura", isAura());
	divider.classList.toggle("is-record", isHype());
	setSkyStreak(isStreak());
	if (!isStreak()) setSkyBeat(0);
	if (!isAura()) divider.style.removeProperty("--beat");
}

function getHeartCenter() {
	const heart = heartButton.getBoundingClientRect();
	return { x: heart.left + heart.width / 2, y: heart.top + heart.height / 2 };
}

function getScreenReach(center) {
	return Math.hypot(Math.max(center.x, window.innerWidth - center.x), Math.max(center.y, window.innerHeight - center.y));
}

function pulseHeart() {
	if (reducedMotion) return;

	const center = getHeartCenter();
	const isFull = isHype();
	const waves = isFull ? 2 : 1;
	const growth = isAura() ? Math.min(1, (rhythmCount - rhythmLevels.aura) / rhythmWaves.growth) : 0;
	const size = isAura() ? rhythmWaves.minRange + growth * (rhythmWaves.maxRange - rhythmWaves.minRange) : rhythmWaves.guideRange;
	const range = isFull ? getScreenReach(center) : size * 16 * skyScale;
	const strength = isFull ? 1 : isAura() ? rhythmWaves.strength + growth * 0.3 : rhythmWaves.guideStrength;
	const color = getHeartColor(1);
	const tintHue = isFull ? getHue(color) : null;

	for (let index = 0; index < waves; index++) {
		pulseSky(center.x, center.y, strength, range, color, index * rhythmWaves.delay, tintHue);
	}
}

function pulseChorus(beat) {
	if (reducedMotion) return;

	const center = getHeartCenter();
	const colors = getRainbow();
	pulseSky(center.x, center.y, rhythmWaves.chorusStrength, rhythmWaves.chorusRange * 16 * skyScale, colors[((beat % colors.length) + colors.length) % colors.length], 0, getHue(getHeartColor(0)));
}

function pulseRainbow() {
	if (reducedMotion) return;

	const center = getHeartCenter();
	getRainbow().forEach((color, index) => pulseSky(center.x, center.y, 1, getScreenReach(center), color, index * rhythmWaves.finaleDelay));
	for (let index = 0; index < rhythmParticles.finaleStars; index++) {
		setTimeout(() => launchShootingStar(true), index * rhythmTiming.finaleStars);
	}
}

function followBeat(beat, time) {
	const whole = Math.floor(beat);
	const level = Math.pow(1 - (beat - whole), 3);
	const isChorusTime = isChorus(time);

	if (isChorusTime !== isChorusNow) {
		isChorusNow = isChorusTime;
		showRecordState();
	}
	if (isAura() && !reducedMotion) rhythmBox.parentElement.style.setProperty("--beat", level.toFixed(3));
	setSkyBeat(isStreak() ? level : 0);
	if (whole === rhythmBeatSeen) return;
	rhythmBeatSeen = whole;
	if (isChorusNow) pulseChorus(whole);
	if (!isStreak() || whole % rhythmLevels.shooting !== 0) return;
	launchShootingStar(rhythmCount >= rhythmLevels.rainbow && whole % rhythmLevels.rainbowEvery === 0);
}

function burstRhythm(amount, colors = null) {
	if (reducedMotion) return;
	for (let index = 0; index < amount; index++) {
		const particle = createElement("span", index % 2 ? "rhythm-particle" : "rhythm-particle is-star");
		const angle = Math.random() * Math.PI * 2;
		const distance = rhythmParticles.distance + Math.random() * rhythmParticles.spread;

		particle.style.setProperty("--x", `${Math.cos(angle) * distance}rem`);
		particle.style.setProperty("--y", `${Math.sin(angle) * distance * 0.6 - rhythmParticles.lift}rem`);
		particle.style.setProperty("--size", `${index % 2 ? 0.2 + Math.random() * 0.2 : 0.45 + Math.random() * 0.4}rem`);
		particle.style.setProperty("--time", `${0.6 + Math.random() * 0.5}s`);
		particle.style.setProperty("--spin", `${Math.round(Math.random() * 180 - 90)}deg`);
		if (colors) particle.style.background = colors[index % colors.length];
		particle.addEventListener("animationend", () => particle.remove());
		rhythmBox.appendChild(particle);
	}
}

function resetRhythm() {
	cancelAnimationFrame(rhythmFrame);
	clearTimeout(rhythmHold);
	rhythmFrame = 0;
	rhythmCount = 0;
	rhythmLastBeat = null;
	rhythmBeatSeen = null;
	hasNewRecord = false;
	isRhythmActive = false;
	isResuming = false;
	isChorusNow = false;
	hasFinished = false;
	if (!rhythmBox) return;
	rhythmBox.classList.remove("is-active", "is-ending");
	showRecordState();
}

function endRhythm() {
	const hold = hasFinished ? rhythmTiming.finaleHold : rhythmTiming.hold;

	cancelAnimationFrame(rhythmFrame);
	clearTimeout(rhythmHold);
	rhythmFrame = 0;
	isRhythmActive = false;
	rhythmLastBeat = null;
	isResuming = false;
	rhythmBox.classList.add("is-ending");
	showRecordState();
	rhythmHold = setTimeout(() => {
		resetRhythm();
		rhythmSong = null;
	}, hold);
}

function startRhythm() {
	isRhythmActive = true;
	setNumber(rhythmScore, rhythmCount);
	setNumber(rhythmRecord, rhythmBest);
	showRecordState();
	rhythmBox.classList.add("is-active");
	pulseHeart();
	burstRhythm(rhythmParticles.burst);
	playRhythmStart();
}

function missRhythm() {
	const hadStreak = rhythmCount > 0;
	rhythmCount = 0;
	rhythmLastBeat = null;
	hasNewRecord = false;
	isResuming = false;
	if (!isRhythmActive) return;
	showRecordState();
	if (!hadStreak) return;
	setNumber(rhythmScore, 0, "miss");
	playRhythmMiss();
}

function countHit() {
	const isRecord = rhythmCount > rhythmBest;
	const isNewRecord = isRecord && !hasNewRecord;

	if (isRecord) {
		rhythmBest = rhythmCount;
		hasNewRecord = true;
		saveRecord(rhythmSong.name, rhythmBest);
	}
	return { isRecord, isNewRecord };
}

function hitRhythm(beat) {
	const isNext = rhythmLastBeat === null ? isResuming : beat > rhythmLastBeat && beat - rhythmLastBeat <= rhythmTiming.maxGap;
	rhythmCount = isNext ? rhythmCount + 1 : 1;
	rhythmLastBeat = beat;
	isResuming = false;
	if (!isRhythmActive && rhythmCount < rhythmGoal) {
		pulseHeart();
		return;
	}

	const isStart = !isRhythmActive;
	const isMilestone = rhythmCount % rhythmMilestone === 0;
	const { isRecord, isNewRecord } = countHit();

	if (isStart) {
		startRhythm();
		return;
	}

	setNumber(rhythmScore, rhythmCount, isMilestone ? "big" : "up");
	if (isRecord) setNumber(rhythmRecord, rhythmBest, isNewRecord ? "big" : "up");
	showRecordState();
	burstRhythm(isHype() ? rhythmParticles.record : isMilestone ? rhythmParticles.burst : rhythmParticles.hit);
	pulseHeart();
	if (isMilestone) {
		playRhythmMilestone();
	} else {
		playRhythmHit(rhythmCount);
	}
	if (isNewRecord) playRhythmRecord();
}

function finishRhythm() {
	const divider = rhythmBox.parentElement;

	hasFinished = true;
	rhythmCount++;
	rhythmLastBeat = null;
	isResuming = true;
	const { isRecord } = countHit();

	setNumber(rhythmScore, rhythmCount, "big");
	if (isRecord) setNumber(rhythmRecord, rhythmBest, "big");
	showRecordState();
	divider.classList.add("is-finale");
	setTimeout(() => divider.classList.remove("is-finale"), rhythmTiming.finaleTime);
	burstRhythm(rhythmParticles.finale, getRainbow());
	pulseRainbow();
	playRhythmFinale();
}

function tapRhythm(now) {
	const song = getPlayingSong();
	if (!song) return;
	if (!(now <= performance.now()) || performance.now() - now > 1000) now = performance.now();

	startSound();
	if (song !== rhythmSong || rhythmBox.classList.contains("is-ending")) {
		resetRhythm();
		rhythmSong = song;
		rhythmSegments = buildSegments(song);
		rhythmZones = buildZones(song);
		rhythmBest = Number(loadRecords()[song.name]) || 0;
	}

	const time = getSongTime(now);
	const beat = getBeat(time);
	const nearest = Math.round(beat);

	rhythmLastTap = time;
	if (isFinalHit(time)) {
		finishRhythm();
	} else if (!hasFinished) {
		if (Math.abs(beat - nearest) * getPeriod(time) <= getMargin(time) && nearest !== rhythmLastBeat) {
			hitRhythm(nearest);
		} else {
			missRhythm();
		}
	}
	if (!rhythmFrame) rhythmFrame = requestAnimationFrame(updateRhythm);
}

function moveBar(beat) {
	const swing = ((beat + 0.5) % 2 + 2) % 2;
	const position = swing <= 1 ? swing : 2 - swing;
	rhythmBar.style.transform = `translateX(${position * rhythmBox.clientWidth}px)`;
}

function updateRhythm(now) {
	rhythmFrame = 0;
	if (!rhythmSong || getPlayingSong() !== rhythmSong) {
		if (isRhythmActive) {
			endRhythm();
		} else {
			resetRhythm();
		}
		return;
	}

	const time = getSongTime(now);
	const beat = getBeat(time);

	if (isRhythmActive && !hasFinished && (time - rhythmLastTap) / getPeriod(time) > rhythmTiming.idleBeats) {
		endRhythm();
		return;
	}
	if (rhythmLastBeat !== null && (beat - rhythmLastBeat - rhythmTiming.maxGap) * getPeriod(time) > getMargin(time) + rhythmTiming.grace) missRhythm();
	if (!isRhythmActive && rhythmLastBeat === null) return;
	if (isRhythmActive) {
		moveBar(beat);
		followBeat(beat, time);
	}
	rhythmFrame = requestAnimationFrame(updateRhythm);
}

function initRhythm(signal) {
	const track = createElement("div", "rhythm-track");

	resetRhythm();
	rhythmSong = null;
	rhythmBox = createElement("div", "rhythm");
	rhythmBar = createElement("span", "rhythm-bar");
	rhythmScore = createElement("span", "rhythm-number rhythm-score");
	rhythmRecord = createElement("span", "rhythm-number rhythm-record");
	rhythmBox.setAttribute("aria-hidden", "true");
	track.appendChild(rhythmBar);
	rhythmBox.append(track, rhythmScore, rhythmRecord);
	heartButton.parentElement.appendChild(rhythmBox);

	heartButton.addEventListener("pointerdown", (event) => {
		if (event.button === 0) tapRhythm(event.timeStamp);
	}, { signal });
	heartButton.addEventListener("keydown", (event) => {
		if (!event.repeat && (event.key === "Enter" || event.key === " ")) tapRhythm(event.timeStamp);
	}, { signal });
	signal.addEventListener("abort", resetRhythm);
}
