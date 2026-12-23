import { buildSegments, buildZones, getBeat } from "./tempo.js?v=24a47ade";
import { rhythm } from "../core/hooks.js?v=8071e840";

const titleRecordKey = "yamikadesu-rhythm";
const folderRecordKey = "yamikadesu-records";

const sessionRecords = new Map();
const pendingRecords = new Set();
const perfectSongs = new Map();
export const perfectGap = 2;
const perfectStart = 1.5;

function getRecordKey(name) {
	return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

function parseRecords(text) {
	try {
		return text === null ? {} : JSON.parse(text);
	} catch (error) {
		return null;
	}
}

function loadRecords(key) {
	const text = loadSetting(key);
	const saved = text === undefined ? null : parseRecords(text);
	return saved && typeof saved === "object" && !Array.isArray(saved) ? saved : null;
}

function getTitleRecord(song) {
	const key = getRecordKey(song.name);
	return Object.entries(loadRecords(titleRecordKey) || {}).reduce((best, [name, value]) => (getRecordKey(name) === key ? Math.max(best, Number(value) || 0) : best), 0);
}

export function getRecord(song) {
	const records = loadRecords(folderRecordKey) || {};
	return Math.max(Number(records[song.folder]) || 0, getTitleRecord(song), sessionRecords.get(song.folder) || 0);
}

export function saveRecord(song, value) {
	sessionRecords.set(song.folder, Math.max(getRecord(song), value));
	if (!pendingRecords.size) setTimeout(writeRecords);
	pendingRecords.add(song.folder);
}

export function writeRecords() {
	if (!pendingRecords.size) return;
	const records = loadRecords(folderRecordKey);
	if (records) saveSetting(folderRecordKey, JSON.stringify({ ...records, ...Object.fromEntries([...pendingRecords].map((folder) => [folder, Math.max(Number(records[folder]) || 0, sessionRecords.get(folder) || 0)])) }));
	pendingRecords.clear();
}

export function getMaxStreak(song) {
	if (perfectSongs.has(song.name)) return perfectSongs.get(song.name);

	const segments = buildSegments(song);
	const zones = buildZones(song, segments);
	const total = Math.round(getBeat(song.finalHit, segments, zones)) - Math.ceil(getBeat(perfectStart, segments, zones)) + 1;
	perfectSongs.set(song.name, total);
	return total;
}

export function isPerfectSong(song) {
	if (!song || !song.bpm || !song.finalHit) return false;
	const best = Math.max(getRecord(song), song === rhythm.getSong() ? rhythm.getBest() : 0);
	return best >= getMaxStreak(song) - perfectGap;
}
