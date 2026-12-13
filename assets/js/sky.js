const maxCanvasPixels = 8300000;
const skyMemoryKey = "yamikadesu-sky";
const interactiveSelector = ".button, .cover, .social-icons a, .platform-links a, .platform-icons a, .site-nav a, .theme-toggle, .back-link, .song-card a, .character-nav a";
const skyBlockers = "img, h1, h2, h3, p, a, button, blockquote, .cover, .roles, .song-name, .rhythm-number";
const skyTextSelector = "h1, h2, h3, p, a, blockquote, .roles, .rhythm-number";

const skyPalettes = {
	light: {
		stars: ["#e78fb7", "#7cc3df", "#a794e3", "#e3ad55", "#f2a3c4"],
		alpha: 0.65,
		line: "128, 108, 190",
		lineAlpha: 0.24,
		shooting: "231, 100, 146",
	},
	dark: {
		stars: ["#ffffff", "#ffd3e6", "#c9ecff", "#ffecbf", "#dcd0ff"],
		alpha: 0.9,
		line: "226, 218, 255",
		lineAlpha: 0.3,
		shooting: "255, 255, 255",
	},
};

const skyField = {
	padding: 0.25,
	starGap: 30,
	textLight: 0.35,
	edgeGap: 16,
	starDepth: 0.5,
	sparkleScale: 2.6,
	sparklePinch: 0.16,
	portraitRadius: 0.42,
	crossfade: 450,
	crossfadeSpread: 250,
	memoryTime: 2000,
	memorySize: 0.2,
};

const skyRhythm = {
	firstAmbient: 2500,
	minAmbient: 5500,
	maxAmbient: 9000,
	minShooting: 11000,
	maxShooting: 26000,
	coverCheck: 250,
	textCheck: 300,
};

const skyStreak = {
	ambientScale: 0.3,
	maxAmbient: 3,
	seeds: 14,
	reach: 4,
	retry: 700,
	beatLight: 0.45,
	waveBand: 60,
	waveTime: 500,
	waveTimeScale: 0.9,
	wavePush: 7,
	waveGlow: 10,
	waveLine: 2,
	tintReach: 30,
	tintLife: 3500,
	tintAmount: 0.85,
	tintSpread: 28,
	linesLife: 280,
	cometLife: 1100,
	cometFall: 0.6,
	boltLife: 300,
	beamLife: 1000,
	haloLife: 820,
	lineRays: 44,
	reticleLife: 520,
	sparkLife: 300,
	sparkRays: 12,
	washLife: 1400,
	washCount: 3,
	washAlpha: 0.16,
	washCenter: 0.1,
	washEdge: 0.32,
};

const starTwinkle = {
	rate: 0.04,
	minDuration: 2500,
	maxDuration: 4500,
	minDepth: 0.35,
	maxDepth: 0.6,
	shimmer: 0.08,
};

const constellationTiming = {
	lead: 300,
	speed: 0.3,
	minDraw: 600,
	maxDraw: 1000,
	stagger: 160,
	glow: 400,
	flare: 1100,
	hold: 3500,
	fade: 1800,
	quickFade: 700,
	rest: 6000,
};

const constellationShape = {
	minGap: 48,
	minAngle: 0.56,
	maxDegree: 3,
	minSpread: 0.05,
	loopChance: 0.35,
	maxScroll: 40,
};

const pointerLimits = {
	moveDelay: 1300,
	touchDelay: 1100,
	pressDelay: 700,
	hoverDelay: 700,
	elementDelay: 2000,
	portraitDelay: 1500,
	maxActive: 2,
	glowRadius: 140,
};

let stars = [];
let drifters = [];
let constellations = [];
let shootingStars = [];
let carriedStars = [];
let carriedLines = [];
let skyAnchors = [];
let skyFrame = null;
let skyWidth = 0;
let skyHeight = 0;
let skyScale = 1;
let skyRatio = 0;
let skyScrollY = window.scrollY;
let pointerX = -1000;
let pointerY = -1000;
let pointerGlow = 0;
let pointerTarget = 0;
let nextAmbientTime = performance.now() + skyRhythm.firstAmbient;
let nextShootingTime = 0;
let nextCoverCheck = 0;
let nextTextCheck = 0;
let lastPointerTime = -Infinity;
let skyAppearStart = performance.now();
let skyWaves = [];
let skyWash = null;
let skyShapes = [];
let skyBeatLevel = 0;
let isSkyStreak = false;

const skyCanvas = document.getElementById("sky");
const skyContext = skyCanvas.getContext("2d");
const skyPage = document.getElementById("page");
const elementTimes = new WeakMap();

function randomBetween(min, max) {
	return min + Math.random() * (max - min);
}

function clamp(value) {
	return Math.min(1, Math.max(0, value));
}

function ease(value) {
	return (1 - Math.cos(Math.PI * value)) / 2;
}

function shuffle(list) {
	for (let i = list.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[list[i], list[j]] = [list[j], list[i]];
	}
	return list;
}

function isSkyActive() {
	return !reducedMotion && !skyCanvas.hidden && !skyPage.inert;
}

function getSkyPalette() {
	return skyPalettes[document.documentElement.dataset.theme === "dark" ? "dark" : "light"];
}

function hexToRgb(hex) {
	const value = parseInt(hex.slice(1), 16);
	return `${(value >> 16) & 255}, ${(value >> 8) & 255}, ${value & 255}`;
}

function hslToHex(hue, saturation, lightness) {
	const level = lightness / 100;
	const amount = (saturation / 100) * Math.min(level, 1 - level);
	const channel = (offset) => {
		const step = (((offset + hue / 30) % 12) + 12) % 12;
		return level - amount * Math.max(-1, Math.min(step - 3, 9 - step, 1));
	};
	return `#${[channel(0), channel(8), channel(4)].map((value) => Math.round(value * 255).toString(16).padStart(2, "0")).join("")}`;
}

function getHue(hex) {
	const [red, green, blue] = hexToRgb(hex).split(", ").map((part) => Number(part) / 255);
	const high = Math.max(red, green, blue);
	const range = high - Math.min(red, green, blue);
	if (range === 0) return 0;
	if (high === red) return (60 * ((green - blue) / range) + 360) % 360;
	if (high === green) return 60 * ((blue - red) / range) + 120;
	return 60 * ((red - green) / range) + 240;
}

function getDistance(a, b) {
	return Math.hypot(a.x - b.x, a.y - b.y);
}

function getFieldPadding() {
	return skyHeight * skyField.padding;
}

function isNearEdge(point) {
	const edge = skyField.edgeGap * skyScale;
	return Math.abs(point.y) < edge || Math.abs(point.y - skyHeight) < edge;
}

function placeStar(star, y) {
	const padding = getFieldPadding();
	const edge = skyField.edgeGap * skyScale;
	const minGap = skyField.starGap * skyScale;
	let best = null;

	for (let attempt = 0; attempt < 16; attempt++) {
		const candidate = { x: randomBetween(edge, skyWidth - edge), y: y === undefined ? randomBetween(-padding, skyHeight + padding) : y };
		const distance = y === undefined && isNearEdge(candidate)
			? -1
			: Math.min(...stars.filter((other) => other !== star).map((other) => getDistance(other, candidate)));
		if (!best || distance > best.distance) best = { x: candidate.x, y: candidate.y, distance };
		if (distance >= minGap) break;
	}

	star.x = best.x;
	star.y = best.y;
}

function createStar() {
	const isBright = Math.random() < 0.4;
	const star = {
		x: 0,
		y: 0,
		size: isBright ? randomBetween(1.3, 2.3) : randomBetween(0.6, 1.4),
		alpha: randomBetween(0.45, 1),
		speed: randomBetween(0.3, 0.8),
		phase: Math.random() * Math.PI * 2,
		isLinked: false,
		flareStart: -Infinity,
		dipStart: -Infinity,
		dipDuration: 0,
		dipDepth: 0,
		restUntil: 0,
		colorIndex: Math.floor(Math.random() * 5),
		appearDelay: Math.random() * skyField.crossfadeSpread,
		textLight: 1,
		isUnderText: false,
		tint: null,
		tintStart: -Infinity,
		isBright,
		generation: 0,
	};
	placeStar(star);
	return star;
}

function createDrifter() {
	return {
		x: Math.random() * skyWidth,
		y: randomBetween(-getFieldPadding(), skyHeight + getFieldPadding()),
		size: randomBetween(1.1, 1.9),
		speed: randomBetween(5, 11),
		sway: randomBetween(8, 18),
		phase: Math.random() * Math.PI * 2,
		alpha: randomBetween(0.25, 0.5),
		depth: randomBetween(0.8, 1),
		colorIndex: Math.floor(Math.random() * 5),
		appearDelay: Math.random() * skyField.crossfadeSpread,
		textLight: 1,
		isUnderText: false,
	};
}

function wrapY(point) {
	const padding = getFieldPadding();
	const range = skyHeight + padding * 2;
	if (point.y >= -padding && point.y <= skyHeight + padding) return false;
	point.y = (((point.y + padding) % range) + range) % range - padding;
	return true;
}

function wrapStar(star) {
	if (!wrapY(star)) return;
	placeStar(star, star.y);
	star.generation++;
}

function wrapDrifter(drifter) {
	if (wrapY(drifter)) drifter.x = Math.random() * skyWidth;
}

function retireNodes(nodes, now) {
	nodes.forEach((node) => { node.restUntil = now + constellationTiming.rest; });
}

function resizeSky() {
	const width = skyCanvas.clientWidth;
	const height = skyCanvas.clientHeight;
	if (skyCanvas.hidden || !width || !height) return;
	const ratio = Math.min(window.devicePixelRatio || 1, 3, Math.sqrt(maxCanvasPixels / (width * height)));
	if (width === skyWidth && height === skyHeight && ratio === skyRatio) return;
	const visibleStars = Math.min(48, Math.max(24, (width * height) / 32000));
	const starAmount = Math.round(visibleStars * (1 + skyField.padding * 2));
	const drifterAmount = Math.round(Math.min(8, Math.max(3, (width * height) / 200000)));

	skyCanvas.width = Math.round(width * ratio);
	skyCanvas.height = Math.round(height * ratio);
	skyContext.setTransform(skyCanvas.width / width, 0, 0, skyCanvas.height / height, 0, 0);
	skyScale = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
	skyRatio = ratio;
	constellations.forEach((constellation) => retireNodes(constellation.nodes, performance.now()));
	constellations = [];

	if (skyWidth && skyHeight) {
		stars.concat(drifters).forEach((point) => {
			point.x *= width / skyWidth;
			point.y *= height / skyHeight;
		});
	}
	skyWidth = width;
	skyHeight = height;
	skyScrollY = window.scrollY;
	stars.forEach(wrapStar);
	drifters.forEach(wrapDrifter);

	while (stars.length < starAmount) stars.push(createStar());
	while (drifters.length < drifterAmount) drifters.push(createDrifter());
	stars.length = starAmount;
	drifters.length = drifterAmount;
	if (reducedMotion) drawSky(performance.now());
}

function followSkyScroll() {
	const scrollDelta = window.scrollY - skyScrollY;
	skyScrollY = window.scrollY;
	if (reducedMotion) return;

	skyWaves.forEach((pulse) => { pulse.y -= scrollDelta; });
	skyShapes.forEach((shape) => {
		shape.y -= scrollDelta;
		shape.from[1] -= scrollDelta;
		shape.bolts.forEach((bolt) => bolt.forEach((point) => { point[1] -= scrollDelta; }));
	});
	stars.forEach((star) => { star.y -= scrollDelta * skyField.starDepth; });
	stars.forEach(wrapStar);
	drifters.forEach((drifter) => {
		drifter.y -= scrollDelta * drifter.depth;
		wrapDrifter(drifter);
	});
}

function getStarRadius(star) {
	return (star.isBright ? star.size * skyField.sparkleScale : star.size) * skyScale;
}

function isDipping(star, now) {
	return now - star.dipStart < star.dipDuration;
}

function isProminent(star) {
	return star.alpha >= 0.55 && (star.isBright || star.size >= 0.9);
}

function getNodePoint(node) {
	if (node.element) {
		const rect = node.element.getBoundingClientRect();
		return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, gap: rect.width * skyField.portraitRadius };
	}
	return { x: node.x, y: node.y, gap: getStarRadius(node) + 3 * skyScale };
}

function getReach(factor) {
	return Math.sqrt((skyWidth * skyHeight * (1 + skyField.padding * 2)) / stars.length) * factor;
}

function isNodeAvailable(node) {
	return !node.element || (node.element.offsetParent !== null && (!node.item || node.item.classList.contains("is-visible")));
}

function isNodeVisible(node) {
	const point = getNodePoint(node);
	return isNodeAvailable(node) && point.x > 0 && point.x < skyWidth && point.y > 0 && point.y < Math.min(skyHeight, window.innerHeight);
}

function isCovered(x, y, ignored = []) {
	const target = document.elementFromPoint(x, y);
	const blocker = target && target.closest(skyBlockers);
	return Boolean(blocker) && !ignored.some((element) => element.contains(blocker));
}

function isPortraitShown(node) {
	return parseFloat(getComputedStyle(node.item || node.element).opacity) > 0.99;
}

function isNodeFree(node, used, now) {
	if (used.has(node) || node.restUntil > now || !isNodeVisible(node)) return false;
	if (node.element) return isPortraitShown(node);
	return isProminent(node) && !isDipping(node, now) && !isCovered(node.x, node.y);
}

function isNodeInView(node) {
	const point = getNodePoint(node);
	return point.y > 0 && point.y < Math.min(skyHeight, window.innerHeight);
}

function countInteractive(now) {
	return constellations.filter((constellation) => constellation.source !== "ambient" && constellation.fadeStart > now).length;
}

function isEdgeClear(from, to, ignored) {
	const distance = getDistance(from, to) || 1;
	const directionX = (to.x - from.x) / distance;
	const directionY = (to.y - from.y) / distance;

	for (let step = from.gap; step < distance - to.gap; step += 20 * skyScale) {
		if (isCovered(from.x + directionX * step, from.y + directionY * step, ignored)) return false;
	}
	return true;
}

function getUsedNodes() {
	return new Set(constellations.flatMap((constellation) => constellation.nodes));
}

function getSegmentDistance(point, start, end) {
	const lengthSquared = (end.x - start.x) ** 2 + (end.y - start.y) ** 2 || 1;
	const along = clamp(((point.x - start.x) * (end.x - start.x) + (point.y - start.y) * (end.y - start.y)) / lengthSquared);
	return Math.hypot(point.x - (start.x + along * (end.x - start.x)), point.y - (start.y + along * (end.y - start.y)));
}

function isNearSegment(point, start, end) {
	return getSegmentDistance(point, start, end) < point.gap + 2 * skyScale;
}

function passesOtherStars(ends, start, end) {
	return stars.some((star) => !ends.includes(star) && isNodeVisible(star) && isNearSegment(getNodePoint(star), start, end));
}

function getTurn(origin, target, point) {
	return (target.x - origin.x) * (point.y - origin.y) - (target.y - origin.y) * (point.x - origin.x);
}

function segmentsCross(firstStart, firstEnd, secondStart, secondEnd) {
	return getTurn(secondStart, secondEnd, firstStart) * getTurn(secondStart, secondEnd, firstEnd) < 0
		&& getTurn(firstStart, firstEnd, secondStart) * getTurn(firstStart, firstEnd, secondEnd) < 0;
}

function getNeighbors(edges, index) {
	return edges
		.filter((edge) => edge.from === index || edge.to === index)
		.map((edge) => (edge.from === index ? edge.to : edge.from));
}

function hasSharpAngle(points, edges) {
	return points.some((point, index) => {
		const directions = getNeighbors(edges, index).map((other) => Math.atan2(points[other].y - point.y, points[other].x - point.x));
		return directions.some((first, i) => directions.slice(i + 1).some((second) => {
			const angle = Math.abs(first - second) % (Math.PI * 2);
			return Math.min(angle, Math.PI * 2 - angle) < constellationShape.minAngle;
		}));
	});
}

function getSpread(points) {
	const centerX = points.reduce((sum, point) => sum + point.x, 0) / points.length;
	const centerY = points.reduce((sum, point) => sum + point.y, 0) / points.length;
	let varianceX = 0;
	let varianceY = 0;
	let covariance = 0;

	points.forEach((point) => {
		varianceX += (point.x - centerX) ** 2;
		varianceY += (point.y - centerY) ** 2;
		covariance += (point.x - centerX) * (point.y - centerY);
	});

	const half = (varianceX + varianceY) / 2;
	const offset = Math.sqrt(Math.max(0, half * half - (varianceX * varianceY - covariance * covariance)));
	return (half - offset) / (half + offset || 1);
}

function pickStars(seed, amount, reach, freeStars) {
	const minGap = constellationShape.minGap * skyScale;
	const picked = [seed];

	freeStars
		.filter((star) => star !== seed)
		.map((star) => ({ star, distance: getDistance(seed, star) }))
		.filter((item) => item.distance < reach)
		.sort((a, b) => a.distance * (a.star.isBright ? 0.75 : 1) - b.distance * (b.star.isBright ? 0.75 : 1))
		.forEach((item) => {
			if (picked.length < amount && picked.every((star) => getDistance(star, item.star) >= minGap)) picked.push(item.star);
		});

	return picked;
}

function buildTree(points) {
	const joined = [0];
	const edges = [];

	while (joined.length < points.length) {
		let best = null;
		joined.forEach((from) => {
			points.forEach((point, to) => {
				if (joined.includes(to)) return;
				const length = getDistance(points[from], point);
				if (!best || length < best.length) best = { from, to, length };
			});
		});
		joined.push(best.to);
		edges.push(best);
	}

	return edges;
}

function isValidShape(nodes, points, edges, maxLength) {
	if (edges.some((edge) => edge.length > maxLength)) return false;
	if (points.some((point, index) => getNeighbors(edges, index).length > constellationShape.maxDegree)) return false;
	if (hasSharpAngle(points, edges) || getSpread(points) < constellationShape.minSpread) return false;
	if (edges.some((edge) => passesOtherStars([nodes[edge.from], nodes[edge.to]], points[edge.from], points[edge.to]))) return false;
	return edges.every((edge) => isEdgeClear(points[edge.from], points[edge.to]));
}

function addLoop(nodes, points, edges, maxLength) {
	if (points.length < 4 || Math.random() > constellationShape.loopChance) return;
	const options = [];

	points.forEach((first, i) => {
		points.forEach((second, j) => {
			if (j <= i) return;
			const neighborsA = getNeighbors(edges, i);
			const neighborsB = getNeighbors(edges, j);
			if (neighborsA.includes(j) || neighborsA.some((index) => neighborsB.includes(index))) return;
			if (Math.max(neighborsA.length, neighborsB.length) >= constellationShape.maxDegree) return;
			const loop = { from: i, to: j, length: getDistance(first, second) };
			if (loop.length > maxLength) return;
			if (edges.some((edge) => segmentsCross(first, second, points[edge.from], points[edge.to]))) return;
			if (hasSharpAngle(points, edges.concat(loop)) || passesOtherStars([nodes[i], nodes[j]], first, second)) return;
			if (isEdgeClear(first, second)) options.push(loop);
		});
	});

	options.sort((a, b) => a.length - b.length);
	if (options.length > 0) edges.push(options[0]);
}

function scheduleEdges(points, edges) {
	const reached = points.map((point, index) => (index === 0 ? constellationTiming.lead : null));
	const branches = points.map(() => 0);
	let drawTime = 0;

	edges.forEach((edge) => {
		const length = getDistance(points[edge.from], points[edge.to]);
		edge.duration = Math.min(constellationTiming.maxDraw, Math.max(constellationTiming.minDraw, length / constellationTiming.speed));
		if (reached[edge.to] === null) {
			edge.start = reached[edge.from] + branches[edge.from]++ * constellationTiming.stagger;
			reached[edge.to] = edge.start + edge.duration;
		} else {
			if (reached[edge.to] < reached[edge.from]) [edge.from, edge.to] = [edge.to, edge.from];
			edge.start = reached[edge.to] + constellationTiming.stagger;
		}
		drawTime = Math.max(drawTime, edge.start + edge.duration);
	});

	return drawTime;
}

function conflictsWithConstellations(points, edges) {
	return constellations.some((constellation) => {
		const others = constellation.points;
		return constellation.edges.some((other) => edges.some((edge) => segmentsCross(points[edge.from], points[edge.to], others[other.from], others[other.to])))
			|| others.some((point) => edges.some((edge) => isNearSegment(point, points[edge.from], points[edge.to])))
			|| points.some((point) => constellation.edges.some((other) => isNearSegment(point, others[other.from], others[other.to])));
	});
}

function addConstellation(nodes, edges, color, source) {
	const now = performance.now();
	const points = nodes.map(getNodePoint);
	if (conflictsWithConstellations(points, edges)) return false;
	const drawTime = scheduleEdges(points, edges);

	constellations.push({
		nodes,
		edges,
		points,
		color,
		source,
		start: now,
		scrollY: window.scrollY,
		phase: Math.random() * Math.PI * 2,
		generations: nodes.map((node) => node.generation),
		fadeStart: now + drawTime + constellationTiming.hold,
		fadeDuration: constellationTiming.fade,
	});
	if (!nodes[0].element) nodes[0].flareStart = now;
	return true;
}

function addStarShape(seeds, amount, reach, source) {
	const now = performance.now();
	const used = getUsedNodes();
	const maxLength = reach * 0.8;
	const freeStars = stars.filter((star) => isNodeFree(star, used, now));

	return seeds.some((seed) => {
		const picked = pickStars(seed, amount, reach, freeStars);
		for (let size = picked.length; size >= 3; size--) {
			const nodes = picked.slice(0, size);
			const points = nodes.map(getNodePoint);
			const edges = buildTree(points);
			if (!isValidShape(nodes, points, edges, maxLength)) continue;
			addLoop(nodes, points, edges, maxLength);
			return addConstellation(nodes, edges, null, source);
		}
		return false;
	});
}

function addAmbientConstellation() {
	const now = performance.now();
	const used = getUsedNodes();
	const anchors = skyAnchors.filter((anchor) => isNodeFree(anchor, used, now));

	if (anchors.length > 2 && Math.random() < 0.5) {
		const before = constellations.length;
		addAnchorConstellation(anchors[Math.floor(Math.random() * anchors.length)], "ambient");
		return constellations.length > before;
	}

	const seeds = shuffle(stars.filter((star) => (star.isBright || (isSkyStreak && isProminent(star))) && isNodeFree(star, used, now)));
	return addStarShape(isSkyStreak ? seeds.filter(isNodeVisible).slice(0, skyStreak.seeds) : seeds.slice(0, 5), Math.round(randomBetween(4, 6)), getReach(isSkyStreak ? skyStreak.reach : 2.5), "ambient");
}

function addNearbyConstellation(x, y) {
	const now = performance.now();
	const used = getUsedNodes();
	const reach = getReach(2.3);
	const origin = { x, y };
	if (countInteractive(now) >= pointerLimits.maxActive) return;

	const seeds = stars
		.filter((star) => getDistance(star, origin) < reach * 0.7)
		.filter((star) => isNodeFree(star, used, now))
		.sort((a, b) => getDistance(a, origin) - getDistance(b, origin))
		.slice(0, 3);
	if (seeds.length > 0) addStarShape(seeds, Math.round(randomBetween(3, 5)), reach, "pointer");
}

function addCueConstellation(x, y) {
	if (reducedMotion || !isSkyActive()) return false;
	const now = performance.now();
	const used = getUsedNodes();
	const reach = getReach(3);
	const origin = { x, y };
	const seeds = stars
		.filter((star) => isNodeVisible(star) && isNodeFree(star, used, now) && getDistance(star, origin) < reach * 1.4)
		.sort((a, b) => getDistance(a, origin) - getDistance(b, origin))
		.slice(0, 10);
	return seeds.length > 0 && addStarShape(seeds, Math.round(randomBetween(4, 6)), reach, "cue");
}

function addAnchorConstellation(anchor, source) {
	const now = performance.now();
	const used = getUsedNodes();
	const origin = getNodePoint(anchor);
	if (!isNodeFree(anchor, used, now)) return;

	const neighbors = skyAnchors
		.filter((item) => item !== anchor && isNodeFree(item, used, now))
		.map((item) => ({ node: item, point: getNodePoint(item) }))
		.filter((item) => Math.abs(item.point.x - origin.x) > origin.gap * 2)
		.filter((item) => !skyAnchors.some((other) => other !== anchor && other !== item.node && isNodeVisible(other) && isNearSegment(getNodePoint(other), origin, item.point)))
		.filter((item) => !passesOtherStars([], origin, item.point) && isEdgeClear(origin, item.point, [anchor.link, item.node.link]))
		.sort((a, b) => getDistance(a.point, origin) - getDistance(b.point, origin))
		.slice(0, 2)
		.map((item) => item.node);

	if (neighbors.length === 0) return;
	addConstellation(
		[anchor].concat(neighbors),
		neighbors.map((node, index) => ({ from: 0, to: index + 1 })),
		hexToRgb(anchor.color),
		source,
	);
}

function fadeConstellation(constellation, now) {
	if (constellation.fadeStart <= now) return;
	constellation.fadeStart = now;
	constellation.fadeDuration = constellationTiming.quickFade;
}

function fadeSkyLines() {
	const now = performance.now();
	constellations.forEach((constellation) => fadeConstellation(constellation, now));
	skyWaves = [];
	skyWash = null;
	skyShapes = [];
}

function isStillClear(constellation) {
	if (constellation.nodes[0].element) return Math.abs(window.scrollY - constellation.scrollY) < constellationShape.maxScroll * skyScale;
	return constellation.nodes.every((node) => !isCovered(node.x, node.y))
		&& constellation.edges.every((edge) => isEdgeClear(constellation.points[edge.from], constellation.points[edge.to]));
}

function updateConstellation(constellation, now) {
	const elapsed = now - constellation.start;
	constellation.points = constellation.nodes.map(getNodePoint);
	if (!constellation.nodes.every(isNodeInView)) fadeConstellation(constellation, now);
	constellation.edges.forEach((edge) => {
		const node = constellation.nodes[edge.to];
		if (edge.isLit || elapsed < edge.start + edge.duration - constellationTiming.glow) return;
		edge.isLit = true;
		if (!node.element) node.flareStart = now;
	});
}

function checkConstellationCover(now) {
	if (now < nextCoverCheck) return;
	nextCoverCheck = now + skyRhythm.coverCheck;
	constellations.forEach((constellation) => {
		if (constellation.fadeStart > now && !isStillClear(constellation)) fadeConstellation(constellation, now);
	});
}

function retireConstellations(now) {
	constellations = constellations.filter((constellation) => {
		const isAlive = now < constellation.fadeStart + constellation.fadeDuration
			&& constellation.nodes.every((node, index) => isNodeAvailable(node) && node.generation === constellation.generations[index]);
		if (!isAlive) retireNodes(constellation.nodes, now);
		return isAlive;
	});
}

function linkConstellationStars() {
	stars.forEach((star) => { star.isLinked = false; });
	constellations.forEach((constellation) => {
		constellation.nodes.forEach((node) => {
			if (!node.element) node.isLinked = true;
		});
	});
}

function updateTwinkles(now, delta) {
	stars.forEach((star) => {
		if (star.isLinked || isDipping(star, now) || Math.random() > starTwinkle.rate * delta) return;
		star.dipStart = now;
		star.dipDuration = randomBetween(starTwinkle.minDuration, starTwinkle.maxDuration);
		star.dipDepth = randomBetween(starTwinkle.minDepth, starTwinkle.maxDepth);
	});
}

function getStarLight(star, now) {
	if (reducedMotion) return 1;
	const shimmer = 1 - starTwinkle.shimmer * (0.5 + 0.5 * Math.sin((now / 1000) * star.speed + star.phase));
	const dip = star.dipDepth * (1 - Math.cos(Math.PI * 2 * clamp((now - star.dipStart) / star.dipDuration))) / 2;
	return shimmer * (1 - dip);
}

function getConstellationSegments(constellation, now, palette) {
	const elapsed = now - constellation.start;
	const fade = 1 - ease(clamp((now - constellation.fadeStart) / constellation.fadeDuration));
	const breath = 0.88 + 0.12 * Math.sin(now / 900 + constellation.phase);
	const alpha = palette.lineAlpha * fade * breath;
	const color = constellation.color || palette.line;
	const points = constellation.points.map((point, index) => shiftPoint(point, constellation.nodes[index]));
	const segments = [];

	constellation.edges.forEach((edge) => {
		const progress = clamp((elapsed - edge.start) / edge.duration);
		if (progress === 0) return;
		const eased = ease(progress);
		const from = points[edge.from];
		const to = points[edge.to];
		const distance = getDistance(from, to) || 1;
		const directionX = (to.x - from.x) / distance;
		const directionY = (to.y - from.y) / distance;
		const length = Math.max(0, distance - from.gap - to.gap) * eased;
		if (length < 1) return;
		const startX = from.x + directionX * from.gap;
		const startY = from.y + directionY * from.gap;

		segments.push({
			startX,
			startY,
			endX: startX + directionX * length,
			endY: startY + directionY * length,
			color,
			alpha,
			tipAlpha: alpha * (0.15 + 0.85 * eased),
		});
	});

	return segments;
}

function shiftPoint(point, node) {
	if (!node.wave || !node.wave.light) return point;
	return { x: point.x + node.wave.x, y: point.y + node.wave.y, gap: point.gap };
}

function drawSegment(segment, fade, width = 1) {
	const gradient = skyContext.createLinearGradient(segment.startX, segment.startY, segment.endX, segment.endY);

	gradient.addColorStop(0, `rgba(${segment.color}, ${Math.min(1, segment.alpha * fade * width)})`);
	gradient.addColorStop(1, `rgba(${segment.color}, ${Math.min(1, segment.tipAlpha * fade * width)})`);
	skyContext.strokeStyle = gradient;
	skyContext.lineWidth = Math.max(0.7, 0.75 * skyScale) * width;
	skyContext.lineCap = "round";
	skyContext.beginPath();
	skyContext.moveTo(segment.startX, segment.startY);
	skyContext.lineTo(segment.endX, segment.endY);
	skyContext.stroke();
}

function drawConstellation(constellation, now, palette) {
	const width = constellation.source === "cue" ? 2 : 1;
	if (width > 1) {
		skyContext.save();
		skyContext.shadowColor = "rgba(255, 255, 255, 0.85)";
		skyContext.shadowBlur = 8 * skyScale;
	}
	getConstellationSegments(constellation, now, palette).forEach((segment) => drawSegment(segment, 1, width));
	if (width > 1) skyContext.restore();
}

function addShootingStar(isRainbow = false) {
	const direction = Math.random() < 0.5 ? -1 : 1;
	const angle = randomBetween(0.3, 0.55);
	shootingStars.push({
		x: randomBetween(0.15, 0.85) * skyWidth,
		y: randomBetween(0.05, 0.4) * skyHeight,
		directionX: Math.cos(angle) * direction,
		directionY: Math.sin(angle),
		speed: 1000 * skyScale,
		length: 130 * skyScale,
		start: performance.now(),
		life: isRainbow ? 1300 : 900,
		hue: Math.random() * 360,
		isRainbow,
	});
}

function drawShootingStar(star, now, palette) {
	const progress = clamp((now - star.start) / star.life);
	const travel = star.speed * progress * (star.life / 1000);
	const headX = star.x + star.directionX * travel;
	const headY = star.y + star.directionY * travel;
	const tailX = headX - star.directionX * star.length;
	const tailY = headY - star.directionY * star.length;
	const alpha = Math.min(1, progress * 6) * (1 - progress);
	const gradient = skyContext.createLinearGradient(headX, headY, tailX, tailY);

	if (star.isRainbow) {
		for (let index = 0; index <= 6; index++) {
			gradient.addColorStop(index / 6, `hsla(${(star.hue + index * 50) % 360}, 100%, ${palette === skyPalettes.dark ? 72 : 58}%, ${alpha * (1 - index / 6) * 0.95})`);
		}
	} else {
		gradient.addColorStop(0, `rgba(${palette.shooting}, ${0.85 * alpha})`);
		gradient.addColorStop(1, `rgba(${palette.shooting}, 0)`);
	}
	skyContext.strokeStyle = gradient;
	skyContext.lineWidth = (star.isRainbow ? 2.6 : 1.6) * skyScale;
	skyContext.beginPath();
	skyContext.moveTo(headX, headY);
	skyContext.lineTo(tailX, tailY);
	skyContext.stroke();
}

function drawSparkle(x, y, size) {
	const pinch = size * skyField.sparklePinch;
	skyContext.beginPath();
	skyContext.moveTo(x, y - size);
	skyContext.quadraticCurveTo(x + pinch, y - pinch, x + size, y);
	skyContext.quadraticCurveTo(x + pinch, y + pinch, x, y + size);
	skyContext.quadraticCurveTo(x - pinch, y + pinch, x - size, y);
	skyContext.quadraticCurveTo(x - pinch, y - pinch, x, y - size);
	skyContext.fill();
}

function getAppear(point, now) {
	if (reducedMotion) return 1;
	return ease(clamp((now - skyAppearStart - point.appearDelay) / skyField.crossfade));
}

function getWave(star, now) {
	const wave = { light: 0, x: 0, y: 0 };
	skyWaves.forEach((pulse) => {
		if (now < pulse.start) return;
		const distance = Math.hypot(star.x - pulse.x, star.y - pulse.y) || 1;
		const age = (now - pulse.start) / pulse.life;
		const front = pulse.range * (1 - (1 - age) * (1 - age));
		const light = Math.max(0, 1 - Math.abs(distance - front) / (skyStreak.waveBand * skyScale)) * (1 - age) * pulse.strength;
		if (pulse.tintHue !== null && light > 0.5 && star.tintStart < pulse.start && distance < skyStreak.tintReach * 16 * skyScale) {
			const hue = Math.round(pulse.tintHue + randomBetween(-skyStreak.tintSpread, skyStreak.tintSpread));
			star.tint = `hsl(${(hue + 360) % 360}, ${Math.round(randomBetween(65, 90))}%, ${getSkyPalette() === skyPalettes.dark ? 74 : 60}%)`;
			star.tintStart = now;
		}
		if (light <= wave.light) return;
		wave.light = light;
		wave.x = ((star.x - pulse.x) / distance) * light * skyStreak.wavePush * skyScale;
		wave.y = ((star.y - pulse.y) / distance) * light * skyStreak.wavePush * skyScale;
	});
	return wave;
}

function getShapeColor() {
	return getSkyPalette() === skyPalettes.dark ? "#ffffff" : "#1f1b24";
}

function drawLines(shape, age) {
	const reach = Math.hypot(Math.max(shape.x, skyWidth - shape.x), Math.max(shape.y, skyHeight - shape.y));

	skyContext.globalAlpha = (1 - age) * 0.85;
	skyContext.fillStyle = shape.color;
	skyContext.beginPath();
	shape.lines.forEach((line) => {
		const inner = reach * (line.inner + 0.08 * ease(age));
		skyContext.moveTo(shape.x + Math.cos(line.angle) * inner, shape.y + Math.sin(line.angle) * inner);
		skyContext.lineTo(shape.x + Math.cos(line.angle - line.width) * reach, shape.y + Math.sin(line.angle - line.width) * reach);
		skyContext.lineTo(shape.x + Math.cos(line.angle + line.width) * reach, shape.y + Math.sin(line.angle + line.width) * reach);
		skyContext.closePath();
	});
	skyContext.fill();
}

function drawReticle(shape, age) {
	const size = 16 * skyScale;
	const radius = size * (3.4 - 1.4 * ease(age));
	const turn = shape.spin + age * 1.4;

	skyContext.globalAlpha = 1 - age * age;
	skyContext.strokeStyle = shape.color;
	skyContext.fillStyle = shape.color;
	skyContext.lineWidth = 2 * skyScale;
	skyContext.beginPath();
	skyContext.arc(shape.x, shape.y, radius, 0, Math.PI * 2);
	skyContext.stroke();
	for (let tick = 0; tick < 8; tick++) {
		const angle = turn + (tick * Math.PI) / 4;
		const inner = radius * (tick % 2 ? 0.82 : 0.68);
		skyContext.beginPath();
		skyContext.moveTo(shape.x + Math.cos(angle) * inner, shape.y + Math.sin(angle) * inner);
		skyContext.lineTo(shape.x + Math.cos(angle) * radius * 1.3, shape.y + Math.sin(angle) * radius * 1.3);
		skyContext.stroke();
	}
	skyContext.beginPath();
	skyContext.arc(shape.x, shape.y, radius * 0.18, 0, Math.PI * 2);
	skyContext.fill();
}

function drawSpark(shape, age) {
	const size = 16 * skyScale;

	skyContext.globalAlpha = 1 - age;
	skyContext.strokeStyle = shape.color;
	skyContext.lineWidth = 2.5 * skyScale * (1 - age);
	shape.rays.forEach((ray) => {
		const reach = size * ray.length * ease(age);
		skyContext.beginPath();
		skyContext.moveTo(shape.x + Math.cos(ray.angle) * reach * 0.35, shape.y + Math.sin(ray.angle) * reach * 0.35);
		skyContext.lineTo(shape.x + Math.cos(ray.angle) * reach, shape.y + Math.sin(ray.angle) * reach);
		skyContext.stroke();
	});
}

function drawComet(shape, age) {
	const size = 16 * skyScale;
	const fall = Math.min(1, age / skyStreak.cometFall);
	const travel = fall * fall;
	const x = shape.from[0] + (shape.x - shape.from[0]) * travel;
	const y = shape.from[1] + (shape.y - shape.from[1]) * travel;

	if (fall < 1) {
		const length = Math.hypot(shape.x - shape.from[0], shape.y - shape.from[1]) || 1;
		const directionX = (shape.x - shape.from[0]) / length;
		const directionY = (shape.y - shape.from[1]) / length;
		const reach = Math.min(size * 18, length * travel + size * 2);
		const tailX = x - directionX * reach;
		const tailY = y - directionY * reach;
		const half = size * 0.45;
		const tail = skyContext.createLinearGradient(x, y, tailX, tailY);
		const glow = skyContext.createRadialGradient(x, y, 0, x, y, size * 2.2);

		tail.addColorStop(0, `rgba(${hexToRgb(shape.color)}, 0.9)`);
		tail.addColorStop(1, `rgba(${hexToRgb(shape.color)}, 0)`);
		skyContext.globalAlpha = 1;
		skyContext.fillStyle = tail;
		skyContext.beginPath();
		skyContext.moveTo(x - directionY * half, y + directionX * half);
		skyContext.lineTo(tailX, tailY);
		skyContext.lineTo(x + directionY * half, y - directionX * half);
		skyContext.closePath();
		skyContext.fill();
		glow.addColorStop(0, `rgba(${hexToRgb(shape.color)}, 0.55)`);
		glow.addColorStop(1, `rgba(${hexToRgb(shape.color)}, 0)`);
		skyContext.fillStyle = glow;
		skyContext.beginPath();
		skyContext.arc(x, y, size * 2.2, 0, Math.PI * 2);
		skyContext.fill();
		skyContext.fillStyle = shape.color;
		drawSparkle(x, y, size * 1.4);
		return;
	}
	drawSpark(shape, (age - skyStreak.cometFall) / (1 - skyStreak.cometFall));
}

function drawBolt(shape, age) {
	const flicker = age < 0.25 ? 1 : age < 0.4 ? 0.35 : age < 0.55 ? 0.9 : 1 - age;

	skyContext.lineJoin = "round";
	shape.bolts.forEach((bolt, index) => {
		[[6, 0.25, shape.glow], [index ? 1.6 : 2.6, 1, shape.color]].forEach(([width, alpha, color]) => {
			skyContext.globalAlpha = Math.max(0, flicker) * alpha;
			skyContext.strokeStyle = color;
			skyContext.lineWidth = width * skyScale;
			skyContext.beginPath();
			bolt.forEach(([x, y], point) => (point ? skyContext.lineTo(x, y) : skyContext.moveTo(x, y)));
			skyContext.stroke();
		});
	});
	skyContext.lineJoin = "miter";
}

function fillCapsule(x, bottom, radius) {
	if (bottom <= 0) return;
	const tip = Math.min(radius, bottom);
	const end = bottom - tip;
	skyContext.beginPath();
	skyContext.moveTo(x - radius, 0);
	skyContext.lineTo(x - radius, end);
	skyContext.ellipse(x, end, radius, tip, 0, Math.PI, 0, true);
	skyContext.lineTo(x + radius, 0);
	skyContext.closePath();
	skyContext.fill();
}

function drawGlow(x, y, radius, color, alpha) {
	if (radius <= 0 || alpha <= 0) return;
	const glow = skyContext.createRadialGradient(0, 0, 0, 0, 0, radius);
	glow.addColorStop(0, `rgba(${hexToRgb(color)}, ${alpha})`);
	glow.addColorStop(0.35, `rgba(${hexToRgb(color)}, ${alpha * 0.5})`);
	glow.addColorStop(1, `rgba(${hexToRgb(color)}, 0)`);
	skyContext.save();
	skyContext.translate(x, y);
	skyContext.scale(1, 0.38);
	skyContext.globalAlpha = 1;
	skyContext.fillStyle = glow;
	skyContext.beginPath();
	skyContext.arc(0, 0, radius, 0, Math.PI * 2);
	skyContext.fill();
	skyContext.restore();
}

function drawBeam(shape, age) {
	const size = 16 * skyScale;
	const drop = Math.min(1, age / 0.25);
	const landed = Math.max(0, (age - 0.25) / 0.75);
	const bottom = shape.y * drop;
	const width = size * (0.35 + 3.2 * ease(landed));
	const fade = 1 - landed;
	const shine = 1 - Math.pow(landed, 1.6);
	const base = size * (1.4 + 2.4 * ease(landed));
	const light = skyContext.createLinearGradient(0, 0, 0, Math.max(1, bottom));
	const core = getSkyPalette() === skyPalettes.dark ? shape.color : shape.glow;

	light.addColorStop(0, `rgba(${hexToRgb(shape.glow)}, 0)`);
	light.addColorStop(1, `rgba(${hexToRgb(shape.glow)}, 0.75)`);
	skyContext.globalAlpha = fade;
	skyContext.fillStyle = light;
	fillCapsule(shape.x, bottom, width / 2);
	skyContext.fillStyle = core;
	fillCapsule(shape.x, bottom, width / 8);
	if (drop < 1) {
		drawGlow(shape.x, bottom, size * 1.8, shape.glow, 0.8);
		return;
	}
	drawGlow(shape.x, shape.y, base * 2.4, shape.glow, 0.6 * shine);
	drawGlow(shape.x, shape.y, base * 1.6, shape.glow, 0.95 * shine);
	drawGlow(shape.x, shape.y, base * 0.7, core, 0.9 * shine);
	[[7, 0.35, shape.glow], [2.4, 0.95, core]].forEach(([line, alpha, color]) => {
		skyContext.globalAlpha = alpha * shine;
		skyContext.strokeStyle = color;
		skyContext.lineWidth = line * skyScale;
		skyContext.beginPath();
		skyContext.ellipse(shape.x, shape.y, base * 1.6, base * 0.6, 0, 0, Math.PI * 2);
		skyContext.stroke();
	});
}

function drawHalo(shape, age) {
	const size = 16 * skyScale;
	const fall = Math.min(1, age / 0.45);
	const spread = Math.max(0, (age - 0.45) / 0.55);
	const y = shape.y - (1 - ease(fall)) * shape.height;
	const width = size * 2.6 * (1 + 3 * ease(spread));

	if (fall === 1) drawGlow(shape.x, shape.y, width * 1.2, shape.glow, 0.6 * (1 - spread));
	[[7, 0.25, shape.glow], [2.6, 1, shape.color]].forEach(([line, alpha, color]) => {
		skyContext.globalAlpha = (spread ? 1 - spread : Math.min(1, fall * 1.5)) * alpha;
		skyContext.strokeStyle = color;
		skyContext.lineWidth = line * skyScale;
		skyContext.beginPath();
		skyContext.ellipse(shape.x, y, width, width * 0.28, 0, 0, Math.PI * 2);
		skyContext.stroke();
	});
}

function makeBolt(x, y, top, spread) {
	const points = [];
	const steps = 12;
	for (let step = 0; step <= steps; step++) {
		const share = step / steps;
		const sway = step === steps ? 0 : randomBetween(-spread, spread) * (1 - share * 0.8);
		points.push([x + sway, top + (y - top) * share]);
	}
	return points;
}

function drawShapes(now) {
	skyShapes = skyShapes.filter((shape) => now - shape.start < shape.life);
	skyShapes.forEach((shape) => {
		const age = (now - shape.start) / shape.life;
		if (age < 0) return;
		if (shape.type === "lines") drawLines(shape, age);
		if (shape.type === "comet") drawComet(shape, age);
		if (shape.type === "bolt") drawBolt(shape, age);
		if (shape.type === "beam") drawBeam(shape, age);
		if (shape.type === "halo") drawHalo(shape, age);
		if (shape.type === "reticle") drawReticle(shape, age);
		if (shape.type === "spark") drawSpark(shape, age);
	});
	skyContext.globalAlpha = 1;
}

function getTintAmount(star, now) {
	if (!star.tint) return 0;
	const age = (now - star.tintStart) / skyStreak.tintLife;
	if (age >= 1) {
		star.tint = null;
		return 0;
	}
	return (age < 0.12 ? age / 0.12 : 1 - (age - 0.12) / 0.88) * skyStreak.tintAmount;
}

function drawWash(now) {
	if (!skyWash || now < skyWash.start) return;
	const age = (now - skyWash.start) / skyStreak.washLife;
	if (age >= 1) {
		skyWash = null;
		return;
	}
	skyContext.globalAlpha = skyStreak.washAlpha * Math.pow(1 - age, 1.5);
	skyContext.fillStyle = skyWash.color;
	skyContext.fillRect(0, 0, skyWidth, skyHeight);
	skyContext.globalAlpha = 1;
}

function drawWaves(now) {
	const washes = skyWaves.filter((pulse) => pulse.wash && now >= pulse.start).slice(-skyStreak.washCount);

	skyWaves.forEach((pulse) => {
		const age = (now - pulse.start) / pulse.life;
		if (age < 0 || age >= 1) return;
		const radius = pulse.range * (1 - (1 - age) * (1 - age));
		const fade = (1 - age) * (1 - age) * pulse.strength;

		if (washes.includes(pulse) && radius > 1) {
			const inside = skyContext.createRadialGradient(pulse.x, pulse.y, 0, pulse.x, pulse.y, radius);
			inside.addColorStop(0, `rgba(${hexToRgb(pulse.color)}, ${skyStreak.washCenter})`);
			inside.addColorStop(1, `rgba(${hexToRgb(pulse.color)}, ${skyStreak.washEdge})`);
			skyContext.globalAlpha = Math.min(1, fade * 1.6);
			skyContext.fillStyle = inside;
			skyContext.beginPath();
			skyContext.arc(pulse.x, pulse.y, radius, 0, Math.PI * 2);
			skyContext.fill();
		}

		skyContext.strokeStyle = pulse.color;
		skyContext.beginPath();
		skyContext.arc(pulse.x, pulse.y, radius, 0, Math.PI * 2);
		skyContext.globalAlpha = fade * 0.22;
		skyContext.lineWidth = skyStreak.waveGlow * skyScale;
		skyContext.stroke();
		skyContext.globalAlpha = fade * 0.8;
		skyContext.lineWidth = skyStreak.waveLine * skyScale;
		skyContext.stroke();
	});
	skyContext.globalAlpha = 1;
}

function getStarBoost(star, now, wave) {
	const flare = Math.sin(Math.PI * clamp((now - star.flareStart) / constellationTiming.flare));
	const near = Math.max(0, 1 - Math.hypot(star.x - pointerX, star.y - pointerY) / (pointerLimits.glowRadius * skyScale)) * pointerGlow;
	return Math.max(flare, near * near, wave.light, skyBeatLevel * skyStreak.beatLight);
}

function getStarAlpha(star, now, palette, boost) {
	return Math.min(1, star.alpha * palette.alpha * getStarLight(star, now) + 0.35 * boost) * getAppear(star, now) * star.textLight;
}

function isUnderText(x, y) {
	if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return false;
	const target = document.elementFromPoint(x, y);
	return Boolean(target && target.closest(skyTextSelector));
}

function markTextPoints(now) {
	if (now < nextTextCheck) return;
	nextTextCheck = now + skyRhythm.textCheck;
	stars.forEach((star) => { star.isUnderText = isUnderText(star.x, star.y); });
	drifters.forEach((drifter) => { drifter.isUnderText = isUnderText(getDrifterX(drifter, now), drifter.y); });
}

function fadeTextPoints(delta) {
	stars.concat(drifters).forEach((point) => {
		const target = point.isUnderText ? skyField.textLight : 1;
		point.textLight += (target - point.textLight) * Math.min(1, delta * 6);
	});
}

function getDrifterX(drifter, now) {
	return drifter.x + Math.sin((now / 1000) * 0.4 + drifter.phase) * drifter.sway * skyScale;
}

function drawPoint(x, y, radius, isSparkle) {
	if (isSparkle) {
		drawSparkle(x, y, radius);
		return;
	}
	skyContext.beginPath();
	skyContext.arc(x, y, radius, 0, Math.PI * 2);
	skyContext.fill();
}

function drawCarriedSky(now, palette) {
	const lineFade = 1 - ease(clamp((now - skyAppearStart) / skyField.crossfade));
	if (lineFade > 0) carriedLines.forEach((segment) => drawSegment(segment, lineFade));

	carriedStars.forEach((star) => {
		const fade = 1 - ease(clamp((now - skyAppearStart - star.delay) / skyField.crossfade));
		if (fade === 0) return;
		skyContext.globalAlpha = star.alpha * fade;
		skyContext.fillStyle = palette.stars[star.colorIndex];
		drawPoint(star.x, star.y, star.radius, star.isBright);
	});
	skyContext.globalAlpha = 1;
}

function drawSky(now) {
	const palette = getSkyPalette();
	skyContext.clearRect(0, 0, skyWidth, skyHeight);

	drawWash(now);
	drawCarriedSky(now, palette);
	drawWaves(now);
	stars.forEach((star) => { star.wave = getWave(star, now); });
	constellations.forEach((constellation) => drawConstellation(constellation, now, palette));
	shootingStars.forEach((star) => drawShootingStar(star, now, palette));

	stars.forEach((star) => {
		const radius = getStarRadius(star);
		if (star.y < -radius * 1.4 || star.y > skyHeight + radius * 1.4) return;
		const boost = getStarBoost(star, now, star.wave);
		const alpha = getStarAlpha(star, now, palette, boost);
		const tint = getTintAmount(star, now);
		const size = radius * (1 + 0.4 * boost);

		skyContext.globalAlpha = alpha * (1 - tint);
		skyContext.fillStyle = palette.stars[star.colorIndex];
		drawPoint(star.x + star.wave.x, star.y + star.wave.y, size, star.isBright);
		if (tint === 0) return;
		skyContext.globalAlpha = alpha * tint;
		skyContext.fillStyle = star.tint;
		drawPoint(star.x + star.wave.x, star.y + star.wave.y, size, star.isBright);
	});

	drawShapes(now);

	drifters.forEach((drifter) => {
		skyContext.globalAlpha = drifter.alpha * palette.alpha * getAppear(drifter, now) * drifter.textLight;
		skyContext.fillStyle = palette.stars[drifter.colorIndex];
		drawPoint(getDrifterX(drifter, now), drifter.y, drifter.size * skyScale, false);
	});

	skyContext.globalAlpha = 1;
}

function updateSky(now, lastTime) {
	const delta = Math.min(0.05, (now - lastTime) / 1000);

	drifters.forEach((drifter) => {
		drifter.y -= drifter.speed * skyScale * delta;
		wrapDrifter(drifter);
	});

	pointerGlow += (pointerTarget - pointerGlow) * Math.min(1, delta * 5);
	retireConstellations(now);
	constellations.forEach((constellation) => updateConstellation(constellation, now));
	checkConstellationCover(now);
	markTextPoints(now);
	fadeTextPoints(delta);
	linkConstellationStars();
	updateTwinkles(now, delta);
	shootingStars = shootingStars.filter((star) => now - star.start < star.life);
	skyWaves = skyWaves.filter((pulse) => now - pulse.start < pulse.life);
	if (carriedStars.length + carriedLines.length > 0 && !isSkyAppearing(now)) {
		carriedStars = [];
		carriedLines = [];
	}

	if (now > nextAmbientTime) {
		const ambientCount = constellations.filter((constellation) => constellation.source === "ambient").length;
		const isMade = ambientCount < (isSkyStreak ? skyStreak.maxAmbient : 1) && addAmbientConstellation();
		nextAmbientTime = now + (isSkyStreak && !isMade ? skyStreak.retry : randomBetween(skyRhythm.minAmbient, skyRhythm.maxAmbient) * (isSkyStreak ? skyStreak.ambientScale : 1));
	}

	if (now > nextShootingTime) {
		if (nextShootingTime > 0 && !isSkyStreak) addShootingStar();
		nextShootingTime = now + randomBetween(skyRhythm.minShooting, skyRhythm.maxShooting);
	}

	drawSky(now);
	skyFrame = requestAnimationFrame((nextTime) => updateSky(nextTime, now));
}

function setSkyStreak(isOn) {
	if (isOn === isSkyStreak) return;
	isSkyStreak = isOn;
	if (isOn) nextAmbientTime = Math.min(nextAmbientTime, performance.now() + 300);
	if (!isOn) skyBeatLevel = 0;
}

function setSkyBeat(level) {
	skyBeatLevel = reducedMotion ? 0 : level;
}

function pulseSky(x, y, strength, range, color, delay = 0, tintHue = null, wash = "") {
	if (reducedMotion || !isSkyActive()) return;
	const life = skyStreak.waveTime + range * skyStreak.waveTimeScale;
	const start = performance.now() + delay;
	skyWaves.push({ x, y, strength, range, color, life, tintHue, wash: Boolean(wash), start });
	if (wash === "screen" && !delay) skyWash = { color, start };
}

function addSkyShape(type, x, y, color = getShapeColor(), delay = 0, glow = color) {
	if (reducedMotion || !isSkyActive()) return;
	const lives = { lines: skyStreak.linesLife, reticle: skyStreak.reticleLife, spark: skyStreak.sparkLife, comet: skyStreak.cometLife, bolt: skyStreak.boltLife, beam: skyStreak.beamLife, halo: skyStreak.haloLife };
	const side = Math.random() < 0.5 ? -1 : 1;
	const from = [x + side * Math.min(skyWidth * 0.35, 30 * 16 * skyScale), Math.min(y - 8 * 16 * skyScale, y * 0.15)];
	const main = makeBolt(x, y, -20, 3 * 16 * skyScale);
	const branch = main.slice(3, 7).map(([pointX, pointY], index) => [pointX + side * index * randomBetween(10, 22) * skyScale, pointY + index * 6 * skyScale]);
	const rays = Array.from({ length: skyStreak.sparkRays }, (item, index) => ({
		angle: (index / skyStreak.sparkRays) * Math.PI * 2 + randomBetween(-0.2, 0.2),
		length: randomBetween(2, 5),
	}));
	const lines = Array.from({ length: skyStreak.lineRays }, (item, index) => ({
		angle: (index / skyStreak.lineRays) * Math.PI * 2 + randomBetween(-0.06, 0.06),
		width: randomBetween(0.004, 0.018),
		inner: randomBetween(0.22, 0.5),
	}));
	skyShapes.push({ type, x, y, color, glow, rays, lines, from, bolts: [main, branch], height: Math.max(0, Math.min(y, 10 * 16 * skyScale)), life: lives[type], spin: randomBetween(-0.4, 0.4), start: performance.now() + delay });
}

function launchShootingStar(isRainbow) {
	if (!reducedMotion && isSkyActive()) addShootingStar(isRainbow);
}

function pauseSky() {
	cancelAnimationFrame(skyFrame);
}

function playSky() {
	pauseSky();
	if (!isSkyActive()) return;
	skyFrame = requestAnimationFrame((time) => updateSky(time, time));
}

function stopSky() {
	pauseSky();
	skyCanvas.hidden = true;
}

function rememberSky() {
	try {
		if (!isSkyActive()) {
			sessionStorage.removeItem(skyMemoryKey);
			return;
		}
		const now = performance.now();
		const palette = getSkyPalette();
		const points = stars
			.filter((star) => star.y > -skyHeight * 0.05 && star.y < skyHeight * 1.05)
			.map((star) => {
				const boost = getStarBoost(star, now, getWave(star, now));
				return {
					x: star.x,
					y: star.y,
					radius: getStarRadius(star) * (1 + 0.4 * boost),
					isBright: star.isBright,
					colorIndex: star.colorIndex,
					alpha: getStarAlpha(star, now, palette, boost),
				};
			})
			.concat(drifters.map((drifter) => ({
				x: getDrifterX(drifter, now),
				y: drifter.y,
				radius: drifter.size * skyScale,
				isBright: false,
				colorIndex: drifter.colorIndex,
				alpha: drifter.alpha * palette.alpha * getAppear(drifter, now),
			})));
		const lines = constellations.flatMap((constellation) => getConstellationSegments(constellation, now, palette));
		sessionStorage.setItem(skyMemoryKey, JSON.stringify({ time: Date.now(), width: skyWidth, height: skyHeight, points, lines }));
	} catch (error) {
		return;
	}
}

function recallSky() {
	let memory = null;
	try {
		memory = JSON.parse(sessionStorage.getItem(skyMemoryKey));
		sessionStorage.removeItem(skyMemoryKey);
	} catch (error) {
		return;
	}
	skyAppearStart = performance.now();
	carriedStars = [];
	carriedLines = [];
	if (!memory || reducedMotion || !Array.isArray(memory.points) || !Array.isArray(memory.lines)) return;
	if (!(Date.now() - memory.time <= skyField.memoryTime)) return;
	if (Math.abs(memory.width - skyWidth) > skyWidth * skyField.memorySize || Math.abs(memory.height - skyHeight) > skyHeight * skyField.memorySize) return;

	carriedStars = memory.points
		.filter((point) => [point.x, point.y, point.radius, point.alpha].every(Number.isFinite) && Number.isInteger(point.colorIndex))
		.map((point) => ({
			x: point.x,
			y: point.y,
			radius: point.radius,
			isBright: Boolean(point.isBright),
			colorIndex: point.colorIndex % 5,
			alpha: point.alpha,
			delay: Math.random() * skyField.crossfadeSpread,
		}));
	carriedLines = memory.lines.filter((segment) => typeof segment.color === "string"
		&& [segment.startX, segment.startY, segment.endX, segment.endY, segment.alpha, segment.tipAlpha].every(Number.isFinite));
}

function isSkyAppearing(now) {
	return now - skyAppearStart < skyField.crossfade + skyField.crossfadeSpread;
}

function canReact(now) {
	return isSkyActive() && !isSkyAppearing(now);
}

function setSkyAnchors(anchors) {
	skyAnchors = anchors.map((anchor) => ({
		element: anchor.element,
		link: anchor.element.closest("a"),
		item: anchor.element.closest("[data-stagger] > *"),
		color: anchor.color,
		generation: 0,
		restUntil: 0,
		lastTime: -Infinity,
	}));
	skyAnchors.forEach((anchor) => {
		anchor.link.addEventListener("mouseenter", () => {
			const now = performance.now();
			if (!canReact(now) || now - anchor.lastTime < pointerLimits.portraitDelay || now - lastPointerTime < pointerLimits.hoverDelay) return;
			if (countInteractive(now) >= pointerLimits.maxActive) return;
			anchor.lastTime = now;
			lastPointerTime = now;
			addAnchorConstellation(anchor, "portrait");
		});
	});
}

function reactToPointer(x, y, delay) {
	const now = performance.now();
	if (!canReact(now) || now - lastPointerTime < delay) return;
	lastPointerTime = now;
	addNearbyConstellation(x, y);
}

function followPointer(x, y) {
	pointerX = x;
	pointerY = y;
	pointerTarget = 1;
}

function releasePointer() {
	pointerTarget = 0;
}

function handlePointerMove(event) {
	if (event.pointerType !== "mouse") return;
	followPointer(event.clientX, event.clientY);
	reactToPointer(pointerX, pointerY, pointerLimits.moveDelay);
}

function handleTouchStart(event) {
	const touch = event.touches[0];
	followPointer(touch.clientX, touch.clientY);
}

function handleTouchMove(event) {
	const touch = event.touches[0];
	followPointer(touch.clientX, touch.clientY);
	reactToPointer(touch.clientX, touch.clientY, pointerLimits.touchDelay);
}

function handlePointerDown(event) {
	reactToPointer(event.clientX, event.clientY, pointerLimits.pressDelay);
}

function handleElementHover(event) {
	const element = event.target.closest(interactiveSelector);
	const now = performance.now();
	if (!element || event.pointerType !== "mouse" || !canReact(now)) return;
	if (now - lastPointerTime < pointerLimits.hoverDelay || now - (elementTimes.get(element) || -Infinity) < pointerLimits.elementDelay) return;
	const rect = element.getBoundingClientRect();
	elementTimes.set(element, now);
	lastPointerTime = now;
	addNearbyConstellation(rect.left + rect.width / 2, rect.top + rect.height / 2);
}

function watchPixelRatio() {
	window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`).addEventListener("change", () => {
		resizeSky();
		watchPixelRatio();
	}, { once: true });
}

window.addEventListener("scroll", followSkyScroll, { passive: true });
window.addEventListener("pagehide", rememberSky);
window.addEventListener("pageshow", (event) => {
	if (!event.persisted) return;
	constellations.forEach((constellation) => retireNodes(constellation.nodes, performance.now()));
	constellations = [];
	nextAmbientTime = performance.now() + skyRhythm.firstAmbient;
	resizeSky();
	recallSky();
	drawSky(performance.now());
	playSky();
});
window.addEventListener("hashchange", () => { nextCoverCheck = 0; });

new MutationObserver(() => {
	if (reducedMotion) drawSky(performance.now());
}).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

if (!reducedMotion) {
	window.addEventListener("pointermove", handlePointerMove, { passive: true });
	window.addEventListener("touchstart", handleTouchStart, { passive: true });
	window.addEventListener("touchmove", handleTouchMove, { passive: true });
	window.addEventListener("touchend", releasePointer, { passive: true });
	window.addEventListener("touchcancel", releasePointer, { passive: true });
	window.addEventListener("pointerdown", handlePointerDown, { passive: true });
	document.addEventListener("pointerover", handleElementHover, { passive: true });
	document.documentElement.addEventListener("mouseleave", releasePointer);
	document.getElementById("theme-toggle").addEventListener("click", () => addShootingStar());
}

document.addEventListener("visibilitychange", () => {
	if (document.hidden) {
		pauseSky();
	} else {
		playSky();
	}
});

resizeSky();
recallSky();
drawSky(performance.now());
new ResizeObserver(resizeSky).observe(skyCanvas);
watchPixelRatio();
playSky();
