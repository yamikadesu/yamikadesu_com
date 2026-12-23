const languageKey = "yamikadesu-language";

const languageCodes = ["en", "es"];

const dataVersions = {
	"assets/data/characters.json": "30609ea7",
	"assets/data/people.json": "1500e341",
	"assets/images/stage/common/circles.json": "0167e94c",
	"assets/images/stage/common/stage.json": "587bc234",
	"assets/lang/en.json": "e6f97256",
	"assets/lang/es.json": "aaee472a",
	"assets/songs/AStarInTheSky/karaoke.json": "7ef01ef4",
	"assets/songs/AnimaEuphoria/karaoke.json": "fe1385af",
	"assets/songs/AnimaMemoria/karaoke.json": "6e13441d",
	"assets/songs/CollapsedPalace/karaoke.json": "43b18cc1",
	"assets/songs/Dreams/karaoke.json": "801d65f3",
	"assets/songs/DrivingIntoStarlight/karaoke.json": "f9c8aa3d",
	"assets/songs/EstrellitaRadiante/karaoke.json": "146cfe79",
	"assets/songs/LimitlessSkies/karaoke.json": "e230ab57",
	"assets/songs/MyAnima/karaoke.json": "fe1adbf2",
	"assets/songs/NanaDeLosLirios/karaoke.json": "d1876ee2",
	"assets/songs/Parasites/karaoke.json": "f8f4b723",
	"assets/songs/SummerSunrise/karaoke.json": "c6a64615",
	"assets/songs/WeWillMeetAgain/karaoke.json": "27d89096",
	"assets/songs/songs.json": "ae5dbbc9",
};

let translationPlanned = false;

function getBrowserLanguage() {
	const languages = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "en"];
	return languages.map((language) => language.toLowerCase().split("-")[0]).find((language) => languageCodes.includes(language)) || "en";
}

function getLanguage() {
	const language = loadSetting(languageKey);
	return languageCodes.includes(language) ? language : getBrowserLanguage();
}

function planTranslation() {
	translationPlanned = true;
}

function showUntranslatedTexts() {
	if (translationPlanned) return;
	document.documentElement.lang = "en";
	document.documentElement.classList.remove("is-translating");
}

document.documentElement.lang = getLanguage();
document.documentElement.classList.toggle("is-translating", document.documentElement.lang !== "en");
document.addEventListener("DOMContentLoaded", showUntranslatedTexts, { once: true });
