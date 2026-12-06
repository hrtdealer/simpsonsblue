const container = document.getElementById('scene-container');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x000000);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 1.7, 6);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
container.appendChild(renderer.domElement);

const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xffffff, 1.2);
dirLight.position.set(3, 5, 2);
scene.add(dirLight);

const floor = new THREE.Mesh(
  new THREE.PlaneGeometry(120, 120),
  new THREE.MeshStandardMaterial({ color: 0x000000, roughness: 1, metalness: 0.1 })
);
floor.rotation.x = -Math.PI / 2;
scene.add(floor);

const savePointPosition = new THREE.Vector3(0, 1.8, -8);
const savePointTexture = new THREE.TextureLoader().load('SAVE_point_overworld-frames.png');
savePointTexture.colorSpace = THREE.SRGBColorSpace;
savePointTexture.wrapS = THREE.RepeatWrapping;
savePointTexture.repeat.set(1 / 6, 1);
savePointTexture.magFilter = THREE.NearestFilter;

const savePoint = new THREE.Sprite(new THREE.SpriteMaterial({
  map: savePointTexture,
  transparent: true,
  depthWrite: false
}));
savePoint.position.copy(savePointPosition);
savePoint.scale.set(1.5, 1.5, 1);
scene.add(savePoint);

const savePointLight = new THREE.PointLight(0xc8d8ff, 1.5, 7, 2);
savePointLight.position.copy(savePointPosition);
scene.add(savePointLight);

const interactionHint = document.createElement('div');
interactionHint.id = 'interaction-hint';
interactionHint.textContent = 'E  Interact';
interactionHint.setAttribute('aria-live', 'polite');
Object.assign(interactionHint.style, {
  position: 'fixed',
  left: '50%',
  bottom: '2rem',
  transform: 'translateX(-50%)',
  color: '#fff',
  fontFamily: 'Courier New, monospace',
  fontSize: '0.9rem',
  textTransform: 'uppercase',
  opacity: '0',
  transition: 'opacity 150ms ease',
  pointerEvents: 'none'
});
document.body.appendChild(interactionHint);

const savePointDialogue = document.getElementById('save-point-dialogue');
const savePointDialogueBox = document.querySelector('.save-point-dialogue-box');
const savePointMessage = document.getElementById('save-point-message');
const savePointPrompt = document.getElementById('save-point-prompt');
const savePointActions = document.getElementById('save-point-actions');
const savePointSaveButton = document.getElementById('save-point-save');

// Movement key states also control the looping footsteps
const keys = { z: false, q: false, s: false, d: false };
const moveSpeed = 8;
const footstepAudio = new Audio('echo-footsteps-sound-effect.mp3');
footstepAudio.loop = true;
footstepAudio.volume = 0.45;
const interactionAudio = new Audio('deltarune-menu-select.mp3');
const mouseSensitivity = 0.0015;
let mouseActive = false;
let yaw = 0;
let pitch = 0;
let interactionPulse = 0;
let savePointDialogueStage = 0;

function updateFootsteps() {
  const isMoving = keys.z || keys.q || keys.s || keys.d;
  if (isMoving && footstepAudio.paused) {
    footstepAudio.play().catch(() => {});
  } else if (!isMoving && !footstepAudio.paused) {
    footstepAudio.pause();
    footstepAudio.currentTime = 0;
  }
}

function clearMovementKeys() {
  Object.keys(keys).forEach((key) => {
    keys[key] = false;
  });
  updateFootsteps();
}

function playInteractionSound() {
  interactionAudio.currentTime = 0;
  interactionAudio.play().catch(() => {});
}

function closeSavePointDialogue() {
  savePointDialogue.hidden = true;
}

function showSavePrompt() {
  savePointDialogueStage = 1;
  savePointMessage.hidden = true;
  savePointPrompt.hidden = false;
  savePointActions.hidden = false;
  savePointSaveButton.focus({ preventScroll: true });
}

function openSavePointDialogue() {
  savePointDialogue.hidden = false;
  savePointDialogueStage = 0;
  savePointMessage.hidden = false;
  savePointPrompt.hidden = true;
  savePointActions.hidden = true;
  clearMovementKeys();
  if (document.pointerLockElement) {
    document.exitPointerLock();
  }
  // Wait until E's key event finishes before focusing the dialogue.
  window.setTimeout(() => {
    if (!savePointDialogue.hidden) {
      savePointDialogueBox.focus({ preventScroll: true });
    }
  }, 0);
}

savePointDialogueBox.addEventListener('click', (event) => {
  if (event.target.closest('#save-point-save')) return;
  if (savePointDialogueStage === 0) {
    playInteractionSound();
    showSavePrompt();
  } else {
    closeSavePointDialogue();
  }
});

savePointSaveButton.addEventListener('click', (event) => {
  event.stopPropagation();
  playInteractionSound();
});

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (!savePointDialogue.hidden) {
    if (key === 'escape') {
      closeSavePointDialogue();
    } else if (savePointDialogueStage === 0 && (key === 'enter' || key === 'e')) {
      showSavePrompt();
    }
    return;
  }
  if (key === 'e' && !event.repeat && camera.position.distanceTo(savePointPosition) <= 3) {
    interactionPulse = 1;
    playInteractionSound();
    openSavePointDialogue();
  }
  if (key in keys) {
    keys[key] = true;
    updateFootsteps();
  }
});

window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  if (key in keys) {
    keys[key] = false;
    updateFootsteps();
  }
});

window.addEventListener('blur', clearMovementKeys);

renderer.domElement.addEventListener('click', () => {
  if (document.pointerLockElement !== renderer.domElement) {
    renderer.domElement.requestPointerLock();
  }
});

document.addEventListener('pointerlockchange', () => {
  mouseActive = document.pointerLockElement === renderer.domElement;
});

window.addEventListener('pointermove', (event) => {
  if (!mouseActive) return;

  yaw -= event.movementX * mouseSensitivity;
  pitch -= event.movementY * mouseSensitivity;
  pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, pitch));
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

const clock = new THREE.Clock();

function animate() {
  const delta = clock.getDelta();
  const forward = (keys.z ? 1 : 0) - (keys.s ? 1 : 0);
  const strafe = (keys.d ? 1 : 0) - (keys.q ? 1 : 0);

  camera.rotation.set(pitch, yaw, 0, 'YXZ');

  // Keep movement level while following the camera's horizontal heading
  const moveX = -Math.sin(yaw) * forward + Math.cos(yaw) * strafe;
  const moveZ = -Math.cos(yaw) * forward - Math.sin(yaw) * strafe;
  const movementLength = Math.hypot(moveX, moveZ) || 1;

  camera.position.x += (moveX / movementLength) * moveSpeed * delta;
  camera.position.z += (moveZ / movementLength) * moveSpeed * delta;
  camera.position.y = 1.7;

  const nearSavePoint = camera.position.distanceTo(savePointPosition) <= 3;
  interactionHint.style.opacity = nearSavePoint && savePointDialogue.hidden ? '1' : '0';
  interactionPulse = Math.max(0, interactionPulse - delta * 1.8);
  const pulseScale = 1.5 + interactionPulse * 0.5;
  savePoint.scale.set(pulseScale, pulseScale, 1);
  savePointLight.intensity = 1.5 + interactionPulse * 5;

  savePointTexture.offset.x = (Math.floor(clock.elapsedTime / 0.16) % 6) / 6;

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

animate();
