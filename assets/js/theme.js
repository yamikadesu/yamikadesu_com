const themeKey = "yamikadesu-theme";
const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

function getSystemTheme() {
	return darkQuery.matches ? "dark" : "light";
}

function getStoredTheme() {
	try {
		return localStorage.getItem(themeKey);
	} catch (error) {
		return null;
	}
}

function applyTheme() {
	document.documentElement.dataset.theme = getStoredTheme() || getSystemTheme();
}

function toggleTheme() {
	const theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
	try {
		if (theme === getSystemTheme()) {
			localStorage.removeItem(themeKey);
		} else {
			localStorage.setItem(themeKey, theme);
		}
	} catch (error) {
		document.documentElement.dataset.theme = theme;
		return;
	}
	applyTheme();
}

darkQuery.addEventListener("change", applyTheme);
applyTheme();
