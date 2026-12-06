const image = document.getElementById('tree-image');
const overlay = document.getElementById('dialogue-overlay');
const dialogueBox = document.querySelector('.dialogue-box');
const dialogueText = document.getElementById('dialogue-text');
const dialogueChoices = document.getElementById('dialogue-choices');
const blackScreenAudio = new Audio('You%20are%20an%20idiot%21%21.mp3');

blackScreenAudio.loop = true;
blackScreenAudio.volume = 1;
blackScreenAudio.preload = 'auto';

const dialogueParts = [
  '* ( Well, there is a forgotten blue man here. )',
  '* ( He seems to want to discuss with you. )',
  '* ( What do you think? )'
];

let currentPart = -1;
let typingTimer = null;
let typedCharacters = 0;
let choicesShown = false;

// Position the dialogue box directly under the image
function placeDialogueUnderImage() {
  if (!image || !overlay) return;

  const imageRect = image.getBoundingClientRect();
  overlay.style.top = `${imageRect.bottom + 18}px`;
  overlay.style.left = `${window.innerWidth / 2}px`;
  overlay.style.transform = 'translateX(-50%)';
}

// Type the current line out one character at a time
function showCurrentPart() {
  if (!dialogueText) return;

  clearInterval(typingTimer);
  typedCharacters = 0;
  dialogueText.textContent = '';

  const hasMarker = dialogueParts[currentPart].startsWith('*');
  const message = dialogueParts[currentPart].replace(/^\* ?/, '');
  dialogueText.classList.toggle('has-marker', hasMarker);
  typingTimer = setInterval(() => {
    typedCharacters += 1;
    dialogueText.textContent = message.slice(0, typedCharacters);

    if (typedCharacters >= message.length) {
      clearInterval(typingTimer);
    }
  }, 32);
}

// Advance the story or reveal the choice buttons
function advanceDialogue() {
  if (currentPart < 0) return;

  const message = dialogueParts[currentPart].replace(/^\* ?/, '');
  if (typedCharacters < message.length) {
    clearInterval(typingTimer);
    typedCharacters = message.length;
    dialogueText.textContent = message;
    return;
  }

  if (currentPart < dialogueParts.length - 1) {
    currentPart += 1;
    showCurrentPart();
    return;
  }

  if (!choicesShown) {
    choicesShown = true;
    dialogueChoices.hidden = false;
  }
}

// Reset the text scene when closing or restarting it
function resetDialogue() {
  clearInterval(typingTimer);
  if (dialogueText) {
    dialogueText.textContent = '';
    dialogueText.classList.remove('has-marker');
  }
  if (dialogueChoices) dialogueChoices.hidden = true;
  currentPart = -1;
  typedCharacters = 0;
  choicesShown = false;
}

// Start the scene when the image is clicked
if (image && overlay && dialogueBox && dialogueText && dialogueChoices) {
  image.addEventListener('click', () => {
    placeDialogueUnderImage();
    overlay.classList.add('visible');
    resetDialogue();
    currentPart = 0;
    showCurrentPart();
  });

  dialogueBox.addEventListener('click', advanceDialogue);
  dialogueBox.addEventListener('keydown', (event) => {
    if (event.target === dialogueBox && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      advanceDialogue();
    }
  });

  dialogueChoices.addEventListener('click', (event) => {
    const choiceButton = event.target.closest('button[data-choice]');
    if (!choiceButton) return;

    event.preventDefault();
    event.stopPropagation();
    clearInterval(typingTimer);

    if (choiceButton.dataset.choice === 'no') {
      document.body.classList.add('full-black');
      window.open('fullscreen-gif.html', '_blank', 'noopener,noreferrer');

      blackScreenAudio.currentTime = 0;
      blackScreenAudio.play().catch(() => {});

      // Keep opening the gif page in a short burst after the no-choice
      let openCount = 0;
      const openGifLoop = () => {
        if (openCount >= 66) return;
        openCount += 1;
        window.open('fullscreen-gif.html', '_blank', 'noopener,noreferrer');
        setTimeout(openGifLoop, 500);
      };
      openGifLoop();
      return;
    }

    dialogueChoices.hidden = true;
    window.location.replace('yes-page.html');
    return;
  });

  overlay.addEventListener('click', (event) => {
    if (event.target === overlay) {
      resetDialogue();
      overlay.classList.remove('visible');
    }
  });
}

window.addEventListener('load', () => {
  setTimeout(() => {
    window.scrollTo({
      top: document.documentElement.scrollHeight,
      behavior: 'auto'
    });
  }, 50);
});

window.addEventListener('resize', placeDialogueUnderImage);
window.addEventListener('scroll', placeDialogueUnderImage, { passive: true });
