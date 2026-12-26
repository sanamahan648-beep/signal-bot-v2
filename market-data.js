window.PulseMarket = (() => {
  const BASE = { BTCUSDT: 88000, ETHUSDT: 3100, SOLUSDT: 185 };
  const state = {};
  let listeners = [];
  let timer = null;

  function makeCandles(base, count = 60) {
    let price = base;
    const now = Date.now();
    const out = [];
    for (let i = count - 1; i >= 0; i--) {
      const open = price;
      const delta = (Math.random() - 0.49) * base * 0.004;
      const close = Math.max(base * 0.5, open + delta);
      const high = Math.max(open, close) + Math.random() * base * 0.002;
      const low = Math.min(open, close) - Math.random() * base * 0.002;
      out.push({ t: now - i * 60000, o: open, h: high, l: low, c: close });
      price = close;
    }
    return out;
  }

  function init() {
    for (const sym of Object.keys(BASE)) {
      const candles = makeCandles(BASE[sym]);
      const first = candles[0].c;
      const last = candles[candles.length - 1].c;
      state[sym] = {
        symbol: sym,
        price: last,
        changePct: ((last - first) / first) * 100,
        candles,
        source: "Simulated Feed"
      };
    }
  }

  async function fetchBinanceTicker(sym) {
    const res = await fetch(`https://api.binance.com/api/v3/ticker/24hr?symbol=${sym}`, { cache: "no-store" });
    if (!res.ok) throw new Error("HTTP " + res.status);
    return res.json();
  }

  async function refresh(simulatedOnly = false) {
    for (const sym of Object.keys(state)) {
      const s = state[sym];
      let updated = false;
      if (!simulatedOnly) {
        try {
          const data = await fetchBinanceTicker(sym);
          const price = parseFloat(data.lastPrice);
          const pct = parseFloat(data.priceChangePercent);
          if (Number.isFinite(price) && price > 0) {
            s.price = price;
            s.changePct = Number.isFinite(pct) ? pct : s.changePct;
            s.source = "Binance Live";
            updated = true;
          }
        } catch (_) {}
      }
      if (!updated) {
        const prev = s.candles[s.candles.length - 1];
        const open = prev ? prev.c : s.price;
        const delta = (Math.random() - 0.495) * open * 0.003;
        const close = Math.max(open * 0.5, open + delta);
        s.price = close;
        s.source = simulatedOnly ? "Simulated Mode" : "Fallback Sim";
        s.candles.push({
          t: Date.now(),
          o: open,
          h: Math.max(open, close) * 1.001,
          l: Math.min(open, close) * 0.999,
          c: close
        });
        if (s.candles.length > 80) s.candles.shift();
      } else {
        const prev = s.candles[s.candles.length - 1];
        const open = prev ? prev.c : s.price;
        s.candles.push({
          t: Date.now(),
          o: open,
          h: Math.max(open, s.price) * 1.0008,
          l: Math.min(open, s.price) * 0.9992,
          c: s.price
        });
        if (s.candles.length > 80) s.candles.shift();
      }
    }
    listeners.forEach(fn => fn(state));
  }

  function start(simulatedOnly = false, intervalMs = 5000) {
    if (!Object.keys(state).length) init();
    refresh(simulatedOnly);
    clearInterval(timer);
    timer = setInterval(() => refresh(simulatedOnly), intervalMs);
  }

  return {
    start,
    refresh,
    getState: () => state,
    onUpdate(fn) { listeners.push(fn); }
  };
})();
