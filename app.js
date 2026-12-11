/* GuitareLab – Application principale */

const detector = new PitchDetector();
let micActive = false;
let currentView = 'home';
let selectedString = null;
let currentChordFilter = 'open';
let currentLesson = null;
let currentLessonIdx = 0;
let currentStep = 0;
let practiceMode = null;
let practiceScore = { correct: 0, total: 0, combo: 0 };
let practiceTarget = null;
let metronomeInterval = null;
let metronomeBpm = 80;
let metronomeBeat = 0;
let metronomePlaying = false;
let fretboardTarget = null;
let currentSong = null;
let songIndex = 0;
let songTimer = null;
let songPlaying = false;

const STORAGE_KEY = 'guitarelab_progress';
function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
      stars: 0, lessonsCompleted: {}, lessonStars: {}, streak: 0, lastPlayDate: null
    };
  } catch { return { stars: 0, lessonsCompleted: {}, lessonStars: {}, streak: 0, lastPlayDate: null }; }
}
function saveProgress(p) { localStorage.setItem(STORAGE_KEY, JSON.stringify(p)); }
let progress = loadProgress();

(function updateStreak() {
  const today = new Date().toDateString();
  if (progress.lastPlayDate !== today) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if (progress.lastPlayDate === yesterday.toDateString()) progress.streak = (progress.streak || 0) + 1;
    else progress.streak = 1;
    progress.lastPlayDate = today;
    saveProgress(progress);
  }
})();

const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

function updateStarsUI() {
  const el = $('#stars-count');
  if (el) el.textContent = progress.stars || 0;
  const statStars = $('#stat-stars');
  if (statStars) statStars.textContent = progress.stars || 0;
  const statStreak = $('#stat-streak');
  if (statStreak) statStreak.textContent = progress.streak || 0;
  const completed = Object.keys(progress.lessonsCompleted || {}).length;
  const total = LESSONS.length;
  const pct = Math.round((completed / total) * 100);
  const pctEl = $('#home-progress-pct');
  if (pctEl) pctEl.textContent = pct + '%';
  const ring = $('#home-progress-ring');
  if (ring) {
    const circ = 2 * Math.PI * 34;
    ring.style.strokeDasharray = circ;
    ring.style.strokeDashoffset = circ - (pct / 100) * circ;
  }
  const statLessons = $('#stat-lessons');
  if (statLessons) statLessons.textContent = `${completed}/${total}`;
}

function addStars(n, message) {
  progress.stars = (progress.stars || 0) + n;
  saveProgress(progress);
  updateStarsUI();
  showSuccess(message || 'Bravo !', `+${n} étoile${n > 1 ? 's' : ''}`);
}

function showSuccess(title, subtitle) {
  const overlay = $('#success-overlay');
  if (!overlay) return;
  $('#success-text').textContent = title;
  $('#success-sub').textContent = subtitle || '';
  overlay.hidden = false;
  setTimeout(() => { overlay.hidden = true; }, 1600);
}

// ---------- Navigation ----------
function showView(name) {
  currentView = name;
  stopSong();
  $$('.view').forEach(v => v.classList.remove('active'));
  const view = $(`#view-${name}`);
  if (view) view.classList.add('active');
  $$('.nav-btn').forEach(b => b.classList.toggle('active', b.dataset.view === name));
  if (name === 'chords') {
    $('#chord-detail').hidden = true;
    $('#chord-grid').hidden = false;
    renderChordGrid();
  }
  if (name === 'lessons') {
    $('#lesson-player').hidden = true;
    $('#lesson-list').hidden = false;
    renderLessonList();
  }
  if (name === 'practice') {
    $('#practice-area').hidden = true;
    $('.practice-modes').style.display = 'flex';
    stopMetronome();
  }
  if (name === 'tuner') renderStringButtons();
  if (name === 'home') updateStarsUI();
}

$$('.nav-btn').forEach(btn => btn.addEventListener('click', () => showView(btn.dataset.view)));
$$('.card[data-goto]').forEach(card => card.addEventListener('click', () => showView(card.dataset.goto)));

// ---------- Microphone ----------
async function toggleMic() {
  const btn = $('#btn-mic');
  if (micActive) {
    detector.stop();
    micActive = false;
    btn.classList.remove('active');
    $('#mic-status-text').textContent = 'Micro désactivé';
    $('#mic-level-fill').style.width = '0%';
    updateTunerDisplay(null);
  } else {
    const ok = await detector.start();
    if (ok) {
      micActive = true;
      btn.classList.add('active');
      $('#mic-status-text').textContent = 'Micro actif — joue une note';
    } else {
      alert('Impossible d’accéder au micro. Vérifie les permissions (HTTPS ou localhost requis).');
    }
  }
}
$('#btn-mic').addEventListener('click', toggleMic);
detector.onLevel = (level) => { $('#mic-level-fill').style.width = `${Math.round(level * 100)}%`; };
detector.onPitch = (info) => {
  if (currentView === 'tuner') updateTunerDisplay(info);
  if (currentView === 'chords' && !$('#chord-detail').hidden) updateChordDetection(info);
  if (currentView === 'practice' && practiceMode === 'notes') updatePracticeNotes(info);
  if (currentView === 'practice' && practiceMode === 'fretboard') updateFretboardPractice(info);
};

// ---------- TUNER ----------
function renderStringButtons() {
  const container = $('#string-buttons');
  container.innerHTML = GUITAR_STRINGS.map((s, i) => `
    <button class="string-btn ${selectedString === i ? 'active' : ''}" data-idx="${i}">
      <span class="string-note">${s.name}</span>
      <span class="string-label">${s.label}</span>
    </button>
  `).join('');
  $$('.string-btn', container).forEach(btn => {
    btn.addEventListener('click', () => { selectedString = +btn.dataset.idx; renderStringButtons(); });
  });
}
function updateTunerDisplay(info) {
  const noteEl = $('#tuner-note'), centsEl = $('#tuner-cents'), freqEl = $('#tuner-freq');
  const needle = $('#tuner-needle'), status = $('#tuner-status');
  if (!info) {
    noteEl.textContent = '—'; noteEl.className = 'note-big';
    centsEl.textContent = '0 ¢'; freqEl.textContent = '— Hz'; needle.style.left = '50%';
    return;
  }
  noteEl.textContent = info.fullName;
  centsEl.textContent = `${info.cents > 0 ? '+' : ''}${info.cents} ¢`;
  freqEl.textContent = `${info.frequency} Hz`;
  needle.style.left = `${50 + (Math.max(-50, Math.min(50, info.cents)) / 50) * 50}%`;
  noteEl.className = 'note-big';
  if (Math.abs(info.cents) <= 5) { noteEl.classList.add('in-tune'); status.textContent = '✓ Juste !'; }
  else if (info.cents < 0) { noteEl.classList.add('flat'); status.textContent = 'Trop bas → serre la mécanique'; }
  else { noteEl.classList.add('sharp'); status.textContent = 'Trop haut → desserre la mécanique'; }
}

// ---------- CHORDS ----------
function renderChordGrid() {
  const list = CHORDS[currentChordFilter] || [];
  const grid = $('#chord-grid');
  grid.innerHTML = list.map(c => `
    <button class="chord-item" data-id="${c.id}">
      <div class="c-name">${c.name}</div>
      <div class="c-type">${c.fullName}</div>
    </button>
  `).join('');
  $$('.chord-item', grid).forEach(btn => btn.addEventListener('click', () => openChordDetail(btn.dataset.id)));
}
$$('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    currentChordFilter = btn.dataset.filter;
    $$('.filter-btn').forEach(b => b.classList.toggle('active', b === btn));
    renderChordGrid();
  });
});
function openChordDetail(id) {
  const chord = [...CHORDS.open, ...CHORDS.barre, ...CHORDS.power].find(c => c.id === id);
  if (!chord) return;
  $('#chord-grid').hidden = true;
  $('#chord-detail').hidden = false;
  $('#chord-name').textContent = chord.fullName + ` (${chord.name})`;
  $('#chord-diagram').innerHTML = drawChordDiagram(chord);
  $('#chord-tips').textContent = chord.tips;
  $('#chord-detected').textContent = '—';
  $('#chord-feedback').textContent = '';
}
$('#chord-back').addEventListener('click', () => {
  $('#chord-detail').hidden = true;
  $('#chord-grid').hidden = false;
});
function updateChordDetection(info) {
  if (!info) { $('#chord-detected').textContent = '—'; return; }
  $('#chord-detected').textContent = info.fullName;
  $('#chord-feedback').textContent = Math.abs(info.cents) <= 8 ? 'Note claire ✓' : 'Ajuste un peu…';
}

// ---------- LESSONS ----------
function renderLessonList() {
  const list = $('#lesson-list');
  list.innerHTML = LESSONS.map((l, i) => {
    const stars = progress.lessonStars[l.id] || 0;
    const done = progress.lessonsCompleted[l.id];
    return `
      <button class="lesson-card" data-idx="${i}">
        <div class="lesson-num">${done ? '✓' : (i + 1)}</div>
        <div class="lesson-info">
          <h3>${l.title}</h3>
          <p>${l.description}</p>
          <div class="lesson-stars">
            ${[1,2,3].map(s => `<span class="ls ${s <= stars ? 'filled' : ''}">⭐</span>`).join('')}
          </div>
        </div>
        <span class="lesson-badge">${l.level}</span>
      </button>
    `;
  }).join('');
  $$('.lesson-card', list).forEach(btn => btn.addEventListener('click', () => openLesson(+btn.dataset.idx)));
}
function openLesson(idx) {
  currentLessonIdx = idx;
  currentLesson = LESSONS[idx];
  currentStep = 0;
  $('#lesson-list').hidden = true;
  $('#lesson-player').hidden = false;
  renderLessonStep();
}
function renderLessonStep() {
  const lesson = currentLesson;
  const step = lesson.steps[currentStep];
  const total = lesson.steps.length;
  $('#lesson-title').textContent = step.title;
  $('#lesson-content').innerHTML = step.content;
  $('#lesson-step-indicator').textContent = `${currentStep + 1} / ${total}`;
  $('#lesson-progress-fill').style.width = `${((currentStep + 1) / total) * 100}%`;
  $('#lesson-prev').disabled = currentStep === 0;
  $('#lesson-next').textContent = currentStep === total - 1 ? 'Terminer ⭐' : 'Suivant';
  setTimeout(() => {
    const map = { 'lesson-diagram-em':'em','lesson-diagram-am':'am','lesson-diagram-g':'g','lesson-diagram-c':'c','lesson-diagram-e5':'e5' };
    Object.entries(map).forEach(([elId, chordId]) => {
      const el = document.getElementById(elId);
      if (el) {
        const chord = [...CHORDS.open, ...CHORDS.barre, ...CHORDS.power].find(c => c.id === chordId);
        if (chord) el.innerHTML = drawChordDiagram(chord, 140);
      }
    });
  }, 0);
}
$('#lesson-back').addEventListener('click', () => {
  $('#lesson-player').hidden = true;
  $('#lesson-list').hidden = false;
  renderLessonList();
});
$('#lesson-prev').addEventListener('click', () => { if (currentStep > 0) { currentStep--; renderLessonStep(); } });
$('#lesson-next').addEventListener('click', () => {
  if (currentStep < currentLesson.steps.length - 1) {
    currentStep++; renderLessonStep();
  } else {
    const id = currentLesson.id;
    const wasNew = !progress.lessonsCompleted[id];
    progress.lessonsCompleted[id] = true;
    progress.lessonStars[id] = Math.min(3, (progress.lessonStars[id] || 0) + 1);
    progress.stars = (progress.stars || 0) + (wasNew ? 2 : 1);
    saveProgress(progress);
    showSuccess(wasNew ? 'Leçon terminée !' : 'Encore plus fort !', wasNew ? '+2 étoiles' : '+1 étoile');
    updateStarsUI();
    $('#lesson-player').hidden = true;
    $('#lesson-list').hidden = false;
    renderLessonList();
  }
});

// ---------- PRACTICE ----------
document.addEventListener('click', (e) => {
  const card = e.target.closest('.practice-card');
  if (card && card.dataset.mode) startPractice(card.dataset.mode);
});
$('#practice-back').addEventListener('click', () => {
  stopMetronome(); stopSong();
  $('#practice-area').hidden = true;
  $('.practice-modes').style.display = 'flex';
  practiceMode = null;
});

function startPractice(mode) {
  practiceMode = mode;
  practiceScore = { correct: 0, total: 0, combo: 0 };
  $('.practice-modes').style.display = 'none';
  const area = $('#practice-area');
  area.hidden = false;
  const content = $('#practice-content');

  if (mode === 'fretboard') {
    content.innerHTML = `
      <div class="fb-lesson">
        <div class="fb-instruction">
          <div class="fb-big-note" id="fb-target-note">—</div>
          <div class="fb-where" id="fb-hint">Prépare-toi…</div>
        </div>
        <div class="neck" id="neck"></div>
        <div class="fb-legend">
          <span><span class="dot target"></span> Note à jouer</span>
          <span><span class="dot open"></span> Corde à vide</span>
        </div>
      </div>
      <div class="score-row">
        <div><span>Réussis</span> <strong id="fb-correct">0</strong></div>
        <div><span>Total</span> <strong id="fb-total">0</strong></div>
      </div>
      <button class="btn primary" id="btn-next-fb" style="width:100%;margin-top:12px">Note suivante</button>
      <p style="text-align:center;color:var(--text-muted);font-size:0.82rem;margin-top:10px">Active le micro et joue la note surlignée</p>
    `;
    renderNeck();
    pickFretboardNote();
    $('#btn-next-fb').addEventListener('click', pickFretboardNote);

  } else if (mode === 'songs') {
    content.innerHTML = `
      <div class="song-list" id="song-list"></div>
      <div class="song-player" id="song-player" hidden></div>
    `;
    renderSongList();

  } else if (mode === 'notes') {
    content.innerHTML = `
      <div class="target-label">Joue cette note</div>
      <div class="target-note" id="practice-target">—</div>
      <div class="combo-bar" id="combo-bar">
        ${[0,1,2,3,4].map(i => `<div class="combo-pip" data-i="${i}"></div>`).join('')}
      </div>
      <div class="score-row">
        <div><span>Réussis</span> <strong id="score-correct">0</strong></div>
        <div><span>Combo</span> <strong id="score-combo">0</strong></div>
      </div>
      <button class="btn primary" id="btn-next-note" style="width:100%;margin-top:12px">Note suivante</button>
    `;
    pickNewNote();
    $('#btn-next-note').addEventListener('click', pickNewNote);

  } else if (mode === 'chords') {
    content.innerHTML = `
      <div class="target-label">Place et joue cet accord</div>
      <div class="target-note" id="practice-chord-name" style="font-size:2.8rem">—</div>
      <div id="practice-chord-diagram" style="display:flex;justify-content:center;margin:12px 0"></div>
      <button class="btn primary" id="btn-next-chord" style="width:100%;margin-top:8px">Accord suivant</button>
    `;
    pickNewChord();
    $('#btn-next-chord').addEventListener('click', pickNewChord);

  } else if (mode === 'metronome') {
    content.innerHTML = `
      <div class="metronome-display">
        <div class="bpm-value" id="bpm-display">${metronomeBpm}</div>
        <div style="color:var(--text-muted);margin-bottom:8px">BPM</div>
        <div class="bpm-controls">
          <button class="bpm-btn" id="bpm-minus">−</button>
          <button class="btn primary" id="bpm-toggle" style="min-width:120px">Démarrer</button>
          <button class="bpm-btn" id="bpm-plus">+</button>
        </div>
        <div class="beat-dots">
          <div class="beat-dot strong"></div>
          <div class="beat-dot"></div>
          <div class="beat-dot"></div>
          <div class="beat-dot"></div>
        </div>
      </div>
    `;
    $('#bpm-minus').addEventListener('click', () => {
      metronomeBpm = Math.max(40, metronomeBpm - 5);
      $('#bpm-display').textContent = metronomeBpm;
      if (metronomePlaying) restartMetronome();
    });
    $('#bpm-plus').addEventListener('click', () => {
      metronomeBpm = Math.min(200, metronomeBpm + 5);
      $('#bpm-display').textContent = metronomeBpm;
      if (metronomePlaying) restartMetronome();
    });
    $('#bpm-toggle').addEventListener('click', toggleMetronome);
  }
}

/* ---- Fretboard / Neck visual ---- */
const FB_STRINGS = [
  { name: 'e', open: 'E', openOct: 4 },
  { name: 'B', open: 'B', openOct: 3 },
  { name: 'G', open: 'G', openOct: 3 },
  { name: 'D', open: 'D', openOct: 3 },
  { name: 'A', open: 'A', openOct: 2 },
  { name: 'E', open: 'E', openOct: 2 }
];
const NAMES = ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];

function noteAtFret(stringIdx, fret) {
  const s = FB_STRINGS[stringIdx];
  let i = NAMES.indexOf(s.open);
  if (i < 0) i = 0;
  const newIdx = (i + fret) % 12;
  const oct = s.openOct + Math.floor((i + fret) / 12);
  return { note: NAMES[newIdx], octave: oct, fullName: NAMES[newIdx] + oct };
}

function renderNeck() {
  const frets = 5;
  let html = '<div class="neck-inner">';
  html += '<div class="neck-frets-header">';
  for (let f = 0; f <= frets; f++) html += `<div class="neck-fret-num">${f === 0 ? 'vide' : f}</div>`;
  html += '</div>';

  FB_STRINGS.forEach((s, si) => {
    html += `<div class="neck-string">
      <div class="neck-string-name">${s.name}</div>
      <div class="neck-string-line"></div>
      <div class="neck-cells">`;
    for (let f = 0; f <= frets; f++) {
      const n = noteAtFret(si, f);
      html += `<div class="neck-cell" data-s="${si}" data-f="${f}" data-note="${n.fullName}">
        <div class="neck-finger" id="nf-${si}-${f}">${n.note}</div>
      </div>`;
    }
    html += '</div></div>';
  });
  html += '</div>';
  const neck = $('#neck');
  if (neck) neck.innerHTML = html;
}

function clearNeckHighlights() {
  $$('.neck-finger').forEach(el => {
    el.classList.remove('target', 'open-target', 'correct');
  });
}

function pickFretboardNote() {
  const si = Math.floor(Math.random() * 6);
  const f = Math.floor(Math.random() * 6); // 0-5
  fretboardTarget = noteAtFret(si, f);
  fretboardTarget.string = si;
  fretboardTarget.fret = f;

  const noteEl = $('#fb-target-note');
  if (noteEl) noteEl.textContent = fretboardTarget.fullName;

  const stringName = FB_STRINGS[si].name;
  const where = f === 0
    ? `Joue la corde <strong>${stringName}</strong> à vide`
    : `Corde <strong>${stringName}</strong> · case <strong>${f}</strong>`;
  const hint = $('#fb-hint');
  if (hint) hint.innerHTML = where;

  clearNeckHighlights();
  const finger = document.getElementById(`nf-${si}-${f}`);
  if (finger) {
    finger.classList.add(f === 0 ? 'open-target' : 'target');
  }
}

function updateFretboardPractice(info) {
  if (!info || !fretboardTarget) return;
  if (info.note === fretboardTarget.note && Math.abs(info.octave - fretboardTarget.octave) <= 1 && Math.abs(info.cents) < 30) {
    const finger = document.getElementById(`nf-${fretboardTarget.string}-${fretboardTarget.fret}`);
    if (finger) {
      finger.classList.remove('target', 'open-target');
      finger.classList.add('correct');
    }
    practiceScore.correct++;
    practiceScore.total++;
    const c = $('#fb-correct'); if (c) c.textContent = practiceScore.correct;
    const t = $('#fb-total'); if (t) t.textContent = practiceScore.total;
    if (practiceScore.correct % 5 === 0) addStars(1, '5 notes réussies !');
    setTimeout(pickFretboardNote, 900);
  }
}

/* ---- Notes mode ---- */
function pickNewNote() {
  const notes = [
    { name: 'E', octave: 2 }, { name: 'A', octave: 2 }, { name: 'D', octave: 3 },
    { name: 'G', octave: 3 }, { name: 'B', octave: 3 }, { name: 'E', octave: 4 },
    { name: 'C', octave: 3 }, { name: 'F', octave: 3 }, { name: 'A', octave: 3 }
  ];
  practiceTarget = notes[Math.floor(Math.random() * notes.length)];
  const el = $('#practice-target');
  if (el) { el.textContent = practiceTarget.name + practiceTarget.octave; el.style.webkitTextFillColor = ''; el.style.color = ''; }
}
function updateComboUI() {
  $$('.combo-pip').forEach((p, i) => p.classList.toggle('filled', i < practiceScore.combo));
  const c = $('#score-combo'); if (c) c.textContent = practiceScore.combo;
}
function updatePracticeNotes(info) {
  if (!info || !practiceTarget) return;
  if (info.note === practiceTarget.name && Math.abs(info.octave - practiceTarget.octave) <= 1 && Math.abs(info.cents) < 25) {
    const el = $('#practice-target');
    if (el) { el.style.webkitTextFillColor = '#34d399'; el.style.color = '#34d399'; }
    practiceScore.correct++; practiceScore.combo = Math.min(5, practiceScore.combo + 1);
    const sc = $('#score-correct'); if (sc) sc.textContent = practiceScore.correct;
    updateComboUI();
    if (practiceScore.combo >= 5) { addStars(1, 'Combo ×5 !'); practiceScore.combo = 0; updateComboUI(); }
    setTimeout(pickNewNote, 700);
  }
}

function pickNewChord() {
  const all = [...CHORDS.open.slice(0, 8)];
  const chord = all[Math.floor(Math.random() * all.length)];
  practiceTarget = chord;
  const nameEl = $('#practice-chord-name'); if (nameEl) nameEl.textContent = chord.name;
  const diag = $('#practice-chord-diagram'); if (diag) diag.innerHTML = drawChordDiagram(chord, 150);
}

/* ---- SONG MODE ---- */
function renderSongList() {
  const list = $('#song-list');
  if (!list) return;
  list.innerHTML = SONGS.map((s, i) => `
    <button class="song-card" data-idx="${i}">
      <div class="song-icon">🎶</div>
      <div class="song-info">
        <h3>${s.title}</h3>
        <p>${s.artist} · ${s.bpm} BPM</p>
      </div>
      <span class="song-badge">${s.level}</span>
    </button>
  `).join('');
  $$('.song-card', list).forEach(btn => {
    btn.addEventListener('click', () => openSong(+btn.dataset.idx));
  });
}

function openSong(idx) {
  currentSong = SONGS[idx];
  songIndex = 0;
  songPlaying = false;
  $('#song-list').hidden = true;
  const player = $('#song-player');
  player.hidden = false;
  renderSongPlayer();
}

function renderSongPlayer() {
  const s = currentSong;
  const player = $('#song-player');
  player.innerHTML = `
    <button class="btn-back" id="song-back" style="display:block;margin-bottom:12px">← Retour aux chansons</button>
    <div class="song-progress-label">${s.title}</div>
    <div class="song-now">
      <div class="song-chord-big" id="song-chord">${s.labels[0]}</div>
      <div class="song-chord-next" id="song-next">Ensuite : ${s.labels[1] || '—'}</div>
    </div>
    <div class="song-diagram" id="song-diagram"></div>
    <div class="song-timeline" id="song-timeline">
      ${s.labels.map((lab, i) => `<div class="song-beat ${i === 0 ? 'active' : ''}" data-i="${i}">${lab}</div>`).join('')}
    </div>
    <div class="song-controls">
      <button class="btn secondary" id="song-prev-beat">◀</button>
      <button class="btn primary" id="song-play">${songPlaying ? 'Pause' : '▶ Jouer'}</button>
      <button class="btn secondary" id="song-next-beat">▶</button>
    </div>
    <p style="text-align:center;color:var(--text-muted);font-size:0.82rem;margin-top:14px">
      Suis les accords un par un. Le diagramme t’indique où placer tes doigts.
    </p>
  `;

  // Diagram for current chord
  updateSongChordVisual();

  $('#song-back').addEventListener('click', () => {
    stopSong();
    player.hidden = true;
    $('#song-list').hidden = false;
  });
  $('#song-play').addEventListener('click', toggleSongPlay);
  $('#song-prev-beat').addEventListener('click', () => { stopSongAuto(); songIndex = Math.max(0, songIndex - 1); updateSongChordVisual(); });
  $('#song-next-beat').addEventListener('click', () => { stopSongAuto(); nextSongBeat(); });
}

function getChordById(id) {
  return [...CHORDS.open, ...CHORDS.barre, ...CHORDS.power].find(c => c.id === id);
}

function updateSongChordVisual() {
  const s = currentSong;
  if (!s) return;
  const label = s.labels[songIndex];
  const chordId = s.chords[songIndex];
  const chordEl = $('#song-chord');
  if (chordEl) {
    chordEl.textContent = label;
    chordEl.classList.remove('change');
    void chordEl.offsetWidth;
    chordEl.classList.add('change');
  }
  const nextEl = $('#song-next');
  if (nextEl) nextEl.textContent = songIndex < s.labels.length - 1 ? `Ensuite : ${s.labels[songIndex + 1]}` : 'Fin !';

  const chord = getChordById(chordId);
  const diag = $('#song-diagram');
  if (diag && chord) diag.innerHTML = drawChordDiagram(chord, 160);

  $$('.song-beat').forEach((b, i) => {
    b.classList.toggle('active', i === songIndex);
    b.classList.toggle('done', i < songIndex);
  });
}

function nextSongBeat() {
  if (!currentSong) return;
  if (songIndex < currentSong.labels.length - 1) {
    songIndex++;
    updateSongChordVisual();
  } else {
    stopSong();
    addStars(2, 'Chanson terminée !');
    // Reset for replay
    songIndex = 0;
    updateSongChordVisual();
    const btn = $('#song-play');
    if (btn) btn.textContent = '▶ Rejouer';
  }
}

function toggleSongPlay() {
  if (songPlaying) stopSongAuto();
  else startSongAuto();
}

function startSongAuto() {
  if (!currentSong) return;
  songPlaying = true;
  const btn = $('#song-play');
  if (btn) btn.textContent = 'Pause';
  // Duration per chord based on BPM (1 bar = 4 beats assumed)
  const ms = (60000 / currentSong.bpm) * 4;
  songTimer = setInterval(() => nextSongBeat(), ms);
}

function stopSongAuto() {
  songPlaying = false;
  if (songTimer) { clearInterval(songTimer); songTimer = null; }
  const btn = $('#song-play');
  if (btn) btn.textContent = '▶ Jouer';
}

function stopSong() {
  stopSongAuto();
  currentSong = null;
  songIndex = 0;
}

/* ---- Metronome ---- */
function toggleMetronome() { if (metronomePlaying) stopMetronome(); else startMetronome(); }
function startMetronome() {
  metronomePlaying = true; metronomeBeat = 0;
  const btn = $('#bpm-toggle'); if (btn) btn.textContent = 'Stop';
  playClick(true); updateBeatDots();
  metronomeInterval = setInterval(() => {
    metronomeBeat = (metronomeBeat + 1) % 4;
    playClick(metronomeBeat === 0); updateBeatDots();
  }, 60000 / metronomeBpm);
}
function restartMetronome() { stopMetronome(); startMetronome(); }
function stopMetronome() {
  metronomePlaying = false;
  if (metronomeInterval) clearInterval(metronomeInterval);
  metronomeInterval = null;
  const btn = $('#bpm-toggle'); if (btn) btn.textContent = 'Démarrer';
  $$('.beat-dot').forEach(d => d.classList.remove('active'));
}
function updateBeatDots() { $$('.beat-dot').forEach((d, i) => d.classList.toggle('active', i === metronomeBeat)); }
function playClick(strong) {
  try {
    const ctx = detector.audioContext || new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain); gain.connect(ctx.destination);
    osc.frequency.value = strong ? 1000 : 700;
    gain.gain.value = 0.15;
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
    osc.stop(ctx.currentTime + 0.08);
  } catch (e) {}
}

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

showView('home');
renderStringButtons();
renderChordGrid();
renderLessonList();
updateStarsUI();
