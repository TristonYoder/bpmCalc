const DIVISIONS = [
  { name: '1 Bar',           bars: 1,                       type: 'bar' },
  { name: '2 Bars',          bars: 2,                       type: 'bar' },
  { name: '4 Bars',          bars: 4,                       type: 'bar' },
  { name: '8 Bars',          bars: 8,                       type: 'bar' },
  { name: '12 Bars',         bars: 12,                      type: 'bar' },
  { name: '16 Bars',         bars: 16,                      type: 'bar' },
  { name: 'Whole',           label: '1/1',    beats: 4,     type: 'straight' },
  { name: 'Dotted Half',     label: '1/2 ·',  beats: 3,     type: 'dotted' },
  { name: 'Half',            label: '1/2',    beats: 2,     type: 'straight' },
  { name: 'Half Triplet',    label: '1/2 T',  beats: 4/3,   type: 'triplet' },
  { name: 'Dotted Quarter',  label: '1/4 ·',  beats: 1.5,   type: 'dotted' },
  { name: 'Quarter',         label: '1/4',    beats: 1,     type: 'straight' },
  { name: 'Quarter Triplet', label: '1/4 T',  beats: 2/3,   type: 'triplet' },
  { name: 'Dotted Eighth',   label: '1/8 ·',  beats: 0.75,  type: 'dotted' },
  { name: 'Eighth',          label: '1/8',    beats: 0.5,   type: 'straight' },
  { name: 'Eighth Triplet',  label: '1/8 T',  beats: 1/3,   type: 'triplet' },
  { name: 'Dotted 16th',     label: '1/16 ·', beats: 0.375, type: 'dotted' },
  { name: '16th',            label: '1/16',   beats: 0.25,  type: 'straight' },
  { name: '16th Triplet',    label: '1/16 T', beats: 1/6,   type: 'triplet' },
  { name: '32nd',            label: '1/32',   beats: 0.125, type: 'straight' },
  { name: '32nd Triplet',    label: '1/32 T', beats: 1/12,  type: 'triplet' },
  { name: '64th',            label: '1/64',   beats: 0.0625, type: 'straight' },
];

let state = {
  bpm: 120,
  fps: 30,
  sampleRate: 48000,
  timeSigNum: 4,
  timeSigDen: 4,
};

function timeSigBeats() {
  return state.timeSigNum * (4 / state.timeSigDen);
}

let tapTimes = [];
let tapResetTimer = null;
let holdInterval = null;

// ── Computation ──────────────────────────────────────────────────────────────

function getBeats(div) {
  if (div.type === 'bar') return timeSigBeats() * div.bars;
  return div.beats;
}

function compute(beats) {
  const seconds = (60 / state.bpm) * beats;
  const ms = seconds * 1000;
  const hz = 1 / seconds;
  const samples = Math.round(seconds * state.sampleRate);
  const secFrames = toSecFrames(seconds, state.fps);
  return { seconds, ms, hz, samples, secFrames };
}

function toSecFrames(seconds, fps) {
  const totalFrames = Math.round(seconds * fps);
  const s = Math.floor(totalFrames / fps);
  const f = totalFrames % Math.round(fps);
  return `${s}:${String(f).padStart(2, '0')}`;
}

// ── Formatting ───────────────────────────────────────────────────────────────

function fmtMs(ms) {
  if (ms >= 10000) return ms.toFixed(0);
  if (ms >= 1000) return ms.toFixed(1);
  return ms.toFixed(2);
}

function fmtSec(s) {
  if (s >= 10) return s.toFixed(4);
  return s.toFixed(5);
}

function fmtHz(hz) {
  if (hz >= 1000) return hz.toFixed(1);
  if (hz >= 100) return hz.toFixed(2);
  if (hz >= 10) return hz.toFixed(3);
  return hz.toFixed(4);
}

function fmtSamples(n) {
  return n.toLocaleString('en-US');
}

// ── Render ───────────────────────────────────────────────────────────────────

function renderTable() {
  const tbody = document.getElementById('resultsBody');
  tbody.innerHTML = '';

  for (const div of DIVISIONS) {
    const beats = getBeats(div);
    const { seconds, ms, hz, samples, secFrames } = compute(beats);

    const tr = document.createElement('tr');
    tr.className = `row-${div.type}`;

    // Division name cell
    const tdName = document.createElement('td');
    const label = div.type === 'bar'
      ? `${div.bars > 1 ? div.bars + '× ' : ''}${state.timeSigNum}/${state.timeSigDen}`
      : div.label;
    tdName.innerHTML = `<span class="div-name">${div.name}</span><span class="div-label">${label}</span>`;
    tr.appendChild(tdName);

    // Value cells
    const values = [
      { raw: ms.toFixed(2),       display: fmtMs(ms) + ' ms' },
      { raw: fmtSec(seconds),     display: fmtSec(seconds) + ' s' },
      { raw: secFrames,           display: secFrames },
      { raw: fmtHz(hz),           display: fmtHz(hz) + ' Hz' },
      { raw: String(samples),     display: fmtSamples(samples) },
    ];

    for (const v of values) {
      const td = document.createElement('td');
      td.textContent = v.display;
      td.classList.add('copyable');
      td.title = 'Click to copy';
      td.addEventListener('click', () => copyValue(v.raw, td));
      tr.appendChild(td);
    }

    tbody.appendChild(tr);
  }
}

// ── Clipboard ────────────────────────────────────────────────────────────────

function copyValue(text, el) {
  navigator.clipboard.writeText(text).then(() => {
    showToast(`Copied: ${text}`);
    el.classList.add('copied');
    setTimeout(() => el.classList.remove('copied'), 600);
  }).catch(() => {
    // Fallback for older browsers
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    showToast(`Copied: ${text}`);
  });
}

let toastTimer = null;
function showToast(msg) {
  const toast = document.getElementById('toast');
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2000);
}

// ── Tap Tempo ────────────────────────────────────────────────────────────────

function tap() {
  const now = performance.now();

  // Reset if gap > 2.5s (tempo drift)
  if (tapTimes.length > 0 && now - tapTimes[tapTimes.length - 1] > 2500) {
    tapTimes = [];
  }

  tapTimes.push(now);
  if (tapTimes.length > 8) tapTimes = tapTimes.slice(-8);

  if (tapTimes.length < 2) return;

  const intervals = [];
  for (let i = 1; i < tapTimes.length; i++) {
    intervals.push(tapTimes[i] - tapTimes[i - 1]);
  }
  const avg = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  const detected = Math.round(60000 / avg);

  state.bpm = Math.max(1, Math.min(999, detected));
  document.getElementById('bpmInput').value = state.bpm;
  renderTable();
}

// ── BPM adjust with hold-to-repeat ──────────────────────────────────────────

function adjustBpm(delta) {
  state.bpm = Math.max(1, Math.min(999, state.bpm + delta));
  document.getElementById('bpmInput').value = state.bpm;
  renderTable();
}

function startHold(delta) {
  adjustBpm(delta);
  holdInterval = setInterval(() => adjustBpm(delta), 80);
}

function stopHold() {
  clearInterval(holdInterval);
  holdInterval = null;
}

// ── Init ─────────────────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  const bpmInput = document.getElementById('bpmInput');
  const bpmMinus = document.getElementById('bpmMinus');
  const bpmPlus = document.getElementById('bpmPlus');
  const tapBtn = document.getElementById('tapBtn');
  const fpsSelect = document.getElementById('fpsSelect');
  const sampleRateSelect = document.getElementById('sampleRateSelect');
  const timeSigNum = document.getElementById('timeSigNum');
  const timeSigDen = document.getElementById('timeSigDen');

  bpmInput.addEventListener('input', () => {
    const v = parseInt(bpmInput.value);
    if (!isNaN(v) && v >= 1 && v <= 999) {
      state.bpm = v;
      renderTable();
    }
  });

  // Hold to repeat on +/- buttons
  ['mousedown', 'touchstart'].forEach(evt => {
    bpmMinus.addEventListener(evt, e => { e.preventDefault(); startHold(-1); });
    bpmPlus.addEventListener(evt, e => { e.preventDefault(); startHold(1); });
  });
  ['mouseup', 'mouseleave', 'touchend', 'touchcancel'].forEach(evt => {
    bpmMinus.addEventListener(evt, stopHold);
    bpmPlus.addEventListener(evt, stopHold);
  });

  tapBtn.addEventListener('click', tap);

  // Space bar to tap (when not focused on an input)
  document.addEventListener('keydown', e => {
    if (e.code === 'Space' && e.target.tagName !== 'INPUT' && e.target.tagName !== 'SELECT') {
      e.preventDefault();
      tap();
    }
    if (e.code === 'ArrowUp') { e.preventDefault(); adjustBpm(1); }
    if (e.code === 'ArrowDown') { e.preventDefault(); adjustBpm(-1); }
  });

  fpsSelect.addEventListener('change', () => {
    state.fps = parseFloat(fpsSelect.value);
    renderTable();
  });

  sampleRateSelect.addEventListener('change', () => {
    state.sampleRate = parseInt(sampleRateSelect.value);
    renderTable();
  });

  function updateTimeSig() {
    const num = parseInt(timeSigNum.value);
    const den = parseInt(timeSigDen.value);
    if (!isNaN(num) && num >= 1) state.timeSigNum = num;
    if (!isNaN(den) && den >= 1) state.timeSigDen = den;
    renderTable();
  }

  timeSigNum.addEventListener('input', updateTimeSig);
  timeSigNum.addEventListener('change', updateTimeSig);
  timeSigDen.addEventListener('input', updateTimeSig);
  timeSigDen.addEventListener('change', updateTimeSig);

  renderTable();
});
