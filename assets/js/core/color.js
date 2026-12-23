import "./main.js?v=ca7c558b";

export function clamp(value) {
	return Math.min(1, Math.max(0, value));
}

export function ease(value) {
	return (1 - Math.cos(Math.PI * value)) / 2;
}

export function hexToRgb(hex) {
	const value = parseInt(hex.slice(1), 16);
	return `${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}`;
}

export function hslToHex(hue, saturation, lightness) {
	const level = lightness / 100;
	const amount = (saturation / 100) * Math.min(level, 1 - level);
	function channel(offset) {
		const step = (((offset + hue / 30) % 12) + 12) % 12;
		return level - amount * Math.max(-1, Math.min(step - 3, 9 - step, 1));
	}
	return `#${[channel(0), channel(8), channel(4)].map((value) => Math.round(value * 255).toString(16).padStart(2, "0")).join("")}`;
}

export function getHue(hex) {
	const [red, green, blue] = hexToRgb(hex).split(", ").map((part) => Number(part) / 255);
	const high = Math.max(red, green, blue);
	const range = high - Math.min(red, green, blue);
	if (range === 0) return 0;
	if (high === red) return (60 * ((green - blue) / range) + 360) % 360;
	if (high === green) return 60 * ((blue - red) / range) + 120;
	return 60 * ((red - green) / range) + 240;
}
