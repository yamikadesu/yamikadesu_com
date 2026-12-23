import "./hooks.js?v=8071e840";
import { languageReady, toggleLanguage, translatePage } from "./language.js?v=f72adf9a";

const platformKeys = ["youtube", "spotify", "apple"];

const revealStagger = 125;
const tooltipDelay = 350;
const tooltipGap = 8;

const nextRevealTimes = new WeakMap();
const tooltip = document.createElement("div");
const touchQuery = window.matchMedia("(hover: none) and (pointer: coarse)");
const focusVisibleSelector = CSS.supports("selector(:focus-visible)") ? ":focus-visible" : ":focus";
const hasFocusVisible = focusVisibleSelector !== ":focus";

let tooltipTarget = null;
let lastPointerType = "";
let isTabbing = false;
let tooltipTimer = null;
let tooltipFrame = 0;

export const revealObserver = new IntersectionObserver((entries) => {
	const now = performance.now();

	entries.forEach((entry) => {
		if (!entry.isIntersecting || !entry.target.isConnected) return;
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

export function getPointerDistance(start, point) {
	return Math.hypot(point.clientX - start.x, point.clientY - start.y);
}

export function createElement(tag, className, text) {
	const element = document.createElement(tag);
	if (className) element.className = className;
	if (text) element.textContent = text;
	return element;
}

export function getSongFile(name) {
	return name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['’]/g, "").split(/[^A-Za-z0-9]+/).filter(Boolean).map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join("");
}

function markMissingImage(image) {
	if (image instanceof HTMLImageElement && image.getAttribute("src")) image.classList.add("is-missing");
}

export function createIcon(name) {
	const icon = createElement("span", "icon");
	icon.innerHTML = `<svg aria-hidden="true"><use href="assets/images/icons.svg#${name}"></use></svg>`;
	return icon;
}

export function getSongPlatforms(item) {
	return platformKeys.filter((key) => item[key]);
}

export function focusHeading(heading) {
	if (!heading) return;
	heading.tabIndex = -1;
	heading.focus({ preventScroll: true });
}

export function queryAll(container, selector) {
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

export function observeReveal(container = document) {
	queryAll(container, "[data-stagger]").forEach((list) => {
		nextRevealTimes.delete(list);
		Array.from(list.children).forEach(watchReveal);
	});

	queryAll(container, "[data-reveal]").forEach((element) => {
		if (element.dataset.delay) element.style.setProperty("--delay", `${element.dataset.delay}ms`);
		watchReveal(element);
	});
}

export function revealInstantly(container) {
	container.classList.add("is-instant");
	queryAll(container, "[data-reveal], [data-stagger] > *").forEach((element) => {
		revealObserver.unobserve(element);
		element.classList.add("is-visible");
	});
	void container.offsetWidth;
	container.classList.remove("is-instant");
}

export function forgetReveal(container) {
	queryAll(container, "[data-reveal], [data-stagger] > *").forEach((element) => revealObserver.unobserve(element));
}

export function resetReveal(container) {
	queryAll(container, "[data-reveal], [data-stagger] > *").forEach((element) => {
		revealObserver.unobserve(element);
		element.classList.remove("is-visible");
	});
	void container.offsetWidth;
	observeReveal(container);
}

const prefetchedFiles = new Set();

function canPrefetch() {
	const connection = navigator.connection;
	return !connection || (!connection.saveData && !/2g$/.test(connection.effectiveType || ""));
}

export function prefetchFiles(urls) {
	if (!canPrefetch()) return;
	urls.filter((url) => url && !prefetchedFiles.has(url)).forEach((url) => {
		prefetchedFiles.add(url);
		const link = document.createElement("link");
		link.rel = "prefetch";
		link.href = url;
		document.head.appendChild(link);
	});
}

export function warmImages(urls) {
	if (!canPrefetch()) return;
	urls.forEach((url) => {
		const image = new Image();
		image.decoding = "async";
		image.src = url;
	});
}

export function afterLoad(callback) {
	if (document.readyState === "complete") {
		setTimeout(callback, 1000);
		return;
	}
	window.addEventListener("load", () => setTimeout(callback, 1000), { once: true });
}

export function getPageStyles(pageDocument) {
	return Array.from(pageDocument.querySelectorAll("link[data-page-style]"), (link) => link.getAttribute("href"));
}

function prefetchSite() {
	if (!canPrefetch()) return;
	const loaded = getPageStyles(document);
	document.querySelectorAll(".site-nav a").forEach((link) => {
		fetch(link.href, { priority: "low" })
			.then((response) => (response.ok ? response.text() : ""))
			.then((html) => prefetchFiles(getPageStyles(new DOMParser().parseFromString(html, "text/html")).filter((href) => !loaded.includes(href))))
			.catch(() => {});
	});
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

function isTouchInput() {
	return touchQuery.matches || lastPointerType === "touch";
}

export function getInputKey(key) {
	return isTouchInput() ? `${key}Touch` : key;
}

function setPointerType(type) {
	const wasTouch = isTouchInput();
	lastPointerType = type;
	if (isTouchInput() !== wasTouch) document.dispatchEvent(new Event("inputchange"));
}

export function isFocusVisible(element) {
	return element.matches(focusVisibleSelector) && (hasFocusVisible || isTabbing);
}

export function restoreScroll() {
	if (!history.state || !("scroll" in history.state)) return;
	const scroll = Number(history.state.scroll) || 0;
	window.scrollTo({ top: scroll, behavior: "instant" });
	requestAnimationFrame(() => window.scrollTo({ top: scroll, behavior: "instant" }));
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

export function hideTooltip() {
	clearTimeout(tooltipTimer);
	cancelAnimationFrame(tooltipFrame);
	tooltipTarget = null;
	tooltip.classList.remove("is-visible");
}

tooltip.className = "tooltip";
tooltip.setAttribute("aria-hidden", "true");
document.body.appendChild(tooltip);

document.addEventListener("pointerover", (event) => {
	const element = event.target.closest("[data-tooltip]");
	if (event.pointerType !== "mouse" || !element || element === tooltipTarget) return;
	clearTimeout(tooltipTimer);
	tooltipTimer = setTimeout(() => showTooltip(element), tooltipDelay);
});

document.addEventListener("pointerout", (event) => {
	const element = event.target.closest("[data-tooltip]");
	if (element && !element.contains(event.relatedTarget)) hideTooltip();
});

document.addEventListener("focusin", (event) => {
	const element = event.target.closest("[data-tooltip]");
	if (element && isFocusVisible(element)) showTooltip(element);
});

document.addEventListener("focusout", hideTooltip);
document.addEventListener("pointerdown", hideTooltip);
document.addEventListener("pointerdown", (event) => setPointerType(event.pointerType), { capture: true, passive: true });
document.addEventListener("pointerdown", () => {
	isTabbing = false;
}, { capture: true, passive: true });
document.addEventListener("keydown", (event) => {
	if (event.key === "Tab") isTabbing = true;
}, { capture: true, passive: true });
touchQuery.addEventListener("change", () => document.dispatchEvent(new Event("inputchange")));
window.addEventListener("scroll", hideTooltip, { passive: true });
document.addEventListener("translate", () => {
	if (tooltipTarget) showTooltip(tooltipTarget);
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
