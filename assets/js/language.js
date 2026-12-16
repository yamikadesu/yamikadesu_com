const languageKey = "yamikadesu-language";
const languageCodes = ["en", "es"];
const languageMotion = {
	duration: 600,
	margin: 120,
	named: ".site-nav > a, .site-tools, main h1, main h2, main p, main li, main figure, main .button, main .back-link, .roles span, .link-group-title, .site-footer li",
	texts: "[data-text], [data-html], [data-date], .character-quote",
	easing: "cubic-bezier(0.22, 1, 0.36, 1)",
	selector: ".site-header a, .site-header button, main h1, main h2, main p, main li, main a, main button, main blockquote, main figure, main img, main span, .site-footer p, .site-footer li",
};

const textData = {};

const textLoads = {};

let languageTarget = "";

function loadTexts(language) {
	if (!textLoads[language]) {
		textLoads[language] = fetch(new URL(`assets/lang/${language}.json`, document.baseURI))
			.then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
			.then((texts) => {
				textData[language] = texts;
			})
			.catch(() => {
				delete textLoads[language];
			});
	}
	return textLoads[language];
}

function getBrowserLanguage() {
	const languages = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "en"];
	return languages.map((language) => language.toLowerCase().split("-")[0]).find((language) => languageCodes.includes(language)) || "en";
}

function getStoredLanguage() {
	try {
		return localStorage.getItem(languageKey);
	} catch (error) {
		return null;
	}
}

function getLanguage() {
	const language = getStoredLanguage();
	return languageCodes.includes(language) ? language : getBrowserLanguage();
}

function hasText(key) {
	return key in (textData[document.documentElement.lang] || {}) || key in (textData.en || {});
}

function getText(key, values = {}) {
	const texts = textData[document.documentElement.lang] || {};
	const text = key in texts ? texts[key] : (textData.en || {})[key];
	if (text === undefined) return "";
	return typeof text === "string" ? text.replace(/\{(\w+)\}/g, (match, name) => values[name] ?? "") : text;
}

function getTextValues(element) {
	return {
		name: element.dataset.name,
		date: element.dataset.date ? formatDate(element.dataset.date) : "",
	};
}

function translatePage(root = document) {
	root.querySelectorAll("[data-text]").forEach((element) => {
		if (hasText(element.dataset.text)) element.textContent = getText(element.dataset.text, getTextValues(element));
	});
	root.querySelectorAll("[data-date]:not([data-text])").forEach((element) => { element.textContent = formatDate(element.dataset.date); });
	root.querySelectorAll("[data-html]").forEach((element) => {
		if (!hasText(element.dataset.html)) return;
		const filled = new Map([...element.querySelectorAll("a[data-song], a[data-person]")].filter((link) => link.textContent).map((link) => [link.dataset.song || link.dataset.person, link]));
		element.innerHTML = getText(element.dataset.html);
		element.querySelectorAll("a[data-song], a[data-person]").forEach((link) => {
			const id = link.dataset.song || link.dataset.person;
			const old = filled.get(id);
			if (!old || link.textContent) return;
			filled.delete(id);
			link.replaceWith(old);
		});
	});
	root.querySelectorAll("[data-label]").forEach((element) => {
		if (hasText(element.dataset.label)) element.setAttribute("aria-label", getText(element.dataset.label, getTextValues(element)));
	});
	root.querySelectorAll("[data-alt]").forEach((element) => {
		if (hasText(element.dataset.alt)) element.alt = getText(element.dataset.alt);
	});
	if (root === document) document.documentElement.classList.remove("is-translating");
}

function isNearView(rect) {
	return rect.width > 0 && rect.bottom > -languageMotion.margin && rect.top < window.innerHeight + languageMotion.margin;
}

function measureLayout() {
	const layout = new Map();
	document.querySelectorAll(languageMotion.selector).forEach((element) => {
		const rect = element.getBoundingClientRect();
		if (isNearView(rect)) layout.set(element, rect);
	});
	return layout;
}

function animateLayout(layout) {
	const shifts = new Map();
	layout.forEach((rect, element) => {
		const current = element.getBoundingClientRect();
		shifts.set(element, { x: rect.left - current.left, y: rect.top - current.top });
	});

	shifts.forEach((shift, element) => {
		let parent = element.parentElement;
		while (parent && !shifts.has(parent)) parent = parent.parentElement;
		const base = parent ? shifts.get(parent) : { x: 0, y: 0 };
		const x = shift.x - base.x;
		const y = shift.y - base.y;
		if (Math.abs(x) < 0.5 && Math.abs(y) < 0.5) return;
		element.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: "translate(0, 0)" }], {
			duration: languageMotion.duration,
			easing: languageMotion.easing,
		});
	});
}

function nameMovingElements() {
	const elements = Array.from(document.querySelectorAll(`${languageMotion.named}, ${languageMotion.texts}`))
		.filter((element) => isNearView(element.getBoundingClientRect()));

	elements.forEach((element, index) => {
		element.style.viewTransitionName = `language-${index}`;
		element.style.viewTransitionClass = element.matches(languageMotion.texts) ? "language-text" : "language-move";
	});
	return elements;
}

function syncLanguage(event) {
	const language = getLanguage();
	if (!event.persisted || language === document.documentElement.lang) return;
	loadTexts(language).then(() => {
		if (!textData[language]) return;
		document.documentElement.lang = language;
		translatePage();
		document.dispatchEvent(new Event("translate"));
	});
}

function saveLanguage(language) {
	try {
		if (language === getBrowserLanguage()) {
			localStorage.removeItem(languageKey);
		} else {
			localStorage.setItem(languageKey, language);
		}
	} catch (error) {
		return;
	}
}

function applyLanguage(language) {
	saveLanguage(language);
	document.documentElement.lang = language;
	translatePage();
	document.dispatchEvent(new Event("translate"));
}

function toggleLanguage() {
	const current = languageTarget || document.documentElement.lang;
	const language = languageCodes[(languageCodes.indexOf(current) + 1) % languageCodes.length];
	languageTarget = language;
	loadTexts(language).then(() => {
		if (languageTarget !== language) return;
		languageTarget = "";
		if (textData[language]) switchLanguage(language);
	});
}

function switchLanguage(language) {
	if (reducedMotion) {
		applyLanguage(language);
		return;
	}

	if (!document.startViewTransition) {
		const layout = measureLayout();
		applyLanguage(language);
		animateLayout(layout);
		return;
	}

	const named = nameMovingElements();
	document.documentElement.classList.add("is-switching");
	document.startViewTransition(() => applyLanguage(language)).finished.finally(() => {
		named.forEach((element) => {
			element.style.viewTransitionName = "";
			element.style.viewTransitionClass = "";
		});
		document.documentElement.classList.remove("is-switching");
	});
}

document.documentElement.lang = getLanguage();
document.documentElement.classList.toggle("is-translating", document.documentElement.lang !== "en");
const languageReady = Promise.all([loadTexts("en"), loadTexts(document.documentElement.lang)]).then(() => {
	if (!textData[document.documentElement.lang]) document.documentElement.lang = "en";
	languageCodes.forEach(loadTexts);
});
window.addEventListener("pageshow", syncLanguage);
