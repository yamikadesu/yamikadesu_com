const charactersURL = "assets/characters/characters.json";
const characterColor = "#e76492";

let characterData = [];

function getCharacterImage(character) {
	return `assets/images/characters/${getCharacterFile(character.id)}.webp`;
}

function getCharacterPortrait(character) {
	return `assets/images/portraits/${getCharacterFile(character.id)}.jpg`;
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
		cover: isText(song.cover) ? song.cover : `assets/images/covers/${getSongFile(song.name)}.jpg`,
		youtube: isText(song.youtube) ? song.youtube : "",
	};
}

function cleanCharacter(character) {
	if (!character || typeof character !== "object" || !isText(character.id) || !isText(character.name)) return null;
	return {
		id: character.id,
		name: character.name,
		color: isText(character.color) && CSS.supports("color", character.color) ? character.color : characterColor,
		quote: isText(character.quote) ? character.quote : `quote${getCharacterFile(character.id)}`,
		songs: (Array.isArray(character.songs) ? character.songs : []).map(cleanCharacterSong).filter(Boolean),
	};
}

function loadCharacters() {
	return fetch(charactersURL)
		.then((response) => (response.ok ? response.json() : []))
		.catch(() => []);
}

const charactersReady = Promise.all([loadCharacters(), songsReady]).then(([characters]) => {
	const ids = new Set();
	characterData = (Array.isArray(characters) ? characters : []).map(cleanCharacter).filter((character) => {
		if (!character || ids.has(character.id)) return false;
		ids.add(character.id);
		return true;
	});
});
