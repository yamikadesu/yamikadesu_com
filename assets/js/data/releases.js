import "../player/player.js?v=8d530a4b";
import { getDataURL } from "../core/language.js?v=f72adf9a";

const songsURL = "assets/songs/songs.json";

export let timelineData = [];
export let releaseData = [];
export let releasedData = [];
export let upcomingData = [];

function getReleaseTime(item) {
	const time = Date.parse(item.date);
	return Number.isNaN(time) ? 0 : time;
}

const songNumbers = ["bpm", "beatOffset", "finalHit", "scale", "xOffset", "yOffset"];
const songTexts = ["date", "youtube", "spotify", "apple", "audio", "cover", "coverLarge"];
const songLists = {
	choruses: (span) => isSpan(span),
	bassy: (span) => isSpan(span),
	drops: (drop) => isNumber(drop),
	tempoChanges: (change) => Boolean(change) && isNumber(change.start) && isNumber(change.bpm) && change.bpm > 0 && isNumber(change.beatOffset),
	transitions: (zone) => Boolean(zone) && isNumber(zone.start) && isNumber(zone.end) && Array.isArray(zone.beats) && zone.beats.every(isNumber),
};

function isNumber(value) {
	return typeof value === "number" && Number.isFinite(value);
}

function isSpan(span) {
	return Array.isArray(span) && isNumber(span[0]) && isNumber(span[1]) && span[0] <= span[1];
}

function isFolder(value) {
	return typeof value === "string" && /^[A-Za-z0-9]+$/.test(value);
}

function cleanSong(song) {
	if (!song || typeof song !== "object" || typeof song.name !== "string" || !song.name.trim() || !isFolder(song.folder)) return null;
	const { folder, ...clean } = song;
	songNumbers.forEach((key) => {
		if (key in clean && !isNumber(clean[key])) delete clean[key];
	});
	if (clean.bpm <= 0) delete clean.bpm;
	if (clean.scale <= 0) delete clean.scale;
	songTexts.forEach((key) => {
		if (key in clean && (typeof clean[key] !== "string" || !clean[key].trim())) delete clean[key];
	});
	Object.entries(songLists).forEach(([key, isValid]) => {
		if (key in clean) clean[key] = Array.isArray(clean[key]) ? clean[key].filter(isValid) : [];
	});
	if ("credits" in clean && (!clean.credits || typeof clean.credits !== "object")) delete clean.credits;
	return { audio: `assets/songs/${folder}/${folder}.mp3`, cover: `assets/images/covers/${folder}.webp`, beatOffset: 0, ...clean, folder };
}

export const songsReady = fetch(getDataURL(songsURL))
	.then((response) => (response.ok ? response.json() : []))
	.catch(() => [])
	.then((songs) => {
		const loaded = (Array.isArray(songs) ? songs : []).map(cleanSong).filter(Boolean);
		releaseData = loaded.slice().sort((a, b) => getReleaseTime(a) - getReleaseTime(b));
		timelineData = releaseData.slice();
		releasedData = releaseData.filter((item) => getReleaseTime(item) <= Date.now());
		upcomingData = releaseData.filter((item) => getReleaseTime(item) > Date.now());
	});
