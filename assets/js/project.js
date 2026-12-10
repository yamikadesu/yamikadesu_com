const projectSection = document.getElementById("project");
const characterSection = document.getElementById("character");
const characterGrid = document.getElementById("character-grid");
const characterLayout = document.getElementById("character-layout");
const characterNav = document.getElementById("character-nav");

function getCharacterImage(character) {
	return `assets/project/characters/${character.id}.webp`;
}

function getCharacterPortrait(character) {
	return `assets/project/portraits/${character.id}.jpg`;
}

function createCharacterLink(character) {
	const listItem = createElement("li");
	const link = createElement("a", "character-link");
	const image = createElement("img");

	link.href = `#${character.id}`;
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

	link.href = song.link;
	link.target = "_blank";
	link.rel = "noopener";
	image.src = song.image;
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
	const quote = createElement("blockquote", "character-quote", `“${getLocalized(character.quote)}”`);
	const songsTitle = createElement("h2", "eyebrow", getText("songs"));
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
	characterLayout.innerHTML = "";
	characterLayout.append(portrait, info);
	renderCharacterNav(index);
	document.title = `${character.name} · Yami's Project`;
}

function getCharacterFromHash() {
	return characterData.find((item) => `#${item.id}` === location.hash);
}

function showPageFromHash() {
	const character = getCharacterFromHash();

	projectSection.hidden = character !== undefined;
	characterSection.hidden = character === undefined;
	window.scrollTo(0, 0);

	if (character) {
		renderCharacter(character);
		resetReveal(characterSection);
	} else {
		document.title = "Yami's Project";
		resetReveal(projectSection);
	}
}

characterData.forEach((character) => characterGrid.appendChild(createCharacterLink(character)));
setSkyAnchors(characterData.map((character, index) => ({ element: characterGrid.children[index].querySelector("img"), color: character.color })));
window.addEventListener("hashchange", showPageFromHash);
document.addEventListener("translate", () => {
	const character = getCharacterFromHash();
	if (!character) return;
	renderCharacter(character);
	revealInstantly(characterSection);
});
showPageFromHash();
afterLoad(() => warmImages(characterData.flatMap((character) => [getCharacterPortrait(character)].concat(character.songs.map((song) => song.image)))));
