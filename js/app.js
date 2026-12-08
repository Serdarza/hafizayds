import { StorageManager } from './storage.js';
import { SpeechManager } from './speech.js';

const storage = new StorageManager();
let toastTimer = null;

function showToast(message) {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.remove('hidden');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.add('hidden');
  }, 2600);
}

const speech = new SpeechManager((errMsg) => showToast(errMsg));

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function highlightMnemonic(sentence, hook) {
  const safeSentence = escapeHtml(sentence);
  const safeHook = escapeHtml(hook).trim();
  if (!safeHook) return safeSentence;

  const cleanHook = safeHook.replace(/\(.*?\)/g, '').trim();
  const pattern = cleanHook ? escapeRegExp(cleanHook) : escapeRegExp(safeHook);
  try {
    const regex = new RegExp(`(${pattern})`, 'i');
    if (regex.test(safeSentence)) {
      return safeSentence.replace(
        regex,
        '<span class="mnemonic-highlight">$1</span>'
      );
    }
  } catch {
    // fallback below
  }
  return `<span class="mnemonic-highlight">${safeHook}</span> — ${safeSentence}`;
}

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const appState = {
  words: [],
  activeTab: 'home',
  homeFilter: 'all',
  searchQuery: '',
  deck: [],
  deckLabel: 'Tüm Kelimeler',
  deckIndex: 0,
  isRevealed: false,
  isFlipped: false,
  lastAutoPlayedKey: null,
  deferredPrompt: null,
  resetArmed: false,
  quiz: {
    mode: 'meaning',
    questions: [],
    currentIndex: 0,
    score: 0,
    xpEarned: 0,
    wrongWords: [],
    answered: false
  }
};

// DOM Elements
const els = {
  headerStreak: document.getElementById('header-streak'),
  headerXp: document.getElementById('header-xp'),
  installBanner: document.getElementById('install-banner'),
  bannerInstallBtn: document.getElementById('banner-install-btn'),
  bannerDismissBtn: document.getElementById('banner-dismiss-btn'),

  // Home
  homeTodayCount: document.getElementById('home-today-count'),
  homeDailyGoal: document.getElementById('home-daily-goal'),
  goalRingProgress: document.getElementById('goal-ring-progress'),
  goalRingText: document.getElementById('goal-ring-text'),
  homeLearnedCount: document.getElementById('home-learned-count'),
  homeDueCount: document.getElementById('home-due-count'),
  homeDifficultCount: document.getElementById('home-difficult-count'),
  quickDueBtn: document.getElementById('quick-due-btn'),
  quickDueSub: document.getElementById('quick-due-sub'),
  quickDifficultBtn: document.getElementById('quick-difficult-btn'),
  quickDifficultSub: document.getElementById('quick-difficult-sub'),
  quickQuizBtn: document.getElementById('quick-quiz-btn'),
  packsCount: document.getElementById('packs-count'),
  homePacksGrid: document.getElementById('home-packs-grid'),
  wordPoolCount: document.getElementById('word-pool-count'),
  searchInput: document.getElementById('search-input'),
  searchClearBtn: document.getElementById('search-clear-btn'),
  posChips: document.getElementById('pos-chips'),
  homeWordList: document.getElementById('home-word-list'),

  // Cards
  cardsModeBadge: document.getElementById('cards-mode-badge'),
  cardsResetFilterBtn: document.getElementById('cards-reset-filter-btn'),
  toggleHideMeaningBtn: document.getElementById('toggle-hide-meaning-btn'),
  hideMeaningText: document.getElementById('hide-meaning-text'),
  cardCounter: document.getElementById('card-counter'),
  flashcardStage: document.getElementById('flashcard-stage'),
  flashcard: document.getElementById('flashcard'),
  swipeBadgeKnow: document.getElementById('swipe-badge-know'),
  swipeBadgeRepeat: document.getElementById('swipe-badge-repeat'),
  cardPos: document.getElementById('card-pos'),
  cardLevel: document.getElementById('card-level'),
  cardDifficultBtn: document.getElementById('card-difficult-btn'),
  cardFavBtn: document.getElementById('card-fav-btn'),
  cardWord: document.getElementById('card-word'),
  cardIpa: document.getElementById('card-ipa'),
  cardTrPron: document.getElementById('card-tr-pron'),
  cardSpeakBtn: document.getElementById('card-speak-btn'),
  cardSpeakSlowBtn: document.getElementById('card-speak-slow-btn'),
  cardVisualBox: document.getElementById('card-visual-box'),
  cardRecallPrompt: document.getElementById('card-recall-prompt'),
  cardRevealContent: document.getElementById('card-reveal-content'),
  cardMeaningBox: document.getElementById('card-meaning-box'),
  cardMeaning: document.getElementById('card-meaning'),
  cardMnemonic: document.getElementById('card-mnemonic'),
  cardFlipHint: document.getElementById('card-flip-hint'),
  cardBackWord: document.getElementById('card-back-word'),
  cardBackMeaning: document.getElementById('card-back-meaning'),
  cardFlipBackBtn: document.getElementById('card-flip-back-btn'),
  cardSpeakExampleBtn: document.getElementById('card-speak-example-btn'),
  cardExampleEn: document.getElementById('card-example-en'),
  cardExampleTr: document.getElementById('card-example-tr'),
  cardSynonyms: document.getElementById('card-synonyms'),
  cardAntonyms: document.getElementById('card-antonyms'),
  cardSuffixRuleBox: document.getElementById('card-suffix-rule-box'),
  cardSuffixRule: document.getElementById('card-suffix-rule'),
  cardExamTip: document.getElementById('card-exam-tip'),
  actionRepeatBtn: document.getElementById('action-repeat-btn'),
  actionUnsureBtn: document.getElementById('action-unsure-btn'),
  actionKnowBtn: document.getElementById('action-know-btn'),
  cardPrevBtn: document.getElementById('card-prev-btn'),
  cardFlipBtn: document.getElementById('card-flip-btn'),
  cardNextBtn: document.getElementById('card-next-btn'),

  // Quiz
  quizSetupView: document.getElementById('quiz-setup-view'),
  quizRunnerView: document.getElementById('quiz-runner-view'),
  quizSummaryView: document.getElementById('quiz-summary-view'),
  quizPoolSelect: document.getElementById('quiz-pool-select'),
  quizCountSelect: document.getElementById('quiz-count-select'),
  startQuizBtn: document.getElementById('start-quiz-btn'),
  quizQuitBtn: document.getElementById('quiz-quit-btn'),
  quizProgressBar: document.getElementById('quiz-progress-bar'),
  quizProgressText: document.getElementById('quiz-progress-text'),
  quizModeLabel: document.getElementById('quiz-mode-label'),
  quizPromptArea: document.getElementById('quiz-prompt-area'),
  quizOptions: document.getElementById('quiz-options'),
  quizFeedback: document.getElementById('quiz-feedback'),
  quizNextBtn: document.getElementById('quiz-next-btn'),
  summaryTrophy: document.getElementById('summary-trophy'),
  summarySubtitle: document.getElementById('summary-subtitle'),
  summaryScore: document.getElementById('summary-score'),
  summaryAccuracy: document.getElementById('summary-accuracy'),
  summaryXp: document.getElementById('summary-xp'),
  summaryWrongWrap: document.getElementById('summary-wrong-wrap'),
  summaryWrongList: document.getElementById('summary-wrong-list'),
  summaryReviewWrongBtn: document.getElementById('summary-review-wrong-btn'),
  summaryRetryBtn: document.getElementById('summary-retry-btn'),
  summaryBackBtn: document.getElementById('summary-back-btn'),

  // Profile
  statTotal: document.getElementById('stat-total'),
  statLearned: document.getElementById('stat-learned'),
  statDue: document.getElementById('stat-due'),
  statDifficult: document.getElementById('stat-difficult'),
  statStreak: document.getElementById('stat-streak'),
  statXp: document.getElementById('stat-xp'),
  settingAccent: document.getElementById('setting-accent'),
  settingRate: document.getElementById('setting-rate'),
  settingGoal: document.getElementById('setting-goal'),
  settingAutoplay: document.getElementById('setting-autoplay'),
  profileInstallBtn: document.getElementById('profile-install-btn'),
  installStatusText: document.getElementById('install-status-text'),
  exportDataBtn: document.getElementById('export-data-btn'),
  importDataInput: document.getElementById('import-data-input'),
  resetDataBtn: document.getElementById('reset-data-btn')
};

function switchTab(tabName) {
  appState.activeTab = tabName;
  document.querySelectorAll('.tab-view').forEach((sec) => {
    sec.classList.toggle('active', sec.id === `tab-${tabName}`);
  });
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tab === tabName);
  });

  if (tabName === 'home') renderHome();
  if (tabName === 'cards') renderCard();
  if (tabName === 'profile') renderProfile();
}

function renderVisualHtml(word, { compact = false, showMnemonicTag = false } = {}) {
  const tagHtml =
    !compact && word.mnemonicHook
      ? `<div class="visual-mnemonic-tag${showMnemonicTag ? '' : ' is-hidden'}">💡 ${escapeHtml(word.mnemonicHook)}</div>`
      : '';

  if (word.image) {
    const safeSrc = escapeHtml(word.image);
    const safeAlt = escapeHtml(`${word.word} görseli`);
    const imgHtml = word.image.endsWith('.webp')
      ? `<picture><source srcset="${safeSrc}" type="image/webp" /><img src="${safeSrc}" alt="${safeAlt}" width="800" height="450" loading="lazy" decoding="async" /></picture>`
      : `<img src="${safeSrc}" alt="${safeAlt}" width="800" height="450" loading="lazy" decoding="async" />`;
    return `${imgHtml}${tagHtml}`;
  }
  const accent = word.accentColor || '#fbbf24';
  const emoji = word.emoji || '✨';
  return `
    <div class="visual-fallback" style="--fallback-accent: ${escapeHtml(accent)}33;">
      <div class="visual-fallback-emoji">${escapeHtml(emoji)}</div>
      ${compact ? '' : '<div class="visual-fallback-note">Özel 3D görsel sonraki pakette eklenecek</div>'}
    </div>
    ${tagHtml}
  `;
}

function getPacks(words) {
  const map = new Map();
  words.forEach((w, idx) => {
    const packNum = Number(w.pack) || Math.floor(idx / 10) + 1;
    if (!map.has(packNum)) {
      map.set(packNum, []);
    }
    map.get(packNum).push({ word: w, order: idx + 1 });
  });

  return Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([packNum, items]) => {
      const packWords = items.map((i) => i.word);
      const startOrder = items[0].order;
      const endOrder = items[items.length - 1].order;
      const learnedCount = packWords.filter((w) => {
        const p = storage.getWordProgress(w.id);
        return p.box >= 1 && p.correct > 0;
      }).length;
      const hasAllImages = packWords.every((w) => Boolean(w.image));
      return {
        packNum,
        range: `${startOrder}–${endOrder}`,
        words: packWords,
        learnedCount,
        hasAllImages
      };
    });
}

function renderPacks() {
  if (!els.homePacksGrid || !els.packsCount) return;
  const packs = getPacks(appState.words);
  els.packsCount.textContent = `${packs.length} paket`;

  els.homePacksGrid.innerHTML = packs
    .map((pack) => {
      const pct = pack.words.length
        ? Math.round((pack.learnedCount / pack.words.length) * 100)
        : 0;
      return `
        <button class="pack-card${pack.hasAllImages ? ' has-visuals' : ''}" data-pack="${pack.packNum}" type="button">
          <div class="pack-card-top">
            <span class="pack-title">Paket ${pack.packNum}</span>
            <span class="pack-badge">${pack.hasAllImages ? '🖼️ Görselli' : '💡 Çağrışımlı'}</span>
          </div>
          <div class="pack-range">Kelime ${escapeHtml(pack.range)} (${pack.words.length} kart)</div>
          <div class="pack-progress-track">
            <div class="pack-progress-fill" style="width: ${pct}%;"></div>
          </div>
          <div class="pack-footer">
            <span>${pack.learnedCount} / ${pack.words.length} öğrenildi</span>
            <span>${pct}%</span>
          </div>
        </button>
      `;
    })
    .join('');
}

function populateQuizPackOptions() {
  const select = els.quizPoolSelect;
  if (!select) return;
  const previousValue = select.value;
  const existingGroup = select.querySelector('optgroup[data-packs-group]');
  if (existingGroup) existingGroup.remove();

  const packs = getPacks(appState.words);
  if (!packs.length) return;

  const group = document.createElement('optgroup');
  group.label = 'Paketler';
  group.setAttribute('data-packs-group', 'true');

  for (const pack of packs) {
    const opt = document.createElement('option');
    opt.value = `pack:${pack.packNum}`;
    opt.textContent = `Paket ${pack.packNum} (${pack.range})`;
    group.appendChild(opt);
  }
  select.appendChild(group);

  if (Array.from(select.options).some((o) => o.value === previousValue)) {
    select.value = previousValue;
  }
}

function renderHeaderAndStats() {
  const stats = storage.getStats(appState.words);
  els.headerStreak.textContent = stats.streak;
  els.headerXp.textContent = stats.xp;

  els.homeTodayCount.textContent = stats.todayReviewed;
  els.homeDailyGoal.textContent = stats.dailyGoal;
  const pct = Math.min(100, Math.round((stats.todayReviewed / Math.max(1, stats.dailyGoal)) * 100));
  const circumference = 2 * Math.PI * 26;
  els.goalRingProgress.style.strokeDashoffset = String(circumference * (1 - pct / 100));
  els.goalRingText.textContent = `${pct}%`;

  els.homeLearnedCount.textContent = stats.learned;
  els.homeDueCount.textContent = stats.due;
  els.homeDifficultCount.textContent = stats.difficult;

  els.quickDueSub.textContent = `${stats.due} kart hazır`;
  els.quickDifficultSub.textContent = `${stats.difficult} kelime`;
}

function getFilteredHomeWords() {
  const q = appState.searchQuery.trim().toLowerCase();
  return appState.words.filter((w) => {
    const p = storage.getWordProgress(w.id);
    if (appState.homeFilter === 'favorites' && !p.favorite) return false;
    if (
      appState.homeFilter !== 'all' &&
      appState.homeFilter !== 'favorites' &&
      !w.pos.toLowerCase().includes(appState.homeFilter.toLowerCase())
    ) {
      return false;
    }

    if (!q) return true;
    return (
      w.word.toLowerCase().includes(q) ||
      w.meaning.toLowerCase().includes(q) ||
      (w.mnemonicHook && w.mnemonicHook.toLowerCase().includes(q)) ||
      (w.mnemonicSentence && w.mnemonicSentence.toLowerCase().includes(q))
    );
  });
}

function renderHome() {
  renderHeaderAndStats();
  renderPacks();
  const filtered = getFilteredHomeWords();
  els.wordPoolCount.textContent = `${filtered.length} kelime`;

  if (!filtered.length) {
    els.homeWordList.innerHTML = `
      <div class="empty-state">
        Arama veya filtreye uygun kelime bulunamadı.
      </div>
    `;
    return;
  }

  els.homeWordList.innerHTML = filtered
    .map((w) => {
      const p = storage.getWordProgress(w.id);
      let statusLabel = 'Yeni';
      let statusClass = 'status-due';

      if (p.difficult) {
        statusLabel = 'Zor';
        statusClass = 'status-difficult';
      } else if (p.box >= 1 && p.correct > 0) {
        statusLabel = storage.isDue(w.id) ? 'Tekrar' : 'Öğrenildi';
        statusClass = storage.isDue(w.id) ? 'status-due' : 'status-learned';
      }

      const thumbSrc = w.thumb || w.image;
      const thumbHtml = thumbSrc
        ? `<img src="${escapeHtml(thumbSrc)}" alt="${escapeHtml(w.word)}" width="160" height="90" loading="lazy" decoding="async" />`
        : `<span>${escapeHtml(w.emoji || '📘')}</span>`;

      return `
        <button class="word-item" data-word-id="${escapeHtml(w.id)}" type="button">
          <div class="word-item-left">
            <div class="word-thumb">${thumbHtml}</div>
            <div class="word-item-text">
              <div class="word-item-title-row">
                <strong>${escapeHtml(w.word)}</strong>
                ${p.favorite ? '<span>⭐</span>' : ''}
              </div>
              <div class="word-item-meaning">${escapeHtml(w.meaning)}</div>
              <div class="word-item-hook">💡 ${escapeHtml(w.mnemonicHook)}</div>
            </div>
          </div>
          <div class="word-item-right">
            <span class="status-dot ${statusClass}">${statusLabel}</span>
            <small style="color: var(--text-muted); font-size: 0.72rem;">${escapeHtml(w.trPronunciation)}</small>
          </div>
        </button>
      `;
    })
    .join('');
}

function openDeck(words, label, startIndex = 0) {
  if (!words.length) {
    showToast('Bu listede henüz kelime yok.');
    return;
  }
  const settings = storage.getState().settings;
  appState.deck = words;
  appState.deckLabel = label;
  appState.deckIndex = Math.max(0, Math.min(startIndex, words.length - 1));
  appState.isFlipped = false;
  appState.isRevealed = !settings.hideMeaningByDefault;
  appState.lastAutoPlayedKey = null;
  switchTab('cards');
}

function setCardActionButtonsEnabled(enabled) {
  els.actionRepeatBtn.disabled = !enabled;
  els.actionUnsureBtn.disabled = !enabled;
  els.actionKnowBtn.disabled = !enabled;
}

function renderCard() {
  if (!appState.deck.length) {
    appState.deck = [...appState.words];
    appState.deckLabel = 'Tüm Kelimeler';
    appState.deckIndex = 0;
  }

  const word = appState.deck[appState.deckIndex];
  if (!word) return;

  const progress = storage.getWordProgress(word.id);
  const settings = storage.getState().settings;
  const revealed = appState.isRevealed;

  els.cardsModeBadge.textContent = appState.deckLabel;
  els.cardsResetFilterBtn.classList.toggle(
    'hidden',
    appState.deckLabel === 'Tüm Kelimeler'
  );
  els.cardCounter.textContent = `${appState.deckIndex + 1} / ${appState.deck.length}`;

  els.flashcard.classList.toggle('is-flipped', appState.isFlipped);

  els.cardPos.textContent = word.pos;
  els.cardLevel.textContent = word.level;
  els.cardWord.textContent = word.word;
  els.cardIpa.textContent = word.phonetic;
  els.cardTrPron.textContent = word.trPronunciation;

  els.cardFavBtn.textContent = progress.favorite ? '★' : '☆';
  els.cardFavBtn.classList.toggle('active-fav', Boolean(progress.favorite));
  els.cardDifficultBtn.classList.toggle('active-diff', Boolean(progress.difficult));

  els.cardVisualBox.innerHTML = renderVisualHtml(word, {
    compact: false,
    showMnemonicTag: revealed
  });
  els.cardMeaning.textContent = word.meaning;
  els.cardMnemonic.innerHTML = highlightMnemonic(
    word.mnemonicSentence,
    word.mnemonicHook
  );

  // Active Recall Stage 0 (hidden) vs Stage 1 (revealed)
  els.cardRecallPrompt.classList.toggle('hidden', revealed);
  els.cardRevealContent.classList.toggle('hidden', !revealed);
  setCardActionButtonsEnabled(revealed);

  els.cardFlipHint.innerHTML = revealed
    ? '<span>Örnek cümle, eş anlamlılar ve sınav tüyosu için dokun ↻</span>'
    : '<span>Anlamı görmek için karta dokun</span>';

  els.toggleHideMeaningBtn.classList.toggle('active', settings.hideMeaningByDefault);
  els.hideMeaningText.textContent = 'Anlamı Gizle';

  // Back face
  els.cardBackWord.textContent = word.word;
  els.cardBackMeaning.textContent = word.meaning;
  els.cardExampleEn.textContent = word.exampleEn;
  els.cardExampleTr.textContent = word.exampleTr;
  els.cardSynonyms.innerHTML = (word.synonyms || [])
    .map((s) => `<span class="word-pill">${escapeHtml(s)}</span>`)
    .join('');
  els.cardAntonyms.innerHTML = (word.antonyms || [])
    .map((a) => `<span class="word-pill">${escapeHtml(a)}</span>`)
    .join('');

  if (word.suffixRule) {
    els.cardSuffixRuleBox.classList.remove('hidden');
    els.cardSuffixRule.textContent = word.suffixRule;
  } else {
    els.cardSuffixRuleBox.classList.add('hidden');
  }
  els.cardExamTip.textContent = word.examTip || '';

  const cardAutoKey = `${appState.deckLabel}:${appState.deckIndex}:${word.id}`;
  if (
    appState.activeTab === 'cards' &&
    settings.autoPlay &&
    !appState.isFlipped &&
    appState.lastAutoPlayedKey !== cardAutoKey
  ) {
    appState.lastAutoPlayedKey = cardAutoKey;
    speech.speak(word.word, { accent: settings.accent, rate: settings.rate });
  }
}

function moveCard(step) {
  if (!appState.deck.length) return;
  const settings = storage.getState().settings;
  appState.deckIndex =
    (appState.deckIndex + step + appState.deck.length) % appState.deck.length;
  appState.isFlipped = false;
  appState.isRevealed = !settings.hideMeaningByDefault;
  appState.lastAutoPlayedKey = null;
  renderCard();
}

function handleCardReview(result) {
  if (!appState.isRevealed) {
    showToast('Önce karta dokunup anlamını kontrol et!');
    return;
  }
  const word = appState.deck[appState.deckIndex];
  if (!word) return;
  const { xpEarned } = storage.recordReview(word.id, result);
  renderHeaderAndStats();

  const labels = {
    know: `Harika! +${xpEarned} XP`,
    unsure: `Tekrar listesine alındı +${xpEarned} XP`,
    repeat: `Zorlandıklarına eklendi +${xpEarned} XP`
  };
  showToast(labels[result] || `+${xpEarned} XP`);
  moveCard(1);
}

// Touch Swipe Gestures for Flashcard
function setupCardSwipe() {
  let startX = 0;
  let startY = 0;
  let deltaX = 0;
  let isHorizontalSwipe = false;
  let pointerActive = false;

  els.flashcard.addEventListener('touchstart', (e) => {
    if (e.target.closest('button')) return;
    if (!appState.isRevealed) return;
    const t = e.touches[0];
    startX = t.clientX;
    startY = t.clientY;
    deltaX = 0;
    isHorizontalSwipe = false;
    pointerActive = true;
  }, { passive: true });

  els.flashcard.addEventListener('touchmove', (e) => {
    if (!pointerActive) return;
    const t = e.touches[0];
    const dx = t.clientX - startX;
    const dy = t.clientY - startY;

    if (!isHorizontalSwipe) {
      if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        isHorizontalSwipe = true;
        els.flashcard.classList.add('is-dragging');
      } else if (Math.abs(dy) > 16) {
        pointerActive = false;
        return;
      }
    }

    if (isHorizontalSwipe) {
      deltaX = dx;
      const rot = dx * 0.04;
      const baseFlip = appState.isFlipped ? ' rotateY(180deg)' : '';
      els.flashcard.style.transform = `translateX(${dx}px) rotate(${rot}deg)${baseFlip}`;

      const ratio = Math.min(1, Math.abs(dx) / 95);
      els.swipeBadgeKnow.style.opacity = dx > 12 ? String(ratio) : '0';
      els.swipeBadgeRepeat.style.opacity = dx < -12 ? String(ratio) : '0';
    }
  }, { passive: true });

  const finishSwipe = () => {
    if (!pointerActive) return;
    pointerActive = false;
    els.flashcard.classList.remove('is-dragging');
    els.flashcard.style.transform = '';
    els.swipeBadgeKnow.style.opacity = '0';
    els.swipeBadgeRepeat.style.opacity = '0';

    if (isHorizontalSwipe) {
      if (deltaX > 95) {
        handleCardReview('know');
      } else if (deltaX < -95) {
        handleCardReview('repeat');
      }
      setTimeout(() => {
        isHorizontalSwipe = false;
      }, 40);
    }
  };

  els.flashcard.addEventListener('touchend', finishSwipe);
  els.flashcard.addEventListener('touchcancel', finishSwipe);

  els.flashcard.addEventListener('click', (e) => {
    if (e.target.closest('button')) return;
    if (isHorizontalSwipe) return;

    // Step 1: Reveal meaning + mnemonic + visual hook tag before allowing flip
    if (!appState.isRevealed) {
      appState.isRevealed = true;
      renderCard();
      return;
    }

    // Step 2: Flip card to back face (and back to front)
    appState.isFlipped = !appState.isFlipped;
    els.flashcard.classList.toggle('is-flipped', appState.isFlipped);
  });
}

// QUIZ ENGINE
const POS_TAGS = ['isim', 'fiil', 'sıfat', 'zarf'];

function getPosTags(posString) {
  const lower = String(posString || '').toLowerCase();
  return POS_TAGS.filter((tag) => lower.includes(tag));
}

function sharesPos(wordA, wordB) {
  const tagsA = getPosTags(wordA.pos);
  const tagsB = getPosTags(wordB.pos);
  return tagsA.some((t) => tagsB.includes(t));
}

function pickDistractors(target, allWords, count, valueMapper) {
  const targetValue = String(valueMapper(target) || '').trim();
  const seen = new Set([targetValue.toLowerCase()]);
  const others = allWords.filter((w) => w.id !== target.id);
  const samePos = shuffleArray(others.filter((w) => sharesPos(target, w)));
  const diffPos = shuffleArray(others.filter((w) => !sharesPos(target, w)));
  const candidates = [...samePos, ...diffPos];

  const picked = [];
  for (const cand of candidates) {
    if (picked.length >= count) break;
    const val = String(valueMapper(cand) || '').trim();
    if (!val) continue;
    const norm = val.toLowerCase();
    if (seen.has(norm)) continue;
    seen.add(norm);
    picked.push(val);
  }
  return picked;
}

function buildInflectionRegex(wordStr) {
  const parts = String(wordStr || '')
    .replace(/\(.*?\)/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return null;

  const partPatterns = parts.map((raw, idx) => {
    const lower = raw.toLowerCase();
    if (idx === 0) {
      let stem = escapeRegExp(lower);
      if (lower.endsWith('e') && lower.length > 3) {
        stem = `${escapeRegExp(lower.slice(0, -1))}(?:e|es|ed|ing|ion|ions|or|ors)?`;
      } else if (lower.endsWith('y') && lower.length > 3) {
        stem = `${escapeRegExp(lower.slice(0, -1))}(?:y|ies|ied|ying)?`;
      } else {
        stem = `${stem}(?:s|es|d|ed|ing|er|ers|ion|ions|ment|ments|ly|ness|able|ance|ant)?`;
      }
      return stem;
    }
    return escapeRegExp(lower);
  });

  return new RegExp(`\\b(${partPatterns.join('\\s+')})\\b`, 'i');
}

function createClozeSentence(exampleEn, wordStr) {
  if (!exampleEn || !wordStr) return null;
  const regex = buildInflectionRegex(wordStr);
  if (!regex) return null;
  const match = regex.exec(exampleEn);
  if (!match) return null;

  const before = escapeHtml(exampleEn.slice(0, match.index));
  const after = escapeHtml(exampleEn.slice(match.index + match[0].length));
  return `${before}<span class="cloze-blank">-------</span>${after}`;
}

function buildQuizQuestions(mode, poolWords, requestedCount) {
  const all = appState.words;
  let eligiblePool = poolWords;
  if (mode === 'cloze') {
    eligiblePool = poolWords.filter((w) => createClozeSentence(w.exampleEn, w.word));
  }

  const shuffledPool = shuffleArray(eligiblePool);
  const count =
    requestedCount === 'all'
      ? shuffledPool.length
      : Math.min(Number(requestedCount) || 5, shuffledPool.length);

  const selectedWords = shuffledPool.slice(0, count);

  return selectedWords.map((target) => {
    if (mode === 'meaning' || mode === 'listening') {
      const distractors = pickDistractors(target, all, 3, (w) => w.meaning);
      return {
        word: target,
        mode,
        hintUsed: false,
        correctAnswer: target.meaning,
        options: shuffleArray([target.meaning, ...distractors])
      };
    }

    if (mode === 'visual') {
      const distractors = pickDistractors(target, all, 3, (w) => w.word);
      return {
        word: target,
        mode,
        hintUsed: false,
        correctAnswer: target.word,
        options: shuffleArray([target.word, ...distractors])
      };
    }

    if (mode === 'cloze') {
      const distractors = pickDistractors(target, all, 4, (w) => w.word);
      return {
        word: target,
        mode: 'cloze',
        hintUsed: false,
        clozeHtml: createClozeSentence(target.exampleEn, target.word),
        correctAnswer: target.word,
        options: shuffleArray([target.word, ...distractors])
      };
    }

    // synonym mode
    const targetSyns = target.synonyms && target.synonyms.length ? target.synonyms : [target.meaning];
    const correctSyn = targetSyns[0];
    const seenSyns = new Set([correctSyn.toLowerCase()]);
    const others = all.filter((w) => w.id !== target.id);
    const orderedOthers = [
      ...shuffleArray(others.filter((w) => sharesPos(target, w))),
      ...shuffleArray(others.filter((w) => !sharesPos(target, w)))
    ];

    const uniqueDistractors = [];
    for (const cand of orderedOthers) {
      if (uniqueDistractors.length >= 3) break;
      const candVal =
        cand.synonyms && cand.synonyms.length
          ? cand.synonyms[0]
          : cand.word.toLowerCase();
      const norm = candVal.toLowerCase();
      if (seenSyns.has(norm)) continue;
      seenSyns.add(norm);
      uniqueDistractors.push(candVal);
    }

    return {
      word: target,
      mode: 'synonym',
      hintUsed: false,
      correctAnswer: correctSyn,
      options: shuffleArray([correctSyn, ...uniqueDistractors])
    };
  });
}

function startQuiz() {
  const poolType = els.quizPoolSelect.value;
  let pool = [...appState.words];

  if (poolType === 'due') {
    pool = appState.words.filter((w) => storage.isDue(w.id));
  } else if (poolType === 'difficult') {
    pool = appState.words.filter((w) => storage.getWordProgress(w.id).difficult);
  } else if (poolType.startsWith('pack:')) {
    const packNum = Number(poolType.split(':')[1]);
    pool = appState.words.filter((w) => (Number(w.pack) || 1) === packNum);
  }

  if (!pool.length) {
    showToast('Seçili havuzda kelime bulunmuyor. Tüm kelimelerle deneyebilirsin.');
    return;
  }

  const questions = buildQuizQuestions(
    appState.quiz.mode,
    pool,
    els.quizCountSelect.value
  );

  if (!questions.length) {
    showToast('Bu sınav modu için uygun cümle içeren kelime bulunamadı.');
    return;
  }

  appState.quiz = {
    ...appState.quiz,
    questions,
    currentIndex: 0,
    score: 0,
    xpEarned: 0,
    wrongWords: [],
    answered: false
  };

  els.quizSetupView.classList.add('hidden');
  els.quizSummaryView.classList.add('hidden');
  els.quizRunnerView.classList.remove('hidden');
  renderQuizQuestion();
}

function renderQuizQuestion() {
  const qState = appState.quiz;
  const q = qState.questions[qState.currentIndex];
  if (!q) return;

  qState.answered = false;
  els.quizFeedback.classList.add('hidden');
  els.quizNextBtn.classList.add('hidden');

  const total = qState.questions.length;
  const pct = Math.round(((qState.currentIndex + 1) / total) * 100);
  els.quizProgressBar.style.width = `${pct}%`;
  els.quizProgressText.textContent = `${qState.currentIndex + 1} / ${total}`;

  const modeLabels = {
    meaning: 'ÇOKTAN SEÇMELİ (YDS)',
    visual: 'GÖRSEL & ÇAĞRIŞIM SINAVI',
    listening: 'DİNLEME SINAVI',
    synonym: 'EŞ ANLAMLI (SYNONYM) TESTİ',
    cloze: 'YDS CÜMLE TAMAMLAMA'
  };
  els.quizModeLabel.textContent = modeLabels[q.mode] || 'SINAV';

  const settings = storage.getState().settings;

  if (q.mode === 'meaning') {
    els.quizPromptArea.innerHTML = `
      <div class="quiz-prompt-word">${escapeHtml(q.word.word)}</div>
      <p class="quiz-prompt-sub">${escapeHtml(q.word.phonetic)} • ${escapeHtml(q.word.trPronunciation)}</p>
      <div style="margin-top:10px;">
        <button id="quiz-speak-btn" class="audio-btn" type="button">🔊 Telaffuzu Dinle</button>
      </div>
    `;
  } else if (q.mode === 'visual') {
    els.quizPromptArea.innerHTML = `
      <div class="quiz-visual-preview">${renderVisualHtml(q.word, { compact: true })}</div>
      <div class="quiz-hint-wrap">
        <button id="quiz-hint-btn" class="quiz-hint-btn" type="button">💡 İpucu göster <small>(yarı XP)</small></button>
        <div id="quiz-hint-reveal" class="quiz-hint-reveal hidden">💡 ${escapeHtml(q.word.mnemonicHook)}</div>
      </div>
    `;
  } else if (q.mode === 'listening') {
    els.quizPromptArea.innerHTML = `
      <p class="quiz-prompt-sub" style="margin-bottom:12px;">Kelimeyi dinle ve doğru Türkçe anlamını seç:</p>
      <button id="quiz-speak-btn" class="audio-btn" style="padding:12px 22px; font-size:0.95rem;" type="button">🔊 Kelimeyi Dinle</button>
    `;
    speech.speak(q.word.word, { accent: settings.accent, rate: settings.rate });
  } else if (q.mode === 'cloze') {
    els.quizPromptArea.innerHTML = `
      <p class="quiz-prompt-sub" style="margin-bottom:8px;">Boşluğa anlamca en uygun kelimeyi (A–E) seç:</p>
      <div class="cloze-sentence-box">${q.clozeHtml}</div>
    `;
  } else {
    els.quizPromptArea.innerHTML = `
      <div class="quiz-prompt-word">${escapeHtml(q.word.word)}</div>
      <p class="quiz-prompt-sub">Bu kelimenin İngilizce <strong>eş anlamlısı</strong> hangisidir?</p>
    `;
  }

  const speakBtn = document.getElementById('quiz-speak-btn');
  if (speakBtn) {
    speakBtn.addEventListener('click', () => {
      speech.speak(q.word.word, { accent: settings.accent, rate: settings.rate });
    });
  }

  const hintBtn = document.getElementById('quiz-hint-btn');
  if (hintBtn) {
    hintBtn.addEventListener('click', () => {
      q.hintUsed = true;
      hintBtn.classList.add('hidden');
      const hintReveal = document.getElementById('quiz-hint-reveal');
      if (hintReveal) hintReveal.classList.remove('hidden');
    });
  }

  const letters = ['A', 'B', 'C', 'D', 'E'];
  els.quizOptions.innerHTML = q.options
    .map((opt, idx) => {
      const prefix = q.mode === 'cloze' ? `<span class="quiz-option-letter">${letters[idx] || idx + 1}</span>` : '';
      return `<button class="quiz-option-btn" data-option="${escapeHtml(opt)}" type="button">${prefix}<span>${escapeHtml(opt)}</span></button>`;
    })
    .join('');
}

function handleQuizOptionClick(selectedOption, clickedBtn) {
  const qState = appState.quiz;
  if (qState.answered) return;
  qState.answered = true;

  const q = qState.questions[qState.currentIndex];
  const isCorrect = selectedOption === q.correctAnswer;

  const optionBtns = els.quizOptions.querySelectorAll('.quiz-option-btn');
  optionBtns.forEach((btn) => {
    btn.disabled = true;
    if (btn.dataset.option === q.correctAnswer) {
      btn.classList.add('correct');
    } else if (btn === clickedBtn && !isCorrect) {
      btn.classList.add('wrong');
    }
  });

  const xp = storage.recordQuizAnswer(q.word.id, isCorrect, {
    xpMultiplier: q.hintUsed ? 0.5 : 1
  });
  qState.xpEarned += xp;

  if (isCorrect) {
    qState.score += 1;
  } else {
    qState.wrongWords.push(q.word);
  }

  renderHeaderAndStats();

  if (q.mode === 'cloze') {
    els.quizFeedback.innerHTML = `
      <strong>${isCorrect ? '✅ Doğru!' : '❌ Yanlış!'}</strong>
      <span style="color:var(--gold)">(+${xp} XP)</span>
      <div class="quiz-solution-panel">
        <span class="quiz-solution-title">📖 ÇÖZÜM</span>
        <div><b>Doğru Cevap:</b> ${escapeHtml(q.word.word)} — ${escapeHtml(q.word.meaning)}</div>
        <div><b>Cümlenin Türkçesi:</b> ${escapeHtml(q.word.exampleTr)}</div>
        ${q.word.examTip ? `<small style="color:#93c5fd">🎓 ${escapeHtml(q.word.examTip)}</small>` : ''}
      </div>
    `;
  } else {
    els.quizFeedback.innerHTML = `
      <strong>${isCorrect ? '✅ Doğru!' : '❌ Yanlış!'}</strong>
      <span style="color:var(--gold)">(+${xp} XP${q.hintUsed ? ' · İpucu kullanıldı' : ''})</span><br />
      <b>${escapeHtml(q.word.word)}</b> (${escapeHtml(q.word.trPronunciation)}) = ${escapeHtml(q.word.meaning)}<br />
      <small style="color:var(--text-secondary)">💡 ${escapeHtml(q.word.mnemonicSentence)}</small>
    `;
  }
  els.quizFeedback.classList.remove('hidden');

  els.quizNextBtn.textContent =
    qState.currentIndex + 1 >= qState.questions.length
      ? 'Sonuçları Gör 🏆'
      : 'Sonraki Soru →';
  els.quizNextBtn.classList.remove('hidden');
}

function renderQuizSummary() {
  const qState = appState.quiz;
  const total = qState.questions.length;
  const accuracy = total ? Math.round((qState.score / total) * 100) : 0;

  els.quizRunnerView.classList.add('hidden');
  els.quizSummaryView.classList.remove('hidden');

  els.summaryTrophy.textContent = accuracy >= 80 ? '🏆' : accuracy >= 50 ? '👏' : '💪';
  els.summarySubtitle.textContent =
    accuracy >= 80
      ? 'Harika iş! Görsel hafıza tekniği işe yarıyor.'
      : 'Güzel deneme! Yanlış yaptığın kartları tekrar ederek pekiştirebilirsin.';

  els.summaryScore.textContent = `${qState.score} / ${total}`;
  els.summaryAccuracy.textContent = `${accuracy}%`;
  els.summaryXp.textContent = `+${qState.xpEarned}`;

  const uniqueWrong = Array.from(
    new Map(qState.wrongWords.map((w) => [w.id, w])).values()
  );

  if (uniqueWrong.length) {
    els.summaryWrongWrap.classList.remove('hidden');
    els.summaryReviewWrongBtn.classList.remove('hidden');
    els.summaryWrongList.innerHTML = uniqueWrong
      .map(
        (w) => `
          <div class="summary-wrong-item">
            <strong>${escapeHtml(w.word)}</strong>
            <span>${escapeHtml(w.meaning)}</span>
          </div>
        `
      )
      .join('');
  } else {
    els.summaryWrongWrap.classList.add('hidden');
    els.summaryReviewWrongBtn.classList.add('hidden');
  }
}

function renderProfile() {
  const stats = storage.getStats(appState.words);
  const state = storage.getState();

  els.statTotal.textContent = stats.total;
  els.statLearned.textContent = stats.learned;
  els.statDue.textContent = stats.due;
  els.statDifficult.textContent = stats.difficult;
  els.statStreak.textContent = `${stats.streak} gün`;
  els.statXp.textContent = `${stats.xp} XP`;

  els.settingAccent.value = state.settings.accent;
  els.settingRate.value = String(state.settings.rate);
  els.settingGoal.value = String(state.dailyGoal);
  els.settingAutoplay.checked = Boolean(state.settings.autoPlay);

  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true;

  if (isStandalone) {
    els.installStatusText.textContent =
      '✅ Uygulama şu an cihazına kurulu ve tam ekran PWA modunda çalışıyor.';
    els.profileInstallBtn.classList.add('hidden');
  } else if (appState.deferredPrompt) {
    els.profileInstallBtn.classList.remove('hidden');
  }
}

async function triggerInstallPrompt() {
  if (!appState.deferredPrompt) {
    showToast('Tarayıcı menüsünden "Ana Ekrana Ekle" seçeneğini kullanabilirsin.');
    return;
  }
  appState.deferredPrompt.prompt();
  const choice = await appState.deferredPrompt.userChoice;
  if (choice && choice.outcome === 'accepted') {
    showToast('Uygulama ana ekrana ekleniyor! 🎉');
  }
  appState.deferredPrompt = null;
  els.installBanner.classList.add('hidden');
  els.profileInstallBtn.classList.add('hidden');
}

function bindEvents() {
  // Bottom Nav
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  // Install Banner
  els.bannerInstallBtn.addEventListener('click', triggerInstallPrompt);
  els.bannerDismissBtn.addEventListener('click', () => {
    els.installBanner.classList.add('hidden');
    if (isIosDevice()) {
      try {
        localStorage.setItem('hafizayds_ios_banner_dismissed', '1');
      } catch {
        // ignore storage restrictions
      }
    }
  });
  els.profileInstallBtn.addEventListener('click', triggerInstallPrompt);

  // Home Quick Actions
  els.quickDueBtn.addEventListener('click', () => {
    const dueWords = appState.words.filter((w) => storage.isDue(w.id));
    openDeck(
      dueWords.length ? dueWords : appState.words,
      dueWords.length ? 'Günün Tekrarı' : 'Tüm Kelimeler'
    );
  });

  els.quickDifficultBtn.addEventListener('click', () => {
    const diffWords = appState.words.filter(
      (w) => storage.getWordProgress(w.id).difficult
    );
    if (!diffWords.length) {
      showToast('Henüz zorlandığın bir kelime işaretlenmedi.');
      return;
    }
    openDeck(diffWords, 'Zorlandıklarım');
  });

  els.quickQuizBtn.addEventListener('click', () => switchTab('quiz'));

  if (els.homePacksGrid) {
    els.homePacksGrid.addEventListener('click', (e) => {
      const card = e.target.closest('.pack-card');
      if (!card) return;
      const packNum = Number(card.dataset.pack);
      const pack = getPacks(appState.words).find((p) => p.packNum === packNum);
      if (pack) {
        openDeck(pack.words, `Paket ${pack.packNum} (${pack.range})`, 0);
      }
    });
  }

  // Search & Filter
  els.searchInput.addEventListener('input', (e) => {
    appState.searchQuery = e.target.value;
    els.searchClearBtn.classList.toggle('hidden', !appState.searchQuery);
    renderHome();
  });

  els.searchClearBtn.addEventListener('click', () => {
    appState.searchQuery = '';
    els.searchInput.value = '';
    els.searchClearBtn.classList.add('hidden');
    renderHome();
  });

  els.posChips.addEventListener('click', (e) => {
    const chip = e.target.closest('.chip');
    if (!chip) return;
    appState.homeFilter = chip.dataset.filter;
    els.posChips.querySelectorAll('.chip').forEach((c) => {
      c.classList.toggle('active', c === chip);
    });
    renderHome();
  });

  els.homeWordList.addEventListener('click', (e) => {
    const item = e.target.closest('.word-item');
    if (!item) return;
    const filtered = getFilteredHomeWords();
    const idx = filtered.findIndex((w) => w.id === item.dataset.wordId);
    openDeck(filtered, 'Seçili Liste', Math.max(0, idx));
  });

  // Cards Tab Controls
  els.cardsResetFilterBtn.addEventListener('click', () => {
    openDeck([...appState.words], 'Tüm Kelimeler', 0);
  });

  els.toggleHideMeaningBtn.addEventListener('click', () => {
    const current = storage.getState().settings.hideMeaningByDefault;
    const next = !current;
    storage.updateSettings({ hideMeaningByDefault: next });
    appState.isRevealed = !next;
    if (!appState.isRevealed) {
      appState.isFlipped = false;
    }
    showToast(
      next
        ? 'Anlam varsayılan olarak gizlenecek (Aktif Hatırlama).'
        : 'Anlam kart açılışında görünür olacak.'
    );
    renderCard();
  });

  els.cardFavBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const word = appState.deck[appState.deckIndex];
    if (!word) return;
    const isFav = storage.toggleFavorite(word.id);
    showToast(isFav ? 'Favorilere eklendi ⭐' : 'Favorilerden çıkarıldı');
    renderCard();
  });

  els.cardDifficultBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const word = appState.deck[appState.deckIndex];
    if (!word) return;
    const isDiff = storage.toggleDifficult(word.id);
    showToast(isDiff ? 'Zorlanılanlara eklendi 🎯' : 'Zor işareti kaldırıldı');
    renderCard();
    renderHeaderAndStats();
  });

  els.cardSpeakBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const word = appState.deck[appState.deckIndex];
    const s = storage.getState().settings;
    if (word) speech.speak(word.word, { accent: s.accent, rate: s.rate });
  });

  els.cardSpeakSlowBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const word = appState.deck[appState.deckIndex];
    const s = storage.getState().settings;
    if (word) speech.speak(word.word, { accent: s.accent, rate: s.rate, slow: true });
  });

  els.cardSpeakExampleBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const word = appState.deck[appState.deckIndex];
    const s = storage.getState().settings;
    if (word) speech.speak(word.exampleEn, { accent: s.accent, rate: s.rate });
  });

  els.cardFlipBackBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    appState.isFlipped = false;
    els.flashcard.classList.remove('is-flipped');
  });

  els.cardFlipBtn.addEventListener('click', () => {
    if (!appState.isRevealed) {
      appState.isRevealed = true;
      appState.isFlipped = true;
      renderCard();
      return;
    }
    appState.isFlipped = !appState.isFlipped;
    els.flashcard.classList.toggle('is-flipped', appState.isFlipped);
  });

  els.cardPrevBtn.addEventListener('click', () => moveCard(-1));
  els.cardNextBtn.addEventListener('click', () => moveCard(1));
  els.actionRepeatBtn.addEventListener('click', () => handleCardReview('repeat'));
  els.actionUnsureBtn.addEventListener('click', () => handleCardReview('unsure'));
  els.actionKnowBtn.addEventListener('click', () => handleCardReview('know'));

  setupCardSwipe();

  // Quiz Events
  document.querySelectorAll('.quiz-mode-card').forEach((card) => {
    card.addEventListener('click', () => {
      appState.quiz.mode = card.dataset.quizMode;
      document.querySelectorAll('.quiz-mode-card').forEach((c) => {
        c.classList.toggle('active', c === card);
      });
    });
  });

  els.startQuizBtn.addEventListener('click', startQuiz);

  els.quizQuitBtn.addEventListener('click', () => {
    els.quizRunnerView.classList.add('hidden');
    els.quizSummaryView.classList.add('hidden');
    els.quizSetupView.classList.remove('hidden');
  });

  els.quizOptions.addEventListener('click', (e) => {
    const btn = e.target.closest('.quiz-option-btn');
    if (!btn) return;
    handleQuizOptionClick(btn.dataset.option, btn);
  });

  els.quizNextBtn.addEventListener('click', () => {
    if (appState.quiz.currentIndex + 1 >= appState.quiz.questions.length) {
      renderQuizSummary();
    } else {
      appState.quiz.currentIndex += 1;
      renderQuizQuestion();
    }
  });

  els.summaryRetryBtn.addEventListener('click', startQuiz);
  els.summaryBackBtn.addEventListener('click', () => {
    els.quizSummaryView.classList.add('hidden');
    els.quizSetupView.classList.remove('hidden');
  });

  els.summaryReviewWrongBtn.addEventListener('click', () => {
    const uniqueWrong = Array.from(
      new Map(appState.quiz.wrongWords.map((w) => [w.id, w])).values()
    );
    openDeck(uniqueWrong, 'Sınav Yanlışları', 0);
  });

  // Profile Settings & Backup
  els.settingAccent.addEventListener('change', (e) => {
    storage.updateSettings({ accent: e.target.value });
    showToast('Aksan güncellendi.');
  });

  els.settingRate.addEventListener('change', (e) => {
    storage.updateSettings({ rate: Number(e.target.value) });
    showToast('Okuma hızı güncellendi.');
  });

  els.settingGoal.addEventListener('change', (e) => {
    storage.setDailyGoal(Number(e.target.value));
    renderHeaderAndStats();
    showToast('Günlük hedef güncellendi.');
  });

  els.settingAutoplay.addEventListener('change', (e) => {
    storage.updateSettings({ autoPlay: e.target.checked });
  });

  els.exportDataBtn.addEventListener('click', () => {
    const dataStr = storage.exportData();
    const blob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `hafizayds-yedek-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Yedek dosyası indirildi 📤');
  });

  els.importDataInput.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      storage.importData(text);
      renderHeaderAndStats();
      renderHome();
      renderProfile();
      showToast('İlerleme başarıyla geri yüklendi! 🎉');
    } catch (err) {
      showToast(err.message || 'Yedek dosyası okunamadı.');
    } finally {
      e.target.value = '';
    }
  });

  els.resetDataBtn.addEventListener('click', () => {
    if (!appState.resetArmed) {
      appState.resetArmed = true;
      els.resetDataBtn.textContent = '⚠️ Emin misin? Sıfırlamak için tekrar dokun';
      setTimeout(() => {
        appState.resetArmed = false;
        els.resetDataBtn.textContent = '🗑️ Tüm İlerlemeyi Sıfırla';
      }, 4000);
      return;
    }

    appState.resetArmed = false;
    els.resetDataBtn.textContent = '🗑️ Tüm İlerlemeyi Sıfırla';
    storage.resetData();
    renderHeaderAndStats();
    renderHome();
    renderProfile();
    showToast('Tüm ilerleme sıfırlandı.');
  });
}

function registerServiceWorker() {
  if ('serviceWorker' in navigator) {
    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloaded = false;

    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (hadController && !reloaded) {
        reloaded = true;
        window.location.reload();
      }
    });

    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('./sw.js')
        .then((registration) => registration.update().catch(() => {}))
        .catch((err) => console.warn('Service Worker kaydı başarısız:', err));
    });
  }
}

function isIosDevice() {
  const ua = window.navigator.userAgent || '';
  const isAppleTouch =
    /iPhone|iPad|iPod/i.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  return isAppleTouch && !window.MSStream;
}

function isStandaloneMode() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

function setupInstallPrompt() {
  if (isIosDevice() && !isStandaloneMode()) {
    let dismissed = false;
    try {
      dismissed = localStorage.getItem('hafizayds_ios_banner_dismissed') === '1';
    } catch {
      dismissed = false;
    }
    if (!dismissed) {
      const infoEl = els.installBanner.querySelector('.install-banner-info');
      if (infoEl) {
        infoEl.innerHTML = `
          <strong>🍎 iPhone / iPad'e Kur</strong>
          <span>Safari'de <b>Paylaş (⬆️)</b> → <b>Ana Ekrana Ekle</b> adımlarını izle.</span>
        `;
      }
      els.bannerInstallBtn.classList.add('hidden');
      els.installBanner.classList.remove('hidden');
    }
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    appState.deferredPrompt = e;
    els.bannerInstallBtn.classList.remove('hidden');
    els.installBanner.classList.remove('hidden');
    els.profileInstallBtn.classList.remove('hidden');
  });

  window.addEventListener('appinstalled', () => {
    appState.deferredPrompt = null;
    els.installBanner.classList.add('hidden');
    els.profileInstallBtn.classList.add('hidden');
    showToast('HafızaYDS cihazına kuruldu! 📱');
  });
}

async function init() {
  bindEvents();
  registerServiceWorker();
  setupInstallPrompt();

  try {
    const res = await fetch('./data/words.json', { cache: 'no-cache' });
    if (!res.ok) throw new Error('Kelime verisi yüklenemedi.');
    const data = await res.json();
    appState.words = Array.isArray(data) ? data : [];
    appState.deck = [...appState.words];
    appState.isRevealed = !storage.getState().settings.hideMeaningByDefault;
    populateQuizPackOptions();
    renderHome();
    renderCard();
    renderProfile();
  } catch (err) {
    console.error(err);
    els.homeWordList.innerHTML = `
      <div class="empty-state">
        Kelimeler yüklenirken hata oluştu. Lütfen sayfayı yenileyin.
      </div>
    `;
  }
}

init();
