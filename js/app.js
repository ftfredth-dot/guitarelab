/* GuitareLab – Application principale */

const detector = new PitchDetector();
let micActive = false;
let currentView = 'home';
let selectedString = null;
let currentChordFilter = 'open';
let currentLesson = null;
let currentStep = 0;
let practiceMode = null;
let practiceScore = { correct: 0, total: 0 };
let practiceTarget = null;
let metronomeInterval = null;
let metronomeBpm = 80;
let metronomeBeat = 0;
let metronomePlaying = false;

// ---------- DOM helpers ----------
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

// ---------- Navigation ----------
function showView(name) {
  currentView = name;
  $$('.view').forEach(v => v.classList.remove('active'));
  const view = $(`#view-${name}`);
  if (view) view.classList.add('active');
  $$('.nav-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.view === name);
  });
  // Reset sub-views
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
  if (name === 'tuner') {
    renderStringButtons();
  }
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

  // Needle: -50¢ → 0%, 0¢ → 50%, +50¢ → 100%
  const clamped = Math.max(-50, Math.min(50, info.cents));
  const pct = 50 + (clamped / 50) * 50;
  needle.style.left = `${pct}%`;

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

  // Highlight matching string if selected
  if (selectedString !== null) {
    const target = GUITAR_STRINGS[selectedString];
    const targetMidi = Math.round(12 * Math.log2(target.freq / 440) + 69);
    if (info.midi === targetMidi || info.midi === targetMidi + 12) {
      // good
    }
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
  detail.dataset.chordId = id;
}

$('#chord-back').addEventListener('click', () => {
  $('#chord-detail').hidden = true;
  $('#chord-grid').hidden = false;
});

function updateChordDetection(info) {
  if (!info) {
    $('#chord-detected').textContent = '—';
    return;
  }
  $('#chord-detected').textContent = info.fullName;
  // Simple feedback: just show the note. Full chord detection would need multi-pitch.
  $('#chord-feedback').textContent = Math.abs(info.cents) <= 8 ? 'Note claire ✓' : 'Ajuste un peu…';
}

// ---------- LESSONS ----------
function renderLessonList() {
  const list = $('#lesson-list');
  list.innerHTML = LESSONS.map((l, i) => `
    <button class="lesson-card" data-idx="${i}">
      <div class="lesson-num">${i + 1}</div>
      <div class="lesson-info">
        <h3>${l.title}</h3>
        <p>${l.description}</p>
      </div>
      <span class="lesson-badge">${l.level}</span>
    </button>
  `).join('');
  $$('.lesson-card', list).forEach(btn => {
    btn.addEventListener('click', () => openLesson(+btn.dataset.idx));
  });
}

function openLesson(idx) {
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
  $('#lesson-next').textContent = currentStep === total - 1 ? 'Terminer' : 'Suivant';

  // Inject diagrams if needed
  setTimeout(() => {
    const map = {
      'lesson-diagram-em': 'em',
      'lesson-diagram-am': 'am',
      'lesson-diagram-g': 'g',
      'lesson-diagram-c': 'c',
      'lesson-diagram-e5': 'e5'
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
});

$('#lesson-prev').addEventListener('click', () => {
  if (currentStep > 0) {
    currentStep--;
    renderLessonStep();
  }
});

$('#lesson-next').addEventListener('click', () => {
  if (currentStep < currentLesson.steps.length - 1) {
    currentStep++;
    renderLessonStep();
  } else {
    $('#lesson-player').hidden = true;
    $('#lesson-list').hidden = false;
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
  $('.practice-modes').style.display = 'none';
  const area = $('#practice-area');
  area.hidden = false;
  const content = $('#practice-content');

  if (mode === 'notes') {
    practiceScore = { correct: 0, total: 0 };
    content.innerHTML = `
      <div class="target-label">Joue cette note (corde à vide ou frettée)</div>
      <div class="target-note" id="practice-target">—</div>
      <div class="score-row">
        <div><span>Réussis</span> <strong id="score-correct">0</strong></div>
        <div><span>Total</span> <strong id="score-total">0</strong></div>
      </div>
      <button class="btn primary" id="btn-next-note" style="width:100%;margin-top:12px">Note suivante</button>
      <p style="text-align:center;color:var(--text-muted);font-size:0.85rem;margin-top:12px">Active le micro si ce n’est pas déjà fait</p>
    `;
    pickNewNote();
    $('#btn-next-note').addEventListener('click', pickNewNote);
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
  $('#practice-target').textContent = practiceTarget.name + practiceTarget.octave;
  $('#practice-target').style.color = '';
}

function updatePracticeNotes(info) {
  if (!info || !practiceTarget) return;
  const targetName = practiceTarget.name + practiceTarget.octave;
  if (info.fullName === targetName || (info.note === practiceTarget.name && Math.abs(info.octave - practiceTarget.octave) <= 1)) {
    if (Math.abs(info.cents) < 20) {
      $('#practice-target').style.color = 'var(--success)';
      practiceScore.correct++;
      practiceScore.total++;
      $('#score-correct').textContent = practiceScore.correct;
      $('#score-total').textContent = practiceScore.total;
      setTimeout(pickNewNote, 600);
    }
  }
}

function pickNewChord() {
  const all = [...CHORDS.open.slice(0, 8)];
  const chord = all[Math.floor(Math.random() * all.length)];
  practiceTarget = chord;
  $('#practice-chord-name').textContent = chord.name;
  $('#practice-chord-diagram').innerHTML = drawChordDiagram(chord, 150);
}

function updatePracticeChords(info) {
  // Visual feedback only for now (full polyphonic detection is complex)
  if (info) {
    // could highlight
  }
}

// Metronome
function toggleMetronome() {
  if (metronomePlaying) stopMetronome();
  else startMetronome();
}

function startMetronome() {
  metronomePlaying = true;
  metronomeBeat = 0;
  $('#bpm-toggle').textContent = 'Stop';
  const interval = 60000 / metronomeBpm;
  playClick(true);
  updateBeatDots();
  metronomeInterval = setInterval(() => {
    metronomeBeat = (metronomeBeat + 1) % 4;
    playClick(metronomeBeat === 0);
    updateBeatDots();
  }, interval);
}

function restartMetronome() {
  stopMetronome();
  startMetronome();
}

function stopMetronome() {
  metronomePlaying = false;
  if (metronomeInterval) clearInterval(metronomeInterval);
  metronomeInterval = null;
  const btn = $('#bpm-toggle');
  if (btn) btn.textContent = 'Démarrer';
  $$('.beat-dot').forEach(d => d.classList.remove('active'));
}

function updateBeatDots() {
  $$('.beat-dot').forEach((d, i) => {
    d.classList.toggle('active', i === metronomeBeat);
  });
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

// ---------- PWA / Service Worker ----------
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// ---------- Init ----------
showView('home');
renderStringButtons();
renderChordGrid();
renderLessonList();
