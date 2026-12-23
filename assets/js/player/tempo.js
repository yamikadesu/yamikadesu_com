import "../data/characters.js?v=a49b7938";
import { isMusicPlaying, previewAudio, previewSource } from "./player.js?v=8d530a4b";
import { releaseData } from "../data/releases.js?v=bf387c88";

export const rhythmGoal = 3;

export const rhythmTiming = {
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
	impactFrame: 70,
	flashGap: 1000,
	shapeDelay: 60,
	sweepTime: 1100,
	gradeFade: 600,
	hold: 4000,
	finaleHold: 6000,
	finaleStars: 180,
};

const songClock = { time: 0, now: 0, seen: -1 };

export let tempoSegments = [];
let tempoZones = [];

export function setTempoSegments(value) {
	tempoSegments = value;
}

export function setTempoZones(value) {
	tempoZones = value;
}

export function getLoadedSong() {
	return releaseData.find((item) => item.audio === previewSource && item.bpm) || null;
}

export function getPlayingSong() {
	return isMusicPlaying() ? getLoadedSong() : null;
}

export function getSongTime(now) {
	const current = performance.now();
	const time = previewAudio.currentTime;
	const guess = songClock.time + (current - songClock.now) / 1000;

	if (previewAudio.seeking || previewAudio.readyState < 3) {
		songClock.seen = time;
		songClock.time = time;
	} else if (time !== songClock.seen) {
		songClock.seen = time;
		songClock.time = Math.abs(time - guess) > rhythmTiming.resync ? time : guess + (time - guess) * rhythmTiming.smoothing;
	} else {
		songClock.time = guess;
	}
	songClock.now = current;
	return songClock.time - (current - now) / 1000;
}

export function buildSegments(song) {
	const segments = [{ start: 0, bpm: song.bpm, beatOffset: song.beatOffset, base: 0 }];

	(song.tempoChanges || []).forEach((change) => {
		const last = segments[segments.length - 1];
		const lastBeat = last.base + ((change.start - last.beatOffset) * last.bpm) / 60;
		const firstBeat = ((change.start - change.beatOffset) * change.bpm) / 60;
		segments.push({ start: change.start, bpm: change.bpm, beatOffset: change.beatOffset, base: Math.ceil(lastBeat) - Math.ceil(firstBeat) });
	});
	return segments;
}

export function getSegment(time, segments = tempoSegments) {
	return segments.reduce((found, segment) => (time >= segment.start ? segment : found), segments[0]);
}

function getGridBeat(time, segments = tempoSegments) {
	const segment = getSegment(time, segments);
	return segment.base + ((time - segment.beatOffset) * segment.bpm) / 60;
}

function getGridTime(beat, near, segments = tempoSegments) {
	const segment = getSegment(near, segments);
	return segment.beatOffset + ((beat - segment.base) * 60) / segment.bpm;
}

export function buildZones(song, segments = tempoSegments) {
	let shift = 0;

	return (song.transitions || []).filter((zone) => zone.beats && zone.beats.length).map((zone) => {
		const first = Math.floor(Math.min(getGridBeat(zone.start, segments), getGridBeat(zone.beats[0], segments) - 0.5));
		const knots = [{ time: getGridTime(first, zone.start, segments), beat: first + shift }];
		zone.beats.forEach((time, index) => knots.push({ time, beat: first + shift + index + 1 }));

		const last = knots[knots.length - 1];
		const after = Math.max(zone.end, last.time);
		const next = Math.ceil(Math.max(getGridBeat(zone.end, segments), getGridBeat(last.time, segments) + 0.5));
		knots.push({ time: getGridTime(next, after, segments), beat: last.beat + 1 });
		shift = last.beat + 1 - next;
		return { start: knots[0].time, end: knots[knots.length - 1].time, knots, shift };
	});
}

function getZone(time, zones = tempoZones) {
	return zones.find((zone) => time >= zone.start && time < zone.end) || null;
}

function getKnot(zone, time) {
	let index = 0;
	while (index < zone.knots.length - 2 && time >= zone.knots[index + 1].time) index++;
	return [zone.knots[index], zone.knots[index + 1]];
}

function getShift(time, zones = tempoZones) {
	return zones.reduce((shift, zone) => (time >= zone.end ? zone.shift : shift), 0);
}

export function getPeriod(time) {
	const zone = getZone(time);
	if (!zone) return 60 / getSegment(time).bpm;
	const [from, to] = getKnot(zone, time);
	return to.time - from.time;
}

export function getBeat(time, segments = tempoSegments, zones = tempoZones) {
	const zone = getZone(time, zones);
	if (!zone) return getGridBeat(time, segments) + getShift(time, zones);
	const [from, to] = getKnot(zone, time);
	return from.beat + (time - from.time) / (to.time - from.time);
}
