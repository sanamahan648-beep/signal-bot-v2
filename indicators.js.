window.PulseIndicators = {
  ema(values, period) {
    if (!values.length) return [];
    const k = 2 / (period + 1);
    const out = [values[0]];
    for (let i = 1; i < values.length; i++) {
      out.push(values[i] * k + out[i - 1] * (1 - k));
    }
    return out;
  },
  rsi(closes, period = 14) {
    if (closes.length <= period) return 50;
    let gains = 0, losses = 0;
    for (let i = closes.length - period; i < closes.length; i++) {
      const diff = closes[i] - closes[i - 1];
      if (diff >= 0) gains += diff; else losses -= diff;
    }
    if (losses === 0) return 100;
    const rs = (gains / period) / (losses / period);
    return 100 - 100 / (1 + rs);
  },
  atr(candles, period = 14) {
    if (candles.length < 2) return 0;
    const trs = [];
    for (let i = 1; i < candles.length; i++) {
      const c = candles[i], prev = candles[i - 1];
      trs.push(Math.max(c.h - c.l, Math.abs(c.h - prev.c), Math.abs(c.l - prev.c)));
    }
    const slice = trs.slice(-period);
    return slice.reduce((a, b) => a + b, 0) / slice.length;
  },
  evaluate(candles, threshold = 65) {
    const closes = candles.map(c => c.c);
    const ema9Arr = this.ema(closes, 9);
    const ema21Arr = this.ema(closes, 21);
    const ema9 = ema9Arr[ema9Arr.length - 1] ?? 0;
    const ema21 = ema21Arr[ema21Arr.length - 1] ?? 0;
    const rsi = this.rsi(closes, 14);
    const atr = this.atr(candles, 14);

    let score = 0;
    const reasons = [];
    if (ema9 > ema21) { score += 16; reasons.push("EMA 9 > EMA 21"); }
    else if (ema9 < ema21) { score -= 16; reasons.push("EMA 9 < EMA 21"); }

    if (rsi < 35) { score += 14; reasons.push("RSI oversold"); }
    else if (rsi > 65) { score -= 14; reasons.push("RSI overbought"); }

    const absScore = Math.abs(score);
    const prob = Math.min(95, Math.max(50, Math.round(50 + absScore * 1.2)));
    let direction = "HOLD / NO-TRADE";
    if (prob >= threshold && score > 0) direction = "BUY";
    else if (prob >= threshold && score < 0) direction = "SELL";

    return {
      direction, prob, rsi, ema9, ema21, ema9Arr, ema21Arr, atr,
      reason: reasons.length ? reasons.join(" · ") : "Waiting for momentum"
    };
  }
};
