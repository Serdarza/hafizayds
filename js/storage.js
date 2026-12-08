const STORAGE_KEY = 'hafizayds_state_v1';

// Leitner spaced repetition intervals in days:
// Box 0: today (0d), Box 1: 1d, Box 2: 3d, Box 3: 7d, Box 4: 14d, Box 5: 30d, Box 6: mastered (60d)
const BOX_INTERVALS_DAYS = [0, 1, 3, 7, 14, 30, 60];
const MAX_BOX_INDEX = BOX_INTERVALS_DAYS.length - 1;
const DAY_MS = 24 * 60 * 60 * 1000;

function getTodayKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDefaultState() {
  return {
    version: 1,
    xp: 0,
    streak: 0,
    lastActiveDate: null,
    todayDate: getTodayKey(),
    todayReviewed: 0,
    dailyGoal: 10,
    settings: {
      accent: 'en-US',
      rate: 0.9,
      autoPlay: false,
      hideMeaningByDefault: true
    },
    progress: {}
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return getDefaultState();
    const parsed = JSON.parse(raw);
    const defaults = getDefaultState();
    const state = {
      ...defaults,
      ...parsed,
      settings: {
        ...defaults.settings,
        ...(parsed.settings || {}),
        hideMeaningByDefault:
          typeof parsed.settings?.hideMeaningByDefault === 'boolean'
            ? parsed.settings.hideMeaningByDefault
            : true
      },
      progress: parsed.progress && typeof parsed.progress === 'object' ? parsed.progress : {}
    };
    normalizeDailyCounters(state);
    return state;
  } catch {
    return getDefaultState();
  }
}

function normalizeDailyCounters(state) {
  const today = getTodayKey();
  if (state.todayDate !== today) {
    state.todayDate = today;
    state.todayReviewed = 0;
  }
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('localStorage kaydedilemedi:', err);
  }
}

function touchDailyActivity(state) {
  const today = getTodayKey();
  normalizeDailyCounters(state);
  state.todayReviewed += 1;

  if (!state.lastActiveDate) {
    state.streak = 1;
    state.lastActiveDate = today;
    return;
  }

  if (state.lastActiveDate === today) {
    return;
  }

  const prev = new Date(`${state.lastActiveDate}T00:00:00`);
  const curr = new Date(`${today}T00:00:00`);
  const diffDays = Math.round((curr - prev) / DAY_MS);

  if (diffDays === 1) {
    state.streak += 1;
  } else if (diffDays > 1) {
    state.streak = 1;
  }
  state.lastActiveDate = today;
}

function ensureWordEntry(state, wordId) {
  if (!state.progress[wordId]) {
    state.progress[wordId] = {
      box: 0,
      nextReview: 0,
      reviews: 0,
      correct: 0,
      wrong: 0,
      difficult: false,
      favorite: false,
      lastResult: null,
      updatedAt: 0
    };
  }
  return state.progress[wordId];
}

export class StorageManager {
  constructor() {
    this.state = loadState();
  }

  getState() {
    normalizeDailyCounters(this.state);
    return this.state;
  }

  getWordProgress(wordId) {
    return this.state.progress[wordId] || {
      box: 0,
      nextReview: 0,
      reviews: 0,
      correct: 0,
      wrong: 0,
      difficult: false,
      favorite: false,
      lastResult: null,
      updatedAt: 0
    };
  }

  isDue(wordId, now = Date.now()) {
    const p = this.state.progress[wordId];
    if (!p) return true;
    return p.nextReview <= now;
  }

  isMastered(wordId) {
    const p = this.state.progress[wordId];
    return Boolean(p && p.box >= 3);
  }

  recordReview(wordId, result) {
    const entry = ensureWordEntry(this.state, wordId);
    const now = Date.now();
    entry.reviews += 1;
    entry.lastResult = result;
    entry.updatedAt = now;

    let xpEarned = 0;

    if (result === 'know') {
      entry.box = Math.min(MAX_BOX_INDEX, entry.box + 1);
      entry.correct += 1;
      if (entry.box >= 2) {
        entry.difficult = false;
      }
      const days = BOX_INTERVALS_DAYS[entry.box];
      entry.nextReview = now + days * DAY_MS;
      xpEarned = 15;
    } else if (result === 'unsure') {
      entry.box = Math.max(1, entry.box);
      entry.nextReview = now + 12 * 60 * 60 * 1000;
      xpEarned = 8;
    } else {
      // 'repeat'
      entry.box = 0;
      entry.wrong += 1;
      entry.difficult = true;
      entry.nextReview = now;
      xpEarned = 5;
    }

    this.state.xp += xpEarned;
    touchDailyActivity(this.state);
    saveState(this.state);
    return { entry, xpEarned };
  }

  recordQuizAnswer(wordId, isCorrect, { xpMultiplier = 1 } = {}) {
    const entry = ensureWordEntry(this.state, wordId);
    const now = Date.now();
    entry.reviews += 1;
    entry.updatedAt = now;

    let baseXp = 0;
    if (isCorrect) {
      entry.correct += 1;
      entry.box = Math.min(MAX_BOX_INDEX, entry.box + 1);
      entry.nextReview = now + BOX_INTERVALS_DAYS[entry.box] * DAY_MS;
      entry.lastResult = 'know';
      if (entry.box >= 2) entry.difficult = false;
      baseXp = 20;
    } else {
      entry.wrong += 1;
      entry.box = Math.max(0, entry.box - 1);
      entry.difficult = true;
      entry.nextReview = now;
      entry.lastResult = 'repeat';
      baseXp = 3;
    }

    const xpEarned = Math.max(1, Math.round(baseXp * xpMultiplier));
    this.state.xp += xpEarned;
    touchDailyActivity(this.state);
    saveState(this.state);
    return xpEarned;
  }

  toggleFavorite(wordId) {
    const entry = ensureWordEntry(this.state, wordId);
    entry.favorite = !entry.favorite;
    saveState(this.state);
    return entry.favorite;
  }

  toggleDifficult(wordId) {
    const entry = ensureWordEntry(this.state, wordId);
    entry.difficult = !entry.difficult;
    saveState(this.state);
    return entry.difficult;
  }

  updateSettings(partial) {
    this.state.settings = {
      ...this.state.settings,
      ...partial
    };
    saveState(this.state);
    return this.state.settings;
  }

  setDailyGoal(goal) {
    this.state.dailyGoal = Number(goal) || 10;
    saveState(this.state);
  }

  getStats(words) {
    normalizeDailyCounters(this.state);
    const now = Date.now();
    let learned = 0;
    let due = 0;
    let difficult = 0;
    let favorites = 0;

    for (const word of words) {
      const p = this.state.progress[word.id];
      if (!p) {
        due += 1;
        continue;
      }
      if (p.box >= 1 && p.correct > 0) learned += 1;
      if (p.nextReview <= now) due += 1;
      if (p.difficult) difficult += 1;
      if (p.favorite) favorites += 1;
    }

    return {
      total: words.length,
      learned,
      due,
      difficult,
      favorites,
      streak: this.state.streak,
      xp: this.state.xp,
      todayReviewed: this.state.todayReviewed,
      dailyGoal: this.state.dailyGoal
    };
  }

  exportData() {
    return JSON.stringify(this.state, null, 2);
  }

  importData(jsonText) {
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object' || typeof parsed.progress !== 'object') {
      throw new Error('Geçersiz yedek dosyası formatı.');
    }
    const defaults = getDefaultState();
    this.state = {
      ...defaults,
      ...parsed,
      settings: {
        ...defaults.settings,
        ...(parsed.settings || {}),
        hideMeaningByDefault:
          typeof parsed.settings?.hideMeaningByDefault === 'boolean'
            ? parsed.settings.hideMeaningByDefault
            : true
      }
    };
    normalizeDailyCounters(this.state);
    saveState(this.state);
    return this.state;
  }

  resetData() {
    this.state = getDefaultState();
    saveState(this.state);
    return this.state;
  }
}
