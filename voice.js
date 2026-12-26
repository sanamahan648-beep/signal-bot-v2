window.PulseVoice = (() => {
  let lastSpokenAt = 0;

  function canSpeak() {
    return typeof window !== "undefined" && "speechSynthesis" in window;
  }

  function getStatusText() {
    if (!canSpeak()) return "Speech synthesis not supported on this device";
    const voices = window.speechSynthesis.getVoices();
    return voices.length ? `${voices.length} device voice(s) ready` : "Ready (tap Test Voice Alert)";
  }

  function speak(text, lang = "auto", cooldownSec = 60, force = false) {
    if (!canSpeak()) return false;
    const now = Date.now();
    if (!force && now - lastSpokenAt < cooldownSec * 1000) return false;
    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const targetLang = lang === "auto" ? "en-US" : lang;
    const match = voices.find(v => v.lang && v.lang.toLowerCase().startsWith(targetLang.toLowerCase().slice(0, 2)));
    if (match) utter.voice = match;
    utter.lang = targetLang;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utter);
    lastSpokenAt = now;
    return true;
  }

  return { speak, getStatusText };
})();
