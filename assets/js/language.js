const languageKey = "yamikadesu-language";
const languageCodes = ["en", "es"];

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
		stopMusic: "Stop the song",
		projectText: "Exploring the complexity of human emotions through the music. The deadly sins clash with the light and darkness on a unique story",
		back: "Back",
		songs: "Songs",
		changeHeart: "Change the heart color",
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
		aboutIntro: "¡Hola! Soy Yami: me dedico a la producción musical y a la programación desde España, y me encanta crear canciones bonitas.",
		aboutMusic: "Produzco música desde 2020 y exploro distintos géneros para seguir mejorando. Algunos de mis temas más destacados son <a href=\"https://www.youtube.com/watch?v=dbTAHNilLw0\" target=\"_blank\" rel=\"noopener\">Parasites</a>, <a href=\"https://www.youtube.com/watch?v=C6lXttGfy2k\" target=\"_blank\" rel=\"noopener\">Collapsed Palace</a> y <a href=\"https://www.youtube.com/watch?v=zidZRMA4XK4\" target=\"_blank\" rel=\"noopener\">Estrellita Radiante</a>. Mi sueño es crear música que llegue al corazón de la gente y transmita todo tipo de emociones.",
		aboutAlbum: "También participé en <a href=\"https://en.wikifur.com/wiki/Our_Summer_Dreams_(album)\" target=\"_blank\" rel=\"noopener\">Our Summer Dreams</a>, un álbum colaborativo junto a <a href=\"https://en.wikifur.com/wiki/YonKaGor\" target=\"_blank\" rel=\"noopener\">YonKaGor</a> y otros artistas furry, con mi canción <a href=\"https://www.youtube.com/watch?v=eJ_QEjIQ-0E\" target=\"_blank\" rel=\"noopener\">Driving Into Starlight</a>.",
		aboutProject: "La mayoría de mis canciones forman parte de <a href=\"yamiproject.html\">Yami's Project</a>, un pequeño universo de personajes donde los pecados capitales chocan con la luz y la oscuridad, con historias contadas a través de la música.",
		aboutCode: "Con más de 10 años de experiencia, me especializo en programación de motores, realidad virtual y multiplataforma. He desarrollado tecnología de realidad virtual y he trabajado en juegos para distintas empresas de videojuegos.",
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
		stopMusic: "Parar la canción",
		projectText: "Explorando la complejidad de las emociones humanas a través de la música. Los pecados capitales chocan con la luz y la oscuridad en una historia única",
		back: "Volver",
		songs: "Canciones",
		changeHeart: "Cambiar el color del corazón",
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

function translatePage() {
	document.querySelectorAll("[data-text]").forEach((element) => { element.textContent = getText(element.dataset.text); });
	document.querySelectorAll("[data-html]").forEach((element) => { element.innerHTML = getText(element.dataset.html); });
	document.querySelectorAll("[data-label]").forEach((element) => element.setAttribute("aria-label", getText(element.dataset.label)));
	document.querySelectorAll("[data-alt]").forEach((element) => { element.alt = getText(element.dataset.alt); });
	document.documentElement.classList.remove("is-translating");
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

function toggleLanguage() {
	const language = document.documentElement.lang === "es" ? "en" : "es";

	saveLanguage(language);
	document.documentElement.lang = language;
	translatePage();
	document.dispatchEvent(new Event("translate"));
}

document.documentElement.lang = getLanguage();
document.documentElement.classList.toggle("is-translating", document.documentElement.lang !== "en");
window.addEventListener("pageshow", syncLanguage);
