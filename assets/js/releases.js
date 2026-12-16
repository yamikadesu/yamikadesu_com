const targetDateUTC = Date.UTC(2026, 0, 28, 23, 0, 0);

const logoImgURL = "assets/images/play/logo.png";
const backgroundMusicURL = "assets/songs/WeWillMeetAgain/WeWillMeetAgainSlowerInstrumental.mp3";
const backgroundImageURL = "assets/images/play/background.jpg";
const backgroundImageSize = 3000;

const songFolders = [
	"AnimaMemoria",
	"AnimaEuphoria",
	"Dreams",
	"EstrellitaRadiante",
	"SummerSunrise",
	"AStarInTheSky",
	"NanaDeLosLirios",
	"Parasites",
	"LimitlessSkies",
	"CollapsedPalace",
	"MyAnima",
	"WeWillMeetAgain",
	"DrivingIntoStarlight",
];

let timelineData = [];
let releaseData = [];
let releasedData = [];
let upcomingData = [];

function getReleaseTime(item) {
	const time = Date.parse(item.date);
	return Number.isNaN(time) ? 0 : time;
}

const songNumbers = ["bpm", "beatOffset", "finalHit", "scale", "xOffset", "yOffset"];
const songTexts = ["date", "youtube", "spotify", "apple", "audio", "cover"];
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

function cleanSong(song, folder) {
	if (!song || typeof song !== "object" || typeof song.name !== "string" || !song.name.trim()) return null;
	const clean = { ...song };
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
	return { audio: `assets/songs/${folder}/${folder}.mp3`, cover: `assets/images/covers/${folder}.jpg`, beatOffset: 0, ...clean, folder };
}

function loadSong(folder) {
	return fetch(`assets/songs/${folder}/song.json`)
		.then((response) => (response.ok ? response.json() : null))
		.then((song) => cleanSong(song, folder))
		.catch(() => null);
}

const songsReady = Promise.all(songFolders.map(loadSong)).then((songs) => {
	const loaded = songs.filter(Boolean);
	releaseData = loaded.slice().sort((a, b) => getReleaseTime(a) - getReleaseTime(b));
	timelineData = releaseData.slice();
	releasedData = releaseData.filter((item) => getReleaseTime(item) <= Date.now());
	upcomingData = releaseData.filter((item) => getReleaseTime(item) > Date.now());
});

const peopleURL = "assets/people/people.json";

let peopleData = {};

function isLink(url) {
	return typeof url === "string" && /^https:\/\//.test(url);
}

function cleanPeople(data) {
	const people = {};
	Object.entries(data && typeof data === "object" ? data : {}).forEach(([id, person]) => {
		if (!person || typeof person.name !== "string" || !person.name.trim()) return;
		const profiles = {};
		Object.entries(person.profiles && typeof person.profiles === "object" ? person.profiles : {}).forEach(([key, url]) => {
			if (isLink(url)) profiles[key] = url;
		});
		people[id] = { name: person.name, link: isLink(person.link) ? person.link : profiles.twitter || "", profiles };
	});
	return people;
}

const peopleReady = fetch(peopleURL)
	.then((response) => (response.ok ? response.json() : {}))
	.catch(() => ({}))
	.then((data) => {
		peopleData = cleanPeople(data);
	});
