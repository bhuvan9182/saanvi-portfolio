"use strict";

(function () {
  const DATA = window.SAANVI_DATA;
  if (!DATA) return;

  const activeTimers = [];
  let timerIntervalId = null;
  let stopwatchStartMs = null;

  const sessionNotes = [];
  const sessionReminders = [];
  const sessionEvents = [];

  const JOKES = [
    "Why do local-first voice assistants sleep so well? Because they never wake up worried about runaway API token bills.",
    "Why do programmers prefer dark mode? Because light attracts bugs.",
    "A SQL query walks into a bar, walks up to two tables, and asks: \"May I join you?\"",
    "There are only 10 kinds of people in the world: those who understand binary, and those who don't."
  ];

  const CURRENCIES = new Set([
    "AUD", "BGN", "BRL", "CAD", "CHF", "CNY", "CZK", "DKK", "EUR", "GBP",
    "HKD", "HUF", "IDR", "ILS", "INR", "ISK", "JPY", "KRW", "MXN", "MYR",
    "NOK", "NZD", "PHP", "PLN", "RON", "SEK", "SGD", "THB", "TRY", "USD", "ZAR"
  ]);

  const WMO_CODES = {
    0: "Clear sky",
    1: "Mainly clear",
    2: "Partly cloudy",
    3: "Overcast",
    45: "Foggy",
    48: "Depositing rime fog",
    51: "Light drizzle",
    53: "Moderate drizzle",
    55: "Dense drizzle",
    56: "Freezing drizzle",
    57: "Dense freezing drizzle",
    61: "Slight rain",
    63: "Moderate rain",
    65: "Heavy rain",
    66: "Light freezing rain",
    67: "Heavy freezing rain",
    71: "Slight snow",
    73: "Moderate snow",
    75: "Heavy snow",
    77: "Snow grains",
    80: "Slight rain showers",
    81: "Moderate rain showers",
    82: "Violent rain showers",
    85: "Slight snow showers",
    86: "Heavy snow showers",
    95: "Thunderstorm",
    96: "Thunderstorm with slight hail",
    99: "Thunderstorm with heavy hail"
  };

  async function fetchWithTimeout(url, timeoutMs) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), timeoutMs || 7000);
    try {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
      }
      return response;
    } finally {
      window.clearTimeout(timer);
    }
  }

  function truncateSummary(text, maxLen) {
    const clean = (text || "").replace(/\s+/g, " ").trim();
    if (clean.length <= maxLen) return clean;
    const cut = clean.slice(0, maxLen);
    const lastPeriod = cut.lastIndexOf(". ");
    if (lastPeriod > maxLen * 0.5) {
      return cut.slice(0, lastPeriod + 1);
    }
    return cut.replace(/\s+\S*$/, "") + "...";
  }

  // Safe recursive-descent arithmetic evaluator (no eval / new Function)
  function evalArithmetic(expr) {
    const cleaned = expr
      .replace(/×/g, "*")
      .replace(/÷/g, "/")
      .replace(/\s+/g, "");
    if (!cleaned || !/^[0-9.+\-*/()^]+$/.test(cleaned)) return null;

    let pos = 0;

    function parseExpression() {
      let left = parseTerm();
      if (left === null) return null;
      while (pos < cleaned.length && (cleaned[pos] === "+" || cleaned[pos] === "-")) {
        const op = cleaned[pos++];
        const right = parseTerm();
        if (right === null) return null;
        left = op === "+" ? left + right : left - right;
      }
      return left;
    }

    function parseTerm() {
      let left = parsePower();
      if (left === null) return null;
      while (pos < cleaned.length && (cleaned[pos] === "*" || cleaned[pos] === "/")) {
        const op = cleaned[pos++];
        const right = parsePower();
        if (right === null) return null;
        if (op === "/" && right === 0) return null;
        left = op === "*" ? left * right : left / right;
      }
      return left;
    }

    function parsePower() {
      let base = parseUnary();
      if (base === null) return null;
      if (pos < cleaned.length && cleaned[pos] === "^") {
        pos++;
        const exp = parsePower();
        if (exp === null) return null;
        base = Math.pow(base, exp);
      }
      return base;
    }

    function parseUnary() {
      if (cleaned[pos] === "+") {
        pos++;
        return parseUnary();
      }
      if (cleaned[pos] === "-") {
        pos++;
        const val = parseUnary();
        return val === null ? null : -val;
      }
      return parsePrimary();
    }

    function parsePrimary() {
      if (cleaned[pos] === "(") {
        pos++;
        const val = parseExpression();
        if (val === null || cleaned[pos] !== ")") return null;
        pos++;
        return val;
      }
      const start = pos;
      let sawDot = false;
      while (pos < cleaned.length && (/[0-9]/.test(cleaned[pos]) || (cleaned[pos] === "." && !sawDot))) {
        if (cleaned[pos] === ".") sawDot = true;
        pos++;
      }
      if (pos === start) return null;
      const num = Number(cleaned.slice(start, pos));
      return Number.isFinite(num) ? num : null;
    }

    const result = parseExpression();
    if (result === null || pos !== cleaned.length || !Number.isFinite(result)) return null;
    return Number(result.toFixed(6));
  }

  function generateSecurePassword(length) {
    const len = Math.max(8, Math.min(64, length || 16));
    const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%&*?-_";
    const bytes = new Uint32Array(len);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < len; i += 1) {
        bytes[i] = Math.floor(Math.random() * 0xffffffff);
      }
    }
    let out = "";
    for (let i = 0; i < len; i += 1) {
      out += alphabet[bytes[i] % alphabet.length];
    }
    return out;
  }

  function generateUuidV4() {
    if (window.crypto && typeof window.crypto.randomUUID === "function") {
      return window.crypto.randomUUID();
    }
    const bytes = new Uint8Array(16);
    if (window.crypto && window.crypto.getRandomValues) {
      window.crypto.getRandomValues(bytes);
    } else {
      for (let i = 0; i < 16; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    }
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
  }

  function computeMoonPhase() {
    const synodicMonth = 29.53058867;
    const knownNewMoonUtc = Date.UTC(2000, 0, 6, 18, 14, 0);
    const daysSince = (Date.now() - knownNewMoonUtc) / 86400000;
    const age = ((daysSince % synodicMonth) + synodicMonth) % synodicMonth;
    let phase = "New Moon";
    if (age < 1.84566) phase = "New Moon";
    else if (age < 5.53699) phase = "Waxing Crescent";
    else if (age < 9.22831) phase = "First Quarter";
    else if (age < 12.91963) phase = "Waxing Gibbous";
    else if (age < 16.61096) phase = "Full Moon";
    else if (age < 20.30228) phase = "Waning Gibbous";
    else if (age < 23.99361) phase = "Last Quarter";
    else if (age < 27.68493) phase = "Waning Crescent";
    return { phase, day: age.toFixed(1) };
  }

  // Live zero-key public API fetchers (0 API keys, 0 LLM tokens)
  async function fetchHackerNewsLive() {
    const res = await fetchWithTimeout("https://hacker-news.firebaseio.com/v0/topstories.json", 7000);
    const ids = await res.json();
    if (!Array.isArray(ids) || ids.length === 0) {
      throw new Error("No stories returned");
    }
    const topIds = ids.slice(0, 5);
    const stories = await Promise.all(
      topIds.map(async (id) => {
        const itemRes = await fetchWithTimeout(`https://hacker-news.firebaseio.com/v0/item/${encodeURIComponent(id)}.json`, 7000);
        return itemRes.json();
      })
    );
    const items = stories
      .filter((st) => st && st.title)
      .map((st) => `${st.title}${typeof st.score === "number" ? ` (${st.score} pts)` : ""}`);
    if (items.length === 0) throw new Error("Empty story titles");
    return {
      route: "Live Free API · Hacker News · 0 tokens",
      kind: "safe",
      reply: "Top 5 live Hacker News stories right now:",
      items,
      meta: "Live no-key fetch from hacker-news.firebaseio.com · 0 API keys · 0 LLM tokens"
    };
  }

  async function fetchNytNewsLive() {
    try {
      const res = await fetchWithTimeout("https://rss.nytimes.com/services/xml/rss/nyt/HomePage.xml", 7000);
      const xmlText = await res.text();
      const doc = new DOMParser().parseFromString(xmlText, "application/xml");
      const titleNodes = Array.from(doc.querySelectorAll("item > title"));
      const items = titleNodes
        .map((n) => (n.textContent || "").trim())
        .filter(Boolean)
        .slice(0, 5);
      if (items.length === 0) throw new Error("No RSS titles parsed");
      return {
        route: "Live Free API · NYT RSS · 0 tokens",
        kind: "safe",
        reply: "Top 5 live NYT front-page headlines right now:",
        items,
        meta: "Live no-key RSS fetch from rss.nytimes.com · 0 API keys · 0 LLM tokens"
      };
    } catch (_nytErr) {
      try {
        const hn = await fetchHackerNewsLive();
        hn.meta = "NYT RSS unavailable from this network; fell back to live Hacker News · 0 LLM tokens";
        return hn;
      } catch (_hnErr) {
        return {
          route: "Local Skill · news · Offline Fallback",
          kind: "safe",
          reply:
            "Could not reach the live news feed from this browser right now. On desktop, Saanvi pulls the top 5 NYT RSS headlines locally with 0 LLM tokens.",
          meta: "Fallback reply · 0 API keys · 0 LLM tokens"
        };
      }
    }
  }

  async function fetchWeatherLive(rawCity) {
    const city = (rawCity || "Austin").replace(/[?.!]+$/, "").trim() || "Austin";
    try {
      const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
      const geoRes = await fetchWithTimeout(geoUrl, 7000);
      const geo = await geoRes.json();
      if (!geo.results || geo.results.length === 0) {
        return {
          route: "Live Free API · Open-Meteo · 0 tokens",
          kind: "safe",
          reply: `I couldn't find a city matching "${city}". Try a city name like "weather in Austin", "weather in Hyderabad", or "weather in Tokyo".`,
          meta: "Live no-key lookup via open-meteo.com · 0 LLM tokens"
        };
      }
      const place = geo.results[0];
      const fcUrl =
        `https://api.open-meteo.com/v1/forecast?latitude=${encodeURIComponent(place.latitude)}` +
        `&longitude=${encodeURIComponent(place.longitude)}` +
        `&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m` +
        `&temperature_unit=fahrenheit&wind_speed_unit=mph`;
      const fcRes = await fetchWithTimeout(fcUrl, 7000);
      const fc = await fcRes.json();
      const cur = fc.current || {};
      const tempF = typeof cur.temperature_2m === "number" ? cur.temperature_2m : null;
      const tempC = tempF !== null ? (((tempF - 32) * 5) / 9).toFixed(1) : null;
      const feelsF = typeof cur.apparent_temperature === "number" ? cur.apparent_temperature.toFixed(0) : null;
      const humidity = typeof cur.relative_humidity_2m === "number" ? cur.relative_humidity_2m : null;
      const wind = typeof cur.wind_speed_10m === "number" ? cur.wind_speed_10m : null;
      const cond = WMO_CODES[cur.weather_code] || "Current conditions";
      const placeLabel = [place.name, place.admin1, place.country].filter(Boolean).join(", ");
      const details = [
        tempF !== null ? `${tempF.toFixed(0)}°F (${tempC}°C)` : null,
        cond,
        feelsF !== null ? `feels like ${feelsF}°F` : null,
        humidity !== null ? `humidity ${humidity}%` : null,
        wind !== null ? `wind ${wind} mph` : null
      ].filter(Boolean);
      return {
        route: "Live Free API · Open-Meteo · 0 tokens",
        kind: "safe",
        reply: `Live weather in ${placeLabel}: ${details.join(" · ")}.`,
        meta: "Live no-key fetch from api.open-meteo.com · 0 API keys · 0 LLM tokens"
      };
    } catch (_err) {
      return {
        route: "Local Skill · weather_quick · Offline Fallback",
        kind: "safe",
        reply: `Could not reach Open-Meteo right now for "${city}". Sample offline readout — Austin: 74°F (23°C), partly cloudy, wind 7 mph.`,
        meta: "Fallback reply · 0 API keys · 0 LLM tokens"
      };
    }
  }

  async function fetchExchangeRateLive(amount, fromCode, toCode) {
    const from = fromCode.toUpperCase();
    const to = toCode.toUpperCase();
    if (from === to) {
      return {
        route: "Local Skill · exchange_rate · 0 tokens",
        kind: "safe",
        reply: `${amount} ${from} is ${amount} ${to}.`,
        meta: "Resolved locally · 0 LLM tokens"
      };
    }
    try {
      const url = `https://api.frankfurter.dev/v1/latest?base=${encodeURIComponent(from)}&symbols=${encodeURIComponent(to)}`;
      const res = await fetchWithTimeout(url, 7000);
      const data = await res.json();
      const rate = data && data.rates ? data.rates[to] : null;
      if (typeof rate !== "number") {
        throw new Error("Currency rate unavailable");
      }
      const converted = (amount * rate).toFixed(2);
      return {
        route: "Live Free API · Frankfurter · 0 tokens",
        kind: "safe",
        reply: `${amount} ${from} = ${converted} ${to} (1 ${from} = ${rate} ${to}, ECB reference date ${data.date}).`,
        meta: "Live no-key fetch from api.frankfurter.dev · 0 API keys · 0 LLM tokens"
      };
    } catch (_err) {
      return {
        route: "Local Skill · exchange_rate · Offline Fallback",
        kind: "safe",
        reply: `Could not reach Frankfurter right now for ${amount} ${from} to ${to}. Try standard currencies like USD, EUR, INR, GBP, or JPY.`,
        meta: "Fallback reply · 0 API keys · 0 LLM tokens"
      };
    }
  }

  async function fetchWikipediaLive(rawTopic) {
    const topic = (rawTopic || "")
      .replace(/^[?.!,"'\s]+|[?.!,"'\s]+$/g, "")
      .replace(/^(?:a|an|the)\s+/i, "")
      .trim();
    if (!topic) {
      return {
        route: "Live Free API · Wikipedia · 0 tokens",
        kind: "safe",
        reply: 'Tell me a topic to look up — for example "wikipedia Alan Turing" or "what is quantum computing".',
        meta: "Zero LLM tokens"
      };
    }

    async function fetchSummaryByTitle(title) {
      const slug = title.replace(/\s+/g, "_");
      const url = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(slug)}`;
      const res = await fetchWithTimeout(url, 7000);
      return res.json();
    }

    try {
      let summary = null;
      try {
        summary = await fetchSummaryByTitle(topic);
      } catch (_directErr) {
        summary = null;
      }

      if (!summary || !summary.extract || summary.type === "disambiguation") {
        const searchUrl = `https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(topic)}&limit=1&origin=*`;
        const searchRes = await fetchWithTimeout(searchUrl, 7000);
        const searchData = await searchRes.json();
        const bestTitle = Array.isArray(searchData) && Array.isArray(searchData[1]) ? searchData[1][0] : null;
        if (bestTitle) {
          summary = await fetchSummaryByTitle(bestTitle);
        }
      }

      if (summary && summary.extract) {
        return {
          route: "Live Free API · Wikipedia · 0 tokens",
          kind: "safe",
          reply: `${summary.title}: ${truncateSummary(summary.extract, 420)}`,
          meta: "Live no-key fetch from en.wikipedia.org · 0 API keys · 0 LLM tokens"
        };
      }

      return {
        route: "Live Free API · Wikipedia · 0 tokens",
        kind: "safe",
        reply: `I couldn't find a Wikipedia article matching "${topic}". Try a more specific topic like "wikipedia Alan Turing" or "what is quantum computing".`,
        meta: "Live no-key lookup via en.wikipedia.org · 0 LLM tokens"
      };
    } catch (_err) {
      return {
        route: "Local Skill · wikipedia · Offline Fallback",
        kind: "safe",
        reply: `Could not reach Wikipedia right now for "${topic}". On desktop, Saanvi fetches concise summaries locally with 0 LLM tokens.`,
        meta: "Fallback reply · 0 API keys · 0 LLM tokens"
      };
    }
  }

  // Deterministic local rules (0 network requests, 0 API keys, 0 LLM tokens)
  const LOCAL_RULES = [
    {
      match: /\b(stock|stocks|ticker|aapl|tsla|nvda|crypto|bitcoin|btc|ethereum|eth|dogecoin)\b/i,
      route: "Removed Handler · 0 tokens",
      kind: "safe",
      reply: () =>
        "Stock and crypto handlers were intentionally removed from Saanvi's local skills inventory and verified absent in regression tests."
    },
    // Destructive & Desktop-only actions MUST always report "Desktop only" and NEVER run
    {
      match: /\b(shut\s?down|restart|reboot|hibernate|sleep\s+(pc|computer|system)|cancel\s+shutdown)\b/i,
      route: "Desktop only · Confirm-gated",
      kind: "desktop-only",
      reply: () =>
        "Desktop only — power controls (shutdown, restart, sleep, hibernate) never run in the browser. On the Windows desktop build, Saanvi pauses with fail-closed spoken confirmation (\"Should I go ahead?\") and defaults to NO on unclear replies."
    },
    {
      match: /\b(delete\b|remove\s+file|rm\s+|empty\s+recycle|empty\s+temp|kill\s+process|taskkill|close\s+(notepad|chrome|edge|app|calculator))\b/i,
      route: "Desktop only · Confirm-gated",
      kind: "desktop-only",
      reply: () =>
        "Desktop only — destructive file, temp, recycle bin, and process termination actions never run in this web sandbox. On Windows desktop, they require fail-closed spoken yes/no confirmation with ALLOW_DESTRUCTIVE=false by default."
    },
    {
      match: /\b(screenshot|screen\s*shot|record\s+screen|screen\s+record|capture\s+screen)\b/i,
      route: "Desktop only · Hardware/OS",
      kind: "desktop-only",
      reply: () =>
        "Desktop only — screen capture and ffmpeg screen recording only run locally on the Windows desktop build and never execute in the browser."
    },
    {
      match: /\b(type\s+['"]?|typing\b|press\s+ctrl|press\s+alt|hotkey|copy|paste|undo|redo|new\s+tab|close\s+tab|click|right\s+click|double\s+click|scroll\s+(up|down)|clipboard)\b/i,
      route: "Desktop only · Input Automation",
      kind: "desktop-only",
      reply: () =>
        "Desktop only — keyboard typing, hotkeys, mouse clicks, scrolling, and OS clipboard controls never run in the browser sandbox."
    },
    {
      match: /\b(lock\s+screen|system\s+info|system\s+health|uptime|disk\s+space|battery|whoami|brightness|open\s+(notepad|calculator|explorer|terminal|vs\s?code|chrome|edge|settings|my\s+downloads|downloads|documents|desktop|workspace|file|github|youtube|https?:\/\/)|find\s+file|create\s+folder|rename\s+file|hash\s+|list\s+processes|volume\s+|mute\s+volume|next\s+track|play\s+(music|song)|what'?s\s+my\s+ip|what\s+is\s+my\s+ip|public\s+ip|ping\s+|dns\s+|check\s+port|port\s+check|wifi\s+status|whois\s+|compose\s+email|email\s+|youtube\s+|directions\s+to)\b/i,
      route: "Desktop only · Windows Local",
      kind: "desktop-only",
      reply: () =>
        "Desktop only — OS hardware telemetry, app/file launchers, media keys, and network diagnostics run strictly on the local Windows desktop build and never execute from a web page."
    },
    // Spoken Timers (live in-browser countdown)
    {
      match: /\b(?:set|start)\s+(?:a\s+)?(.+?)\s+timer\s+for\s+(\d+)\s*(second|seconds|sec|minute|minutes|min|hour|hours|hr)\b/i,
      route: "Spoken Timer · Live · 0 tokens",
      kind: "safe",
      reply: (m) => {
        const label = m[1].trim() || "unnamed";
        const amount = Math.max(1, Math.min(240, parseInt(m[2], 10)));
        const unitRaw = m[3].toLowerCase();
        const mult = unitRaw.startsWith("h") ? 3600 : unitRaw.startsWith("m") ? 60 : 1;
        const totalSeconds = amount * mult;
        const unitLabel = amount === 1 ? unitRaw.replace(/s$/, "") : unitRaw.endsWith("s") ? unitRaw : unitRaw + "s";
        addSimulatedTimer(label, totalSeconds);
        return `${label} timer set for ${amount} ${unitLabel}. Counting down live in this browser tab (0 LLM tokens).`;
      }
    },
    {
      match: /\b(?:set|start)\s+(?:a\s+)?timer\s+for\s+(\d+)\s*(second|seconds|sec|minute|minutes|min|hour|hours|hr)\b/i,
      route: "Spoken Timer · Live · 0 tokens",
      kind: "safe",
      reply: (m) => {
        const amount = Math.max(1, Math.min(240, parseInt(m[1], 10)));
        const unitRaw = m[2].toLowerCase();
        const mult = unitRaw.startsWith("h") ? 3600 : unitRaw.startsWith("m") ? 60 : 1;
        addSimulatedTimer("focus", amount * mult);
        return `Timer set for ${amount} ${unitRaw}. Counting down live in this browser tab (0 LLM tokens).`;
      }
    },
    {
      match: /\blist\s+timers?\b/i,
      route: "Spoken Timer · Live · 0 tokens",
      kind: "safe",
      reply: () => {
        if (activeTimers.length === 0) {
          return "No active timers right now. Try \"set a tea timer for 1 minute\".";
        }
        const summary = activeTimers.map((t) => `${t.label} (${formatRemaining(t.remaining)} left)`).join(", ");
        return `Active timers: ${summary}.`;
      }
    },
    {
      match: /\bcancel\s+(.+?)\s*timer\b/i,
      route: "Spoken Timer · Live · 0 tokens",
      kind: "safe",
      reply: (m) => {
        const target = m[1].trim().toLowerCase();
        const idx = activeTimers.findIndex((t) => t.label.toLowerCase().includes(target));
        if (idx === -1) {
          return `No active timer matched "${m[1].trim()}".`;
        }
        const removed = activeTimers.splice(idx, 1)[0];
        renderTimers();
        return `Cancelled the ${removed.label} timer.`;
      }
    },
    // Local Clocks, Timezones, Astronomy & Stopwatch
    {
      match: /\b(what\s+time\s+is\s+it|what\s+is\s+the\s+time|current\s+time|time\s+now)\b/i,
      route: "Local Skill · time_date · 0 tokens",
      kind: "safe",
      reply: () => {
        const now = new Date();
        const formatted = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" });
        return `It is ${formatted} (your browser's local clock). Resolved locally with 0 LLM tokens.`;
      }
    },
    {
      match: /\b(what'?s\s+the\s+date|what\s+is\s+the\s+date|today'?s\s+date|what\s+day\s+is\s+it)\b/i,
      route: "Local Skill · time_date · 0 tokens",
      kind: "safe",
      reply: () => {
        const now = new Date();
        const formatted = now.toLocaleDateString([], { weekday: "long", year: "numeric", month: "long", day: "numeric" });
        return `Today is ${formatted}. Resolved locally with 0 LLM tokens.`;
      }
    },
    {
      match: /\btime\s+in\s+([a-z\s]+)\b/i,
      route: "Local Skill · timezone · 0 tokens",
      kind: "safe",
      reply: (m) => {
        const city = m[1].replace(/[?.!]+$/, "").trim();
        const zones = {
          tokyo: "Asia/Tokyo",
          hyderabad: "Asia/Kolkata",
          mumbai: "Asia/Kolkata",
          delhi: "Asia/Kolkata",
          bangalore: "Asia/Kolkata",
          bengaluru: "Asia/Kolkata",
          india: "Asia/Kolkata",
          london: "Europe/London",
          "new york": "America/New_York",
          nyc: "America/New_York",
          chicago: "America/Chicago",
          austin: "America/Chicago",
          "san francisco": "America/Los_Angeles",
          "los angeles": "America/Los_Angeles",
          seattle: "America/Los_Angeles",
          paris: "Europe/Paris",
          berlin: "Europe/Berlin",
          dubai: "Asia/Dubai",
          singapore: "Asia/Singapore",
          sydney: "Australia/Sydney",
          toronto: "America/Toronto"
        };
        const tz = zones[city.toLowerCase()];
        if (tz) {
          const t = new Date().toLocaleTimeString([], { timeZone: tz, hour: "numeric", minute: "2-digit" });
          return `It is ${t} in ${city} (${tz}). Resolved locally with 0 LLM tokens.`;
        }
        return `Try a major city like Tokyo, Hyderabad, London, New York, Austin, San Francisco, Paris, Dubai, Singapore, or Sydney.`;
      }
    },
    {
      match: /\bmoon\s+phase\b/i,
      route: "Local Skill · moon_phase · 0 tokens",
      kind: "safe",
      reply: () => {
        const moon = computeMoonPhase();
        return `Current lunar phase: ${moon.phase} — day ${moon.day} of the 29.53-day synodic cycle (calculated locally at 0 LLM tokens).`;
      }
    },
    {
      match: /\b(start|check|reset|stop)\s+stopwatch\b/i,
      route: "Local Skill · stopwatch · 0 tokens",
      kind: "safe",
      reply: (m) => {
        const action = m[1].toLowerCase();
        if (action === "start") {
          stopwatchStartMs = Date.now();
          return "Stopwatch started. Say \"check stopwatch\" anytime to see elapsed time.";
        }
        if (action === "reset") {
          stopwatchStartMs = null;
          return "Stopwatch reset to 00:00.";
        }
        if (stopwatchStartMs === null) {
          return "Stopwatch is not running yet. Try \"start stopwatch\" first.";
        }
        const elapsedSec = Math.floor((Date.now() - stopwatchStartMs) / 1000);
        if (action === "stop") {
          stopwatchStartMs = null;
          return `Stopwatch stopped at ${formatRemaining(elapsedSec)}.`;
        }
        return `Stopwatch elapsed time: ${formatRemaining(elapsedSec)}.`;
      }
    },
    // Math & Unit Conversions (real local computation)
    {
      match: /\b(?:calculate|what\s+is)?\s*(\d+(?:\.\d+)?)\s*(?:percent|%)\s+of\s+(\d+(?:\.\d+)?)\b/i,
      route: "Local Skill · calculator · 0 tokens",
      kind: "safe",
      reply: (m) => {
        const pct = parseFloat(m[1]);
        const base = parseFloat(m[2]);
        const res = Number(((pct / 100) * base).toFixed(4));
        return `${pct}% of ${base} is ${res}. Computed locally at 0 LLM tokens.`;
      }
    },
    {
      match: /\b(?:convert\s+)?(-?\d+(?:\.\d+)?)\s*(°?\s*c|celsius|°?\s*f|fahrenheit|km|kilometers?|mi|miles?|m|meters?|ft|feet|foot|cm|centimeters?|in|inch|inches|kg|kilograms?|lb|lbs|pounds?)\s+(?:to|in)\s+(°?\s*c|celsius|°?\s*f|fahrenheit|km|kilometers?|mi|miles?|m|meters?|ft|feet|foot|cm|centimeters?|in|inch|inches|kg|kilograms?|lb|lbs|pounds?)\b/i,
      route: "Local Skill · unit_convert · 0 tokens",
      kind: "safe",
      reply: (m) => {
        const val = parseFloat(m[1]);
        const norm = (u) => {
          const s = u.toLowerCase().replace(/[°\s]/g, "");
          if (s === "c" || s === "celsius") return "C";
          if (s === "f" || s === "fahrenheit") return "F";
          if (s === "km" || s.startsWith("kilometer")) return "km";
          if (s === "mi" || s.startsWith("mile")) return "mi";
          if (s === "m" || s.startsWith("meter")) return "m";
          if (s === "ft" || s === "feet" || s === "foot") return "ft";
          if (s === "cm" || s.startsWith("centimeter")) return "cm";
          if (s === "in" || s.startsWith("inch")) return "in";
          if (s === "kg" || s.startsWith("kilogram")) return "kg";
          if (s === "lb" || s === "lbs" || s.startsWith("pound")) return "lb";
          return s;
        };
        const from = norm(m[2]);
        const to = norm(m[3]);
        if (from === "C" && to === "F") return `${val}°C is ${((val * 9) / 5 + 32).toFixed(1)}°F (0 LLM tokens).`;
        if (from === "F" && to === "C") return `${val}°F is ${(((val - 32) * 5) / 9).toFixed(1)}°C (0 LLM tokens).`;
        const lengthMeters = { km: 1000, mi: 1609.344, m: 1, ft: 0.3048, cm: 0.01, in: 0.0254 };
        if (lengthMeters[from] && lengthMeters[to]) {
          const out = (val * lengthMeters[from]) / lengthMeters[to];
          return `${val} ${from} is ${out.toFixed(2)} ${to} (0 LLM tokens).`;
        }
        if (from === "kg" && to === "lb") return `${val} kg is ${(val * 2.20462).toFixed(2)} lb (0 LLM tokens).`;
        if (from === "lb" && to === "kg") return `${val} lb is ${(val * 0.453592).toFixed(2)} kg (0 LLM tokens).`;
        return `Unsupported unit pair (${from} → ${to}). Try km/mi, m/ft, cm/in, kg/lb, or C/F.`;
      }
    },
    {
      match: /^(?:calculate|calc|compute|what\s+is)\s+([0-9.+\-*/()^\s×÷]+)\??$/i,
      route: "Local Skill · calculator · 0 tokens",
      kind: "safe",
      reply: (m) => {
        const res = evalArithmetic(m[1]);
        if (res === null) {
          return `Could not evaluate "${m[1].trim()}". Try an expression like "calculate (120 + 30) / 5" or "calculate 25 percent of 80".`;
        }
        return `${m[1].trim()} = ${res} (computed locally at 0 LLM tokens).`;
      }
    },
    // Developer & Text Utilities (real local execution)
    {
      match: /\b(?:generate\s+)?password(?:\s+(\d+))?\b/i,
      route: "Local Skill · password · 0 tokens",
      kind: "safe",
      reply: (m) => {
        const len = m[1] ? parseInt(m[1], 10) : 16;
        const clamped = Math.max(8, Math.min(64, len));
        return `Generated secure password (${clamped} chars): ${generateSecurePassword(clamped)}`;
      }
    },
    {
      match: /\b(generate\s+uuid|uuid)\b/i,
      route: "Local Skill · uuid · 0 tokens",
      kind: "safe",
      reply: () => `Generated UUID v4: ${generateUuidV4()} (0 LLM tokens).`
    },
    {
      match: /\bbase64\s+encode\s+(.+)$/i,
      route: "Local Skill · base64 · 0 tokens",
      kind: "safe",
      reply: (m) => {
        const text = m[1].trim();
        try {
          const bytes = new TextEncoder().encode(text);
          let binary = "";
          bytes.forEach((b) => {
            binary += String.fromCharCode(b);
          });
          return `Base64 encoded: ${btoa(binary)}`;
        } catch (_err) {
          return "Unable to Base64-encode that input.";
        }
      }
    },
    {
      match: /\bbase64\s+decode\s+(.+)$/i,
      route: "Local Skill · base64 · 0 tokens",
      kind: "safe",
      reply: (m) => {
        const encoded = m[1].trim();
        try {
          const binary = atob(encoded);
          const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
          return `Base64 decoded: ${new TextDecoder().decode(bytes)}`;
        } catch (_err) {
          return "That doesn't look like valid Base64 input.";
        }
      }
    },
    {
      match: /\bword\s+count\s+(.+)$/i,
      route: "Local Skill · word_count · 0 tokens",
      kind: "safe",
      reply: (m) => {
        const text = m[1].trim();
        const words = text ? text.split(/\s+/).length : 0;
        return `That text has ${words} words and ${text.length} characters (0 LLM tokens).`;
      }
    },
    {
      match: /\brepeat\s+after\s+me\s+(.+)$/i,
      route: "Local Skill · echo · 0 tokens",
      kind: "safe",
      reply: (m) => m[1].trim()
    },
    // Meta & Attention
    {
      match: /\b(list\s+skills|what\s+can\s+you\s+do)\b/i,
      route: "Local Skill · list_skills · 0 tokens",
      kind: "safe",
      reply: () =>
        "Desktop Saanvi has 71 active local skill handlers across 13 categories, spoken timers, and 12 voice shortcuts. Right here in the browser demo you can run live NYT news, Hacker News, Open-Meteo weather, Wikipedia lookups, Frankfurter currency rates, timers, math, converters, passwords, UUIDs, notes, and reminders — all at 0 LLM tokens."
    },
    {
      match: /\b(hello\s+saanvi|hey\s+saanvi|hi\s+saanvi|^hello$|^hi$)\b/i,
      route: "Local Skill · greeting · 0 tokens",
      kind: "safe",
      reply: () =>
        "Hello! Saanvi here (live zero-token browser demo). Try \"today news\", \"weather in Austin\", \"wikipedia Alan Turing\", \"100 usd to inr\", a spoken timer, or test a Desktop only safety check."
    },
    {
      match: /\b(quick\s+briefing|local\s+briefing)\b/i,
      route: "Local Skill · morning_brief_local · 0 tokens",
      kind: "safe",
      reply: () => {
        const now = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
        return `Local briefing (${now}): ${sessionReminders.length} session reminder(s), ${sessionNotes.length} note(s), ${sessionEvents.length} agenda item(s), ${activeTimers.length} active timer(s) — 0 LLM tokens spent.`;
      }
    },
    {
      match: /\b(never\s+mind|cancel\s+that)\b/i,
      route: "Local Skill · never_mind · 0 tokens",
      kind: "safe",
      reply: () => "No problem — standing down."
    },
    {
      match: /\b(new\s+topic|clean\s+slate)\b/i,
      route: "Local Skill · new_topic · 0 tokens",
      kind: "safe",
      reply: () => "Conversation topic context cleared. Ready for a fresh topic."
    },
    {
      match: /\b(mute\s+yourself|go\s+to\s+sleep)\b/i,
      route: "Local Skill · mute_hint · 0 tokens",
      kind: "safe",
      reply: () => "Closing the attention window and going quiet until you say \"Hey Saanvi\" again."
    },
    // Translation (offline sample + desktop note)
    {
      match: /\btranslate\b/i,
      route: "Local Skill · translate · 0 tokens (Demo)",
      kind: "safe",
      reply: () =>
        "Sample translation — \"hello\" in Spanish is \"hola\". Full 16-language translation runs on the desktop build (no paid LLM tokens needed here)."
    },
    // Fun & Games (real randomness)
    {
      match: /\b(tell\s+me\s+a\s+joke|joke)\b/i,
      route: "Local Skill · fun · 0 tokens",
      kind: "safe",
      reply: () => JOKES[Math.floor(Math.random() * JOKES.length)]
    },
    {
      match: /\bflip\s+a\s+coin\b/i,
      route: "Local Skill · fun · 0 tokens",
      kind: "safe",
      reply: () => `Coin flip result: ${Math.random() < 0.5 ? "Heads" : "Tails"}.`
    },
    {
      match: /\b(roll\s+a\s+dice|roll\s+dice|roll\s+a\s+die)\b/i,
      route: "Local Skill · fun · 0 tokens",
      kind: "safe",
      reply: () => `Dice roll result: ${Math.floor(Math.random() * 6) + 1}.`
    },
    {
      match: /\brandom\s+number(?:\s+(?:between\s+)?(\d+)\s+(?:and|to)\s+(\d+))?\b/i,
      route: "Local Skill · fun · 0 tokens",
      kind: "safe",
      reply: (m) => {
        const a = m[1] ? parseInt(m[1], 10) : 1;
        const b = m[2] ? parseInt(m[2], 10) : 100;
        const min = Math.min(a, b);
        const max = Math.max(a, b);
        const val = Math.floor(Math.random() * (max - min + 1)) + min;
        return `Random number (${min}–${max}): ${val}.`;
      }
    },
    // Session Productivity (real in-memory state during browser session)
    {
      match: /\bclear\s+(notes|calendar)\b/i,
      route: "Local Skill · Confirm-gated · 0 tokens",
      kind: "safe",
      reply: (m) =>
        `Confirm-gated action (simulated): "Clear all ${m[1].toLowerCase()}. Should I go ahead?" Fail-closed confirmation defaults to NO.`
    },
    {
      match: /\b(?:list|show)\s+notes\b/i,
      route: "Local Skill · notes · 0 tokens",
      kind: "safe",
      reply: () =>
        sessionNotes.length === 0
          ? "No notes saved in this session yet. Try \"note buy milk\"."
          : `Session notes (${sessionNotes.length}): ${sessionNotes.join(" · ")}`
    },
    {
      match: /\bnote\s+(.+)$/i,
      route: "Local Skill · notes · 0 tokens",
      kind: "safe",
      reply: (m) => {
        const item = m[1].trim();
        sessionNotes.push(item);
        return `Saved note in this browser session: "${item}". Say "list notes" to review.`;
      }
    },
    {
      match: /\bshow\s+reminders\b/i,
      route: "Local Skill · show_reminders · 0 tokens",
      kind: "safe",
      reply: () =>
        sessionReminders.length === 0
          ? "No reminders in this session yet. Try \"remind me to drink water\"."
          : `Session reminders (${sessionReminders.length}): ${sessionReminders.join(" · ")}`
    },
    {
      match: /\bremind\s+me\s+(?:to\s+)?(.+)$/i,
      route: "Local Skill · reminder_note · 0 tokens",
      kind: "safe",
      reply: (m) => {
        const item = m[1].trim();
        sessionReminders.push(item);
        return `Reminder noted for this session: "${item}". Say "show reminders" to list them.`;
      }
    },
    {
      match: /\badd\s+event\s+(.+)$/i,
      route: "Local Skill · calendar · 0 tokens",
      kind: "safe",
      reply: (m) => {
        const item = m[1].trim();
        sessionEvents.push(item);
        return `Added event to this session's agenda: "${item}". Say "calendar" to view.`;
      }
    },
    {
      match: /\bcalendar\b/i,
      route: "Local Skill · calendar · 0 tokens",
      kind: "safe",
      reply: () =>
        sessionEvents.length === 0
          ? "No events in this session's agenda yet. Try \"add event standup at 3pm\"."
          : `Session agenda (${sessionEvents.length}): ${sessionEvents.join(" · ")}`
    }
  ];

  function formatRemaining(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  function addSimulatedTimer(label, seconds) {
    activeTimers.push({ label, remaining: seconds });
    renderTimers();
    if (!timerIntervalId) {
      timerIntervalId = window.setInterval(() => {
        for (let i = activeTimers.length - 1; i >= 0; i -= 1) {
          activeTimers[i].remaining -= 1;
          if (activeTimers[i].remaining <= 0) {
            const done = activeTimers.splice(i, 1)[0];
            appendDemoEntry(`[Timer Complete] ${done.label}`, {
              route: "Spoken Timer · Completed",
              kind: "safe",
              reply: `${done.label} timer is up!`
            });
          }
        }
        renderTimers();
        if (activeTimers.length === 0) {
          window.clearInterval(timerIntervalId);
          timerIntervalId = null;
        }
      }, 1000);
    }
  }

  function renderTimers() {
    const container = document.getElementById("demo-timers");
    if (!container) return;
    container.textContent = "";
    if (activeTimers.length === 0) {
      container.hidden = true;
      return;
    }
    container.hidden = false;
    activeTimers.forEach((timer) => {
      const pill = document.createElement("span");
      pill.className = "timer-pill";
      pill.textContent = `Timer · ${timer.label}: ${formatRemaining(timer.remaining)}`;
      container.appendChild(pill);
    });
  }

  function matchLiveFreeApi(cleaned) {
    // 1. Hacker News (check before generic news)
    if (/\b(tech\s+news|hacker\s+news|hn\s+news|top\s+stories|developer\s+news|dev\s+news)\b/i.test(cleaned)) {
      return {
        loadingLabel: "Fetching top 5 live tech stories from Hacker News (0 tokens)...",
        run: async () => {
          try {
            return await fetchHackerNewsLive();
          } catch (_err) {
            return {
              route: "Local Skill · news · Offline Fallback",
              kind: "safe",
              reply: "Could not reach Hacker News right now from this browser. Try again in a moment.",
              meta: "Fallback reply · 0 API keys · 0 LLM tokens"
            };
          }
        }
      };
    }

    // 2. NYT RSS Headlines
    if (/\b(news|headlines|today'?s?\s+news|latest\s+news|world\s+news|breaking\s+news)\b/i.test(cleaned)) {
      return {
        loadingLabel: "Fetching live top headlines from NYT RSS (0 tokens)...",
        run: () => fetchNytNewsLive()
      };
    }

    // 3. Open-Meteo Weather
    const weatherMatch = cleaned.match(/\b(?:weather|forecast|temperature)\s+(?:in|for|at)?\s*([a-z][a-z\s,.-]{1,50})\b/i);
    if (weatherMatch) {
      const city = weatherMatch[1].trim();
      return {
        loadingLabel: `Fetching live weather for ${city} via Open-Meteo (0 tokens)...`,
        run: () => fetchWeatherLive(city)
      };
    }
    if (/\bweather\b/i.test(cleaned)) {
      return {
        loadingLabel: "Fetching live weather for Austin via Open-Meteo (0 tokens)...",
        run: () => fetchWeatherLive("Austin")
      };
    }

    // 4. Frankfurter Currency Exchange
    const fxAmtMatch = cleaned.match(/\b(?:exchange\s+rate|convert|fx|how\s+much\s+is)?\s*(\d+(?:\.\d+)?)\s+([a-z]{3})\s+(?:to|in)\s+([a-z]{3})\b/i);
    if (fxAmtMatch && CURRENCIES.has(fxAmtMatch[2].toUpperCase()) && CURRENCIES.has(fxAmtMatch[3].toUpperCase())) {
      const amount = parseFloat(fxAmtMatch[1]);
      const from = fxAmtMatch[2].toUpperCase();
      const to = fxAmtMatch[3].toUpperCase();
      return {
        loadingLabel: `Fetching live ${from} → ${to} rate from Frankfurter (0 tokens)...`,
        run: () => fetchExchangeRateLive(amount, from, to)
      };
    }
    const fxPairMatch = cleaned.match(/\b(?:exchange\s+rate|fx|rate)?\s*([a-z]{3})\s+(?:to|in)\s+([a-z]{3})\b/i);
    if (fxPairMatch && CURRENCIES.has(fxPairMatch[1].toUpperCase()) && CURRENCIES.has(fxPairMatch[2].toUpperCase())) {
      const from = fxPairMatch[1].toUpperCase();
      const to = fxPairMatch[2].toUpperCase();
      return {
        loadingLabel: `Fetching live ${from} → ${to} rate from Frankfurter (0 tokens)...`,
        run: () => fetchExchangeRateLive(1, from, to)
      };
    }
    if (/\bexchange\s+rate\b/i.test(cleaned)) {
      return {
        loadingLabel: "Fetching live USD → EUR rate from Frankfurter (0 tokens)...",
        run: () => fetchExchangeRateLive(100, "USD", "EUR")
      };
    }

    // 5. Wikipedia Live Summary
    const wikiMatch = cleaned.match(/\b(?:wikipedia|wiki|who\s+is|who\s+was|what\s+is|what\s+are|tell\s+me\s+about|search\s+for|look\s+up|define)\s+(.+)$/i);
    if (wikiMatch) {
      const topic = wikiMatch[1].trim();
      return {
        loadingLabel: `Looking up "${topic}" on Wikipedia (0 tokens)...`,
        run: () => fetchWikipediaLive(topic)
      };
    }

    return null;
  }

  function evaluateLocalCommand(cleaned) {
    const normalized = cleaned.toLowerCase();

    // 1. Check voice shortcuts
    for (const sc of DATA.shortcuts) {
      for (const trigger of sc.triggers) {
        if (normalized === trigger || normalized.includes(trigger)) {
          return {
            route: `Voice Shortcut · ${sc.name} (Demo)`,
            kind: "shortcut",
            reply: sc.scriptedReply,
            meta: `Expands to: ${sc.expansion}`
          };
        }
      }
    }

    // 2. Check local rules (including Desktop-only guards, timers, math, utils)
    for (const rule of LOCAL_RULES) {
      const m = cleaned.match(rule.match);
      if (m) {
        return {
          route: rule.route,
          kind: rule.kind,
          reply: rule.reply(m),
          meta:
            rule.kind === "desktop-only"
              ? "Desktop only · Never executed in browser sandbox"
              : "Local browser skill · 0 API keys · 0 LLM tokens"
        };
      }
    }

    return null;
  }

  function buildDemoEntry(queryText, result) {
    const entry = document.createElement("article");
    entry.className = "demo-entry" + (result.kind === "desktop-only" ? " is-desktop-only" : "");

    const top = document.createElement("div");
    top.className = "demo-entry-top";

    const query = document.createElement("span");
    query.className = "demo-query";
    query.textContent = `You: "${queryText}"`;

    const badges = document.createElement("div");
    badges.className = "demo-badges";

    const routeBadge = document.createElement("span");
    routeBadge.className =
      "pill " +
      (result.kind === "desktop-only"
        ? "pill-desktop"
        : result.kind === "shortcut"
        ? "pill-sky"
        : "pill-safe");
    routeBadge.textContent = result.route;
    badges.appendChild(routeBadge);

    if (result.kind === "desktop-only") {
      const desktopBadge = document.createElement("span");
      desktopBadge.className = "pill pill-confirm";
      desktopBadge.textContent = "Desktop only";
      badges.appendChild(desktopBadge);
    }

    top.appendChild(query);
    top.appendChild(badges);

    const reply = document.createElement("p");
    reply.className = "demo-reply";
    reply.textContent = result.reply;

    entry.appendChild(top);
    entry.appendChild(reply);

    if (Array.isArray(result.items) && result.items.length > 0) {
      const list = document.createElement("ol");
      list.className = "demo-reply-list";
      result.items.forEach((itemText) => {
        const li = document.createElement("li");
        li.textContent = itemText;
        list.appendChild(li);
      });
      entry.appendChild(list);
    }

    if (result.meta) {
      const meta = document.createElement("div");
      meta.className = "demo-meta";
      meta.textContent = result.meta;
      entry.appendChild(meta);
    }

    return entry;
  }

  function appendDemoEntry(queryText, result) {
    const log = document.getElementById("demo-log");
    const empty = document.getElementById("demo-empty");
    if (!log) return null;
    if (empty) empty.hidden = true;
    const entry = buildDemoEntry(queryText, result);
    log.prepend(entry);
    return entry;
  }

  async function runDemoPhrase(phrase, scrollToDemo) {
    const input = document.getElementById("demo-input");
    const trimmed = phrase.trim();
    if (!trimmed) return;
    if (input) input.value = trimmed;
    if (scrollToDemo) {
      const demoSection = document.getElementById("demo");
      if (demoSection) demoSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    const cleaned = trimmed.replace(/^["']|["']$/g, "");

    // Local rules & desktop guards run first so OS commands, timers, math, and shortcuts resolve instantaneously
    const localResult = evaluateLocalCommand(cleaned);
    if (localResult) {
      appendDemoEntry(trimmed, localResult);
      return;
    }

    // Live zero-key public API handlers (zero LLM tokens, zero paid keys)
    const liveTask = matchLiveFreeApi(cleaned);
    if (liveTask) {
      const placeholder = appendDemoEntry(trimmed, {
        route: "Fetching · 0 tokens",
        kind: "shortcut",
        reply: liveTask.loadingLabel,
        meta: "Calling free no-key public API directly from your browser..."
      });
      const liveResult = await liveTask.run();
      if (placeholder && placeholder.parentNode) {
        placeholder.replaceWith(buildDemoEntry(trimmed, liveResult));
      } else {
        appendDemoEntry(trimmed, liveResult);
      }
      return;
    }

    // Fallback when no local rule or free public API matched
    appendDemoEntry(trimmed, {
      route: "Demo Router · No LLM Brain Attached",
      kind: "safe",
      reply:
        "This browser demo runs with 0 LLM tokens and no paid API key. Try live free queries like \"today news\", \"tech news\", \"weather in Austin\", \"wikipedia Alan Turing\", \"100 usd to inr\", local tools like \"calculate 15 * 24\", \"set a tea timer for 1 minute\", \"generate password 16\", or test a Desktop only guard like \"shutdown the computer\".",
      meta: "Demo note: on the full Windows desktop build, open-ended questions route to your configured LLM provider"
    });
  }

  function initDemo() {
    const form = document.getElementById("demo-form");
    const input = document.getElementById("demo-input");
    const clearBtn = document.getElementById("demo-clear");
    const presetsEl = document.getElementById("demo-presets");

    if (presetsEl) {
      DATA.demoPresets.forEach((preset) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "chip-btn";
        btn.dataset.kind = preset.kind;
        btn.textContent = preset.label;
        btn.addEventListener("click", () => runDemoPhrase(preset.label, false));
        presetsEl.appendChild(btn);
      });
    }

    document.querySelectorAll("[data-demo-phrase]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const phrase = btn.getAttribute("data-demo-phrase") || "";
        if (phrase) runDemoPhrase(phrase, true);
      });
    });

    if (form && input) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const value = input.value;
        input.value = "";
        runDemoPhrase(value, false);
        input.focus();
      });
    }

    if (clearBtn) {
      clearBtn.addEventListener("click", () => {
        const log = document.getElementById("demo-log");
        const empty = document.getElementById("demo-empty");
        if (!log) return;
        Array.from(log.querySelectorAll(".demo-entry")).forEach((node) => node.remove());
        if (empty) empty.hidden = false;
      });
    }
  }

  function initSkills() {
    const select = document.getElementById("skill-category-select");
    const search = document.getElementById("skill-search");
    const modeBtns = Array.from(document.querySelectorAll(".filter-btn[data-mode]"));
    let currentMode = "all";
    let currentCategory = "all";
    let currentQuery = "";

    if (select) {
      DATA.categories.forEach((cat) => {
        const opt = document.createElement("option");
        opt.value = cat.code;
        opt.textContent = `${cat.code}. ${cat.name} (${cat.skills.length})`;
        select.appendChild(opt);
      });
      select.addEventListener("change", () => {
        currentCategory = select.value;
        renderSkills();
      });
    }

    modeBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        modeBtns.forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
        currentMode = btn.dataset.mode || "all";
        renderSkills();
      });
    });

    if (search) {
      search.addEventListener("input", () => {
        currentQuery = search.value.trim().toLowerCase();
        renderSkills();
      });
    }

    function renderSkills() {
      const container = document.getElementById("skills-container");
      const countLabel = document.getElementById("skills-count-label");
      if (!container) return;
      container.textContent = "";

      let shownCount = 0;

      DATA.categories.forEach((cat) => {
        if (currentCategory !== "all" && cat.code !== currentCategory) return;

        const filtered = cat.skills.filter((sk) => {
          if (currentMode !== "all" && sk.mode !== currentMode) return false;
          if (!currentQuery) return true;
          const haystack = `${sk.id} ${sk.desc} ${sk.example} ${sk.altExample || ""} ${cat.name}`.toLowerCase();
          return haystack.includes(currentQuery);
        });

        if (filtered.length === 0) return;
        shownCount += filtered.length;

        const block = document.createElement("section");
        block.className = "skill-cat-block";
        block.setAttribute("aria-label", `${cat.code}. ${cat.name}`);

        const head = document.createElement("div");
        head.className = "skill-cat-head";

        const title = document.createElement("h3");
        const badge = document.createElement("span");
        badge.className = "cat-letter";
        badge.textContent = cat.code;
        title.appendChild(badge);
        title.appendChild(document.createTextNode(cat.name));

        const countPill = document.createElement("span");
        countPill.className = "pill pill-sky";
        countPill.textContent = `${filtered.length} ${filtered.length === 1 ? "handler" : "handlers"}`;

        head.appendChild(title);
        head.appendChild(countPill);
        block.appendChild(head);

        if (cat.note) {
          const note = document.createElement("p");
          note.className = "skill-cat-note";
          note.textContent = cat.note;
          block.appendChild(note);
        }

        const grid = document.createElement("div");
        grid.className = "skill-grid";

        filtered.forEach((sk) => {
          const card = document.createElement("article");
          card.className = "skill-item";

          const top = document.createElement("div");
          top.className = "skill-item-top";

          const idWrap = document.createElement("div");
          idWrap.className = "skill-id";
          const numSpan = document.createElement("span");
          numSpan.className = "skill-num";
          numSpan.textContent = `#${sk.num}`;
          idWrap.appendChild(numSpan);
          idWrap.appendChild(document.createTextNode(sk.id));

          const badgesWrap = document.createElement("div");
          badgesWrap.className = "skill-badges";

          const modePill = document.createElement("span");
          modePill.className = sk.mode === "browser-safe" ? "pill pill-safe" : "pill pill-desktop";
          modePill.textContent = sk.mode === "browser-safe" ? "Browser-Safe" : "Desktop only";
          badgesWrap.appendChild(modePill);

          if (sk.confirm) {
            const cPill = document.createElement("span");
            cPill.className = "pill pill-confirm";
            cPill.textContent = "Confirm-gated";
            badgesWrap.appendChild(cPill);
          }

          top.appendChild(idWrap);
          top.appendChild(badgesWrap);

          const desc = document.createElement("p");
          desc.className = "skill-desc";
          desc.textContent = sk.desc;

          const tryRow = document.createElement("div");
          tryRow.className = "skill-try-row";

          const exBtn = document.createElement("button");
          exBtn.type = "button";
          exBtn.className = "phrase-trigger";
          exBtn.textContent = `Try: "${sk.example}"`;
          exBtn.addEventListener("click", () => runDemoPhrase(sk.example, true));
          tryRow.appendChild(exBtn);

          card.appendChild(top);
          card.appendChild(desc);
          card.appendChild(tryRow);
          grid.appendChild(card);
        });

        block.appendChild(grid);
        container.appendChild(block);
      });

      if (shownCount === 0) {
        const empty = document.createElement("div");
        empty.className = "demo-empty";
        empty.textContent = "No matching local skill handlers found. Note that stock and crypto handlers were intentionally removed.";
        container.appendChild(empty);
      }

      if (countLabel) {
        countLabel.textContent = `Showing ${shownCount} of 71 local handlers`;
      }
    }

    renderSkills();
  }

  function initShortcuts() {
    const grid = document.getElementById("shortcuts-grid");
    if (!grid) return;

    DATA.shortcuts.forEach((sc) => {
      const card = document.createElement("article");
      card.className = "shortcut-card";

      const head = document.createElement("div");
      head.className = "shortcut-head";

      const title = document.createElement("h3");
      title.textContent = `${sc.num}. ${sc.name}`;

      const badge = document.createElement("span");
      badge.className = "pill pill-sky";
      badge.textContent = "Shortcut";

      head.appendChild(title);
      head.appendChild(badge);

      const triggers = document.createElement("div");
      triggers.className = "trigger-list";
      sc.triggers.forEach((tr) => {
        const tag = document.createElement("span");
        tag.className = "trigger-tag";
        tag.textContent = `"${tr}"`;
        triggers.appendChild(tag);
      });

      const exp = document.createElement("p");
      exp.className = "shortcut-expansion";
      exp.textContent = sc.expansion;

      const tryBtn = document.createElement("button");
      tryBtn.type = "button";
      tryBtn.className = "phrase-trigger";
      tryBtn.textContent = `Preview "${sc.triggers[0]}" in Demo`;
      tryBtn.addEventListener("click", () => runDemoPhrase(sc.triggers[0], true));

      card.appendChild(head);
      card.appendChild(triggers);
      card.appendChild(exp);
      card.appendChild(tryBtn);
      grid.appendChild(card);
    });
  }

  function initTestingAndCredits() {
    const testList = document.getElementById("unit-tests-list");
    if (testList) {
      DATA.unitTests.forEach((item) => {
        const li = document.createElement("li");
        li.textContent = item;
        testList.appendChild(li);
      });
    }

    const creditsGrid = document.getElementById("credits-grid");
    if (creditsGrid) {
      DATA.credits.forEach((credit) => {
        const card = document.createElement("article");
        card.className = "credit-card";

        const top = document.createElement("div");
        top.className = "credit-top";

        const name = document.createElement("h3");
        name.textContent = credit.name;

        const lic = document.createElement("span");
        lic.className = "pill pill-safe";
        lic.textContent = `${credit.license} License`;

        top.appendChild(name);
        top.appendChild(lic);

        const repo = document.createElement("a");
        repo.className = "credit-repo";
        repo.href = `https://github.com/${credit.repo}`;
        repo.target = "_blank";
        repo.rel = "noopener noreferrer";
        repo.textContent = credit.repo;

        const adopted = document.createElement("p");
        adopted.textContent = credit.adopted;

        card.appendChild(top);
        card.appendChild(repo);
        card.appendChild(adopted);
        creditsGrid.appendChild(card);
      });
    }
  }

  function initCopyButtons() {
    document.querySelectorAll(".copy-btn[data-copy-target]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const targetId = btn.getAttribute("data-copy-target");
        const codeEl = targetId ? document.getElementById(targetId) : null;
        if (!codeEl) return;
        const text = codeEl.textContent || "";
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(text);
          } else {
            const ta = document.createElement("textarea");
            ta.value = text;
            ta.setAttribute("readonly", "");
            ta.style.position = "absolute";
            ta.style.left = "-9999px";
            document.body.appendChild(ta);
            ta.select();
            document.execCommand("copy");
            ta.remove();
          }
          const orig = btn.textContent;
          btn.textContent = "Copied!";
          window.setTimeout(() => {
            btn.textContent = orig;
          }, 1500);
        } catch (_err) {
          btn.textContent = "Select & Copy";
        }
      });
    });
  }

  function initMobileNav() {
    const toggle = document.getElementById("nav-toggle");
    const nav = document.getElementById("site-nav");
    if (!toggle || !nav) return;

    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
    });

    nav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  initMobileNav();
  initDemo();
  initSkills();
  initShortcuts();
  initTestingAndCredits();
  initCopyButtons();
})();
