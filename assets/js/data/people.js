import { releaseData } from "./releases.js?v=bf387c88";
import { getDataURL, setTextAttribute } from "../core/language.js?v=f72adf9a";
import { createElement, createIcon } from "../core/main.js?v=ca7c558b";

const peopleURL = "assets/data/people.json";

export let peopleData = {};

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

export const peopleReady = fetch(getDataURL(peopleURL))
	.then((response) => (response.ok ? response.json() : {}))
	.catch(() => ({}))
	.then((data) => {
		peopleData = cleanPeople(data);
	});

const siteOwner = "yamikaDesu";

export const socialData = {
	youtube: { name: "YouTube", icon: "youtube-alt" },
	spotify: { name: "Spotify", icon: "spotify" },
	apple: { name: "Apple Music", icon: "apple" },
	bandcamp: { name: "Bandcamp", icon: "bandcamp" },
	soundcloud: { name: "SoundCloud", icon: "soundcloud" },
	twitter: { name: "Twitter", icon: "twitter" },
	bluesky: { name: "Bluesky", icon: "bluesky" },
	telegram: { name: "Telegram", icon: "telegram" },
	instagram: { name: "Instagram", icon: "instagram" },
	tiktok: { name: "TikTok", icon: "tiktok" },
	patreon: { name: "Patreon", icon: "patreon" },
	kofi: { name: "Ko-fi", icon: "ko-fi" },
};

function setLink(link, name, url) {
	if (!name) return;
	link.textContent = name;
	if (!url) {
		["href", "target", "rel"].forEach((attribute) => link.removeAttribute(attribute));
		return;
	}
	link.href = url;
	link.target = "_blank";
	link.rel = "noopener";
}

export function fillLinks(root = document) {
	root.querySelectorAll("a[data-song]").forEach((link) => {
		const song = releaseData.find((item) => item.folder === link.dataset.song);
		if (song) setLink(link, song.name, song.youtube);
	});
	root.querySelectorAll("a[data-person]").forEach((link) => {
		const person = peopleData[link.dataset.person];
		if (person) setLink(link, person.name, person.link);
	});
}

export function createSocialLink(key, link, songName) {
	const social = socialData[key];
	const element = createElement("a", `is-${key}`);
	element.href = link || getOwnerProfile(key);
	element.target = "_blank";
	element.rel = "noopener";
	element.setAttribute("aria-label", social.name);
	if (songName) {
		element.dataset.name = songName;
		element.dataset.platform = social.name;
		setTextAttribute(element, "aria-label", "songOnPlatform");
	}
	element.appendChild(createIcon(social.icon));
	return element;
}

function getOwnerProfile(key) {
	const owner = peopleData[siteOwner];
	return (owner && owner.profiles[key]) || "";
}

export function renderSocialIcons() {
	document.querySelectorAll("[data-social]").forEach((list) => {
		list.innerHTML = "";
		list.dataset.social.split(" ").filter((key) => socialData[key] && getOwnerProfile(key)).forEach((key) => {
			const listItem = createElement("li");
			const link = createSocialLink(key);
			link.dataset.sound = "";
			link.dataset.sky = "";
			link.dataset.tooltip = "";
			listItem.appendChild(link);
			list.appendChild(listItem);
		});
	});
}

document.addEventListener("translate", () => fillLinks());
