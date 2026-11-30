(() => {
  "use strict";

  const DATA = window.FARMER_ADVISOR_DATA;
  if (!DATA) return;

  let selectedLang = "auto";
  let activeFactCategory = "all";
  let factSearchText = "";
  const chatHistory = [];

  const STOPWORDS = new Set([
    "what", "when", "where", "which", "who", "how", "why", "is", "are", "the",
    "a", "an", "in", "on", "of", "for", "to", "and", "or", "with", "from", "by",
    "should", "can", "do", "does", "my", "me", "i", "about", "tell", "give",
    "advice", "tips", "best", "use", "using", "be", "it", "their", "this",
    "क्या", "कब", "कैसे", "क्यों", "कौन", "में", "के", "की", "का", "को", "से",
    "है", "हैं", "पर", "और", "या", "लिए", "करें", "होता", "होती", "सलाह", "बताएं"
  ]);

  const HINGLISH_HINTS = [
    "gehu", "dhan", "mitti", "sinchai", "khad", "keeda", "fasal", "beej",
    "batao", "kaise", "kab", "kya", "mausam", "baarish", "kheti"
  ];

  const WMO_LABELS = {
    0: { en: "Clear sky", hi: "साफ आसमान" },
    1: { en: "Mainly clear", hi: "मुख्यतः साफ" },
    2: { en: "Partly cloudy", hi: "आंशिक बादल" },
    3: { en: "Overcast", hi: "घने बादल" },
    45: { en: "Foggy", hi: "कोहरा" },
    51: { en: "Light drizzle", hi: "हल्की बूंदाबांदी" },
    61: { en: "Light rain", hi: "हल्की बारिश" },
    63: { en: "Moderate rain", hi: "मध्यम बारिश" },
    65: { en: "Heavy rain", hi: "भारी बारिश" },
    80: { en: "Rain showers", hi: "बौछारें" },
    95: { en: "Thunderstorm", hi: "आंधी-तूफान" }
  };

  function hasDevanagari(text) {
    return /[\u0900-\u097F]/.test(text);
  }

  function detectLanguage(query) {
    if (selectedLang === "en" || selectedLang === "hi") {
      return selectedLang;
    }
    if (hasDevanagari(query)) return "hi";
    const lower = query.toLowerCase();
    if (HINGLISH_HINTS.some((w) => lower.includes(w))) return "hi";
    return "en";
  }

  function tokenize(text) {
    const cleaned = text
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}\s]/gu, " ")
      .trim();
    if (!cleaned) return [];
    return cleaned
      .split(/\s+/)
      .filter((t) => t.length > 1 && !STOPWORDS.has(t));
  }

  function isPrefixStemMatch(a, b) {
    if (a.length < 4 || b.length < 4) return false;
    const minLen = Math.min(a.length, b.length);
    const maxLen = Math.max(a.length, b.length);
    if (maxLen - minLen > 4) return false;
    return a.startsWith(b) || b.startsWith(a);
  }

  function retrieveTopFacts(query) {
    const tokens = tokenize(query);
    if (tokens.length === 0) return [];
    const queryLower = query.toLowerCase();

    const scored = DATA.facts.map((fact) => {
      const kwList = fact.keywords.map((k) => k.toLowerCase());
      const kwSet = new Set(kwList);
      const bodyTokens = new Set(
        tokenize(fact.titleEn + " " + fact.titleHi + " " + fact.factEn + " " + fact.factHi)
      );

      let score = 0;
      let matchedTerms = 0;

      tokens.forEach((tok) => {
        if (kwSet.has(tok)) {
          score += 3.2;
          matchedTerms += 1;
        } else if (kwList.some((kw) => isPrefixStemMatch(tok, kw))) {
          score += 2.3;
          matchedTerms += 1;
        } else if (bodyTokens.has(tok)) {
          score += 1.4;
          matchedTerms += 1;
        }
      });

      // Bonus for exact multi-word phrase matches in keywords
      kwList.forEach((kw) => {
        if (kw.includes(" ") && queryLower.includes(kw)) {
          score += 3.5;
          matchedTerms += 1;
        }
      });

      const normalized = Math.min(0.99, score / Math.max(4.5, tokens.length * 2.4));
      return { fact, score, normalized, matchedTerms };
    });

    return scored
      .filter((item) => item.score >= 2.3 && item.matchedTerms >= 1)
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);
  }

  function matchWeatherQuery(query) {
    const enMatch = query.match(/\b(?:weather|forecast)\s+(?:in|for|at)\s+([a-zA-Z\s,.-]{2,45})/i)
      || query.match(/^\s*(?:weather|forecast)\s+([a-zA-Z\s,.-]{2,45})/i);
    if (enMatch && enMatch[1]) {
      return enMatch[1].trim().replace(/[?!.]+$/, "");
    }
    const hiMatch = query.match(/^\s*(?:मौसम|तापमान)\s+([\p{L}\p{M}\s,.-]{2,45})/u);
    if (hiMatch && hiMatch[1]) {
      return hiMatch[1].trim().replace(/[?!.।]+$/, "");
    }
    return null;
  }

  const HI_CITY_MAP = {
    "पुणे": "Pune",
    "हैदराबाद": "Hyderabad",
    "दिल्ली": "Delhi",
    "नई दिल्ली": "New Delhi",
    "मुंबई": "Mumbai",
    "बेंगलुरु": "Bengaluru",
    "लखनऊ": "Lucknow",
    "जयपुर": "Jaipur",
    "पटना": "Patna",
    "भोपाल": "Bhopal",
    "नागपुर": "Nagpur",
    "चंडीगढ़": "Chandigarh",
    "इंदौर": "Indore",
    "चेन्नई": "Chennai",
    "कोलकाता": "Kolkata",
    "अहमदाबाद": "Ahmedabad",
    "वाराणसी": "Varanasi",
    "अमृतसर": "Amritsar"
  };

  async function fetchFarmWeatherLive(city, lang) {
    try {
      const lookupName = HI_CITY_MAP[city.trim()] || city.trim();
      const geoRes = await fetch(
        "https://geocoding-api.open-meteo.com/v1/search?name=" +
          encodeURIComponent(lookupName) +
          "&count=1&language=" + encodeURIComponent(lang === "hi" ? "hi" : "en") + "&format=json"
      );
      if (!geoRes.ok) throw new Error("Geocoding failed");
      const geoData = await geoRes.json();
      if (!geoData.results || geoData.results.length === 0) {
        return {
          ok: false,
          answer: lang === "hi"
            ? `"${city}" शहर नहीं मिला। कृपया किसी प्रमुख शहर का नाम आज़माएं (जैसे "मौसम पुणे" या "weather in Hyderabad")।`
            : `Could not locate "${city}". Try a major city name such as "weather in Hyderabad" or "weather in Pune".`
        };
      }

      const place = geoData.results[0];
      const wxRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=auto`
      );
      if (!wxRes.ok) throw new Error("Forecast failed");
      const wxData = await wxRes.json();
      const cur = wxData.current;
      const cond = WMO_LABELS[cur.weather_code] || { en: "Variable conditions", hi: "परिवर्तनशील मौसम" };
      const placeLabel = [place.name, place.admin1, place.country].filter(Boolean).join(", ");

      const sprayAdviceEn = cur.wind_speed_10m > 18
        ? "Wind is elevated — avoid pesticide spraying right now to prevent drift [F16]."
        : "Calm wind window — suitable for morning/evening spraying if needed [F16].";
      const sprayAdviceHi = cur.wind_speed_10m > 18
        ? "हवा तेज है — दवा का छिड़काव टालें ताकि दवा उड़कर नष्ट न हो [F16]।"
        : "हवा शांत है — आवश्यकता होने पर सुबह/शाम छिड़काव के लिए उपयुक्त समय है [F16]।";

      const answer = lang === "hi"
        ? `${placeLabel} में वर्तमान खेत मौसम: ${cur.temperature_2m}°C (${cond.hi}), नमी ${cur.relative_humidity_2m}%, हवा ${cur.wind_speed_10m} km/h।\nकृषि सलाह: ${sprayAdviceHi}`
        : `Live field weather in ${placeLabel}: ${cur.temperature_2m}°C (${cond.en}), Humidity ${cur.relative_humidity_2m}%, Wind ${cur.wind_speed_10m} km/h.\nField advisory: ${sprayAdviceEn}`;

      return {
        ok: true,
        answer,
        retrieved: [
          {
            fact: DATA.facts.find((f) => f.id === "F16"),
            normalized: 0.92
          },
          {
            fact: DATA.facts.find((f) => f.id === "F23"),
            normalized: 0.84
          }
        ].filter((r) => r.fact)
      };
    } catch (_err) {
      return {
        ok: false,
        answer: lang === "hi"
          ? "लाइव मौसम सेवा अभी उपलब्ध नहीं है। सामान्य सलाह: लू या पाले में शाम को हल्की सिंचाई करें [F23] और शांत हवा में ही छिड़काव करें [F16]।"
          : "Live weather API is temporarily unreachable. General grounded guidance: use light evening irrigation during heat/frost stress [F23] and spray only in calm wind [F16]."
      };
    }
  }

  function renderLog() {
    const logEl = document.getElementById("demo-log");
    if (!logEl) return;
    logEl.replaceChildren();

    if (chatHistory.length === 0) {
      const empty = document.createElement("div");
      empty.className = "demo-empty";
      empty.textContent = "Ask a farming question in English or हिन्दी above — or click any sample question chip or curated fact below.";
      logEl.appendChild(empty);
      return;
    }

    chatHistory.forEach((entry) => {
      const card = document.createElement("article");
      card.className = "chat-entry" + (entry.isGuard ? " is-guard" : "");

      const head = document.createElement("div");
      head.className = "chat-entry-head";

      const q = document.createElement("div");
      q.className = "chat-query";
      q.textContent = "Farmer: \"" + entry.query + "\"";
      head.appendChild(q);

      const badges = document.createElement("div");
      badges.className = "chat-badges";

      const langPill = document.createElement("span");
      langPill.className = "pill pill-sky";
      langPill.textContent = entry.lang === "hi" ? "हिन्दी (Hindi)" : "English";
      badges.appendChild(langPill);

      const modePill = document.createElement("span");
      modePill.className = "pill " + (entry.isGuard ? "pill-rose" : entry.isLiveApi ? "pill-amber" : "pill-emerald");
      modePill.textContent = entry.modeLabel;
      badges.appendChild(modePill);

      head.appendChild(badges);
      card.appendChild(head);

      const ans = document.createElement("p");
      ans.className = "chat-answer";
      ans.textContent = entry.answer;
      card.appendChild(ans);

      if (entry.retrieved && entry.retrieved.length > 0) {
        const retBox = document.createElement("div");
        retBox.className = "retrieved-box";

        const retTitle = document.createElement("div");
        retTitle.className = "retrieved-title";
        retTitle.textContent = "Retrieved Grounding Chunks (" + entry.retrieved.length + " of 24 Curated Facts)";
        retBox.appendChild(retTitle);

        const retList = document.createElement("div");
        retList.className = "retrieved-list";
        entry.retrieved.forEach((r) => {
          const row = document.createElement("div");
          row.className = "retrieved-item";

          const left = document.createElement("span");
          const code = document.createElement("strong");
          code.textContent = "[" + r.fact.id + "] ";
          left.appendChild(code);
          left.appendChild(document.createTextNode(entry.lang === "hi" ? r.fact.titleHi : r.fact.titleEn));

          const score = document.createElement("span");
          score.textContent = "Relevance " + Math.round(r.normalized * 100) + "%";

          row.appendChild(left);
          row.appendChild(score);
          retList.appendChild(row);
        });

        retBox.appendChild(retList);
        card.appendChild(retBox);
      }

      logEl.appendChild(card);
    });
  }

  async function handleQuery(rawQuery, scrollToDemo) {
    const query = rawQuery.trim();
    if (!query) return;

    const input = document.getElementById("demo-input");
    if (input) input.value = query;
    if (scrollToDemo) {
      const sec = document.getElementById("demo");
      if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
    }

    const lang = detectLanguage(query);
    const weatherCity = matchWeatherQuery(query);

    if (weatherCity) {
      const pending = {
        query,
        lang,
        modeLabel: "Fetching Open-Meteo · 0 Tokens",
        answer: lang === "hi" ? `"${weatherCity}" का लाइव मौसम प्राप्त किया जा रहा है...` : `Fetching live farm weather for "${weatherCity}"...`,
        isLiveApi: true,
        retrieved: []
      };
      chatHistory.unshift(pending);
      renderLog();

      const result = await fetchFarmWeatherLive(weatherCity, lang);
      pending.modeLabel = result.ok ? "Live Open-Meteo + Grounded Advisory · 0 Tokens" : "Offline Fallback · 0 Tokens";
      pending.answer = result.answer;
      pending.retrieved = result.retrieved || [];
      renderLog();
      return;
    }

    const matches = retrieveTopFacts(query);

    if (matches.length === 0) {
      const guardAnswer = lang === "hi"
        ? "यह प्रश्न मेरे 24 प्रमाणित कृषि तथ्यों (Curated Agricultural Facts) के दायरे से बाहर है। गलत या अनुमानित जानकारी से बचने के लिए मैं उत्तर नहीं दे रहा हूँ।\nकृपया खरीफ/रबी बुवाई, मिट्टी pH, एनपीके खाद, ड्रिप सिंचाई, नीम कीट नियंत्रण, या अनाज भंडारण के बारे में पूछें।"
        : "This question falls outside the 24 curated agricultural facts in the knowledge base. To prevent hallucinations, the grounding guard abstains from guessing.\nTry asking about Kharif/Rabi sowing, soil pH, NPK fertilizer, drip irrigation, organic neem pest control, grain storage, or \"weather in Hyderabad\".";

      chatHistory.unshift({
        query,
        lang,
        modeLabel: "Grounding Guard · Out of Scope · 0 Tokens",
        answer: guardAnswer,
        isGuard: true,
        retrieved: []
      });
      renderLog();
      return;
    }

    const primary = matches[0].fact;
    const secondary = matches[1] ? matches[1].fact : null;

    let answerText = "";
    if (lang === "hi") {
      answerText = `${primary.factHi} [${primary.id}]`;
      if (secondary) {
        answerText += `\n\nसंबंधित सलाह: ${secondary.factHi} [${secondary.id}]`;
      }
      answerText += "\n\n(डेमो नोट: यह ब्राउज़र डेमो 0 टोकन पर स्थानीय RAG पुनर्प्राप्ति चलाता है; लोकल Java ऐप में यही संदर्भ LangChain4j द्वारा Gemini 2.5 Flash को भेजा जाता है।)";
    } else {
      answerText = `${primary.factEn} [${primary.id}]`;
      if (secondary) {
        answerText += `\n\nRelated grounded tip: ${secondary.factEn} [${secondary.id}]`;
      }
      answerText += "\n\n(Demo note: runs locally in your browser at 0 LLM tokens; in the local Java build, LangChain4j passes these retrieved chunks to Gemini 2.5 Flash for bilingual generation and fact validation.)";
    }

    chatHistory.unshift({
      query,
      lang,
      modeLabel: "Grounded RAG Retrieval · 0 LLM Tokens",
      answer: answerText,
      isGuard: false,
      retrieved: matches
    });
    renderLog();
  }

  function renderSampleChips() {
    const container = document.getElementById("sample-chips");
    if (!container) return;
    container.replaceChildren();

    DATA.sampleQueries.forEach((item) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "sample-chip" + (item.isGuard ? " is-guard" : "");
      btn.textContent = item.text;
      btn.title = item.badge;
      btn.addEventListener("click", () => handleQuery(item.text, false));
      container.appendChild(btn);
    });
  }

  function renderFactFilters() {
    const bar = document.getElementById("facts-filter-bar");
    if (!bar) return;
    bar.replaceChildren();

    DATA.categories.forEach((cat) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-btn" + (activeFactCategory === cat.id ? " is-active" : "");
      btn.textContent = cat.label;
      btn.addEventListener("click", () => {
        activeFactCategory = cat.id;
        renderFactFilters();
        renderFacts();
      });
      bar.appendChild(btn);
    });
  }

  function renderFacts() {
    const grid = document.getElementById("facts-grid");
    const countEl = document.getElementById("facts-count");
    if (!grid) return;
    grid.replaceChildren();

    const q = factSearchText.trim().toLowerCase();
    const filtered = DATA.facts.filter((f) => {
      const catOk = activeFactCategory === "all" || f.category === activeFactCategory;
      if (!catOk) return false;
      if (!q) return true;
      const blob = (
        f.id + " " + f.categoryLabel + " " + f.titleEn + " " + f.titleHi + " " +
        f.factEn + " " + f.factHi + " " + f.keywords.join(" ")
      ).toLowerCase();
      return blob.includes(q);
    });

    if (countEl) {
      countEl.textContent = `Showing ${filtered.length} of ${DATA.facts.length} curated bilingual agricultural facts`;
    }

    filtered.forEach((fact) => {
      const card = document.createElement("article");
      card.className = "fact-card";

      const top = document.createElement("div");
      top.className = "fact-top";

      const idSpan = document.createElement("span");
      idSpan.className = "fact-id";
      idSpan.textContent = "#" + fact.id;

      const catPill = document.createElement("span");
      catPill.className = "pill pill-emerald";
      catPill.textContent = fact.categoryLabel;

      top.appendChild(idSpan);
      top.appendChild(catPill);
      card.appendChild(top);

      const h3 = document.createElement("h3");
      h3.textContent = fact.titleEn;
      card.appendChild(h3);

      const hiTitle = document.createElement("p");
      hiTitle.className = "fact-hi-title";
      hiTitle.textContent = fact.titleHi;
      card.appendChild(hiTitle);

      const enBody = document.createElement("p");
      enBody.className = "fact-body-en";
      enBody.textContent = fact.factEn;
      card.appendChild(enBody);

      const hiBody = document.createElement("p");
      hiBody.className = "fact-body-hi";
      hiBody.textContent = fact.factHi;
      card.appendChild(hiBody);

      const actions = document.createElement("div");
      actions.className = "fact-actions";

      const testEn = document.createElement("button");
      testEn.type = "button";
      testEn.className = "mini-btn";
      testEn.textContent = "Test in English";
      testEn.addEventListener("click", () => handleQuery(fact.sampleEn, true));

      const testHi = document.createElement("button");
      testHi.type = "button";
      testHi.className = "mini-btn";
      testHi.textContent = "हिन्दी में जांचें";
      testHi.addEventListener("click", () => handleQuery(fact.sampleHi, true));

      actions.appendChild(testEn);
      actions.appendChild(testHi);
      card.appendChild(actions);

      grid.appendChild(card);
    });
  }

  function initControls() {
    const form = document.getElementById("demo-form");
    const input = document.getElementById("demo-input");
    const resetBtn = document.getElementById("demo-reset");

    if (form && input) {
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        handleQuery(input.value, false);
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        chatHistory.length = 0;
        if (input) input.value = "";
        renderLog();
      });
    }

    document.querySelectorAll(".lang-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedLang = btn.dataset.lang || "auto";
        document.querySelectorAll(".lang-btn").forEach((b) => b.classList.remove("is-active"));
        btn.classList.add("is-active");
      });
    });

    const search = document.getElementById("facts-search");
    if (search) {
      search.addEventListener("input", () => {
        factSearchText = search.value;
        renderFacts();
      });
    }

    document.querySelectorAll(".copy-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const targetId = btn.dataset.copyTarget;
        const target = targetId ? document.getElementById(targetId) : null;
        if (!target) return;
        const original = btn.textContent;
        try {
          await navigator.clipboard.writeText(target.textContent || "");
          btn.textContent = "Copied!";
        } catch (_err) {
          btn.textContent = "Ready";
        }
        setTimeout(() => {
          btn.textContent = original;
        }, 1800);
      });
    });

    const toggle = document.getElementById("nav-toggle");
    const nav = document.getElementById("site-nav");
    if (toggle && nav) {
      toggle.addEventListener("click", () => {
        const open = nav.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", String(open));
      });
      nav.querySelectorAll("a").forEach((a) => {
        a.addEventListener("click", () => {
          nav.classList.remove("is-open");
          toggle.setAttribute("aria-expanded", "false");
        });
      });
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderSampleChips();
    renderFactFilters();
    renderFacts();
    initControls();
    renderLog();
  });
})();
