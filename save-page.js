// These filenames define which exits each room exposes.
const directionImages = [
  'BRICKWALL.png',
  'FORWARD.png',
  'LEFT.png',
  'LEFT_FORWARD.png',
  'LEFT_RIGHT.png',
  'LEFT_RIGHT_FORWARD.png',
  'RIGHT.png',
  'RIGHT_FORWARD.png'
];
const endingImage = 'amalgomer.png';
const brickWallImage = 'BRICKWALL.png';
const mazeImages = directionImages.filter((filename) => filename !== 'FORWARD.png');
const mazeRooms = mazeImages.filter((filename) => filename !== brickWallImage);
const mazePreludeLength = 30;

const directionImage = document.getElementById('direction-image');
const directionControls = document.getElementById('direction-controls');
const curtainImage = document.getElementById('curtain-image');
const curtainAudio = new Audio(encodeURI('Shower Curtain Pull Sound Effects.mp3'));
curtainAudio.preload = 'auto';
const directions = ['LEFT', 'RIGHT', 'FORWARD'];
const imageHistory = [];
let currentImage = '';
let brickWallReturn = '';
let forwardPathIndex = -1;
let mazeStepCount = 0;
let curtainSequenceStarted = false;
const corridorsAudio = new Audio(encodeURI('02 Corridors · Nikita Kryukov · Milk Outside a Bag of Milk Outside a Bag of Milk · OST.mp3'));
corridorsAudio.loop = true;
corridorsAudio.preload = 'auto';
corridorsAudio.volume = 0.05;

function startCorridorsAudio() {
	if (document.body.classList.contains('ending-screen')) return;
	if (corridorsAudio.paused) corridorsAudio.play().catch(() => {});
}

function startCurtainSequence() {
	if (!document.body.classList.contains('ending-screen') || curtainSequenceStarted) return;
	curtainSequenceStarted = true;
	curtainImage.src = 'curtain.png';
	curtainAudio.currentTime = 0;

	const animateCurtain = () => {
		const duration = Number.isFinite(curtainAudio.duration) && curtainAudio.duration > 0
			? curtainAudio.duration
			: 1.3;
		const frameInterval = (duration * 1000) / 3;
		['curtain2.png', 'curtain3.png', 'curtain4.png'].forEach((frame, index) => {
			window.setTimeout(() => {
				if (document.body.classList.contains('ending-screen')) curtainImage.src = frame;
				if (index === 2) {
					curtainAudio.pause();
					curtainAudio.currentTime = 0;
				}
			}, frameInterval * (index + 1));
		});
	};

	if (curtainAudio.readyState >= HTMLMediaElement.HAVE_METADATA) {
		animateCurtain();
	} else {
		curtainAudio.addEventListener('loadedmetadata', animateCurtain, { once: true });
	}
	curtainAudio.play().catch(() => {});
}

// Try autoplay first; browsers that block it start the track on first input.
document.addEventListener('pointerdown', startCorridorsAudio, { once: true });
document.addEventListener('keydown', startCorridorsAudio, { once: true });
startCorridorsAudio();
curtainImage.addEventListener('click', startCurtainSequence);

function getImageDirections(filename) {
	return filename.replace(/\.png$/i, '').split('_');
}

function randomItem(items) {
	return items[Math.floor(Math.random() * items.length)];
}

// The final corridor is 15 identical forward views before the ending.
const forwardPath = Array(15).fill('FORWARD.png');

function updateCorridorsVolume() {
	// Raise the soundtrack steadily across the maze and forward corridor.
	const mazeProgress = Math.min(mazeStepCount, mazePreludeLength);
	const forwardProgress = Math.max(0, forwardPathIndex + 1);
	const totalProgress = currentImage === endingImage
		? 1
		: Math.min(1, (mazeProgress + forwardProgress) / (mazePreludeLength + forwardPath.length));
	corridorsAudio.volume = 0.05 + totalProgress * 0.95;
}

function shuffle(items) {
	for (let index = items.length - 1; index > 0; index -= 1) {
		const randomIndex = Math.floor(Math.random() * (index + 1));
		[items[index], items[randomIndex]] = [items[randomIndex], items[index]];
	}
	return items;
}

function buildLabyrinth() {
	// Give each exit a randomized destination, then link navigable rooms in a cycle.
	const labyrinth = new Map(mazeImages.map((filename) => {
		const routes = {};
		const exits = getImageDirections(filename).filter((direction) => directions.includes(direction));
		const destinations = shuffle(mazeImages.filter((candidate) => candidate !== filename));

		exits.forEach((direction, index) => {
			routes[direction] = destinations[index];
		});

		return [filename, routes];
	}));

	const cycle = shuffle(mazeRooms.slice());
	cycle.forEach((filename, index) => {
		const exits = getImageDirections(filename).filter((direction) => directions.includes(direction));
		labyrinth.get(filename)[randomItem(exits)] = cycle[(index + 1) % cycle.length];
	});

	return labyrinth;
}

const initialImage = randomItem(mazeImages);
// BRICKWALL has no exits, so remember a room to return to from it.
const startingRoom = initialImage === brickWallImage ? randomItem(mazeRooms) : initialImage;
brickWallReturn = initialImage === brickWallImage ? startingRoom : '';

// Randomize a unique route to the ending once per page launch.
const labyrinth = buildLabyrinth();

function moveBack() {
	// Restore the previous room and its progress, or leave the maze at the start.
	if (imageHistory.length) {
		const previous = imageHistory.pop();
		showImage(previous.filename, false, previous.forwardPathIndex, previous.mazeStepCount);
	} else if (currentImage === brickWallImage && brickWallReturn) {
		showImage(brickWallReturn, false, -1, mazeStepCount);
	} else {
		window.location.href = 'final-yes.html';
	}
}

directionControls.addEventListener('click', (event) => {
	const button = event.target.closest('button[data-direction]');
	if (!button) return;
	if (button.dataset.direction === 'BACK') {
		moveBack();
	} else {
		move(button.dataset.direction);
	}
});

function showImage(filename, remember = true, nextForwardPathIndex = -1, nextMazeStepCount = mazeStepCount) {
	// Centralize navigation state, image changes, audio volume, and ending mode.
	if (remember && currentImage) imageHistory.push({ filename: currentImage, forwardPathIndex, mazeStepCount });
	currentImage = filename;
	forwardPathIndex = nextForwardPathIndex;
	mazeStepCount = nextMazeStepCount;
	directionImage.src = filename;
	directionImage.alt = filename === endingImage
		? 'Amalgomer'
		: `Room view: ${filename.replace(/\.png$/i, '').replace(/_/g, ' ')}`;
	const isEnding = filename === endingImage;
	document.body.classList.toggle('ending-screen', isEnding);
	updateCorridorsVolume();
	if (isEnding) {
		corridorsAudio.pause();
		corridorsAudio.currentTime = 0;
	} else {
		startCorridorsAudio();
	}
}

function move(direction) {
	// Once the forward corridor starts, only Forward advances toward the ending.
	if (forwardPathIndex >= 0) {
		if (direction !== 'FORWARD') return;
		const nextIndex = forwardPathIndex + 1;
		if (nextIndex < forwardPath.length) {
			showImage(forwardPath[nextIndex], true, nextIndex, mazeStepCount);
		} else {
			showImage(endingImage, true, -1, mazeStepCount);
		}
		return;
	}

	// The 30-move maze prelude must be completed before entering that corridor.
	if (direction === 'FORWARD' && mazeStepCount >= mazePreludeLength) {
		showImage(forwardPath[0], true, 0, mazeStepCount);
		return;
	}

	const destination = labyrinth.get(currentImage)?.[direction];
	if (destination) showImage(destination, true, -1, mazeStepCount + 1);
}

showImage(initialImage, false);
