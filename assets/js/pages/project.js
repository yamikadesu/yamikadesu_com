import "../player/rhythm.js?v=a3bb0b00";
import { getText } from "../core/language.js?v=f72adf9a";
import { afterLoad, createElement, createIcon, focusHeading, forgetReveal, resetReveal, restoreScroll, warmImages } from "../core/main.js?v=ca7c558b";
import { setSkyAnchors } from "../core/sky.js?v=897cd44f";
import { characterData, getCharacterImage, getCharacterPortrait } from "../data/characters.js?v=a49b7938";

let projectSection = null;
let characterSection = null;
let characterGrid = null;
let characterLayout = null;
let characterNav = null;

function createCharacterLink(character) {
	const listItem = createElement("li");
	const link = createElement("a", "character-link");
	const image = createElement("img");

	link.href = `#${character.id}`;
	link.dataset.sound = "";
	link.style.setProperty("--character-color", character.color);
	image.src = getCharacterImage(character);
	image.alt = "";
	link.append(image, createElement("span", "character-link-name", character.name));
	listItem.appendChild(link);
	return listItem;
}

function createSongCard(song) {
	const listItem = createElement("li", "song-card");
	const link = createElement("a");
	const image = createElement("img");

	link.dataset.sound = "";
	link.dataset.sky = "";
	if (song.youtube) {
		link.href = song.youtube;
		link.target = "_blank";
		link.rel = "noopener";
	}
	image.src = song.cover;
	image.alt = "";
	image.loading = "lazy";
	link.append(image, createElement("span", "song-name", song.name));
	listItem.appendChild(link);
	return listItem;
}

function renderCharacterNav(index) {
	const previous = characterData[(index - 1 + characterData.length) % characterData.length];
	const next = characterData[(index + 1) % characterData.length];
	const previousLink = createElement("a", "character-nav-previous");
	const nextLink = createElement("a", "character-nav-next");

	previousLink.href = `#${previous.id}`;
	previousLink.dataset.sound = "";
	previousLink.dataset.sky = "";
	nextLink.dataset.sound = "";
	nextLink.dataset.sky = "";
	previousLink.append(createIcon("arrow-left-light"), createElement("span", "", previous.name));
	nextLink.href = `#${next.id}`;
	nextLink.append(createElement("span", "", next.name), createIcon("arrow-right-light"));
	characterNav.innerHTML = "";
	characterNav.append(previousLink, nextLink);
}

function renderCharacter(character) {
	const index = characterData.indexOf(character);
	const portrait = createElement("img", "character-portrait");
	const info = createElement("div", "character-info");
	const name = createElement("h1", "character-name", character.name);
	const quote = createElement("blockquote", "character-quote", `“${getText(character.quote)}”`);
	const songsTitle = createElement("h2", "eyebrow", getText("songs"));

	songsTitle.dataset.text = "songs";
	const songList = createElement("ul", "song-grid");

	portrait.src = getCharacterPortrait(character);
	portrait.alt = character.name;
	portrait.dataset.reveal = "fade-in";
	name.dataset.reveal = "fade-left";
	quote.dataset.reveal = "fade-left";
	quote.dataset.delay = "250";
	songsTitle.dataset.reveal = "fade-left";
	songsTitle.dataset.delay = "500";
	songList.dataset.stagger = "fade-up";
	songList.dataset.delay = "500";

	character.songs.forEach((song) => songList.appendChild(createSongCard(song)));
	info.append(name, quote);
	if (character.songs.length > 0) info.append(songsTitle, songList);

	characterSection.style.setProperty("--character-color", character.color);
	forgetReveal(characterLayout);
	characterLayout.innerHTML = "";
	characterLayout.append(portrait, info);
	renderCharacterNav(index);
	document.title = `${character.name} · Yami's Project`;
}

function getCharacterFromHash() {
	return characterData.find((item) => `#${item.id}` === location.hash);
}

function showPageFromHash(event) {
	const character = getCharacterFromHash();

	projectSection.hidden = character !== undefined;
	characterSection.hidden = character === undefined;
	if (!history.state || !("scroll" in history.state)) {
		window.scrollTo(0, 0);
	} else if (event) {
		restoreScroll();
	}

	if (character) {
		renderCharacter(character);
		resetReveal(characterSection);
	} else {
		document.title = "Yami's Project";
		resetReveal(projectSection);
	}
	if (!event) return;
	const from = event.oldURL ? new URL(event.oldURL).hash : "";
	if (character) {
		focusHeading(characterLayout.querySelector(".character-name"));
	} else {
		const link = from && [...characterGrid.querySelectorAll("a")].find((anchor) => anchor.getAttribute("href") === from);
		if (link) {
			link.focus({ preventScroll: true });
		} else {
			focusHeading(projectSection.querySelector("h1"));
		}
	}
}

function translateCharacter() {
	const character = getCharacterFromHash();
	const quote = characterLayout.querySelector(".character-quote");
	if (character && quote) quote.textContent = `“${getText(character.quote)}”`;
}

export function initProject(signal) {
	projectSection = document.getElementById("project");
	characterSection = document.getElementById("character");
	characterGrid = document.getElementById("character-grid");
	characterLayout = document.getElementById("character-layout");
	characterNav = document.getElementById("character-nav");

	characterData.forEach((character) => characterGrid.appendChild(createCharacterLink(character)));
	setSkyAnchors(characterData.map((character, index) => ({ element: characterGrid.children[index].querySelector("img"), color: character.color })));
	window.addEventListener("hashchange", showPageFromHash, { signal });
	document.addEventListener("translate", translateCharacter, { signal });
	signal.addEventListener("abort", () => setSkyAnchors([]));

	showPageFromHash();
	afterLoad(() => warmImages(characterData.flatMap((character) => [getCharacterPortrait(character)].concat(character.songs.map((song) => song.cover)))));
}
