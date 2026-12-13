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

const textData = {
	en: {
		home: "Home",
		about: "About",
		music: "Music",
		changeLanguage: "Change language",
		toggleTheme: "Toggle dark mode",
		heroAlt: "Yami playing the guitar",
		roleMusic: "Music Producer",
		roleGames: "Game Developer",
		roleEngine: "Engine Programmer",
		heroHint: "Press the <strong>Play</strong> button to enjoy an audiovisual experience!",
		myMusic: "My Music",
		mySocial: "My Social Media",
		supportMe: "Support Me",
		aboutTitle: "About · YamikaDesu",
		aboutIntro: "Hi! I'm Yami, a Spanish music producer and programmer who loves to create cute songs.",
		aboutMusic: "Since 2020 I have been producing music, exploring different genres to keep improving. Some of my notable tracks are <a href=\"https://www.youtube.com/watch?v=dbTAHNilLw0\" target=\"_blank\" rel=\"noopener\">Parasites</a>, <a href=\"https://www.youtube.com/watch?v=C6lXttGfy2k\" target=\"_blank\" rel=\"noopener\">Collapsed Palace</a> and <a href=\"https://www.youtube.com/watch?v=zidZRMA4XK4\" target=\"_blank\" rel=\"noopener\">Estrellita Radiante</a>. My dream is to create music that touches people's hearts and conveys a variety of emotions.",
		aboutAlbum: "I also took part in <a href=\"https://en.wikifur.com/wiki/Our_Summer_Dreams_(album)\" target=\"_blank\" rel=\"noopener\">Our Summer Dreams</a>, a collaborative album with <a href=\"https://en.wikifur.com/wiki/YonKaGor\" target=\"_blank\" rel=\"noopener\">YonKaGor</a> and other furry musicians, with my song <a href=\"https://www.youtube.com/watch?v=eJ_QEjIQ-0E\" target=\"_blank\" rel=\"noopener\">Driving Into Starlight</a>.",
		aboutProject: "Most of my songs are part of <a href=\"yamiproject.html\">Yami's Project</a>, a mini-universe of characters where the deadly sins clash with the light and darkness, with stories told through music.",
		aboutCode: "With over 10 years of experience, I specialize in engine, VR and multiplatform programming. I have developed VR technology and worked on games for different video game companies.",
		musicTitle: "Music · YamikaDesu",
		discography: "Discography",
		latestRelease: "Latest Release",
		comingSoon: "Coming Soon",
		outOn: "Out on {date}",
		listenTo: "Listen to {name}",
		mute: "Mute",
		unmute: "Unmute",
		volume: "Volume",
		effects: "Sound effects",
		effectsOn: "Turn on sound effects",
		effectsOff: "Turn off sound effects",
		pauseSong: "Pause the song",
		restartSong: "Back to the start",
		playSong: "Play the song",
		stopSong: "Stop the song",
		projectText: "Exploring the complexity of human emotions through the music. The deadly sins clash with the light and darkness on a unique story",
		back: "Back",
		songs: "Songs",
		changeHeart: "Change the heart color",
		heartJump: "Back to the heart",
		flashWarning: "Photosensitivity warning: flashing lights ahead",
		months: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
	},
	es: {
		home: "Inicio",
		about: "Sobre mí",
		music: "Música",
		changeLanguage: "Cambiar idioma",
		toggleTheme: "Activar o desactivar el modo oscuro",
		heroAlt: "Yami tocando la guitarra",
		roleMusic: "Producción musical",
		roleGames: "Videojuegos",
		roleEngine: "Motores gráficos",
		heroHint: "¡Pulsa el botón <strong>Play</strong> para disfrutar de una experiencia audiovisual!",
		myMusic: "Mi música",
		mySocial: "Mis redes",
		supportMe: "Apóyame",
		aboutTitle: "Sobre mí · YamikaDesu",
		aboutIntro: "¡Hola! Soy Yami, soy de España y me dedico a la producción musical y a la programación, y me encanta crear canciones bonitas.",
		aboutMusic: "Produzco música desde 2020 y exploro distintos géneros para seguir mejorando. Algunos de mis temas más destacados son <a href=\"https://www.youtube.com/watch?v=dbTAHNilLw0\" target=\"_blank\" rel=\"noopener\">Parasites</a>, <a href=\"https://www.youtube.com/watch?v=C6lXttGfy2k\" target=\"_blank\" rel=\"noopener\">Collapsed Palace</a> y <a href=\"https://www.youtube.com/watch?v=zidZRMA4XK4\" target=\"_blank\" rel=\"noopener\">Estrellita Radiante</a>. Mi sueño es crear música que llegue al corazón de la gente y transmita todo tipo de emociones.",
		aboutAlbum: "También participé en <a href=\"https://en.wikifur.com/wiki/Our_Summer_Dreams_(album)\" target=\"_blank\" rel=\"noopener\">Our Summer Dreams</a>, un álbum colaborativo junto a <a href=\"https://en.wikifur.com/wiki/YonKaGor\" target=\"_blank\" rel=\"noopener\">YonKaGor</a> y otros artistas furry, con mi canción <a href=\"https://www.youtube.com/watch?v=eJ_QEjIQ-0E\" target=\"_blank\" rel=\"noopener\">Driving Into Starlight</a>.",
		aboutProject: "La mayoría de mis canciones forman parte de <a href=\"yamiproject.html\">Yami's Project</a>, un pequeño universo de personajes donde los pecados capitales chocan con la luz y la oscuridad, con historias contadas a través de la música.",
		aboutCode: "Con más de 10 años de experiencia, me especializo también en programación de motores, realidad virtual y multiplataforma. He desarrollado tecnología de realidad virtual y he trabajado en juegos para distintas empresas de videojuegos.",
		musicTitle: "Música · YamikaDesu",
		discography: "Discografía",
		latestRelease: "Último lanzamiento",
		comingSoon: "Próximamente",
		outOn: "Sale el {date}",
		listenTo: "Escuchar {name}",
		mute: "Silenciar",
		unmute: "Activar sonido",
		volume: "Volumen",
		effects: "Efectos de sonido",
		effectsOn: "Activar efectos de sonido",
		effectsOff: "Desactivar efectos de sonido",
		pauseSong: "Pausar la canción",
		restartSong: "Volver al inicio",
		playSong: "Reanudar la canción",
		stopSong: "Parar la canción",
		projectText: "Explorando la complejidad de las emociones humanas a través de la música. Los pecados capitales chocan con la luz y la oscuridad en una historia única",
		back: "Volver",
		songs: "Canciones",
		changeHeart: "Cambiar el color del corazón",
		heartJump: "Volver al corazón",
		flashWarning: "Aviso de fotosensibilidad: se vienen destellos de luz",
		months: ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"],
	},
};

function getBrowserLanguage() {
	const language = (navigator.languages && navigator.languages[0]) || navigator.language || "en";
	return language.toLowerCase().startsWith("es") ? "es" : "en";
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

function getText(key, values = {}) {
	const texts = textData[document.documentElement.lang] || textData.en;
	const text = key in texts ? texts[key] : textData.en[key];
	return typeof text === "string" ? text.replace(/\{(\w+)\}/g, (match, name) => values[name]) : text;
}

function getLocalized(value) {
	return typeof value === "string" ? value : value[document.documentElement.lang] || value.en;
}

function getTextValues(element) {
	return {
		name: element.dataset.name,
		date: element.dataset.date ? formatDate(element.dataset.date) : "",
	};
}

function translatePage(root = document) {
	root.querySelectorAll("[data-text]").forEach((element) => { element.textContent = getText(element.dataset.text, getTextValues(element)); });
	root.querySelectorAll("[data-date]:not([data-text])").forEach((element) => { element.textContent = formatDate(element.dataset.date); });
	root.querySelectorAll("[data-html]").forEach((element) => { element.innerHTML = getText(element.dataset.html); });
	root.querySelectorAll("[data-label]").forEach((element) => element.setAttribute("aria-label", getText(element.dataset.label, getTextValues(element))));
	root.querySelectorAll("[data-alt]").forEach((element) => { element.alt = getText(element.dataset.alt); });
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
	document.documentElement.lang = language;
	translatePage();
	document.dispatchEvent(new Event("translate"));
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
	const language = document.documentElement.lang === "es" ? "en" : "es";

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
window.addEventListener("pageshow", syncLanguage);
