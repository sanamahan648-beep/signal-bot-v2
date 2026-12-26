(() => {
  const SYMBOLS = ["BTCUSDT", "ETHUSDT", "SOLUSDT"];
  const STORAGE_KEY = "pulsebot_portfolio_v1";
  let activeSymbol = "BTCUSDT";
  let threshold = 65;
  let simMode = false;
  let deferredInstall = null;

  let portfolio = { cash: 10000, positions: {}, trades: [], signals: [] };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && typeof saved.cash === "number") portfolio = Object.assign(portfolio, saved);
  } catch (_) {}

  const $ = id => document.getElementById(id);

  function toast(msg) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(() => { el.hidden = true; }, 2600);
  }

  function savePortfolio() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(portfolio)); } catch (_) {}
  }

  function fmtPrice(n) {
    if (!Number.isFinite(n)) return "$—";
    return "$" + n.toLocaleString(undefined, { minimumFractionDigits: n < 10 ? 2 : 2, maximumFractionDigits: n < 10 ? 4 : 2 });
  }

  function drawChart(candles, ema9Arr, ema21Arr) {
    const canvas = $("priceChart");
    if (!canvas || !candles.length) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, rect.width * dpr);
    canvas.height = Math.max(1, rect.height * dpr);
    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    const w = rect.width, h = rect.height;
    ctx.clearRect(0, 0, w, h);

    const slice = candles.slice(-45);
    const min = Math.min(...slice.map(c => c.l));
    const max = Math.max(...slice.map(c => c.h));
    const span = Math.max(max - min, 1e-6);
    const pad = 12;
    const stepX = (w - pad * 2) / slice.length;

    const toY = v => h - pad - ((v - min) / span) * (h - pad * 2);

    slice.forEach((c, i) => {
      const x = pad + i * stepX + stepX * 0.5;
      const yO = toY(c.o), yC = toY(c.c), yH = toY(c.h), yL = toY(c.l);
      const bull = c.c >= c.o;
      ctx.strokeStyle = bull ? "#16a34a" : "#dc2626";
      ctx.beginPath();
      ctx.moveTo(x, yH);
      ctx.lineTo(x, yL);
      ctx.stroke();
      ctx.fillStyle = bull ? "#16a34a" : "#dc2626";
      const top = Math.min(yO, yC);
      ctx.fillRect(x - Math.max(1.5, stepX * 0.3), top, Math.max(3, stepX * 0.6), Math.max(2, Math.abs(yC - yO)));
    });

    const drawLine = (arr, color) => {
      const s = arr.slice(-slice.length);
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      s.forEach((v, i) => {
        const x = pad + i * stepX + stepX * 0.5;
        const y = toY(v);
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
    };
    drawLine(ema9Arr, "#38bdf8");
    drawLine(ema21Arr, "#f59e0b");
  }

  function renderPortfolio(marketState) {
    let posValue = 0;
    for (const [sym, qty] of Object.entries(portfolio.positions)) {
      if (qty > 0 && marketState[sym]) posValue += qty * marketState[sym].price;
    }
    const equity = portfolio.cash + posValue;
    const pnl = equity - 10000;
    const pnlPct = (pnl / 10000) * 100;
    $("portEquity").textContent = fmtPrice(equity);
    $("portCash").textContent = fmtPrice(portfolio.cash);
    $("portPnl").textContent = `${pnl >= 0 ? "+" : ""}${fmtPrice(pnl)} (${pnlPct.toFixed(2)}%)`;

    const activePos = Object.entries(portfolio.positions).filter(([, q]) => q > 0);
    $("openPosCount").textContent = `${activePos.length} active`;
    $("positionsList").innerHTML = activePos.length
      ? activePos.map(([sym, q]) => `<div class="stat-box mono">${sym}: ${q.toFixed(5)} (${fmtPrice(q * (marketState[sym]?.price || 0))})</div>`).join("")
      : `<p class="empty-state">No open positions. Use Virtual Buy to simulate an entry.</p>`;

    const symPrice = marketState[activeSymbol]?.price || 0;
    const usd = parseFloat($("orderAmount").value) || 0;
    const shortSym = activeSymbol.replace("USDT", "");
    $("buyPairShort").textContent = shortSym;
    $("sellPairShort").textContent = shortSym;
    $("orderQtyPreview").textContent = `≈ ${(symPrice ? usd / symPrice : 0).toFixed(5)} ${shortSym}`;
  }

  function render(marketState) {
    const active = marketState[activeSymbol];
    if (!active) return;

    $("feedDot").className = "status-dot" + (active.source.includes("Live") ? " live" : "");
    $("feedLabel").textContent = active.source;

    for (const sym of SYMBOLS) {
      const m = marketState[sym];
      if (!m) continue;
      const ev = window.PulseIndicators.evaluate(m.candles, threshold);
      $(`price-${sym}`).textContent = fmtPrice(m.price);
      $(`change-${sym}`).textContent = `${m.changePct >= 0 ? "+" : ""}${m.changePct.toFixed(2)}%`;
      $(`badge-${sym}`).textContent = ev.direction.split(" ")[0];
    }

    const ev = window.PulseIndicators.evaluate(active.candles, threshold);
    $("activePairName").textContent = activeSymbol.replace("USDT", "/USDT");
    $("signalDirection").textContent = ev.direction;
    $("signalDirection").className = "signal-direction " + (ev.direction === "BUY" ? "buy" : ev.direction === "SELL" ? "sell" : "hold");
    $("signalProb").textContent = `${ev.prob}%`;
    $("livePrice").textContent = fmtPrice(active.price);
    $("lastUpdated").textContent = new Date().toLocaleTimeString();
    $("meterFill").style.width = `${ev.prob}%`;
    $("meterFill").className = "meter-fill " + (ev.direction === "BUY" ? "buy" : ev.direction === "SELL" ? "sell" : "hold");
    $("signalReason").textContent = ev.reason;

    $("indRsi").textContent = ev.rsi.toFixed(1);
    $("rsiMarker").style.left = `${Math.min(100, Math.max(0, ev.rsi))}%`;
    $("indEma9").textContent = fmtPrice(ev.ema9);
    $("indEma21").textContent = fmtPrice(ev.ema21);
    $("indEmaCross").textContent = `Spread: ${(ev.ema9 - ev.ema21).toFixed(2)}`;
    $("indTrendLabel").textContent = `Trend: ${ev.ema9 >= ev.ema21 ? "Bullish" : "Bearish"}`;
    $("indVol").textContent = ev.atr.toFixed(2);
    $("indVolLevel").textContent = `Regime: ${ev.atr > active.price * 0.005 ? "High" : "Normal"}`;

    drawChart(active.candles, ev.ema9Arr, ev.ema21Arr);
    renderPortfolio(marketState);

    if ($("voiceToggle").checked && ev.direction !== "HOLD / NO-TRADE") {
      window.PulseVoice.speak(
        `${activeSymbol.replace("USDT", "")} ${ev.direction} signal at ${ev.prob} percent`,
        $("voiceLang").value,
        parseInt($("voiceCooldown").value, 10) || 60
      );
    }
  }

  function trade(side) {
    const market = window.PulseMarket.getState()[activeSymbol];
    if (!market) return;
    const price = market.price;
    const usd = Math.max(10, parseFloat($("orderAmount").value) || 0);
    const curQty = portfolio.positions[activeSymbol] || 0;

    if (side === "BUY") {
      if (usd > portfolio.cash) { $("tradeFeedback").textContent = "Insufficient virtual cash."; return; }
      const qty = usd / price;
      portfolio.cash -= usd;
      portfolio.positions[activeSymbol] = curQty + qty;
      portfolio.trades.unshift({ t: new Date().toLocaleTimeString(), side, sym: activeSymbol, qty, price, val: usd, pnl: "—" });
      $("tradeFeedback").textContent = `Bought ${qty.toFixed(5)} ${activeSymbol} @ ${fmtPrice(price)}`;
    } else {
      const qty = Math.min(curQty, usd / price);
      if (qty <= 0) { $("tradeFeedback").textContent = "No open position to sell."; return; }
      const val = qty * price;
      portfolio.cash += val;
      portfolio.positions[activeSymbol] = curQty - qty;
      portfolio.trades.unshift({ t: new Date().toLocaleTimeString(), side, sym: activeSymbol, qty, price, val, pnl: "Filled" });
      $("tradeFeedback").textContent = `Sold ${qty.toFixed(5)} ${activeSymbol} @ ${fmtPrice(price)}`;
    }
    savePortfolio();
    renderTradesLog();
    render(window.PulseMarket.getState());
  }

  function renderTradesLog() {
    const body = $("tradeLogBody");
    if (!body) return;
    body.innerHTML = portfolio.trades.length
      ? portfolio.trades.slice(0, 30).map(r => `<tr><td>${r.t}</td><td>${r.side}</td><td>${r.sym}</td><td class="mono">${r.qty.toFixed(5)}</td><td class="mono">${fmtPrice(r.price)}</td><td class="mono">${fmtPrice(r.val)}</td><td>${r.pnl}</td></tr>`).join("")
      : `<tr><td colspan="7" class="empty-cell">No simulated trades yet.</td></tr>`;
  }

  function bindUI() {
    document.querySelectorAll(".pair-tab").forEach(btn => {
      btn.addEventListener("click", () => {
        activeSymbol = btn.dataset.symbol;
        document.querySelectorAll(".pair-tab").forEach(b => b.classList.toggle("active", b === btn));
        render(window.PulseMarket.getState());
      });
    });

    $("thresholdSlider").addEventListener("input", e => {
      threshold = parseInt(e.target.value, 10);
      $("thresholdValue").textContent = `${threshold}%`;
      $("meterThreshold").style.left = `${threshold}%`;
      $("meterThresholdLabel").textContent = `Threshold: ${threshold}%`;
      render(window.PulseMarket.getState());
    });

    $("simModeToggle").addEventListener("change", e => {
      simMode = e.target.checked;
      window.PulseMarket.start(simMode, 5000);
    });

    $("btnRefresh").addEventListener("click", () => {
      window.PulseMarket.refresh(simMode);
      toast("Refreshing market data…");
    });

    $("btnBuy").addEventListener("click", () => trade("BUY"));
    $("btnSell").addEventListener("click", () => trade("SELL"));

    $("btnResetPortfolio").addEventListener("click", () => {
      portfolio = { cash: 10000, positions: {}, trades: [], signals: [] };
      savePortfolio();
      renderTradesLog();
      render(window.PulseMarket.getState());
      toast("Portfolio reset to $10,000");
    });

    $("btnTestVoice").addEventListener("click", () => {
      const ok = window.PulseVoice.speak("PulseBot voice alert test ready", $("voiceLang").value, 0, true);
      toast(ok ? "Playing voice test" : "Voice unavailable on browser");
    });

    $("btnInstall").addEventListener("click", async () => {
      if (deferredInstall) {
        deferredInstall.prompt();
        await deferredInstall.userChoice;
        deferredInstall = null;
      } else {
        $("installModal").hidden = false;
      }
    });
    $("btnCloseModal").addEventListener("click", () => { $("installModal").hidden = true; });

    document.querySelectorAll(".log-tab").forEach(tab => {
      tab.addEventListener("click", () => {
        const isTrades = tab.dataset.log === "trades";
        $("logTabSignals").classList.toggle("active", !isTrades);
        $("logTabTrades").classList.toggle("active", isTrades);
        $("signalsLogPanel").hidden = isTrades;
        $("tradesLogPanel").hidden = !isTrades;
      });
    });

    $("btnClearLogs").addEventListener("click", () => {
      portfolio.trades = [];
      portfolio.signals = [];
      savePortfolio();
      renderTradesLog();
    });

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
    if ($("voiceStatus")) $("voiceStatus").textContent = window.PulseVoice.getStatusText();
  }

  window.addEventListener("beforeinstallprompt", e => {
    e.preventDefault();
    deferredInstall = e;
  });

  window.addEventListener("DOMContentLoaded", () => {
    bindUI();
    renderTradesLog();
    window.PulseMarket.onUpdate(render);
    window.PulseMarket.start(false, 5000);
  });
})();
