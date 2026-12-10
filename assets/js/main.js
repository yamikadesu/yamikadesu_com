const socialData = {
	youtube: { name: "YouTube", icon: "youtube-alt", link: "https://www.youtube.com/c/yamikadesu" },
	spotify: { name: "Spotify", icon: "spotify", link: "https://open.spotify.com/artist/0MNjBbWyyQQtJtDIRn2930" },
	apple: { name: "Apple Music", icon: "apple", link: "https://music.apple.com/us/artist/yamikadesu/1594208065" },
	bandcamp: { name: "Bandcamp", icon: "bandcamp", link: "https://yamikadesu.bandcamp.com" },
	soundcloud: { name: "SoundCloud", icon: "soundcloud", link: "https://soundcloud.com/yamikadesu" },
	twitter: { name: "Twitter", icon: "twitter", link: "https://twitter.com/YamikaDesu" },
	bluesky: { name: "Bluesky", icon: "bluesky", link: "https://bsky.app/profile/yamikadesu.com" },
	telegram: { name: "Telegram", icon: "telegram", link: "https://t.me/yamipalace" },
	instagram: { name: "Instagram", icon: "instagram", link: "https://www.instagram.com/yamikadesu" },
	tiktok: { name: "TikTok", icon: "tiktok", link: "https://www.tiktok.com/@yamikadesu" },
	patreon: { name: "Patreon", icon: "patreon", link: "https://www.patreon.com/YamikaDesu" },
	kofi: { name: "Ko-fi", icon: "ko-fi", link: "https://ko-fi.com/yamikadesu" },
};

const platformKeys = ["youtube", "spotify", "apple"];

const speakerIcons = {
	normal: `<path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v8.06c1.48-.74 2.5-2.26 2.5-4.03zM3 9v6h4l5 5V4L7 9H3z"/>`,
	muted: `<path d="M3 9v6h4l5 5V4L7 9H3z"/>`,
};

const volumeKey = "yamikadesu-volume";

const prefetchData = [
	"index.html",
	"about.html",
	"music.html",
	"yamiproject.html",
	"assets/css/home.css",
	"assets/css/about.css",
	"assets/css/music.css",
	"assets/css/project.css",
	"assets/css/latestRelease.css",
	"assets/js/releases.js",
	"assets/js/latestRelease.js",
	"assets/js/music.js",
	"assets/js/characters.js",
	"assets/js/project.js",
	"assets/images/hero.jpg",
	"assets/images/yami-badge.webp",
	"assets/images/hearts/pink.png",
];

const coverNames = [
	"anima-memoria",
	"anima-euphoria",
	"dreams",
	"estrellita-radiante",
	"summer-sunrise",
	"a-star-in-the-sky",
	"nana-de-los-lirios",
	"parasites",
	"limitless-skies",
	"collapsed-palace",
	"my-anima",
	"we-will-meet-again",
	"driving-into-starlight",
];

const characterNames = ["envy", "gluttony", "greed", "lucero", "lust", "pride", "sloth", "wrath", "lux", "khaos", "yami", "ego"];

const revealStagger = 125;
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const nextRevealTimes = new WeakMap();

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

function createIcon(name) {
	const icon = createElement("span", "icon");
	icon.innerHTML = `<svg aria-hidden="true"><use href="assets/icons.svg#${name}"></use></svg>`;
	return icon;
}

function createSocialLink(key, link) {
	const social = socialData[key];
	const element = createElement("a", `is-${key}`);
	element.href = link || social.link;
	element.target = "_blank";
	element.rel = "noopener";
	element.title = social.name;
	element.appendChild(createIcon(social.icon));
	return element;
}

function renderSocialIcons() {
	document.querySelectorAll("[data-social]").forEach((list) => {
		list.dataset.social.split(" ").forEach((key) => {
			const listItem = createElement("li");
			listItem.appendChild(createSocialLink(key));
			list.appendChild(listItem);
		});
	});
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
	window.addEventListener("load", () => setTimeout(callback, 1000), { once: true });
}

function prefetchSite() {
	prefetchFiles(prefetchData
		.concat(coverNames.map((name) => `assets/images/covers/${name}.jpg`))
		.concat(characterNames.map((name) => `assets/project/characters/${name}.webp`)));
}

document.getElementById("theme-toggle").addEventListener("click", toggleTheme);
document.getElementById("language-toggle").addEventListener("click", toggleLanguage);
translatePage();
renderSocialIcons();
observeReveal();
afterLoad(prefetchSite);
