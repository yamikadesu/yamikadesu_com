import "./people.js?v=bfdd0750";
import { getDataURL } from "../core/language.js?v=f72adf9a";
import { getSongFile, prefetchFiles } from "../core/main.js?v=ca7c558b";
import { releaseData, songsReady } from "./releases.js?v=bf387c88";

const charactersURL = "assets/data/characters.json";
const characterColor = "#e76492";

export let characterData = [];

export function getCharacterFile(id) {
	return id.charAt(0).toUpperCase() + id.slice(1);
}

export function getCharacterImage(character) {
	return `assets/images/characters/${getCharacterFile(character.id)}.webp`;
}

export function getCharacterPortrait(character) {
	return `assets/images/portraits/${getCharacterFile(character.id)}.webp`;
}

export function findCharacter(id) {
	return characterData.find((character) => character.id === id || character.forms.includes(id));
}

function isText(value) {
	return typeof value === "string" && value.trim() !== "";
}

function cleanCharacterSong(song) {
	if (typeof song === "string") {
		const release = releaseData.find((item) => item.folder === song);
		return release ? { name: release.name, cover: release.cover, youtube: release.youtube || "" } : null;
	}
	if (!song || typeof song !== "object" || !isText(song.name)) return null;
	return {
		name: song.name,
		cover: isText(song.cover) ? song.cover : `assets/images/covers/${getSongFile(song.name)}.webp`,
		youtube: isText(song.youtube) ? song.youtube : "",
	};
}

function getFormId(form) {
	return form && typeof form === "object" ? form.id : form;
}

function getStageColor(value) {
	return isText(value) && CSS.supports("color", value) ? value : "";
}

function cleanCharacter(character) {
	if (!character || typeof character !== "object" || !isText(character.id) || !isText(character.name)) return null;
	return {
		id: character.id,
		name: character.name,
		color: isText(character.color) && CSS.supports("color", character.color) ? character.color : characterColor,
		quote: isText(character.quote) ? character.quote : `quote${getCharacterFile(character.id)}`,
		forms: (Array.isArray(character.forms) ? character.forms : []).map(getFormId).filter(isText),
		stageColors: Object.fromEntries([character, ...(Array.isArray(character.forms) ? character.forms : [])]
			.filter((item) => item && typeof item === "object" && isText(item.id) && getStageColor(item.stageColor))
			.map((item) => [item.id, item.stageColor])),
		songs: (Array.isArray(character.songs) ? character.songs : []).map(cleanCharacterSong).filter(Boolean),
	};
}

function loadCharacters() {
	return fetch(getDataURL(charactersURL))
		.then((response) => (response.ok ? response.json() : []))
		.catch(() => []);
}

export const charactersReady = Promise.all([loadCharacters(), songsReady]).then(([characters]) => {
	const ids = new Set();
	characterData = (Array.isArray(characters) ? characters : []).map(cleanCharacter).filter((character) => {
		if (!character || ids.has(character.id)) return false;
		ids.add(character.id);
		return true;
	});
	characterData.forEach((character) => {
		character.forms = character.forms.filter((form) => !ids.has(form));
		character.forms.forEach((form) => ids.add(form));
		[character.id, ...character.forms].forEach((id) => {
			if (character.stageColors[id]) document.documentElement.style.setProperty(`--stage-${id}`, character.stageColors[id]);
		});
	});
});

const pageImages = {
	"index.html": () => ["assets/images/site/hero.webp"],
	"about.html": () => ["assets/images/site/yamiBadge.webp"],
	"music.html": () => releaseData.map((song) => song.cover).concat("assets/images/hearts/pink.webp"),
	"yamiproject.html": () => characterData.map(getCharacterImage),
};

function prefetchPageImages(event) {
	const link = event.target instanceof Element && event.target.closest("a[href]");
	if (!link || link.origin !== location.origin) return;
	const images = pageImages[link.pathname.split("/").pop() || "index.html"];
	if (images) charactersReady.then(() => prefetchFiles(images()));
}

["pointerover", "focusin", "touchstart"].forEach((name) => document.addEventListener(name, prefetchPageImages, { passive: true }));
