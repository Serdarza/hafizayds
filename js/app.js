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
  isFlipped: false,
  meaningRevealedTemporarily: false,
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
  cardMeaningBox: document.getElementById('card-meaning-box'),
  cardMeaning: document.getElementById('card-meaning'),
  tapRevealHint: document.querySelector('.tap-reveal-hint'),
  cardMnemonic: document.getElementById('card-mnemonic'),
  cardBackWord: document.getElementById('card-back-word'),
  cardBackMeaning: document.getElementById('card-back-meaning'),
  cardFlipBackBtn: document.getElementById('card-flip-back-btn'),
  cardSpeakExampleBtn: document.getElementById('card-speak-example-btn'),
  cardExampleEn: document.getElementById('card-example-en'),
  cardExampleTr: document.getElementById('card-example-tr'),
  cardSynonyms: document.getElementById('card-synonyms'),
  cardAntonyms: document.getElementById('card-antonyms'),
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

function renderVisualHtml(word, compact = false) {
  if (word.image) {
    return `<img src="${escapeHtml(word.image)}" alt="${escapeHtml(word.word)} görseli" loading="lazy" />`;
  }
  const accent = word.accentColor || '#fbbf24';
  const emoji = word.emoji || '✨';
  return `
    <div class="visual-fallback" style="--fallback-accent: ${escapeHtml(accent)}33;">
      <div class="visual-fallback-emoji">${escapeHtml(emoji)}</div>
      <div class="visual-fallback-hook">${escapeHtml(word.mnemonicHook || word.word)}</div>
      ${compact ? '' : '<div class="visual-fallback-note">Özel 3D görsel onayınla eklenecek</div>'}
    </div>
  `;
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

      const thumbHtml = w.image
        ? `<img src="${escapeHtml(w.image)}" alt="${escapeHtml(w.word)}" loading="lazy" />`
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
  appState.deck = words;
  appState.deckLabel = label;
  appState.deckIndex = Math.max(0, Math.min(startIndex, words.length - 1));
  appState.isFlipped = false;
  appState.meaningRevealedTemporarily = false;
  switchTab('cards');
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

  els.cardVisualBox.innerHTML = renderVisualHtml(word);
  els.cardMeaning.textContent = word.meaning;
  els.cardMnemonic.innerHTML = highlightMnemonic(
    word.mnemonicSentence,
    word.mnemonicHook
  );

  // Meaning hiding toggle
  const shouldBlur = settings.hideMeaning && !appState.meaningRevealedTemporarily;
  els.cardMeaningBox.classList.toggle('is-hidden', shouldBlur);
  els.tapRevealHint.classList.toggle('hidden', !shouldBlur);
  els.toggleHideMeaningBtn.classList.toggle('active', settings.hideMeaning);
  els.hideMeaningText.textContent = settings.hideMeaning ? 'Anlamı Göster' : 'Anlamı Gizle';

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
  els.cardExamTip.textContent = word.examTip || '';

  if (settings.autoPlay && !appState.isFlipped) {
    speech.speak(word.word, { accent: settings.accent, rate: settings.rate });
  }
}

function moveCard(step) {
  if (!appState.deck.length) return;
  appState.deckIndex =
    (appState.deckIndex + step + appState.deck.length) % appState.deck.length;
  appState.isFlipped = false;
  appState.meaningRevealedTemporarily = false;
  renderCard();
}

function handleCardReview(result) {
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

    // If meaning is hidden and user taps directly on the meaning box, reveal meaning first
    const settings = storage.getState().settings;
    if (
      e.target.closest('#card-meaning-box') &&
      settings.hideMeaning &&
      !appState.meaningRevealedTemporarily &&
      !appState.isFlipped
    ) {
      appState.meaningRevealedTemporarily = true;
      renderCard();
      return;
    }

    appState.isFlipped = !appState.isFlipped;
    els.flashcard.classList.toggle('is-flipped', appState.isFlipped);
  });
}

// QUIZ ENGINE
function buildQuizQuestions(mode, poolWords, requestedCount) {
  const all = appState.words;
  const shuffledPool = shuffleArray(poolWords);
  const count =
    requestedCount === 'all'
      ? shuffledPool.length
      : Math.min(Number(requestedCount) || 5, shuffledPool.length);

  const selectedWords = shuffledPool.slice(0, count);

  return selectedWords.map((target) => {
    if (mode === 'meaning' || mode === 'listening') {
      const distractors = shuffleArray(all.filter((w) => w.id !== target.id))
        .slice(0, 3)
        .map((w) => w.meaning);
      return {
        word: target,
        mode,
        correctAnswer: target.meaning,
        options: shuffleArray([target.meaning, ...distractors])
      };
    }

    if (mode === 'visual') {
      const distractors = shuffleArray(all.filter((w) => w.id !== target.id))
        .slice(0, 3)
        .map((w) => w.word);
      return {
        word: target,
        mode,
        correctAnswer: target.word,
        options: shuffleArray([target.word, ...distractors])
      };
    }

    // synonym mode
    const targetSyns = target.synonyms && target.synonyms.length ? target.synonyms : [target.meaning];
    const correctSyn = targetSyns[0];
    const otherSyns = shuffleArray(
      all
        .filter((w) => w.id !== target.id)
        .flatMap((w) => (w.synonyms && w.synonyms.length ? [w.synonyms[0]] : []))
        .filter((s) => s !== correctSyn)
    );
    const uniqueDistractors = [...new Set(otherSyns)].slice(0, 3);
    while (uniqueDistractors.length < 3 && all.length > uniqueDistractors.length) {
      const fallbackWord = all.find(
        (w) => w.id !== target.id && !uniqueDistractors.includes(w.word.toLowerCase())
      );
      if (!fallbackWord) break;
      uniqueDistractors.push(fallbackWord.word.toLowerCase());
    }

    return {
      word: target,
      mode: 'synonym',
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
    synonym: 'EŞ ANLAMLI (SYNONYM) TESTİ'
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
      <div class="quiz-visual-preview">${renderVisualHtml(q.word, true)}</div>
      <p class="quiz-prompt-sub">💡 İpucu: <strong style="color:var(--gold)">${escapeHtml(q.word.mnemonicHook)}</strong> — ${escapeHtml(q.word.meaning)}</p>
    `;
  } else if (q.mode === 'listening') {
    els.quizPromptArea.innerHTML = `
      <p class="quiz-prompt-sub" style="margin-bottom:12px;">Kelimeyi dinle ve doğru Türkçe anlamını seç:</p>
      <button id="quiz-speak-btn" class="audio-btn" style="padding:12px 22px; font-size:0.95rem;" type="button">🔊 Kelimeyi Dinle</button>
    `;
    speech.speak(q.word.word, { accent: settings.accent, rate: settings.rate });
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

  els.quizOptions.innerHTML = q.options
    .map(
      (opt) =>
        `<button class="quiz-option-btn" data-option="${escapeHtml(opt)}" type="button">${escapeHtml(opt)}</button>`
    )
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

  const xp = storage.recordQuizAnswer(q.word.id, isCorrect);
  qState.xpEarned += xp;

  if (isCorrect) {
    qState.score += 1;
  } else {
    qState.wrongWords.push(q.word);
  }

  renderHeaderAndStats();

  els.quizFeedback.innerHTML = `
    <strong>${isCorrect ? '✅ Doğru!' : '❌ Yanlış!'}</strong>
    <span style="color:var(--gold)">(+${xp} XP)</span><br />
    <b>${escapeHtml(q.word.word)}</b> (${escapeHtml(q.word.trPronunciation)}) = ${escapeHtml(q.word.meaning)}<br />
    <small style="color:var(--text-secondary)">💡 ${escapeHtml(q.word.mnemonicSentence)}</small>
  `;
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
    const current = storage.getState().settings.hideMeaning;
    storage.updateSettings({ hideMeaning: !current });
    appState.meaningRevealedTemporarily = false;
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
    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('./sw.js')
        .catch((err) => console.warn('Service Worker kaydı başarısız:', err));
    });
  }
}

function setupInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    appState.deferredPrompt = e;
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
    const res = await fetch('./data/words.json');
    if (!res.ok) throw new Error('Kelime verisi yüklenemedi.');
    const data = await res.json();
    appState.words = Array.isArray(data) ? data : [];
    appState.deck = [...appState.words];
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
