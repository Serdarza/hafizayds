export class SpeechManager {
  constructor(onUnavailable) {
    this.supported = typeof window !== 'undefined' && 'speechSynthesis' in window;
    this.voices = [];
    this.onUnavailable = onUnavailable;

    if (this.supported) {
      this.loadVoices();
      if (typeof window.speechSynthesis.onvoiceschanged !== 'undefined') {
        window.speechSynthesis.onvoiceschanged = () => this.loadVoices();
      }
    }
  }

  loadVoices() {
    if (!this.supported) return;
    const list = window.speechSynthesis.getVoices();
    if (list && list.length > 0) {
      this.voices = list;
    }
  }

  pickVoice(accent = 'en-US') {
    if (!this.voices.length) this.loadVoices();
    if (!this.voices.length) return null;

    const target = accent.toLowerCase();
    const langPrefix = target.split('-')[0];

    // Prefer exact accent match (e.g. en-US or en-GB) with high-quality/local voice
    const exact = this.voices.filter((v) => v.lang.toLowerCase() === target);
    if (exact.length) {
      return (
        exact.find((v) => /natural|google|samantha|daniel|aria|jenny|ryan/i.test(v.name)) ||
        exact[0]
      );
    }

    const prefixMatches = this.voices.filter((v) =>
      v.lang.toLowerCase().startsWith(langPrefix)
    );
    return prefixMatches[0] || null;
  }

  stop() {
    if (!this.supported) return;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore cancellation edge cases
    }
  }

  speak(text, { accent = 'en-US', rate = 0.9, slow = false } = {}) {
    if (!text) return false;
    if (!this.supported) {
      if (this.onUnavailable) {
        this.onUnavailable('Tarayıcınız sesli okuma özelliğini desteklemiyor.');
      }
      return false;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = accent;
      utterance.rate = slow ? Math.max(0.55, Number(rate) * 0.68) : Number(rate) || 0.9;
      utterance.pitch = 1.0;

      const voice = this.pickVoice(accent);
      if (voice) {
        utterance.voice = voice;
      }

      window.speechSynthesis.speak(utterance);
      return true;
    } catch {
      if (this.onUnavailable) {
        this.onUnavailable('Sesli okuma başlatılamadı.');
      }
      return false;
    }
  }
}
