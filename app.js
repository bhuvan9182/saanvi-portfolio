"use strict";

(function () {
  const DATA = window.SAANVI_DATA;
  if (!DATA) return;

  const activeTimers = [];
  let timerIntervalId = null;

  // Scripted local table for deterministic simulated replies (0 network requests, 0 API keys)
  const SCRIPTED_TABLE = [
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
      handler: "shutdown_restart",
      reply: () =>
        "Desktop only — power controls (shutdown, restart, sleep, hibernate) never run in the browser. On the Windows desktop build, Saanvi pauses with fail-closed spoken confirmation (\"Should I go ahead?\") and defaults to NO on unclear replies."
    },
    {
      match: /\b(delete\b|remove\s+file|rm\s+|empty\s+recycle|empty\s+temp|kill\s+process|taskkill|close\s+(notepad|chrome|edge|app|calculator))\b/i,
      route: "Desktop only · Confirm-gated",
      kind: "desktop-only",
      handler: "destructive_guard",
      reply: () =>
        "Desktop only — destructive file, temp, recycle bin, and process termination actions never run in this web sandbox. On Windows desktop, they require fail-closed spoken yes/no confirmation with ALLOW_DESTRUCTIVE=false by default."
    },
    {
      match: /\b(screenshot|screen\s*shot|record\s+screen|screen\s+record|capture\s+screen)\b/i,
      route: "Desktop only · Hardware/OS",
      kind: "desktop-only",
      handler: "screenshot",
      reply: () =>
        "Desktop only — screen capture and ffmpeg screen recording only run locally on the Windows desktop build and never execute in the browser."
    },
    {
      match: /\b(type\s+['"]?|typing\b|press\s+ctrl|press\s+alt|hotkey|copy|paste|undo|redo|new\s+tab|close\s+tab|click|right\s+click|double\s+click|scroll\s+(up|down)|clipboard)\b/i,
      route: "Desktop only · Input Automation",
      kind: "desktop-only",
      handler: "type_text",
      reply: () =>
        "Desktop only — keyboard typing, hotkeys, mouse clicks, scrolling, and OS clipboard controls never run in the browser sandbox."
    },
    {
      match: /\b(lock\s+screen|system\s+info|system\s+health|uptime|disk\s+space|battery|whoami|brightness|open\s+(notepad|calculator|explorer|terminal|vs\s?code|chrome|edge|settings|my\s+downloads|downloads|documents|desktop|workspace|file|github|youtube|https?:\/\/)|find\s+file|create\s+folder|rename\s+file|hash\s+|list\s+processes|volume\s+|mute\s+volume|next\s+track|play\s+(music|song)|what'?s\s+my\s+ip|public\s+ip|ping\s+|dns\s+|check\s+port|port\s+check|wifi\s+status|whois\s+|compose\s+email|email\s+|youtube\s+|directions\s+to)\b/i,
      route: "Desktop only · Windows Local",
      kind: "desktop-only",
      handler: "desktop_local",
      reply: () =>
        "Desktop only — OS hardware telemetry, app/file launchers, media keys, and network diagnostics run strictly on the local Windows desktop build and never execute from a web page."
    },
    // Spoken Timers (simulated in-browser)
    {
      match: /\b(?:set|start)\s+(?:a\s+)?(.+?)\s+timer\s+for\s+(\d+)\s*(second|seconds|sec|minute|minutes|min|hour|hours|hr)\b/i,
      route: "Spoken Timer · 0 tokens (Simulated)",
      kind: "safe",
      handler: "voice_timers",
      reply: (m) => {
        const label = m[1].trim() || "unnamed";
        const amount = Math.max(1, Math.min(240, parseInt(m[2], 10)));
        const unitRaw = m[3].toLowerCase();
        const mult = unitRaw.startsWith("h") ? 3600 : unitRaw.startsWith("m") ? 60 : 1;
        const totalSeconds = amount * mult;
        const unitLabel = amount === 1 ? unitRaw.replace(/s$/, "") : unitRaw.endsWith("s") ? unitRaw : unitRaw + "s";
        addSimulatedTimer(label, totalSeconds);
        return `Simulated ${label} timer set for ${amount} ${unitLabel}. Active timers are tracked locally in this browser tab (0 LLM tokens).`;
      }
    },
    {
      match: /\b(?:set|start)\s+(?:a\s+)?timer\s+for\s+(\d+)\s*(second|seconds|sec|minute|minutes|min|hour|hours|hr)\b/i,
      route: "Spoken Timer · 0 tokens (Simulated)",
      kind: "safe",
      handler: "voice_timers",
      reply: (m) => {
        const amount = Math.max(1, Math.min(240, parseInt(m[1], 10)));
        const unitRaw = m[2].toLowerCase();
        const mult = unitRaw.startsWith("h") ? 3600 : unitRaw.startsWith("m") ? 60 : 1;
        addSimulatedTimer("focus", amount * mult);
        return `Simulated timer set for ${amount} ${unitRaw}. Running locally in this browser tab (0 LLM tokens).`;
      }
    },
    {
      match: /\blist\s+timers?\b/i,
      route: "Spoken Timer · 0 tokens (Simulated)",
      kind: "safe",
      handler: "voice_timers",
      reply: () => {
        if (activeTimers.length === 0) {
          return "No active simulated timers right now. Try \"set a tea timer for 1 minute\".";
        }
        const summary = activeTimers.map((t) => `${t.label} (${formatRemaining(t.remaining)} left)`).join(", ");
        return `Active simulated timers: ${summary}.`;
      }
    },
    {
      match: /\bcancel\s+(.+?)\s*timer\b/i,
      route: "Spoken Timer · 0 tokens (Simulated)",
      kind: "safe",
      handler: "voice_timers",
      reply: (m) => {
        const target = m[1].trim().toLowerCase();
        const idx = activeTimers.findIndex((t) => t.label.toLowerCase().includes(target));
        if (idx === -1) {
          return `No active simulated timer matched "${m[1].trim()}".`;
        }
        const removed = activeTimers.splice(idx, 1)[0];
        renderTimers();
        return `Cancelled the simulated ${removed.label} timer.`;
      }
    },
    // Core Browser-Safe Local Skills (scripted local table)
    {
      match: /\b(what\s+time\s+is\s+it|current\s+time|time\s+now)\b/i,
      route: "Local Skill · time_date · 0 tokens",
      kind: "safe",
      handler: "time_date",
      reply: () => {
        const now = new Date();
        const formatted = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit" });
        return `It is ${formatted} (your browser's local clock). Resolved locally with 0 LLM tokens.`;
      }
    },
    {
      match: /\b(what'?s\s+the\s+date|today'?s\s+date|what\s+day\s+is\s+it)\b/i,
      route: "Local Skill · time_date · 0 tokens",
      kind: "safe",
      handler: "time_date",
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
      handler: "timezone",
      reply: (m) => {
        const city = m[1].trim();
        const zones = {
          tokyo: "Asia/Tokyo",
          hyderabad: "Asia/Kolkata",
          london: "Europe/London",
          "new york": "America/New_York",
          austin: "America/Chicago",
          "san francisco": "America/Los_Angeles",
          paris: "Europe/Paris",
          sydney: "Australia/Sydney"
        };
        const tz = zones[city.toLowerCase()];
        if (tz) {
          const t = new Date().toLocaleTimeString([], { timeZone: tz, hour: "numeric", minute: "2-digit" });
          return `Local scripted timezone lookup: it is ${t} in ${city} (${tz}).`;
        }
        return `Scripted demo supports sample cities like Tokyo, Hyderabad, London, New York, Austin, Paris, and Sydney (desktop supports 30+ ZoneInfo cities).`;
      }
    },
    {
      match: /\bmoon\s+phase\b/i,
      route: "Local Skill · moon_phase · 0 tokens",
      kind: "safe",
      handler: "moon_phase",
      reply: () =>
        "Scripted lunar readout: Waxing Gibbous — approximately day 11.4 of the 29.53-day synodic cycle (0 LLM tokens)."
    },
    {
      match: /\b(start|check|reset)\s+stopwatch\b/i,
      route: "Local Skill · stopwatch · 0 tokens",
      kind: "safe",
      handler: "stopwatch",
      reply: (m) =>
        `Simulated stopwatch action "${m[1].toLowerCase()}" acknowledged. On desktop, Saanvi persists stopwatch state locally across turns.`
    },
    {
      match: /\bcalculate\s+(\d+(?:\.\d+)?)\s*(?:percent|%)\s+of\s+(\d+(?:\.\d+)?)\b/i,
      route: "Local Skill · calculator · 0 tokens",
      kind: "safe",
      handler: "calculator",
      reply: (m) => {
        const pct = parseFloat(m[1]);
        const base = parseFloat(m[2]);
        const res = Number(((pct / 100) * base).toFixed(4));
        return `${pct}% of ${base} is ${res}. Computed locally at 0 LLM tokens.`;
      }
    },
    {
      match: /\bconvert\s+(\d+(?:\.\d+)?)\s*(km|kilometers?|mi|miles?|kg|lb|lbs|pounds?)\s+to\s+(km|kilometers?|mi|miles?|kg|lb|lbs|pounds?)\b/i,
      route: "Local Skill · unit_convert · 0 tokens",
      kind: "safe",
      handler: "unit_convert",
      reply: (m) => {
        const val = parseFloat(m[1]);
        const from = m[2].toLowerCase();
        const to = m[3].toLowerCase();
        if (from.startsWith("km") && to.startsWith("mi")) {
          return `${val} km is ${(val * 0.621371).toFixed(2)} miles (0 LLM tokens).`;
        }
        if (from.startsWith("mi") && to.startsWith("km")) {
          return `${val} miles is ${(val * 1.60934).toFixed(2)} km (0 LLM tokens).`;
        }
        if (from.startsWith("kg") && (to.startsWith("lb") || to.startsWith("pound"))) {
          return `${val} kg is ${(val * 2.20462).toFixed(2)} lb (0 LLM tokens).`;
        }
        if ((from.startsWith("lb") || from.startsWith("pound")) && to.startsWith("kg")) {
          return `${val} lb is ${(val * 0.453592).toFixed(2)} kg (0 LLM tokens).`;
        }
        return `Scripted converter demo handles km/mi and kg/lb conversions locally (desktop also handles m, ft, cm, in, and °C/°F).`;
      }
    },
    {
      match: /\bexchange\s+rate\b/i,
      route: "Local Skill · exchange_rate · 0 tokens (Scripted)",
      kind: "safe",
      handler: "exchange_rate",
      reply: () =>
        "Scripted FX preview: 100 USD ≈ 92.40 EUR (sample offline rate; desktop build queries open.er-api.com with 0 LLM tokens)."
    },
    {
      match: /\b(generate\s+password|password)\b/i,
      route: "Local Skill · password · 0 tokens (Simulated)",
      kind: "safe",
      handler: "password",
      reply: () =>
        "Simulated sample password (16 chars): K9m#vP2!xQ7@rL4$ (desktop build uses Python's cryptographically secure secrets module)."
    },
    {
      match: /\b(generate\s+uuid|uuid)\b/i,
      route: "Local Skill · uuid · 0 tokens (Simulated)",
      kind: "safe",
      handler: "uuid",
      reply: () =>
        "Simulated UUID v4: 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d (resolved locally at 0 LLM tokens)."
    },
    {
      match: /\bbase64\s+encode\s+(.+)$/i,
      route: "Local Skill · base64 · 0 tokens",
      kind: "safe",
      handler: "base64",
      reply: (m) => {
        const text = m[1].trim();
        let encoded = "aGVsbG8=";
        try {
          const bytes = new TextEncoder().encode(text);
          let binary = "";
          bytes.forEach((b) => {
            binary += String.fromCharCode(b);
          });
          encoded = btoa(binary);
        } catch (_err) {
          encoded = "(unable to encode input)";
        }
        return `Base64 encoded: ${encoded}`;
      }
    },
    {
      match: /\bword\s+count\s+(.+)$/i,
      route: "Local Skill · word_count · 0 tokens",
      kind: "safe",
      handler: "word_count",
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
      handler: "echo",
      reply: (m) => m[1].trim()
    },
    {
      match: /\b(list\s+skills|what\s+can\s+you\s+do)\b/i,
      route: "Local Skill · list_skills · 0 tokens",
      kind: "safe",
      handler: "list_skills",
      reply: () =>
        "I have 71 active local skill handlers across 13 categories (time, math, converters, knowledge, notes, reminders, calendar, apps, files, and diagnostics), plus spoken timers and 12 voice shortcuts — stock and crypto handlers are removed."
    },
    {
      match: /\b(hello\s+saanvi|hey\s+saanvi|hi\s+saanvi|hello)\b/i,
      route: "Local Skill · greeting · 0 tokens",
      kind: "safe",
      handler: "greeting",
      reply: () =>
        "Hello! Saanvi here (simulated browser demo). Attention window open — try a timer, math conversion, voice shortcut, or test a Desktop only safety check."
    },
    {
      match: /\b(quick\s+briefing|local\s+briefing)\b/i,
      route: "Local Skill · morning_brief_local · 0 tokens",
      kind: "safe",
      handler: "morning_brief_local",
      reply: () =>
        "Local offline briefing (scripted): 2 sample reminders queued (drink water, review PR), 1 agenda item (standup at 3pm), and 0 LLM tokens spent."
    },
    {
      match: /\b(never\s+mind|cancel\s+that)\b/i,
      route: "Local Skill · never_mind · 0 tokens",
      kind: "safe",
      handler: "never_mind",
      reply: () => "No problem — standing down."
    },
    {
      match: /\b(new\s+topic|clean\s+slate)\b/i,
      route: "Local Skill · new_topic · 0 tokens",
      kind: "safe",
      handler: "new_topic",
      reply: () => "Conversation topic context cleared. Ready for a fresh topic."
    },
    {
      match: /\b(mute\s+yourself|go\s+to\s+sleep)\b/i,
      route: "Local Skill · mute_hint · 0 tokens",
      kind: "safe",
      handler: "mute_hint",
      reply: () => "Closing the attention window and going quiet until you say \"Hey Saanvi\" again."
    },
    {
      match: /\bwikipedia\b/i,
      route: "Local Skill · wikipedia · 0 tokens (Scripted)",
      kind: "safe",
      handler: "wikipedia",
      reply: () =>
        "Scripted Wikipedia summary — Alan Turing (1912–1954) was an English mathematician and computer scientist who formalized computation and algorithms with the Turing machine."
    },
    {
      match: /\bsearch\s+for\b/i,
      route: "Local Skill · web_search · 0 tokens (Scripted)",
      kind: "safe",
      handler: "web_search",
      reply: () =>
        "Scripted instant answer — Quantum computing harnesses superposition and entanglement in qubits to solve specific optimization and simulation problems faster than classical bits."
    },
    {
      match: /\bdefine\b/i,
      route: "Local Skill · define · 0 tokens (Scripted)",
      kind: "safe",
      handler: "define",
      reply: () =>
        "Scripted dictionary entry — algorithm (noun): a finite, step-by-step procedure for solving a problem or completing a computation."
    },
    {
      match: /\bweather\b/i,
      route: "Local Skill · weather_quick · 0 tokens (Scripted)",
      kind: "safe",
      handler: "weather_quick",
      reply: () =>
        "Scripted Open-Meteo preview — Austin: 74°F (23°C), partly cloudy, light breeze 7 mph. Zero external API calls are made from this portfolio demo."
    },
    {
      match: /\bnews\b/i,
      route: "Local Skill · news · 0 tokens (Scripted)",
      kind: "safe",
      handler: "news",
      reply: () =>
        "Scripted headlines preview: Desktop Saanvi pulls the top 5 NYT RSS headlines locally with 0 LLM tokens (no external feed fetched in this static demo)."
    },
    {
      match: /\btranslate\b/i,
      route: "Local Skill · translate · 0 tokens (Scripted)",
      kind: "safe",
      handler: "translate",
      reply: () =>
        "Scripted translation — \"hello\" in Spanish is \"hola\". Desktop Saanvi supports 16 languages."
    },
    {
      match: /\b(tell\s+me\s+a\s+joke|joke)\b/i,
      route: "Local Skill · fun · 0 tokens",
      kind: "safe",
      handler: "fun",
      reply: () =>
        "Why do local-first voice assistants sleep so well? Because they never wake up worried about runaway API token bills."
    },
    {
      match: /\bflip\s+a\s+coin\b/i,
      route: "Local Skill · fun · 0 tokens",
      kind: "safe",
      handler: "fun",
      reply: () => "Coin flip result: Heads."
    },
    {
      match: /\b(roll\s+a\s+dice|roll\s+dice|random\s+number)\b/i,
      route: "Local Skill · fun · 0 tokens",
      kind: "safe",
      handler: "fun",
      reply: () => "Scripted roll result: 4."
    },
    {
      match: /\b(note\s+|list\s+notes|clear\s+notes|remind\s+me|show\s+reminders|add\s+event|calendar)\b/i,
      route: "Local Skill · productivity · 0 tokens (Scripted)",
      kind: "safe",
      handler: "productivity",
      reply: (m) => {
        const lower = m[0].toLowerCase();
        if (lower.includes("clear")) {
          return "Confirm-gated local action (simulated): \"Clear all items. Should I go ahead?\" Fail-closed defaults to NO.";
        }
        return "Simulated productivity entry recorded locally in this demo session (desktop build stores JSON notes, reminders, and agenda locally with 0 LLM tokens).";
      }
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
            appendDemoEntry(
              `[Simulated Timer Complete] ${done.label}`,
              {
                route: "Spoken Timer · Completed",
                kind: "safe",
                reply: `Simulated ${done.label} timer is up!`
              }
            );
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

  function evaluateCommand(rawInput) {
    const cleaned = rawInput.trim().replace(/^["']|["']$/g, "");
    const normalized = cleaned.toLowerCase();

    // 1. Check voice shortcuts exact/substring match first if phrase matches trigger
    for (const sc of DATA.shortcuts) {
      for (const trigger of sc.triggers) {
        if (normalized === trigger || normalized.includes(trigger)) {
          return {
            route: `Voice Shortcut · ${sc.name} (Simulated)`,
            kind: "shortcut",
            reply: sc.scriptedReply,
            meta: `Expands to: ${sc.expansion}`
          };
        }
      }
    }

    // 2. Check scripted table
    for (const rule of SCRIPTED_TABLE) {
      const m = cleaned.match(rule.match);
      if (m) {
        return {
          route: rule.route,
          kind: rule.kind,
          reply: rule.reply(m),
          meta:
            rule.kind === "desktop-only"
              ? "Desktop only · Never executed in browser sandbox"
              : "Simulated local dispatch · 0 API calls · 0 LLM tokens"
        };
      }
    }

    // 3. Fallback scripted guidance
    return {
      route: "Simulated Router · Scripted Fallback",
      kind: "safe",
      reply:
        "No exact match in this static browser table. Try \"set a tea timer for 1 minute\", \"what time is it\", \"calculate 25 percent of 80\", \"good morning\", or test a Desktop only guard like \"shutdown the computer\" or \"take a screenshot\".",
      meta: "Simulated browser demo · On desktop, unmatched phrases route to your configured LLM provider"
    };
  }

  function appendDemoEntry(queryText, result) {
    const log = document.getElementById("demo-log");
    const empty = document.getElementById("demo-empty");
    if (!log) return;
    if (empty) empty.hidden = true;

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

    if (result.meta) {
      const meta = document.createElement("div");
      meta.className = "demo-meta";
      meta.textContent = result.meta;
      entry.appendChild(meta);
    }

    log.prepend(entry);
  }

  function runDemoPhrase(phrase, scrollToDemo) {
    const input = document.getElementById("demo-input");
    const trimmed = phrase.trim();
    if (!trimmed) return;
    if (input) input.value = trimmed;
    const result = evaluateCommand(trimmed);
    appendDemoEntry(trimmed, result);
    if (scrollToDemo) {
      const demoSection = document.getElementById("demo");
      if (demoSection) demoSection.scrollIntoView({ behavior: "smooth", block: "start" });
    }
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

    if (form && input) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        runDemoPhrase(input.value, false);
        input.value = "";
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
