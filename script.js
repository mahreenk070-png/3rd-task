/* SONIQ — script.js v4 */
'use strict';

// ── PLAYLIST — your local files (keep all in same folder as index.html) ──
const playlist = [
  {
    title:  'MY HEART WILL GO ON',
    artist: 'Celion Dion',
    src:    ' My-heart-will-go-on.mp3',
    color:  '#e8ff47',
    duration: '0:00',
  },
  {
    title:  'SOMEONE YOU LOVED',
    artist: 'Dustin Hatzenbuhler',
    src:    'Someone_You_Loved.mp3',
    color:  '#ff4f6d',
    duration: '0:00',
  },
  {
    title:  'SHAPE OF YOU',
    artist: 'Ed Sheeran',
    src:    'Shape_Of_You.mp3',
    color:  '#47c8ff',
    duration: '0:00',
  },
  {
    title:  'THINKING OUT LOUD',
    artist: 'Ruth Adams',
    src:    'Thinking_Out_Loud.mp3',
    color:  '#a47fff',
    duration: '0:00',
  },
];

// ── STATE ────────────────────────────────────────────────────────
let currentIndex       = 0;
let isPlaying          = false;
let isShuffle          = false;
let isRepeat           = false;
let isMuted            = false;
let volume             = 0.7;
let isDraggingProgress = false;
let isDraggingVolume   = false;

// ── DOM REFS ─────────────────────────────────────────────────────
const audio           = document.getElementById('audioEl');
const btnPlay         = document.getElementById('btnPlay');
const btnPrev         = document.getElementById('btnPrev');
const btnNext         = document.getElementById('btnNext');
const btnShuffle      = document.getElementById('btnShuffle');
const btnRepeat       = document.getElementById('btnRepeat');
const btnMute         = document.getElementById('btnMute');
const songTitle       = document.getElementById('songTitle');
const songArtist      = document.getElementById('songArtist');
const currentTimeEl   = document.getElementById('currentTime');
const totalDurationEl = document.getElementById('totalDuration');
const progressBar     = document.getElementById('progressBar');
const progressFill    = document.getElementById('progressFill');
const progressThumb   = document.getElementById('progressThumb');
const volumeTrack     = document.getElementById('volumeTrack');
const volumeFill      = document.getElementById('volumeFill');
const volumeThumb     = document.getElementById('volumeThumb');
const volLabel        = document.getElementById('volLabel');
const playlistList    = document.getElementById('playlistList');
const playlistCount   = document.getElementById('playlistCount');
const autoplayToggle  = document.getElementById('autoplayToggle');
const albumArt        = document.getElementById('albumArt');
const iconPlay        = btnPlay.querySelector('.icon-play');
const iconPause       = btnPlay.querySelector('.icon-pause');

// ── FORMAT TIME ──────────────────────────────────────────────────
function fmt(sec) {
  if (!sec || isNaN(sec) || sec < 0) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

// ── LOAD DURATIONS ON STARTUP ────────────────────────────────────
function preloadDurations() {
  playlist.forEach((track, idx) => {
    const tmp = new Audio();
    tmp.preload = 'metadata';
    tmp.src = track.src;
    tmp.addEventListener('loadedmetadata', () => {
      playlist[idx].duration = fmt(tmp.duration);
      const el = playlistList.querySelector(`[data-index="${idx}"] .pl-dur`);
      if (el) el.textContent = playlist[idx].duration;
      if (idx === currentIndex) totalDurationEl.textContent = playlist[idx].duration;
    });
  });
}

// ── LOAD TRACK ───────────────────────────────────────────────────
function loadTrack(index, autoPlay = false) {
  currentIndex = index;
  const track  = playlist[index];

  audio.pause();
  audio.src = '';
  audio.load();

  setTimeout(() => {
    audio.src    = track.src;
    audio.volume = isMuted ? 0 : volume;
    audio.load();

    songTitle.textContent       = track.title;
    songArtist.textContent      = track.artist;
    totalDurationEl.textContent = track.duration;
    currentTimeEl.textContent   = '0:00';
    setProgress(0);
    updatePlaylistUI();
    document.documentElement.style.setProperty('--accent', track.color);

    if (autoPlay) {
      audio.play().then(setPlayState).catch(err => {
        console.warn('Playback failed:', err);
        setPauseState();
      });
    } else {
      setPauseState();
    }
  }, 50);
}

// ── PLAY / PAUSE ─────────────────────────────────────────────────
function togglePlay() {
  if (isPlaying) {
    audio.pause();
    setPauseState();
  } else {
    audio.play().then(setPlayState).catch(err => {
      console.warn(err);
      audio.load();
      audio.play().then(setPlayState).catch(console.error);
    });
  }
}

function setPlayState() {
  isPlaying = true;
  iconPlay.style.display  = 'none';
  iconPause.style.display = 'block';
  albumArt.classList.add('spinning');
}

function setPauseState() {
  isPlaying = false;
  iconPlay.style.display  = 'block';
  iconPause.style.display = 'none';
  albumArt.classList.remove('spinning');
}

// ── NEXT / PREV ──────────────────────────────────────────────────
function nextTrack() {
  let next;
  if (isShuffle) {
    do { next = Math.floor(Math.random() * playlist.length); }
    while (next === currentIndex && playlist.length > 1);
  } else {
    next = (currentIndex + 1) % playlist.length;
  }
  loadTrack(next, true);
}

function prevTrack() {
  if (audio.currentTime > 3) { audio.currentTime = 0; return; }
  loadTrack((currentIndex - 1 + playlist.length) % playlist.length, true);
}

// ── PROGRESS ─────────────────────────────────────────────────────
function setProgress(pct) {
  pct = Math.max(0, Math.min(100, pct));
  progressFill.style.width = pct + '%';
  progressThumb.style.left = pct + '%';
}

function seekFromEvent(e) {
  const rect = progressBar.getBoundingClientRect();
  const x    = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
  const pct  = Math.max(0, Math.min(1, x / rect.width));
  if (audio.duration && !isNaN(audio.duration)) audio.currentTime = pct * audio.duration;
  setProgress(pct * 100);
}

progressBar.addEventListener('mousedown',  e => { isDraggingProgress = true; seekFromEvent(e); });
progressBar.addEventListener('touchstart', e => { isDraggingProgress = true; seekFromEvent(e); }, { passive: true });
document.addEventListener('mousemove', e => {
  if (isDraggingProgress) seekFromEvent(e);
  if (isDraggingVolume)   setVolumeFromEvent(e);
});
document.addEventListener('touchmove', e => {
  if (isDraggingProgress) seekFromEvent(e);
  if (isDraggingVolume)   setVolumeFromEvent(e);
}, { passive: true });
document.addEventListener('mouseup',  () => { isDraggingProgress = false; isDraggingVolume = false; });
document.addEventListener('touchend', () => { isDraggingProgress = false; isDraggingVolume = false; });

// ── VOLUME ───────────────────────────────────────────────────────
function setVolumeFromEvent(e) {
  const rect = volumeTrack.getBoundingClientRect();
  const x    = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
  setVolume(Math.max(0, Math.min(1, x / rect.width)));
}
function setVolume(val) {
  volume = Math.max(0, Math.min(1, val));
  audio.volume = isMuted ? 0 : volume;
  const pct = Math.round(volume * 100);
  volumeFill.style.width = pct + '%';
  volumeThumb.style.left = pct + '%';
  volLabel.textContent   = pct;
}

volumeTrack.addEventListener('mousedown',  e => { isDraggingVolume = true; setVolumeFromEvent(e); });
volumeTrack.addEventListener('touchstart', e => { isDraggingVolume = true; setVolumeFromEvent(e); }, { passive: true });

btnMute.addEventListener('click', () => {
  isMuted = !isMuted;
  audio.volume = isMuted ? 0 : volume;
  btnMute.style.color = isMuted ? 'var(--accent2)' : '';
});

// ── SHUFFLE / REPEAT ─────────────────────────────────────────────
function updateShuffleBtn() {
  btnShuffle.classList.toggle('active', isShuffle);
  btnShuffle.style.color      = isShuffle ? 'var(--accent)' : '';
  btnShuffle.style.background = isShuffle ? 'rgba(232,255,71,0.15)' : '';
  btnShuffle.style.borderRadius = '50%';
}

function updateRepeatBtn() {
  btnRepeat.classList.toggle('active', isRepeat);
  btnRepeat.style.color      = isRepeat ? 'var(--accent)' : '';
  btnRepeat.style.background = isRepeat ? 'rgba(232,255,71,0.15)' : '';
  btnRepeat.style.borderRadius = '50%';
  audio.loop = false; // handled manually below
}

btnShuffle.addEventListener('click', () => {
  isShuffle = !isShuffle;
  updateShuffleBtn();
  showToast(isShuffle ? '🔀 Shuffle ON' : '🔀 Shuffle OFF');
});

btnRepeat.addEventListener('click', () => {
  isRepeat = !isRepeat;
  updateRepeatBtn();
  showToast(isRepeat ? '🔁 Repeat ON' : '🔁 Repeat OFF');
});

// ── TOAST NOTIFICATION ───────────────────────────────────────────
function showToast(msg) {
  let t = document.getElementById('soniq-toast');
  if (!t) {
    t = document.createElement('div');
    t.id = 'soniq-toast';
    t.style.cssText = `position:fixed;bottom:32px;left:50%;transform:translateX(-50%);
      background:#1a1a24;border:1px solid var(--accent);color:var(--accent);
      font-family:'DM Mono',monospace;font-size:.75rem;letter-spacing:2px;
      padding:10px 22px;border-radius:999px;z-index:9999;
      transition:opacity .3s;pointer-events:none;`;
    document.body.appendChild(t);
  }
  t.textContent = msg;
  t.style.opacity = '1';
  clearTimeout(t._timer);
  t._timer = setTimeout(() => { t.style.opacity = '0'; }, 1800);
}

// ── AUDIO EVENTS ─────────────────────────────────────────────────
audio.addEventListener('timeupdate', () => {
  if (isDraggingProgress || !audio.duration) return;
  setProgress((audio.currentTime / audio.duration) * 100);
  currentTimeEl.textContent   = fmt(audio.currentTime);
  totalDurationEl.textContent = fmt(audio.duration);
});

audio.addEventListener('loadedmetadata', () => {
  totalDurationEl.textContent = fmt(audio.duration);
  playlist[currentIndex].duration = fmt(audio.duration);
  const el = playlistList.querySelector(`[data-index="${currentIndex}"] .pl-dur`);
  if (el) el.textContent = playlist[currentIndex].duration;
});

audio.addEventListener('ended', () => {
  if (isRepeat) {
    // Repeat: restart same track
    audio.currentTime = 0;
    audio.play().then(setPlayState).catch(console.warn);
  } else if (autoplayToggle.checked) {
    nextTrack();
  } else {
    setPauseState();
    setProgress(0);
    currentTimeEl.textContent = '0:00';
  }
});

audio.addEventListener('error', () => {
  console.error('Could not load:', playlist[currentIndex]?.src);
  songArtist.textContent = '⚠ File not found — check filename matches exactly';
  setPauseState();
});

// ── PLAYLIST UI ──────────────────────────────────────────────────
function buildPlaylist() {
  playlistList.innerHTML = '';
  playlistCount.textContent = `${playlist.length} tracks`;
  playlist.forEach((track, i) => {
    const item = document.createElement('div');
    item.className   = 'playlist-item' + (i === currentIndex ? ' active' : '');
    item.dataset.index = i;
    item.innerHTML = `
      <span class="pl-num">${String(i + 1).padStart(2, '0')}</span>
      <div class="pl-info">
        <div class="pl-name">${track.title}</div>
        <div class="pl-artist">${track.artist}</div>
      </div>
      <span class="pl-dur">${track.duration}</span>
    `;
    item.addEventListener('click', () => loadTrack(i, true));
    playlistList.appendChild(item);
  });
}

function updatePlaylistUI() {
  playlistList.querySelectorAll('.playlist-item').forEach((item, i) => {
    item.classList.toggle('active', i === currentIndex);
  });
  const active = playlistList.querySelector('.playlist-item.active');
  if (active) active.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}

// ── KEYBOARD SHORTCUTS ───────────────────────────────────────────
document.addEventListener('keydown', e => {
  if (['INPUT','TEXTAREA'].includes(e.target.tagName)) return;
  switch (e.code) {
    case 'Space':      e.preventDefault(); togglePlay(); break;
    case 'ArrowRight': nextTrack(); break;
    case 'ArrowLeft':  prevTrack(); break;
    case 'ArrowUp':    e.preventDefault(); setVolume(volume + 0.05); break;
    case 'ArrowDown':  e.preventDefault(); setVolume(volume - 0.05); break;
    case 'KeyM':       btnMute.click(); break;
  }
});

// ── BUTTONS ──────────────────────────────────────────────────────
btnPlay.addEventListener('click', togglePlay);
btnNext.addEventListener('click', nextTrack);
btnPrev.addEventListener('click', prevTrack);

// ── INIT ─────────────────────────────────────────────────────────
buildPlaylist();
loadTrack(0, false);
preloadDurations();
setVolume(0.7);