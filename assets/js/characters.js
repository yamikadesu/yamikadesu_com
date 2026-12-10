const songData = {
	envyTheme: {
		name: "Envy's Theme",
		image: "assets/project/songs/envy-theme.jpg",
		link: "https://www.youtube.com/watch?v=hKbufg8aBNo",
	},
	gluttonyTheme: {
		name: "Gluttony's Theme",
		image: "assets/project/songs/gluttony-theme.jpg",
		link: "https://www.youtube.com/watch?v=rGPToPRomTA",
	},
	greedTheme: {
		name: "Greed's Theme",
		image: "assets/project/songs/greed-theme.jpg",
		link: "https://www.youtube.com/watch?v=Y-KvkWj53p8",
	},
	lustTheme: {
		name: "Lust's Theme",
		image: "assets/project/songs/lust-theme.jpg",
		link: "https://www.youtube.com/watch?v=4mQn5X25rH8",
	},
	prideTheme: {
		name: "Pride's Theme",
		image: "assets/project/songs/pride-theme.jpg",
		link: "https://www.youtube.com/watch?v=3vzhnh7axLw",
	},
	slothTheme: {
		name: "Sloth's Theme",
		image: "assets/project/songs/sloth-theme.jpg",
		link: "https://www.youtube.com/watch?v=-xeE7M1Qrxg",
	},
	khaosTheme: {
		name: "Khaos' Theme",
		image: "assets/project/songs/khaos-theme.jpg",
		link: "https://www.youtube.com/watch?v=ru1V3g-J5bQ",
	},
	animaMemoria: {
		name: "Anima MemoriA",
		image: "assets/images/covers/anima-memoria.jpg",
		link: "https://www.youtube.com/watch?v=8SKOE_SFINA",
	},
	animaEuphoria: {
		name: "Anima EuphoriA",
		image: "assets/images/covers/anima-euphoria.jpg",
		link: "https://www.youtube.com/watch?v=EgQXvosQ9pE",
	},
	dreams: {
		name: "Dreams",
		image: "assets/images/covers/dreams.jpg",
		link: "https://www.youtube.com/watch?v=YeJzRmBI3_w",
	},
	estrellitaRadiante: {
		name: "Estrellita Radiante",
		image: "assets/images/covers/estrellita-radiante.jpg",
		link: "https://www.youtube.com/watch?v=zidZRMA4XK4",
	},
	estrellitaRadianteLofi: {
		name: "Estrellita Radiante (Lo-Fi)",
		image: "assets/project/songs/estrellita-radiante-lofi.jpg",
		link: "https://www.youtube.com/watch?v=An5fanueQ6g",
	},
	summerSunrise: {
		name: "Summer Sunrise",
		image: "assets/images/covers/summer-sunrise.jpg",
		link: "https://www.youtube.com/watch?v=0nM-oybwcG0",
	},
	aStarInTheSky: {
		name: "A Star in the Sky",
		image: "assets/images/covers/a-star-in-the-sky.jpg",
		link: "https://www.youtube.com/watch?v=1UNWBtjoAaE",
	},
	nanaDeLosLirios: {
		name: "Nana de los Lirios",
		image: "assets/images/covers/nana-de-los-lirios.jpg",
		link: "https://www.youtube.com/watch?v=BNVNj7ihmHI",
	},
	parasites: {
		name: "Parasites",
		image: "assets/images/covers/parasites.jpg",
		link: "https://www.youtube.com/watch?v=dbTAHNilLw0",
	},
	limitlessSkies: {
		name: "Limitless Skies",
		image: "assets/images/covers/limitless-skies.jpg",
		link: "https://www.youtube.com/watch?v=O0JgaLK2QOQ",
	},
	collapsedPalace: {
		name: "Collapsed Palace",
		image: "assets/images/covers/collapsed-palace.jpg",
		link: "https://www.youtube.com/watch?v=C6lXttGfy2k",
	},
	myAnima: {
		name: "My Anima",
		image: "assets/images/covers/my-anima.jpg",
		link: "https://www.youtube.com/watch?v=3H4nwlDepsY",
	},
	weWillMeetAgain: {
		name: "We Will Meet Again",
		image: "assets/images/covers/we-will-meet-again.jpg",
		link: "https://www.youtube.com/watch?v=5t0BF1Ao-Fw",
	},
	drivingIntoStarlight: {
		name: "Driving Into Starlight",
		image: "assets/images/covers/driving-into-starlight.jpg",
		link: "https://www.youtube.com/watch?v=eJ_QEjIQ-0E",
	},
};

const characterData = [
	{
		id: "envy",
		name: "Envy",
		color: "#4a6fe3",
		quote: {
			en: "Observe the abyss and brightness that attracts us. Both valuable and unique",
			es: "Observa el abismo y el brillo que nos atraen. Ambos valiosos y únicos",
		},
		songs: [songData.envyTheme],
	},
	{
		id: "gluttony",
		name: "Gluttony",
		color: "#ee8a2c",
		quote: {
			en: "Why wait? It's not about feeling satisfied, but about creating what you wanted",
			es: "¿Por qué esperar? No se trata de saciarse, sino de crear lo que querías",
		},
		songs: [songData.gluttonyTheme],
	},
	{
		id: "greed",
		name: "Greed",
		color: "#d29e1c",
		quote: {
			en: "There are thousands of stars up there, it's sad that we couldn't visit them all",
			es: "Hay miles de estrellas ahí arriba, es triste que no pudiéramos visitarlas todas",
		},
		songs: [songData.greedTheme],
	},
	{
		id: "lucero",
		name: "Lucero",
		color: "#a98be8",
		quote: {
			en: "I will be the one who takes care of you, so pay attention and don't fall into despair",
			es: "Seré quien cuide de ti, así que presta atención y no caigas en la desesperación",
		},
		songs: [songData.aStarInTheSky],
	},
	{
		id: "lust",
		name: "Lust",
		color: "#2fb8d6",
		quote: {
			en: "Love is more than touching flesh, it's touching someone's heart with your soul",
			es: "El amor es más que tocar la piel, es tocar el corazón de alguien con tu alma",
		},
		songs: [
			songData.lustTheme,
			songData.animaEuphoria,
			songData.dreams,
			songData.estrellitaRadiante,
			songData.estrellitaRadianteLofi,
			songData.nanaDeLosLirios,
			songData.limitlessSkies,
			songData.weWillMeetAgain,
			songData.drivingIntoStarlight,
		],
	},
	{
		id: "pride",
		name: "Pride",
		color: "#8a3fd1",
		quote: {
			en: "I'm always one step ahead of you. I will always be more than you",
			es: "Siempre voy un paso por delante de ti. Siempre seré más que tú",
		},
		songs: [songData.prideTheme],
	},
	{
		id: "sloth",
		name: "Sloth",
		color: "#27a67f",
		quote: {
			en: "Living immersed in enjoying the calm that idleness provides",
			es: "Vivir disfrutando de la calma que regala la pereza",
		},
		songs: [songData.slothTheme, songData.summerSunrise],
	},
	{
		id: "wrath",
		name: "Wrath",
		color: "#d93636",
		quote: {
			en: "I have an outstanding debt. Until I get justice, my burning torture will not stop",
			es: "Tengo una deuda pendiente. Hasta que se haga justicia, mi tortura ardiente no cesará",
		},
		songs: [],
	},
	{
		id: "lux",
		name: "Lux",
		color: "#5aa9c9",
		quote: {
			en: "Life is a book with countless pages. Will I ever discover the page I'm looking for?",
			es: "La vida es un libro de innumerables páginas. ¿Llegaré a descubrir algún día la página que busco?",
		},
		songs: [songData.estrellitaRadiante, songData.nanaDeLosLirios, songData.limitlessSkies],
	},
	{
		id: "khaos",
		name: "Khaos",
		color: "#c13584",
		quote: {
			en: "I will lift you up without pain. Don't run away or I will catch up with you",
			es: "Te elevaré sin dolor. No huyas o te alcanzaré",
		},
		songs: [songData.khaosTheme, songData.parasites, songData.collapsedPalace],
	},
	{
		id: "yami",
		name: "Yami",
		color: "#e76492",
		quote: {
			en: "Although your days have passed, there will always be a space in my heart",
			es: "Aunque tus días hayan pasado, siempre habrá un hueco en mi corazón",
		},
		songs: [
			songData.animaMemoria,
			songData.estrellitaRadiante,
			songData.nanaDeLosLirios,
			songData.limitlessSkies,
			songData.weWillMeetAgain,
			songData.drivingIntoStarlight,
		],
	},
	{
		id: "ego",
		name: "Ego",
		color: "#4d47d6",
		quote: {
			en: "I shape your story and yet you call me character. Look closer, reader: you're the one holding the pen",
			es: "Doy forma a tu historia y aun así me llamas personaje. Fíjate bien: quien sostiene la pluma eres tú",
		},
		songs: [songData.myAnima],
	},
];
