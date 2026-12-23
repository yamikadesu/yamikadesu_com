import { initProject } from "../pages/project.js?v=060b6ac3";
import { getText, languageReady, translatePage } from "./language.js?v=f72adf9a";
import { setRouter } from "./hooks.js?v=8071e840";
import { focusHeading, forgetReveal, getPageStyles, hideTooltip, observeReveal, restoreScroll } from "./main.js?v=ca7c558b";
import { fadeSkyLines } from "./sky.js?v=897cd44f";
import { closePreviewPanel } from "../player/player.js?v=8d530a4b";
import { songsReady } from "../data/releases.js?v=bf387c88";
import { fillLinks, peopleReady, renderSocialIcons } from "../data/people.js?v=bfdd0750";
import { charactersReady } from "../data/characters.js?v=a49b7938";
import { initRelease } from "../pages/play.js?v=4471e01d";
import { getMusicHash, initMusic, renderHomeRelease } from "../pages/music.js?v=c1a5f7e5";

function initHome(signal) {
	initRelease(signal);
	renderHomeRelease();
}

const pageInits = {
	home: initHome,
	music: initMusic,
	project: initProject,
};

const pageNeeds = {
	home: [songsReady, peopleReady],
	about: [songsReady, peopleReady],
	music: [songsReady, charactersReady, peopleReady],
	project: [charactersReady, peopleReady],
};

const dataReady = Promise.all([languageReady, songsReady, charactersReady, peopleReady]);

const pageHashes = {
	music: getMusicHash,
};

const pageLeaveTime = 150;
const pageWait = 10000;
const scrollSaveDelay = 250;
const scrollSaveLimit = 50;
const scrollSaveWindow = 30000;
const styleLoads = new WeakMap();

let pageController = null;
let navigationId = 0;
let scrollSaveTimer = 0;
let scrollSaveTimes = [];
let isPageStarted = false;
let currentPath = getPagePath(location.pathname);

function getPagePath(path) {
	return path.replace(/\/index\.html$/, "/");
}

function getPageUrl(url) {
	const target = new URL(url, location.href);
	target.pathname = getPagePath(target.pathname);
	return target.href;
}

function getPageHeading(root) {
	function isShown(heading) {
		return heading.getClientRects().length > 0;
	}

	return [...root.querySelectorAll("h1")].find(isShown) || [...root.querySelectorAll("h2")].find(isShown) || null;
}

function startPage() {
	const init = pageInits[document.body.dataset.page];
	closePreviewPanel();
	fillLinks();
	pageController = new AbortController();
	if (init) init(pageController.signal);
}

function isPageAtLocation() {
	return getPagePath(location.pathname) === currentPath;
}

function cancelNavigation() {
	navigationId++;
	document.querySelector("main").classList.remove("is-leaving");
	document.querySelectorAll("link[data-pending]").forEach((link) => link.remove());
}

function saveScroll() {
	if (!isPageStarted || !isPageAtLocation() || (history.state && history.state.scroll === window.scrollY)) return false;
	history.replaceState({ ...history.state, scroll: window.scrollY }, "");
	return true;
}

function saveScrollLater() {
	const now = performance.now();
	scrollSaveTimes = scrollSaveTimes.filter((time) => now - time < scrollSaveWindow);
	if (scrollSaveTimes.length < scrollSaveLimit && saveScroll()) scrollSaveTimes.push(now);
}

function followLocation() {
	if (!isPageAtLocation()) navigate(location.href, true);
}

function isRouterActive() {
	return location.protocol !== "file:" && !document.getElementById("page").inert;
}

function isPlainClick(event) {
	return !event.defaultPrevented && event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

function isRoutable(link, event) {
	if (!isRouterActive() || link.getAttribute("href").startsWith("#") || !isPlainClick(event)) return false;
	return !link.target && !link.hasAttribute("download") && link.origin === location.origin;
}

function loadStyles(nextDocument) {
	const hrefs = getPageStyles(nextDocument);
	const links = [...document.querySelectorAll("link[data-page-style]")];

	return Promise.all(hrefs.map((href) => {
		const current = links.find((link) => link.getAttribute("href") === href);
		if (current) return styleLoads.get(current);
		const link = document.createElement("link");
		link.rel = "stylesheet";
		link.href = href;
		link.media = "print";
		link.dataset.pageStyle = "";
		link.dataset.pending = nextDocument.querySelector(`link[data-page-style][href="${href}"]`).getAttribute("media") || "";
		const load = new Promise((resolve, reject) => {
			link.addEventListener("load", resolve, { once: true });
			link.addEventListener("error", () => {
				link.remove();
				reject(new Error("style"));
			}, { once: true });
		});
		styleLoads.set(link, load);
		document.head.appendChild(link);
		return load;
	})).then(() => hrefs);
}

function applyStyles(hrefs) {
	document.querySelectorAll("link[data-page-style]").forEach((link) => {
		if (!hrefs.includes(link.getAttribute("href"))) {
			link.remove();
		} else if (link.hasAttribute("data-pending")) {
			if (link.dataset.pending) link.media = link.dataset.pending;
			else link.removeAttribute("media");
			link.removeAttribute("data-pending");
		}
	});
}

function swapPage(nextDocument, hrefs, scroll) {
	const main = document.querySelector("main");
	const nextMain = nextDocument.querySelector("main");
	const title = document.querySelector("title");
	const nextTitle = nextDocument.querySelector("title");
	const nextActive = nextDocument.querySelector(".site-nav a[aria-current]");

	pageController.abort();
	fadeSkyLines();
	hideTooltip();
	forgetReveal(main);
	translatePage(nextMain);

	document.querySelectorAll("[data-page-only]").forEach((element) => element.remove());
	const pageOnly = [...nextDocument.querySelectorAll("[data-page-only]")];
	pageOnly.forEach((element) => translatePage(element));
	document.getElementById("page").after(...pageOnly);
	if (!nextDocument.querySelector("base")) document.querySelectorAll("base").forEach((base) => base.remove());
	const skipLink = nextDocument.querySelector(".skip-link");
	if (skipLink && !document.querySelector(".skip-link")) {
		skipLink.textContent = getText(skipLink.dataset.text);
		document.getElementById("page").prepend(skipLink);
	}
	main.replaceWith(nextMain);
	applyStyles(hrefs);

	document.querySelectorAll(".site-nav a").forEach((link) => {
		if (nextActive && link.getAttribute("href") === nextActive.getAttribute("href")) {
			link.setAttribute("aria-current", "page");
		} else {
			link.removeAttribute("aria-current");
		}
	});
	if (nextTitle.dataset.text) {
		title.dataset.text = nextTitle.dataset.text;
	} else {
		delete title.dataset.text;
	}
	document.title = nextTitle.dataset.text ? getText(nextTitle.dataset.text) : nextTitle.textContent;
	document.body.dataset.page = nextDocument.body.dataset.page;
	window.scrollTo({ top: 0, behavior: "instant" });
	observeReveal(nextMain);
	startPage();
	focusHeading(getPageHeading(nextMain));
	if (!scroll) return;
	window.scrollTo({ top: scroll, behavior: "instant" });
	requestAnimationFrame(() => window.scrollTo({ top: scroll, behavior: "instant" }));
}

function loadPage(url, isHistory) {
	if (isHistory) {
		location.reload();
		return;
	}
	location.href = url;
}

function failAfterWait(signal) {
	return new Promise((resolve, reject) => signal.addEventListener("abort", () => reject(new Error("wait")), { once: true }));
}

async function navigate(url, isHistory) {
	const id = ++navigationId;
	const scroll = isHistory && history.state ? Number(history.state.scroll) || 0 : 0;
	clearTimeout(scrollSaveTimer);
	const isReady = await Promise.all([pageReady, dataReady]).then(() => true, () => false);
	if (id !== navigationId || !isRouterActive()) return;
	if (!isReady) {
		loadPage(url, isHistory);
		return;
	}
	const leaving = new Promise((resolve) => setTimeout(resolve, pageLeaveTime));
	const waiting = new AbortController();
	let waitTimer = setTimeout(() => waiting.abort(), pageWait);

	document.querySelector("main").classList.add("is-leaving");

	try {
		const response = await fetch(url, { signal: waiting.signal });
		if (!response.ok) throw new Error(response.statusText);
		const nextDocument = new DOMParser().parseFromString(await response.text(), "text/html");
		if (id !== navigationId) return;
		clearTimeout(waitTimer);
		waitTimer = setTimeout(() => waiting.abort(), pageWait);
		const hrefs = await Promise.race([loadStyles(nextDocument), failAfterWait(waiting.signal)]);
		clearTimeout(waitTimer);
		await leaving;
		if (id !== navigationId) return;
		if (!isRouterActive()) {
			cancelNavigation();
			return;
		}
		if (!isHistory) {
			saveScroll();
			history.pushState(null, "", getPageUrl(url));
		}
		currentPath = getPagePath(location.pathname);
		swapPage(nextDocument, hrefs, scroll);
	} catch (error) {
		if (id === navigationId) loadPage(url, isHistory);
	} finally {
		clearTimeout(waitTimer);
	}
}

document.addEventListener("click", (event) => {
	const link = event.target.closest("a[href]");
	if (link && link.classList.contains("skip-link") && isPlainClick(event)) {
		event.preventDefault();
		const heading = getPageHeading(document.querySelector("main"));
		focusHeading(heading);
		if (heading) heading.scrollIntoView({ block: "nearest" });
		return;
	}
	if (link && isPlainClick(event)) {
		clearTimeout(scrollSaveTimer);
		saveScroll();
	}
	if (link && link.getAttribute("href").startsWith("#") && !isPageAtLocation() && isRouterActive() && isPlainClick(event)) {
		cancelNavigation();
		history.pushState(null, "", currentPath);
		return;
	}
	if (!link || !isRoutable(link, event)) return;
	event.preventDefault();
	const path = getPagePath(link.pathname);

	if (path === currentPath && !link.hash) {
		cancelNavigation();
		const target = new URL(getPageUrl(link.href));
		const getHash = pageHashes[document.body.dataset.page];
		target.hash = getHash ? getHash() : "";
		if (target.href !== getPageUrl(location.href)) {
			clearTimeout(scrollSaveTimer);
			saveScroll();
			history.pushState(null, "", target.href);
			window.dispatchEvent(new HashChangeEvent("hashchange"));
		}
		window.scrollTo({ top: 0, behavior: "smooth" });
		return;
	}

	if (path !== currentPath && path === getPagePath(location.pathname)) {
		history.replaceState(null, "", getPageUrl(link.href));
		navigate(location.href, true);
		return;
	}

	navigate(link.href, false);
});

window.addEventListener("pageshow", (event) => {
	if (event.persisted) cancelNavigation();
});

window.addEventListener("scroll", () => {
	clearTimeout(scrollSaveTimer);
	scrollSaveTimer = setTimeout(saveScrollLater, scrollSaveDelay);
}, { passive: true });

window.addEventListener("popstate", () => {
	clearTimeout(scrollSaveTimer);
	if (isPageAtLocation()) {
		cancelNavigation();
		restoreScroll();
		return;
	}
	if (!isRouterActive()) {
		location.reload();
		return;
	}
	navigate(location.href, true);
});

peopleReady.then(renderSocialIcons);

history.scrollRestoration = "manual";

const pageReady = Promise.all([languageReady, ...(pageNeeds[document.body.dataset.page] || [])]).then(startPage);

pageReady.then(() => {
	isPageStarted = true;
	restoreScroll();
});

setRouter({
	followLocation,
	isPageAtLocation,
});
