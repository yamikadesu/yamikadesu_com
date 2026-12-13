const heartKey = "yamikadesu-heart";
const heartData = [
	{ name: "pink", color: "" },
	{ name: "magenta", color: "#ff4fe2" },
	{ name: "purple", color: "#d657fe" },
	{ name: "blue", color: "#696eff" },
	{ name: "sky", color: "#84b5ff" },
	{ name: "cyan", color: "#55fffe" },
	{ name: "green", color: "#52ff7e" },
	{ name: "yellow", color: "#feff51" },
	{ name: "orange", color: "#ffa851" },
	{ name: "red", color: "#ff6a50" },
	{ name: "rose", color: "#fec8fe" },
];

const crownIcon = `<svg viewBox="0 -0.5 40 22.5" aria-hidden="true"><path d="M0 22V3.2Q0 1.6 1.5 1.8L11.3 8.1L18.7 0.6Q19.9-0.4 21.1 0.6L28.7 8.1L38.5 1.8Q40 1.6 40 3.2V22Z"/></svg>`;

const heartJumpIcon = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5.5 5 12.5l1.6 1.6 4.3-4.3V19h2.2V9.8l4.3 4.3 1.6-1.6z"/></svg>`;

let heartButton = null;
let heartImage = null;
let heartJump = null;
let heartJumpFrame = 0;

const releaseData = timelineData.concat(musicOnlyData).sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
const releasedData = releaseData.filter((item) => Date.parse(item.date) <= Date.now());
const upcomingData = releaseData.filter((item) => Date.parse(item.date) > Date.now());

function createCover(item, canPreview) {
	const cover = createElement(canPreview ? "button" : "div", "cover");
	const image = createElement("img");

	image.src = item.cover || item.image;
	image.alt = item.name;
	image.decoding = "async";
	cover.appendChild(image);

	if (canPreview) {
		const badge = createElement("span", "cover-badge");
		badge.appendChild(createIcon("media-play"));
		cover.appendChild(badge);
		cover.type = "button";
		cover.dataset.label = "listenTo";
		cover.dataset.name = item.name;
		cover.setAttribute("aria-label", getText("listenTo", { name: item.name }));
		cover.setAttribute("aria-pressed", false);
		cover.addEventListener("click", () => togglePreview(item));
		attachPreviewButton(item, cover);
		return createCoverFrame(cover);
	}

	return cover;
}

function createCoverFrame(cover) {
	const frame = createElement("div", "cover-frame");
	const stop = createElement("button", "cover-stop");

	stop.type = "button";
	stop.dataset.label = "stopSong";
	stop.setAttribute("aria-label", getText("stopSong"));
	stop.appendChild(createIcon("media-stop"));
	stop.addEventListener("click", stopPreview);
	frame.append(cover, stop);
	return frame;
}

function createCrown() {
	const crown = createElement("span", "cover-crown");
	crown.innerHTML = crownIcon;
	return crown;
}

function showCrowns() {
	document.querySelectorAll(".cover-frame").forEach((frame) => {
		const cover = frame.querySelector(".cover[data-audio]");
		const item = cover && releaseData.find((entry) => entry.audio === cover.dataset.audio);
		const crown = frame.querySelector(".cover-crown");
		const isPerfect = isPerfectSong(item);

		if (isPerfect && !crown) frame.appendChild(createCrown());
		if (!isPerfect && crown) crown.remove();
	});
}

function createPlatformList(item, showNames) {
	const list = createElement("ul", showNames ? "platform-links" : "platform-icons");

	platformKeys.filter((key) => item[key]).forEach((key) => {
		const listItem = createElement("li");
		const link = createSocialLink(key, item[key]);

		if (showNames) link.appendChild(createElement("span", "", socialData[key].name));
		listItem.appendChild(link);
		list.appendChild(listItem);
	});

	return list;
}

function renderLatestRelease() {
	const container = document.getElementById("latest-release");
	const isUpcoming = upcomingData.length > 0;
	const item = isUpcoming ? upcomingData[0] : releasedData[releasedData.length - 1];
	const cover = createCover(item, !isUpcoming);
	const info = createElement("div", "latest-info");
	const label = createElement("p", "eyebrow", getText(isUpcoming ? "comingSoon" : "latestRelease"));
	const title = createElement("h2", "latest-title", item.name);
	const date = createElement("p", "latest-date", isUpcoming ? getText("outOn", { date: formatDate(item.date) }) : formatDate(item.date));

	label.dataset.text = isUpcoming ? "comingSoon" : "latestRelease";
	date.dataset.date = item.date;
	if (isUpcoming) date.dataset.text = "outOn";
	cover.querySelector("img").fetchPriority = "high";
	cover.dataset.reveal = "fade-in";
	label.dataset.reveal = "fade-left";
	title.dataset.reveal = "fade-left";
	title.dataset.delay = "250";
	date.dataset.reveal = "fade-left";
	date.dataset.delay = "500";
	info.append(label, title, date);

	if (!isUpcoming) {
		const links = createPlatformList(item, true);
		links.dataset.stagger = "fade-up";
		links.dataset.delay = "750";
		info.appendChild(links);
	}

	container.innerHTML = "";
	container.append(cover, info);
	observeReveal(container);
}

function renderDiscography() {
	const container = document.getElementById("discography");

	container.innerHTML = "";
	releasedData.slice().reverse().forEach((item) => {
		const card = createElement("li", "release-card");
		const date = createElement("p", "release-date", formatDate(item.date));

		date.dataset.date = item.date;
		card.append(createCover(item, true), createElement("p", "release-name", item.name), date, createPlatformList(item, false));
		container.appendChild(card);
	});

	observeReveal(container);
}

function loadHeart() {
	try {
		return Math.max(0, heartData.findIndex((heart) => heart.name === localStorage.getItem(heartKey)));
	} catch (error) {
		return 0;
	}
}

function saveHeart(index) {
	try {
		if (index === 0) {
			localStorage.removeItem(heartKey);
		} else {
			localStorage.setItem(heartKey, heartData[index].name);
		}
	} catch (error) {
		return;
	}
}

function showHeart(index) {
	const heart = heartData[index];
	const divider = heartButton.parentElement;

	heartImage.src = `assets/images/hearts/${heart.name}.png`;
	if (heart.color) {
		divider.style.setProperty("--divider-color", heart.color);
		divider.style.setProperty("--heart-color", heart.color);
	} else {
		divider.style.removeProperty("--divider-color");
		divider.style.removeProperty("--heart-color");
	}
}

function getHeartIndex() {
	return Math.max(0, heartData.findIndex((heart) => heartImage.src.endsWith(`/${heart.name}.png`)));
}

function getHeartColor(step) {
	const heart = heartData[(getHeartIndex() + step) % heartData.length];
	return heart.color || getComputedStyle(document.documentElement).getPropertyValue("--color-pink").trim();
}

function changeHeart() {
	if (!isMusicPlaying() && !isWarming) {
		const index = (getHeartIndex() + 1) % heartData.length;
		showHeart(index);
		saveHeart(index);
	}
	heartButton.classList.remove("is-popping");
	void heartButton.offsetWidth;
	heartButton.classList.add("is-popping");
}

function followHeartJump() {
	heartJumpFrame = 0;
	if (!heartJump || !heartButton) return;
	const heart = heartButton.getBoundingClientRect();
	heartJump.classList.toggle("is-shown", heart.top + heart.height / 2 < window.innerHeight * 0.22);
}

function askHeartJump() {
	if (!heartJumpFrame) heartJumpFrame = requestAnimationFrame(followHeartJump);
}

function jumpToHeart() {
	heartButton.scrollIntoView({ block: "center", behavior: reducedMotion ? "instant" : "smooth" });
}

function initHeartJump(signal) {
	heartJump = createElement("button", "heart-jump");
	heartJump.type = "button";
	heartJump.dataset.label = "heartJump";
	heartJump.setAttribute("aria-label", getText("heartJump"));
	heartJump.innerHTML = heartJumpIcon;
	heartJump.addEventListener("click", jumpToHeart);
	heartButton.closest("main").appendChild(heartJump);
	window.addEventListener("scroll", askHeartJump, { passive: true, signal });
	window.addEventListener("resize", askHeartJump, { signal });
	signal.addEventListener("abort", () => {
		cancelAnimationFrame(heartJumpFrame);
		heartJumpFrame = 0;
		heartJump = null;
	});
	askHeartJump();
}

function refreshReleases() {
	renderLatestRelease();
	renderDiscography();
	showCrowns();
	revealInstantly(document.getElementById("latest-release"));
	revealInstantly(document.getElementById("discography"));
}

function initMusic(signal) {
	heartButton = document.getElementById("heart-button");
	heartImage = heartButton.querySelector("img");
	heartButton.addEventListener("click", changeHeart);
	initRhythm(signal);
	initHeartJump(signal);
	if (isMusicPlaying()) callHeart();
	window.addEventListener("pageshow", (event) => {
		if (event.persisted) refreshReleases();
	}, { signal });

	showHeart(loadHeart());
	renderLatestRelease();
	renderDiscography();
	showCrowns();
	afterLoad(() => warmImages(heartData.map((heart) => `assets/images/hearts/${heart.name}.png`)));
}
