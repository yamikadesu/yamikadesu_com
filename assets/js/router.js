const pageInits = {
	home: initRelease,
	music: initMusic,
	project: initProject,
};

const pageLeaveTime = 150;

let pageController = null;
let navigationId = 0;
let currentPath = location.pathname;

function startPage() {
	const init = pageInits[document.body.dataset.page];
	fillLinks();
	pageController = new AbortController();
	if (init) init(pageController.signal);
}

function isRouterActive() {
	return location.protocol !== "file:" && !document.getElementById("page").inert;
}

function isRoutable(link, event) {
	if (!isRouterActive() || link.getAttribute("href").startsWith("#")) return false;
	if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return false;
	return !link.target && !link.hasAttribute("download") && link.origin === location.origin;
}

function loadStyles(nextDocument) {
	const hrefs = Array.from(nextDocument.querySelectorAll("link[data-page-style]"), (link) => link.getAttribute("href"));
	const currentHrefs = Array.from(document.querySelectorAll("link[data-page-style]"), (link) => link.getAttribute("href"));

	return Promise.all(hrefs.filter((href) => !currentHrefs.includes(href)).map((href) => new Promise((resolve) => {
		const link = document.createElement("link");
		link.rel = "stylesheet";
		link.href = href;
		link.dataset.pageStyle = "";
		link.addEventListener("load", resolve, { once: true });
		link.addEventListener("error", resolve, { once: true });
		document.head.appendChild(link);
	}))).then(() => hrefs);
}

function removeStyles(hrefs) {
	document.querySelectorAll("link[data-page-style]").forEach((link) => {
		if (!hrefs.includes(link.getAttribute("href"))) link.remove();
	});
}

function swapPage(nextDocument, hrefs) {
	const main = document.querySelector("main");
	const nextMain = nextDocument.querySelector("main");
	const nextTitle = nextDocument.querySelector("title");
	const nextActive = nextDocument.querySelector(".site-nav a.is-active");

	pageController.abort();
	fadeSkyLines();
	hideTooltip();
	queryAll(main, "[data-reveal], [data-stagger] > *").forEach((element) => revealObserver.unobserve(element));
	translatePage(nextMain);

	document.querySelectorAll("[data-page-only]").forEach((element) => element.remove());
	const pageOnly = [...nextDocument.querySelectorAll("[data-page-only]")];
	pageOnly.forEach((element) => translatePage(element));
	document.getElementById("page").after(...pageOnly);
	main.replaceWith(nextMain);
	removeStyles(hrefs);

	document.querySelectorAll(".site-nav a").forEach((link) => {
		link.classList.toggle("is-active", Boolean(nextActive) && link.getAttribute("href") === nextActive.getAttribute("href"));
	});
	document.title = nextTitle.dataset.text ? getText(nextTitle.dataset.text) : nextTitle.textContent;
	document.body.dataset.page = nextDocument.body.dataset.page;
	window.scrollTo({ top: 0, behavior: "instant" });
	observeReveal(nextMain);
	startPage();
}

async function navigate(url, isHistory) {
	const id = ++navigationId;
	const isReady = await pageReady.then(() => true, () => false);
	if (id !== navigationId || !isRouterActive()) return;
	if (!isReady) {
		location.href = url;
		return;
	}
	const leaving = new Promise((resolve) => setTimeout(resolve, pageLeaveTime));

	document.querySelector("main").classList.add("is-leaving");

	try {
		const response = await fetch(url);
		if (!response.ok) throw new Error(response.statusText);
		const nextDocument = new DOMParser().parseFromString(await response.text(), "text/html");
		const hrefs = await loadStyles(nextDocument);
		await leaving;
		if (id !== navigationId || !isRouterActive()) return;
		if (!isHistory) history.pushState(null, "", url);
		currentPath = location.pathname;
		swapPage(nextDocument, hrefs);
	} catch (error) {
		if (id === navigationId) location.href = url;
	}
}

document.addEventListener("click", (event) => {
	const link = event.target.closest("a[href]");
	if (!link || !isRoutable(link, event)) return;
	event.preventDefault();

	if (link.pathname === location.pathname && !link.hash) {
		window.scrollTo({ top: 0, behavior: "smooth" });
		return;
	}

	navigate(link.href, false);
});

window.addEventListener("popstate", () => {
	if (location.pathname === currentPath) return;
	if (!isRouterActive()) {
		location.reload();
		return;
	}
	navigate(location.href, true);
});

peopleReady.then(renderSocialIcons);

const pageReady = Promise.all([languageReady, songsReady, charactersReady, peopleReady]).then(startPage);
