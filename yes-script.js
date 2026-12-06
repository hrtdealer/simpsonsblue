const audio = document.querySelector('audio');
const loadingFill = document.getElementById('loading-fill');
const slides = [...document.querySelectorAll('.slide')];
let activeIndex = 0;
let loadingStarted = false;

const playAudio = () => {
  if (!audio) return;

  audio.volume = 0.8;
  audio.play().catch(() => {});
};

function startLoading() {
  if (!audio || !loadingFill || loadingStarted) return;
  loadingStarted = true;

  const duration = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 30;
  loadingFill.style.transition = `width ${duration}s linear`;
  requestAnimationFrame(() => {
    loadingFill.style.width = '100%';
  });

  setTimeout(() => {
    window.location.href = 'final-yes.html';
  }, duration * 1000);
}

if (audio) {
  audio.addEventListener('loadedmetadata', startLoading, { once: true });
  // Metadata may be ready before this script attaches its listener.
  if (audio.readyState >= HTMLMediaElement.HAVE_METADATA) {
    startLoading();
  }
}

document.addEventListener('click', playAudio);
window.addEventListener('load', playAudio);

setInterval(() => {
  slides[activeIndex].classList.remove('active');
  activeIndex = (activeIndex + 1) % slides.length;
  slides[activeIndex].classList.add('active');
}, 2200);
