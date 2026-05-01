/* ═══════════════════════════════════════════════════
   LucySpace — main.js
   Luciana · CSIT 212 · Montclair State University
═══════════════════════════════════════════════════ */

/* ────────────────────────────────────────────────
   NAVIGATION
──────────────────────────────────────────────── */

// Wire up all nav buttons via event delegation (no inline scripts needed)
document.addEventListener('DOMContentLoaded', () => {
  // Nav buttons
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const pageId = btn.dataset.page;
      if (pageId) {
        showPage(pageId);
        closeNav();
      }
    });
  });

  // Hamburger toggle
  const hamburger = document.getElementById('hamburger');
  if (hamburger) {
    hamburger.addEventListener('click', () => {
      const nav    = document.getElementById('navLinks');
      const isOpen = nav.classList.toggle('open');
      hamburger.setAttribute('aria-expanded', String(isOpen));
    });
  }

  // Seed sample pins if board is empty on first ever visit
  if (!localStorage.getItem('lucyspace_pins_seeded')) {
    seedSamplePins();
    localStorage.setItem('lucyspace_pins_seeded', '1');
  }

  // Boot to home page
  showPage('page-home');
  newQuote(); // pre-load a quote
});

function closeNav() {
  const nav       = document.getElementById('navLinks');
  const hamburger = document.getElementById('hamburger');
  nav?.classList.remove('open');
  hamburger?.setAttribute('aria-expanded', 'false');
}

// Close mobile nav when clicking outside
document.addEventListener('click', (e) => {
  const nav  = document.getElementById('navLinks');
  const btn  = document.getElementById('hamburger');
  if (nav?.classList.contains('open') && !nav.contains(e.target) && e.target !== btn) {
    closeNav();
  }
});

function showPage(id) {
  // Hide all pages
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

  // Show target
  const target = document.getElementById(id);
  if (!target) return;
  target.classList.add('active');

  // Update active nav button
  document.querySelectorAll('.nav-btn').forEach(b => {
    b.classList.toggle('active', b.dataset.page === id);
  });

  // Scroll to top
  window.scrollTo({ top: 0, behavior: 'smooth' });

  // Page-specific initialisation
  if (id === 'page-board')   renderPins();
  if (id === 'page-journey') animateSkillBars();
  if (id === 'page-vibes')   initPlayer();
}

// Expose globally so onclick="" attributes still work on explore-cards
window.showPage = showPage;


/* ────────────────────────────────────────────────
   TOAST NOTIFICATION
──────────────────────────────────────────────── */
let toastTimer = null;
function showToast(msg) {
  const t = document.getElementById('toast');
  if (!t) return;
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}


/* ────────────────────────────────────────────────
   INSPIRATION BOARD — localStorage
──────────────────────────────────────────────── */
const CAT_EMOJI = {
  outfits: '👗', hairstyles: '💇', quotes: '✨', study: '📚',
  lifestyle: '🌿', beauty: '💄', beach: '🌊', goals: '🎯',
};

const SAMPLE_PINS = [
  { id: 1000, title: 'Summer Linen Set',    category: 'outfits',    imageURL: '', note: 'Beige wide-leg trousers + matching blazer 🌿' },
  { id: 1001, title: 'Soft Waves Tutorial', category: 'hairstyles', imageURL: '', note: 'Salt spray + diffuser — beach waves in 10 min' },
  { id: 1002, title: 'She believed she could', category: 'quotes', imageURL: '', note: '— the mantra ✨' },
  { id: 1003, title: 'Desk Setup Inspo',    category: 'study',      imageURL: '', note: 'Neutral tones, fairy lights, matcha on the side' },
  { id: 1004, title: 'Morning Routine',     category: 'lifestyle',  imageURL: '', note: 'Stretch · journal · green smoothie · sunscreen' },
  { id: 1005, title: 'Glass Skin Routine',  category: 'beauty',     imageURL: '', note: 'Vitamin C · hyaluronic acid · SPF 50 🌟' },
  { id: 1006, title: 'Amalfi Coast Dream',  category: 'beach',      imageURL: '', note: 'Turquoise water, white cliffs, lemon gelato 🍋' },
  { id: 1007, title: 'Graduate CS Degree',  category: 'goals',      imageURL: '', note: 'Class of 2027 💜 MSU Computer Science' },
];

function seedSamplePins() {
  const current = getPins();
  if (current.length === 0) savePins(SAMPLE_PINS);
}

function getPins() {
  try { return JSON.parse(localStorage.getItem('lucyspace_pins') || '[]'); }
  catch { return []; }
}

function savePins(pins) {
  localStorage.setItem('lucyspace_pins', JSON.stringify(pins));
}

function addPin() {
  const titleEl = document.getElementById('pinTitle');
  const catEl   = document.getElementById('pinCat');
  const imgEl   = document.getElementById('pinImg');
  const noteEl  = document.getElementById('pinNote');

  const title    = titleEl?.value.trim();
  const category = catEl?.value || 'lifestyle';
  const imageURL = imgEl?.value.trim()  || '';
  const note     = noteEl?.value.trim() || '';

  if (!title) {
    showToast('⚠️ Please enter a pin title');
    titleEl?.focus();
    return;
  }

  const pins = getPins();
  pins.unshift({ id: Date.now(), title, category, imageURL, note });
  savePins(pins);
  renderPins();
  showToast('📌 Pin saved!');

  if (titleEl) titleEl.value = '';
  if (imgEl)   imgEl.value   = '';
  if (noteEl)  noteEl.value  = '';
}

function deletePin(id) {
  savePins(getPins().filter(p => p.id !== id));
  renderPins();
  showToast('🗑️ Pin removed');
}

let activeFilter = 'all';

function setFilter(cat, btnEl) {
  activeFilter = cat;
  document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');
  renderPins();
}

function renderPins() {
  const grid = document.getElementById('pinGrid');
  if (!grid) return;

  let pins = getPins();
  if (activeFilter !== 'all') pins = pins.filter(p => p.category === activeFilter);

  // Update count label
  const countEl = document.getElementById('pinCount');
  if (countEl) {
    countEl.textContent = pins.length
      ? `Showing ${pins.length} pin${pins.length !== 1 ? 's' : ''}${activeFilter !== 'all' ? ` in "${activeFilter}"` : ''}`
      : '';
  }

  if (!pins.length) {
    grid.innerHTML = `
      <div class="pin-empty">
        <span class="icon">📌</span>
        <p>${activeFilter !== 'all' ? `No pins in "${activeFilter}" yet.` : 'Your board is empty — add your first pin above!'}</p>
      </div>`;
    return;
  }

  grid.innerHTML = pins.map(pin => `
    <div class="pin-card" data-id="${pin.id}">
      ${pin.imageURL
        ? `<img class="pin-img" src="${escHtml(pin.imageURL)}" alt="${escHtml(pin.title)}" loading="lazy"
              onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">`
        : ''}
      <div class="pin-img-placeholder" style="${pin.imageURL ? 'display:none' : ''}">
        ${CAT_EMOJI[pin.category] || '📌'}
      </div>
      <div class="pin-body">
        <div class="pin-cat">${escHtml(pin.category)}</div>
        <div class="pin-title-text">${escHtml(pin.title)}</div>
        ${pin.note ? `<div class="pin-note">${escHtml(pin.note)}</div>` : ''}
      </div>
      <button class="pin-delete" onclick="deletePin(${Number(pin.id)})" title="Delete pin" aria-label="Delete pin">✕</button>
    </div>
  `).join('');
}

// Simple HTML escaping to prevent XSS from stored pin data
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Expose for onclick attributes
window.addPin    = addPin;
window.deletePin = deletePin;
window.setFilter = setFilter;


/* ────────────────────────────────────────────────
   LITTLE JOYS
──────────────────────────────────────────────── */
const MOOD_MESSAGES = {
  '😊': 'You\'re glowing! Ride that positive wave all day 🌊',
  '😴': 'Rest is productive. Take a slow, cozy day 🛏️',
  '🎨': 'Creativity is calling — make something beautiful ✨',
  '💻': 'Focus mode activated. You\'ve got this, coder girl 💪',
  '🌊': 'Beach brain on. Dream big, flow freely 🌺',
  '💭': 'Reflective vibes — journal or take a mindful walk 🌿',
};

const QUOTES = [
  { text: 'She believed she could, so she did.',                           author: '— R.S. Grey'          },
  { text: 'Creativity is intelligence having fun.',                         author: '— Albert Einstein'    },
  { text: 'Do what you love, love what you do.',                           author: '— Unknown'            },
  { text: 'Be your own kind of beautiful.',                                 author: '— Unknown'            },
  { text: 'Stay close to anything that makes you glad you are alive.',     author: '— Hafiz'              },
  { text: 'Good things take time. So do great things.',                    author: '— Unknown'            },
  { text: 'The ocean is where I feel most myself.',                        author: '— Lucy ✨'            },
  { text: 'Code is poetry. Make it sing.',                                 author: '— Unknown'            },
  { text: 'Bloom where you are planted.',                                  author: '— Unknown'            },
  { text: 'Life is short; make every hair flip count.',                    author: '— Unknown'            },
  { text: 'Elegance is not about being noticed, it\'s about being remembered.', author: '— Giorgio Armani' },
  { text: 'She is both a masterpiece and a work in progress.',             author: '— Unknown'            },
];

const TODAY_IDEAS = [
  '✏️ Start that journal entry you\'ve been putting off',
  '🎹 Sit at the piano for 20 minutes with no pressure',
  '📸 Take a photo walk and capture something beautiful',
  '🌿 Make a cup of tea and read for an hour',
  '💅 Do a full self-care routine and feel like royalty',
  '📚 Review one chapter of your CS notes',
  '🌊 Watch ocean waves on YouTube and just breathe',
  '🎨 Doodle something — art has no rules today',
  '💌 Write a letter to your future self',
  '🛍️ Browse Pinterest for 20 minutes of pure inspiration',
  '🍓 Try a new healthy recipe',
  '📱 Call someone you love just to say hi',
];

function selectMood(emoji, btn) {
  document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');
  const result = document.getElementById('moodResult');
  if (result) result.textContent = MOOD_MESSAGES[emoji] || '';
}

let lastQuoteIdx = -1;
function newQuote() {
  let idx;
  do { idx = Math.floor(Math.random() * QUOTES.length); } while (idx === lastQuoteIdx && QUOTES.length > 1);
  lastQuoteIdx = idx;
  const q = QUOTES[idx];
  const textEl   = document.getElementById('quoteText');
  const authorEl = document.getElementById('quoteAuthor');
  if (textEl)   textEl.textContent   = `"${q.text}"`;
  if (authorEl) authorEl.textContent = q.author;
}

let lastTodayIdx = -1;
function todayIdea() {
  let idx;
  do { idx = Math.floor(Math.random() * TODAY_IDEAS.length); } while (idx === lastTodayIdx && TODAY_IDEAS.length > 1);
  lastTodayIdx = idx;
  const el = document.getElementById('todayResult');
  if (el) el.textContent = TODAY_IDEAS[idx];
}

window.selectMood = selectMood;
window.newQuote   = newQuote;
window.todayIdea  = todayIdea;


/* ────────────────────────────────────────────────
   MUSIC PLAYER  (simulated — no autoplay)
──────────────────────────────────────────────── */
const TRACKS = [
  { name: 'Lofi Study Beats',  emoji: '🎵', genre: 'lofi'    },
  { name: 'Soft Piano Dreams', emoji: '🎹', genre: 'piano'   },
  { name: 'Ocean Sounds',      emoji: '🌊', genre: 'nature'  },
  { name: 'Rain & Chill',      emoji: '🌧️',  genre: 'nature'  },
  { name: 'Bedroom Pop Vibes', emoji: '🌸', genre: 'lofi'    },
];

let currentTrack     = null;
let isPlaying        = false;
let progressInterval = null;
let progressPct      = 0;
let playerInited     = false;

function initPlayer() {
  renderTrackList();
  playerInited = true;
}

function renderTrackList() {
  const list = document.getElementById('trackList');
  if (!list) return;
  list.innerHTML = TRACKS.map((t, i) => `
    <div class="track ${currentTrack === i ? 'playing' : ''}" onclick="selectTrack(${i})" role="button" tabindex="0" aria-label="Play ${t.name}">
      <span class="track-icon">${t.emoji}</span>
      <span class="track-name">${t.name}</span>
      <span class="track-genre">${t.genre}</span>
    </div>
  `).join('');
}

function selectTrack(i) {
  currentTrack = i;
  isPlaying    = true;
  progressPct  = 0;
  updateUI();
  startProgress();
  renderTrackList();
}

function togglePlay() {
  // If no track selected yet, start track 0 (but only on user click — no autoplay)
  if (currentTrack === null) { selectTrack(0); return; }
  isPlaying = !isPlaying;
  isPlaying ? startProgress() : stopProgress();
  updateUI();
}

function prevTrack() {
  const next = currentTrack === null ? TRACKS.length - 1
             : (currentTrack - 1 + TRACKS.length) % TRACKS.length;
  selectTrack(next);
}

function nextTrack() {
  const next = currentTrack === null ? 0
             : (currentTrack + 1) % TRACKS.length;
  selectTrack(next);
}

function startProgress() {
  stopProgress();
  progressInterval = setInterval(() => {
    progressPct = (progressPct + 0.35) % 100;
    updateProgress();
  }, 100);
}

function stopProgress() {
  clearInterval(progressInterval);
  progressInterval = null;
}

function updateProgress() {
  const fill = document.getElementById('progressFill');
  const time = document.getElementById('progressTime');
  if (fill) fill.style.width = progressPct + '%';
  if (time) {
    const totalSecs = 180;
    const elapsed   = Math.floor((progressPct / 100) * totalSecs);
    const m = Math.floor(elapsed / 60);
    const s = String(elapsed % 60).padStart(2, '0');
    time.textContent = `${m}:${s} / 3:00`;
  }
}

function updateUI() {
  // Play button
  const btn = document.getElementById('playBtn');
  if (btn) btn.textContent = isPlaying ? '⏸' : '▶';

  // Now-playing label
  const label = document.getElementById('nowPlaying');
  if (label) label.textContent = currentTrack !== null ? TRACKS[currentTrack].name : 'Select a track to begin ✨';

  // Animated dot
  const dot = document.getElementById('npDot');
  if (dot) dot.classList.toggle('active', isPlaying);
}

window.togglePlay  = togglePlay;
window.selectTrack = selectTrack;
window.prevTrack   = prevTrack;
window.nextTrack   = nextTrack;


/* ────────────────────────────────────────────────
   CS JOURNEY — Skill bar animation
──────────────────────────────────────────────── */
function animateSkillBars() {
  // Reset bars first so re-visiting the page re-animates them
  document.querySelectorAll('.skill-bar-fill').forEach(el => {
    el.style.width = '0%';
  });
  // Small delay then animate
  requestAnimationFrame(() => {
    setTimeout(() => {
      document.querySelectorAll('.skill-bar-fill').forEach(el => {
        el.style.width = el.dataset.width || '0%';
      });
    }, 80);
  });
}
