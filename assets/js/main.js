const siteOwner = "yamikaDesu";

const socialData = {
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

const platformKeys = ["youtube", "spotify", "apple"];

const speakerIcons = {
	full: `<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>`,
	normal: `<path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v8.06c1.48-.74 2.5-2.26 2.5-4.03zM3 9v6h4l5 5V4L7 9H3z"/>`,
	muted: `<path d="M3 9v6h4l5 5V4L7 9H3zM16.34 8.56l5.6 5.6-1.28 1.28-5.6-5.6zM15.06 14.16l5.6-5.6 1.28 1.28-5.6 5.6z"/>`,
};

const volumeKey = "yamikadesu-volume";

const prefetchData = [
	"index.html",
	"about.html",
	"music.html",
	"yamiproject.html",
	"assets/css/home.css?v=058d7244",
	"assets/css/about.css?v=80d01962",
	"assets/css/music.css?v=07f3b060",
	"assets/css/rhythm.css?v=539bb38e",
	"assets/css/lyrics.css?v=31b304af",
	"assets/css/stage.css?v=460c72ca",
	"assets/css/project.css?v=a8c18405",
	"assets/css/play.css?v=f6d5cbab",
	"assets/js/releases.js?v=a92fe27a",
	"assets/js/play.js?v=99d0c0a2",
	"assets/js/music.js?v=611b6aed",
	"assets/js/characters.js?v=6cbc3a90",
	"assets/js/project.js?v=3e263286",
	"assets/images/site/hero.jpg",
	"assets/images/site/yamiBadge.webp",
	"assets/images/hearts/pink.png",
];

const revealStagger = 125;
const tooltipSelector = ".preview-speaker, .preview-panel-button, .heart-jump, .cover-stop, .reload-icon, .theme-toggle, .language-toggle, .social-icons a, .platform-icons a, .stage-credits-close, .stage-cameo-link";
const tooltipDelay = 350;
const tooltipGap = 8;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const nextRevealTimes = new WeakMap();
const tooltip = document.createElement("div");

let tooltipTarget = null;
let tooltipTimer = null;
let tooltipFrame = 0;

const revealObserver = new IntersectionObserver((entries) => {
	const now = performance.now();

	entries.forEach((entry) => {
		if (!entry.isIntersecting) return;
		const list = entry.target.parentElement;

		if (list.dataset.stagger) {
			const firstTime = nextRevealTimes.has(list) ? now : now + Number(list.dataset.delay || 0);
			const startTime = Math.max(firstTime, nextRevealTimes.get(list) || 0);
			entry.target.style.setProperty("--delay", `${Math.round(startTime - now)}ms`);
			nextRevealTimes.set(list, startTime + revealStagger);
		}

		entry.target.classList.add("is-visible");
		revealObserver.unobserve(entry.target);
	});
}, { threshold: 0.15 });

function createElement(tag, className, text) {
	const element = document.createElement(tag);
	if (className) element.className = className;
	if (text) element.textContent = text;
	return element;
}

function getCharacterFile(id) {
	return id.charAt(0).toUpperCase() + id.slice(1);
}

function getSongFile(name) {
	return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’]/g, "").split(/[^A-Za-z0-9]+/).filter(Boolean).map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join("");
}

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

function fillLinks(root = document) {
	if (typeof releaseData === "undefined" || typeof peopleData === "undefined") return;
	root.querySelectorAll("a[data-song]").forEach((link) => {
		const song = releaseData.find((item) => item.folder === link.dataset.song);
		if (song) setLink(link, song.name, song.youtube);
	});
	root.querySelectorAll("a[data-person]").forEach((link) => {
		const person = peopleData[link.dataset.person];
		if (person) setLink(link, person.name, person.link);
	});
}

function markMissingImage(image) {
	if (image instanceof HTMLImageElement && image.getAttribute("src")) image.classList.add("is-missing");
}

function createIcon(name) {
	const icon = createElement("span", "icon");
	icon.innerHTML = `<svg aria-hidden="true"><use href="assets/images/icons.svg#${name}"></use></svg>`;
	return icon;
}

function createSocialLink(key, link) {
	const social = socialData[key];
	const element = createElement("a", `is-${key}`);
	element.href = link || getOwnerProfile(key);
	element.target = "_blank";
	element.rel = "noopener";
	element.setAttribute("aria-label", social.name);
	element.appendChild(createIcon(social.icon));
	return element;
}

function getOwnerProfile(key) {
	const owner = typeof peopleData === "undefined" ? null : peopleData[siteOwner];
	return (owner && owner.profiles[key]) || "";
}

function renderSocialIcons() {
	document.querySelectorAll("[data-social]").forEach((list) => {
		list.innerHTML = "";
		list.dataset.social.split(" ").filter((key) => socialData[key] && getOwnerProfile(key)).forEach((key) => {
			const listItem = createElement("li");
			listItem.appendChild(createSocialLink(key));
			list.appendChild(listItem);
		});
	});
}

function getSpeakerIcon(volume) {
	if (volume <= 0) return speakerIcons.muted;
	return volume >= 1 ? speakerIcons.full : speakerIcons.normal;
}

function loadVolume() {
	try {
		const storedVolume = localStorage.getItem(volumeKey);
		const volume = storedVolume === null ? 100 : Number(storedVolume);
		return volume > 0 && volume <= 100 ? volume : 100;
	} catch (error) {
		return 100;
	}
}

function saveVolume(value) {
	if (Number(value) === 0) return;
	try {
		localStorage.setItem(volumeKey, value);
	} catch (error) {
		return;
	}
}

function formatDate(dateString) {
	const months = getText("months");
	const date = new Date(`${dateString}T00:00:00`);
	if (!Array.isArray(months) || Number.isNaN(date.getTime())) return dateString || "";
	const day = date.getDate().toString().padStart(2, "0");
	return `${day} ${months[date.getMonth()]} ${date.getFullYear()}`;
}

function queryAll(container, selector) {
	const elements = Array.from(container.querySelectorAll(selector));
	if (container !== document && container.matches(selector)) elements.unshift(container);
	return elements;
}

function watchReveal(element) {
	if (reducedMotion) {
		element.classList.add("is-visible");
		return;
	}
	revealObserver.observe(element);
}

function observeReveal(container = document) {
	queryAll(container, "[data-stagger]").forEach((list) => {
		nextRevealTimes.delete(list);
		Array.from(list.children).forEach(watchReveal);
	});

	queryAll(container, "[data-reveal]").forEach((element) => {
		if (element.dataset.delay) element.style.setProperty("--delay", `${element.dataset.delay}ms`);
		watchReveal(element);
	});
}

function revealInstantly(container) {
	container.classList.add("is-instant");
	queryAll(container, "[data-reveal], [data-stagger] > *").forEach((element) => {
		revealObserver.unobserve(element);
		element.classList.add("is-visible");
	});
	void container.offsetWidth;
	container.classList.remove("is-instant");
}

function resetReveal(container) {
	queryAll(container, "[data-reveal], [data-stagger] > *").forEach((element) => {
		revealObserver.unobserve(element);
		element.classList.remove("is-visible");
	});
	void container.offsetWidth;
	observeReveal(container);
}

function canPrefetch() {
	const connection = navigator.connection;
	return !connection || !connection.saveData;
}

function prefetchFiles(urls) {
	if (!canPrefetch()) return;
	urls.forEach((url) => {
		const link = document.createElement("link");
		link.rel = "prefetch";
		link.href = url;
		document.head.appendChild(link);
	});
}

function warmImages(urls) {
	if (!canPrefetch()) return;
	urls.forEach((url) => {
		const image = new Image();
		image.decoding = "async";
		image.src = url;
	});
}

function afterLoad(callback) {
	if (document.readyState === "complete") {
		setTimeout(callback, 1000);
		return;
	}
	window.addEventListener("load", () => setTimeout(callback, 1000), { once: true });
}

function prefetchSite() {
	charactersReady.then(() => prefetchFiles(prefetchData
		.concat(releaseData.map((song) => song.cover))
		.concat(characterData.map(getCharacterImage))));
}

function getTooltipText(element) {
	return element.dataset.tooltip || element.getAttribute("aria-label") || "";
}

function placeTooltip() {
	const target = tooltipTarget.getBoundingClientRect();
	const box = tooltip.getBoundingClientRect();
	let x = target.left + (target.width - box.width) / 2;
	let y = target.bottom + tooltipGap;

	if (tooltipTarget.closest(".preview-volume")) {
		x = target.left - box.width - tooltipGap;
		y = target.top + (target.height - box.height) / 2;
	} else if (y + box.height > window.innerHeight - tooltipGap) {
		y = target.top - box.height - tooltipGap;
	}

	tooltip.style.left = `${Math.round(Math.max(tooltipGap, Math.min(x, window.innerWidth - box.width - tooltipGap)))}px`;
	tooltip.style.top = `${Math.round(y)}px`;
}

function showTooltip(element) {
	const text = getTooltipText(element);
	if (!text) return;
	tooltipTarget = element;
	tooltip.textContent = text;
	tooltip.classList.add("is-visible");
	cancelAnimationFrame(tooltipFrame);
	followTooltip();
}

function followTooltip() {
	if (!tooltipTarget || !tooltipTarget.isConnected) {
		hideTooltip();
		return;
	}
	placeTooltip();
	tooltipFrame = requestAnimationFrame(followTooltip);
}

function hideTooltip() {
	clearTimeout(tooltipTimer);
	cancelAnimationFrame(tooltipFrame);
	tooltipTarget = null;
	tooltip.classList.remove("is-visible");
}

tooltip.className = "tooltip";
tooltip.setAttribute("aria-hidden", "true");
document.body.appendChild(tooltip);

document.addEventListener("pointerover", (event) => {
	const element = event.target.closest(tooltipSelector);
	if (event.pointerType !== "mouse" || !element || element === tooltipTarget) return;
	clearTimeout(tooltipTimer);
	tooltipTimer = setTimeout(() => showTooltip(element), tooltipDelay);
});

document.addEventListener("pointerout", (event) => {
	const element = event.target.closest(tooltipSelector);
	if (element && !element.contains(event.relatedTarget)) hideTooltip();
});

document.addEventListener("focusin", (event) => {
	const element = event.target.closest(tooltipSelector);
	if (element && element.matches(":focus-visible")) showTooltip(element);
});

document.addEventListener("focusout", hideTooltip);
document.addEventListener("pointerdown", hideTooltip);
window.addEventListener("scroll", hideTooltip, { passive: true });
document.addEventListener("translate", () => {
	if (tooltipTarget) showTooltip(tooltipTarget);
	fillLinks();
});

document.addEventListener("error", (event) => markMissingImage(event.target), true);
document.addEventListener("load", (event) => {
	if (event.target instanceof HTMLImageElement) event.target.classList.remove("is-missing");
}, true);
document.querySelectorAll("img").forEach((image) => {
	if (image.complete && !image.naturalWidth) markMissingImage(image);
});
document.getElementById("theme-toggle").addEventListener("click", toggleTheme);
document.getElementById("language-toggle").addEventListener("click", toggleLanguage);
languageReady.then(() => {
	translatePage();
	document.dispatchEvent(new Event("translate"));
});
observeReveal();
afterLoad(prefetchSite);
