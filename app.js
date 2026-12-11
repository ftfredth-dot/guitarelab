/* GuitareLab – Application principale (version enrichie) */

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

// Progress stored in localStorage
const STORAGE_KEY = 'guitarelab_progress';
function loadProgress() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {
      stars: 0,
      lessonsCompleted: {},
      lessonStars: {},
      streak: 0,
      lastPlayDate: null
    };
  } catch { return { stars: 0, lessonsCompleted: {}, lessonStars: {}, streak: 0, lastPlayDate: null }; }
}
function saveProgress(p) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(p));
}
let progress = loadProgress();

// Update streak
(function updateStreak() {
  const today = new Date().toDateString();
  if (progress.lastPlayDate !== today) {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if (progress.lastPlayDate === yesterday.toDateString()) {
      progress.streak = (progress.streak || 0) + 1;
    } else if (progress.lastPlayDate !== today) {
      progress.streak = 1;
    }
    progress.lastPlayDate = today;
    saveProgress(progress);
  }
})();

// ---------- DOM helpers ----------
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

// ---------- Stars & Progress UI ----------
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
  $('#success-text').textContent = title;
  $('#success-sub').textContent = subtitle || '';
  overlay.hidden = false;
  setTimeout(() => { overlay.hidden = true; }, 1600);
}

// ---------- Navigation ----------
function showView(name) {
  currentView = name;
  $$('.view').forEach(v => v.classList.remove('active'));
  const view = $(`#view-${name}`);
  if (view) view.classList.add('active');
  $$('.nav-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.view === name);
  });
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

$$('.nav-btn').forEach(btn => {
  btn.addEventListener('click', () => showView(btn.dataset.view));
});
$$('.card[data-goto]').forEach(card => {
  card.addEventListener('click', () => showView(card.dataset.goto));
});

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
      alert('Impossible d’accéder au micro. Vérifie les permissions du navigateur (HTTPS ou localhost requis).');
    }
  }
}
$('#btn-mic').addEventListener('click', toggleMic);

detector.onLevel = (level) => {
  $('#mic-level-fill').style.width = `${Math.round(level * 100)}%`;
};

detector.onPitch = (info) => {
  if (currentView === 'tuner') updateTunerDisplay(info);
  if (currentView === 'chords' && !$('#chord-detail').hidden) updateChordDetection(info);
  if (currentView === 'practice' && practiceMode === 'notes') updatePracticeNotes(info);
  if (currentView === 'practice' && practiceMode === 'fretboard') updateFretboardPractice(info);
  if (currentView === 'practice' && practiceMode === 'chords') updatePracticeChords(info);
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
    btn.addEventListener('click', () => {
      selectedString = +btn.dataset.idx;
      renderStringButtons();
    });
  });
}

function updateTunerDisplay(info) {
  const noteEl = $('#tuner-note');
  const centsEl = $('#tuner-cents');
  const freqEl = $('#tuner-freq');
  const needle = $('#tuner-needle');
  const status = $('#tuner-status');
  if (!info) {
    noteEl.textContent = '—';
    noteEl.className = 'note-big';
    centsEl.textContent = '0 ¢';
    freqEl.textContent = '— Hz';
    needle.style.left = '50%';
    return;
  }
  noteEl.textContent = info.fullName;
  centsEl.textContent = `${info.cents > 0 ? '+' : ''}${info.cents} ¢`;
  freqEl.textContent = `${info.frequency} Hz`;
  const clamped = Math.max(-50, Math.min(50, info.cents));
  needle.style.left = `${50 + (clamped / 50) * 50}%`;
  noteEl.className = 'note-big';
  if (Math.abs(info.cents) <= 5) {
    noteEl.classList.add('in-tune');
    status.textContent = '✓ Juste !';
  } else if (info.cents < 0) {
    noteEl.classList.add('flat');
    status.textContent = 'Trop bas → serre la mécanique';
  } else {
    noteEl.classList.add('sharp');
    status.textContent = 'Trop haut → desserre la mécanique';
  }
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
  $$('.chord-item', grid).forEach(btn => {
    btn.addEventListener('click', () => openChordDetail(btn.dataset.id));
  });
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
  const detail = $('#chord-detail');
  detail.hidden = false;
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
  $$('.lesson-card', list).forEach(btn => {
    btn.addEventListener('click', () => openLesson(+btn.dataset.idx));
  });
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
    const map = {
      'lesson-diagram-em': 'em', 'lesson-diagram-am': 'am',
      'lesson-diagram-g': 'g', 'lesson-diagram-c': 'c', 'lesson-diagram-e5': 'e5'
    };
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
$('#lesson-prev').addEventListener('click', () => {
  if (currentStep > 0) { currentStep--; renderLessonStep(); }
});
$('#lesson-next').addEventListener('click', () => {
  if (currentStep < currentLesson.steps.length - 1) {
    currentStep++;
    renderLessonStep();
  } else {
    // Complete lesson
    const id = currentLesson.id;
    const wasNew = !progress.lessonsCompleted[id];
    progress.lessonsCompleted[id] = true;
    const prevStars = progress.lessonStars[id] || 0;
    progress.lessonStars[id] = Math.min(3, prevStars + 1);
    if (wasNew) {
      progress.stars = (progress.stars || 0) + 2;
      saveProgress(progress);
      showSuccess('Leçon terminée !', '+2 étoiles');
    } else {
      progress.stars = (progress.stars || 0) + 1;
      saveProgress(progress);
      showSuccess('Encore plus fort !', '+1 étoile');
    }
    updateStarsUI();
    $('#lesson-player').hidden = true;
    $('#lesson-list').hidden = false;
    renderLessonList();
  }
});

// ---------- PRACTICE ----------
$$('.practice-card').forEach(card => {
  card.addEventListener('click', () => startPractice(card.dataset.mode));
});
$('#practice-back').addEventListener('click', () => {
  stopMetronome();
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

  if (mode === 'notes') {
    content.innerHTML = `
      <div class="target-label">Joue cette note (corde à vide ou frettée)</div>
      <div class="target-note" id="practice-target">—</div>
      <div class="combo-bar" id="combo-bar">
        ${[0,1,2,3,4].map(i => `<div class="combo-pip" data-i="${i}"></div>`).join('')}
      </div>
      <div class="score-row">
        <div><span>Réussis</span> <strong id="score-correct">0</strong></div>
        <div><span>Combo</span> <strong id="score-combo">0</strong></div>
      </div>
      <button class="btn primary" id="btn-next-note" style="width:100%;margin-top:12px">Note suivante</button>
      <p style="text-align:center;color:var(--text-muted);font-size:0.85rem;margin-top:12px">Active le micro si ce n’est pas déjà fait</p>
    `;
    pickNewNote();
    $('#btn-next-note').addEventListener('click', pickNewNote);
  } else if (mode === 'fretboard') {
    content.innerHTML = `
      <div class="note-target-card">
        <div class="big-note" id="fb-target-note">—</div>
        <div class="note-hint" id="fb-hint">Trouve cette note sur le manche et joue-la</div>
      </div>
      <div class="fretboard-wrap">
        <div class="fretboard" id="fretboard"></div>
      </div>
      <div class="score-row">
        <div><span>Réussis</span> <strong id="fb-correct">0</strong></div>
        <div><span>Total</span> <strong id="fb-total">0</strong></div>
      </div>
      <button class="btn primary" id="btn-next-fb" style="width:100%;margin-top:12px">Note suivante</button>
    `;
    renderFretboard();
    pickFretboardNote();
    $('#btn-next-fb').addEventListener('click', pickFretboardNote);
  } else if (mode === 'chords') {
    content.innerHTML = `
      <div class="target-label">Place et joue cet accord</div>
      <div class="target-note" id="practice-chord-name" style="font-size:2.8rem">—</div>
      <div class="diagram-wrap" id="practice-chord-diagram" style="display:flex;justify-content:center;margin:12px 0"></div>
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
        <div class="beat-dots" id="beat-dots">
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

function pickNewNote() {
  const notes = [
    { name: 'E', octave: 2 }, { name: 'A', octave: 2 }, { name: 'D', octave: 3 },
    { name: 'G', octave: 3 }, { name: 'B', octave: 3 }, { name: 'E', octave: 4 },
    { name: 'C', octave: 3 }, { name: 'F', octave: 3 }, { name: 'A', octave: 3 }
  ];
  practiceTarget = notes[Math.floor(Math.random() * notes.length)];
  const el = $('#practice-target');
  if (el) {
    el.textContent = practiceTarget.name + practiceTarget.octave;
    el.style.color = '';
    el.style.webkitTextFillColor = '';
  }
}

function updateComboUI() {
  $$('.combo-pip').forEach((p, i) => {
    p.classList.toggle('filled', i < practiceScore.combo);
  });
  const c = $('#score-combo');
  if (c) c.textContent = practiceScore.combo;
}

function updatePracticeNotes(info) {
  if (!info || !practiceTarget) return;
  const targetName = practiceTarget.name + practiceTarget.octave;
  if (info.note === practiceTarget.name && Math.abs(info.octave - practiceTarget.octave) <= 1) {
    if (Math.abs(info.cents) < 25) {
      const el = $('#practice-target');
      if (el) {
        el.style.webkitTextFillColor = '#34d399';
        el.style.color = '#34d399';
      }
      practiceScore.correct++;
      practiceScore.total++;
      practiceScore.combo = Math.min(5, practiceScore.combo + 1);
      const sc = $('#score-correct');
      if (sc) sc.textContent = practiceScore.correct;
      updateComboUI();
      if (practiceScore.combo >= 5) {
        addStars(1, 'Combo ×5 !');
        practiceScore.combo = 0;
        updateComboUI();
      }
      setTimeout(pickNewNote, 700);
    }
  }
}

// ---- Fretboard ----
const FB_STRINGS = [
  { name: 'e', open: 'E', openOct: 4 },
  { name: 'B', open: 'B', openOct: 3 },
  { name: 'G', open: 'G', openOct: 3 },
  { name: 'D', open: 'D', openOct: 3 },
  { name: 'A', open: 'A', openOct: 2 },
  { name: 'E', open: 'E', openOct: 2 }
];
const NOTE_SEQ = ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];

function noteAtFret(stringIdx, fret) {
  const s = FB_STRINGS[stringIdx];
  let idx = NOTE_SEQ.indexOf(s.open);
  if (idx < 0) idx = NOTE_SEQ.indexOf(s.open.replace('♯','#'));
  // simplify: use our NOTE_NAMES from pitch.js
  const names = ['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
  let i = names.indexOf(s.open);
  if (i < 0) i = 0;
  const newIdx = (i + fret) % 12;
  let oct = s.openOct;
  if (i + fret >= 12) oct += Math.floor((i + fret) / 12);
  return { note: names[newIdx], octave: oct, fullName: names[newIdx] + oct };
}

function renderFretboard() {
  const frets = 5;
  let html = '';
  // markers
  html += '<div class="fb-markers"><div style="width:28px"></div>';
  for (let f = 0; f <= frets; f++) {
    html += `<div class="fb-marker">${f === 0 ? '0' : f}</div>`;
  }
  html += '</div>';

  FB_STRINGS.forEach((s, si) => {
    html += `<div class="fb-row"><div class="fb-string-label">${s.name}</div><div class="fb-frets">`;
    for (let f = 0; f <= frets; f++) {
      const n = noteAtFret(si, f);
      html += `<div class="fb-fret" data-s="${si}" data-f="${f}" data-note="${n.fullName}">
        <div class="fb-dot">${n.note}</div>
      </div>`;
    }
    html += '</div></div>';
  });
  const fb = $('#fretboard');
  if (fb) fb.innerHTML = html;
}

function pickFretboardNote() {
  // Pick a random note in first 5 frets
  const si = Math.floor(Math.random() * 6);
  const f = Math.floor(Math.random() * 6);
  fretboardTarget = noteAtFret(si, f);
  fretboardTarget.string = si;
  fretboardTarget.fret = f;

  const noteEl = $('#fb-target-note');
  if (noteEl) noteEl.textContent = fretboardTarget.fullName;
  const hint = $('#fb-hint');
  if (hint) hint.textContent = `Corde ${FB_STRINGS[si].name} · case ${f}`;

  // Highlight target on fretboard
  $$('.fb-fret').forEach(el => {
    el.classList.remove('highlight', 'correct', 'played');
    if (+el.dataset.s === si && +el.dataset.f === f) {
      el.classList.add('highlight');
    }
  });
}

function updateFretboardPractice(info) {
  if (!info || !fretboardTarget) return;
  if (info.note === fretboardTarget.note && Math.abs(info.octave - fretboardTarget.octave) <= 1 && Math.abs(info.cents) < 30) {
    // Correct!
    $$('.fb-fret.highlight').forEach(el => {
      el.classList.remove('highlight');
      el.classList.add('correct');
    });
    practiceScore.correct++;
    practiceScore.total++;
    const c = $('#fb-correct');
    if (c) c.textContent = practiceScore.correct;
    const t = $('#fb-total');
    if (t) t.textContent = practiceScore.total;

    if (practiceScore.correct % 5 === 0) {
      addStars(1, '5 notes réussies !');
    }
    setTimeout(pickFretboardNote, 900);
  }
}

function pickNewChord() {
  const all = [...CHORDS.open.slice(0, 8)];
  const chord = all[Math.floor(Math.random() * all.length)];
  practiceTarget = chord;
  const nameEl = $('#practice-chord-name');
  if (nameEl) nameEl.textContent = chord.name;
  const diag = $('#practice-chord-diagram');
  if (diag) diag.innerHTML = drawChordDiagram(chord, 150);
}
function updatePracticeChords(info) { /* visual only */ }

// Metronome
function toggleMetronome() {
  if (metronomePlaying) stopMetronome();
  else startMetronome();
}
function startMetronome() {
  metronomePlaying = true;
  metronomeBeat = 0;
  const btn = $('#bpm-toggle');
  if (btn) btn.textContent = 'Stop';
  const interval = 60000 / metronomeBpm;
  playClick(true);
  updateBeatDots();
  metronomeInterval = setInterval(() => {
    metronomeBeat = (metronomeBeat + 1) % 4;
    playClick(metronomeBeat === 0);
    updateBeatDots();
  }, interval);
}
function restartMetronome() { stopMetronome(); startMetronome(); }
function stopMetronome() {
  metronomePlaying = false;
  if (metronomeInterval) clearInterval(metronomeInterval);
  metronomeInterval = null;
  const btn = $('#bpm-toggle');
  if (btn) btn.textContent = 'Démarrer';
  $$('.beat-dot').forEach(d => d.classList.remove('active'));
}
function updateBeatDots() {
  $$('.beat-dot').forEach((d, i) => d.classList.toggle('active', i === metronomeBeat));
}
function playClick(strong) {
  try {
    const ctx = detector.audioContext || new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.frequency.value = strong ? 1000 : 700;
    gain.gain.value = 0.15;
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
    osc.stop(ctx.currentTime + 0.08);
  } catch (e) {}
}

// PWA
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// Init
showView('home');
renderStringButtons();
renderChordGrid();
renderLessonList();
updateStarsUI();
