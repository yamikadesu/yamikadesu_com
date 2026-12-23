const themeKey = "yamikadesu-theme";
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function getSystemTheme() {
	return darkQuery.matches ? "dark" : "light";
}

function loadSetting(key) {
	try {
		return localStorage.getItem(key);
	} catch (error) {
		return undefined;
	}
}

function saveSetting(key, value) {
	try {
		if (value === null) {
			localStorage.removeItem(key);
		} else {
			localStorage.setItem(key, value);
		}
		return true;
	} catch (error) {
		return false;
	}
}

function applyTheme() {
	document.documentElement.dataset.theme = loadSetting(themeKey) || getSystemTheme();
}

function toggleTheme() {
	const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
	if (!saveSetting(themeKey, theme === getSystemTheme() ? null : theme)) {
		document.documentElement.dataset.theme = theme;
		return;
	}
	applyTheme();
}

darkQuery.addEventListener("change", applyTheme);
applyTheme();
