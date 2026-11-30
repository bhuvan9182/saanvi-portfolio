"use strict";

window.SAANVI_DATA = {
  categories: [
    {
      code: "A",
      name: "Meta, Conversation & Attention",
      skills: [
        { num: 1, id: "list_skills", desc: "Spoken summary of available local skills", example: "list skills", altExample: "what can you do", mode: "browser-safe", confirm: false },
        { num: 2, id: "greeting", desc: "Time-of-day conversational greeting", example: "hello saanvi", altExample: "hey saanvi", mode: "browser-safe", confirm: false },
        { num: 3, id: "morning_brief_local", desc: "Offline local briefing (time, reminders, agenda)", example: "quick briefing", altExample: "local briefing", mode: "browser-safe", confirm: false },
        { num: 4, id: "never_mind", desc: "Instant cancel / stand down", example: "never mind", altExample: "cancel that", mode: "browser-safe", confirm: false },
        { num: 5, id: "new_topic", desc: "Clear conversation topic context", example: "new topic", altExample: "clean slate", mode: "browser-safe", confirm: false },
        { num: 6, id: "mute_hint", desc: "Close attention window / quiet mode notice", example: "mute yourself", altExample: "go to sleep", mode: "browser-safe", confirm: false }
      ]
    },
    {
      code: "B",
      name: "Time, Clocks & Astronomy",
      note: "Plus TimerService (services/voice_timers.py): spoken named timers such as \"set a tea timer for 1 minute\", \"list timers\", and \"cancel tea timer\".",
      skills: [
        { num: 7, id: "time_date", desc: "Current local time or date", example: "what time is it", altExample: "what's the date", mode: "browser-safe", confirm: false },
        { num: 8, id: "timezone", desc: "Current time in 30+ major world cities (ZoneInfo + fallback API)", example: "time in Tokyo", altExample: "time in Hyderabad", mode: "browser-safe", confirm: false },
        { num: 9, id: "moon_phase", desc: "Current lunar phase and synodic cycle day", example: "moon phase", mode: "browser-safe", confirm: false },
        { num: 10, id: "stopwatch", desc: "Persistent stopwatch (start / check / reset)", example: "start stopwatch", altExample: "check stopwatch", mode: "browser-safe", confirm: false }
      ]
    },
    {
      code: "C",
      name: "Math, Converters & Developer Utilities",
      skills: [
        { num: 11, id: "calculator", desc: "Arithmetic, percentages, and °C/°F conversion", example: "calculate 25 percent of 80", mode: "browser-safe", confirm: false },
        { num: 12, id: "unit_convert", desc: "Length (km/mi/m/ft/cm/in), weight (kg/lb), temp", example: "convert 10 km to miles", mode: "browser-safe", confirm: false },
        { num: 13, id: "exchange_rate", desc: "Live FX currency conversion (open.er-api.com)", example: "exchange rate 100 usd to eur", mode: "browser-safe", confirm: false },
        { num: 14, id: "password", desc: "Cryptographically secure password generator (8–64 chars)", example: "generate password 16", mode: "browser-safe", confirm: false },
        { num: 15, id: "uuid", desc: "UUID v4 generator", example: "generate uuid", altExample: "uuid", mode: "browser-safe", confirm: false },
        { num: 16, id: "base64", desc: "Base64 encode and decode", example: "base64 encode hello", mode: "browser-safe", confirm: false },
        { num: 17, id: "word_count", desc: "Count words and characters in spoken/typed text", example: "word count hello world from saanvi", mode: "browser-safe", confirm: false },
        { num: 18, id: "echo", desc: "Repeat / echo a phrase", example: "repeat after me testing one two", mode: "browser-safe", confirm: false }
      ]
    },
    {
      code: "D",
      name: "Knowledge, Weather, News & Translation",
      skills: [
        { num: 19, id: "wikipedia", desc: "Concise Wikipedia REST API summary", example: "wikipedia Alan Turing", mode: "browser-safe", confirm: false },
        { num: 20, id: "web_search", desc: "DuckDuckGo instant answers (browser fallback on desktop)", example: "search for quantum computing", mode: "browser-safe", confirm: false },
        { num: 21, id: "define", desc: "English dictionary definition (dictionaryapi.dev)", example: "define algorithm", mode: "browser-safe", confirm: false },
        { num: 22, id: "weather_quick", desc: "Current weather via Open-Meteo (geocoding + forecast)", example: "weather in Austin", mode: "browser-safe", confirm: false },
        { num: 23, id: "news", desc: "Top 5 headlines via NYT RSS feed", example: "news headlines", mode: "browser-safe", confirm: false },
        { num: 24, id: "translate", desc: "Translate phrases across 16 languages", example: "translate hello to spanish", mode: "browser-safe", confirm: false }
      ]
    },
    {
      code: "E",
      name: "Fun & Quick Games",
      skills: [
        { num: 25, id: "fun", desc: "Jokes, coin flip, dice roll, random number in range", example: "tell me a joke", altExample: "flip a coin", mode: "browser-safe", confirm: false }
      ]
    },
    {
      code: "F",
      name: "Personal Productivity: Notes, Reminders, Calendar & Mail",
      skills: [
        { num: 26, id: "notes", desc: "Save, list, and clear (confirmed) quick notes", example: "note buy milk", altExample: "list notes", mode: "browser-safe", confirm: true },
        { num: 27, id: "reminder_note", desc: "Append timestamped reminder item", example: "remind me to drink water", mode: "browser-safe", confirm: false },
        { num: 28, id: "show_reminders", desc: "Read recent reminders", example: "show reminders", mode: "browser-safe", confirm: false },
        { num: 29, id: "calendar", desc: "Local JSON agenda: add, list, clear (confirmed) events", example: "add event standup at 3pm", altExample: "calendar", mode: "browser-safe", confirm: true },
        { num: 30, id: "email_compose", desc: "Launch default email client via mailto: draft", example: "compose email", altExample: "email alex@example.com about demo", mode: "desktop-only", confirm: false }
      ]
    },
    {
      code: "G",
      name: "Web Navigation & Search Launchers",
      skills: [
        { num: 31, id: "open_webapp", desc: "Open named web apps (Gmail, YouTube, GitHub, Maps, Calendar, Drive, WhatsApp, Notion, Spotify, etc.)", example: "open github", altExample: "open youtube", mode: "desktop-only", confirm: false },
        { num: 32, id: "open_url", desc: "Open an explicit URL in the browser", example: "open https://example.com", mode: "desktop-only", confirm: false },
        { num: 33, id: "youtube_search", desc: "Open YouTube search results for a query", example: "youtube python tutorial", mode: "desktop-only", confirm: false },
        { num: 34, id: "maps_search", desc: "Open Google Maps search / directions", example: "directions to Central Park", mode: "desktop-only", confirm: false }
      ]
    },
    {
      code: "H",
      name: "System Info, Health & Hardware",
      skills: [
        { num: 35, id: "system_info", desc: "OS, architecture, CPU model, hostname, Python version", example: "system info", mode: "desktop-only", confirm: false },
        { num: 36, id: "uptime", desc: "Time since last system boot", example: "uptime", mode: "desktop-only", confirm: false },
        { num: 37, id: "system_health", desc: "Live CPU %, RAM usage, disk %, battery %", example: "system health", mode: "desktop-only", confirm: false },
        { num: 38, id: "disk_space", desc: "Free and total storage on primary drive", example: "disk space", mode: "desktop-only", confirm: false },
        { num: 39, id: "battery", desc: "Battery percentage and charging state", example: "battery", mode: "desktop-only", confirm: false },
        { num: 40, id: "whoami", desc: "Logged-in OS username and machine hostname", example: "whoami", mode: "desktop-only", confirm: false },
        { num: 41, id: "brightness", desc: "Set or adjust laptop display brightness (WMI)", example: "set brightness to 70", mode: "desktop-only", confirm: false },
        { num: 42, id: "screenshot", desc: "Capture primary screen to screenshots folder", example: "take a screenshot", mode: "desktop-only", confirm: false },
        { num: 43, id: "screen_record", desc: "Record desktop video via ffmpeg (gdigrab)", example: "record screen for 15 seconds", mode: "desktop-only", confirm: false }
      ]
    },
    {
      code: "I",
      name: "Power, Lock & Maintenance",
      skills: [
        { num: 44, id: "lock", desc: "Lock Windows workstation (LockWorkStation)", example: "lock screen", mode: "desktop-only", confirm: false },
        { num: 45, id: "shutdown_restart", desc: "Shutdown, restart, sleep, hibernate (confirmed) + cancel shutdown", example: "shutdown the computer", altExample: "cancel shutdown", mode: "desktop-only", confirm: true },
        { num: 46, id: "empty_recycle", desc: "Empty Windows Recycle Bin (confirmed)", example: "empty recycle bin", mode: "desktop-only", confirm: true },
        { num: 47, id: "empty_temp", desc: "Remove unlocked files in temp folder (confirmed)", example: "empty temp files", mode: "desktop-only", confirm: true }
      ]
    },
    {
      code: "J",
      name: "Apps, Processes & Media Control",
      skills: [
        { num: 48, id: "open_app", desc: "Launch desktop apps (Notepad, Calculator, Explorer, Terminal, VS Code, Chrome, Edge, Settings, etc.)", example: "open notepad", altExample: "open calculator", mode: "desktop-only", confirm: false },
        { num: 49, id: "close_app", desc: "Close running desktop app (taskkill)", example: "close notepad", mode: "desktop-only", confirm: false },
        { num: 50, id: "processes", desc: "List top running processes by memory usage", example: "list processes", mode: "desktop-only", confirm: false },
        { num: 51, id: "kill_process", desc: "Force-terminate process by name (confirmed)", example: "kill process notepad", mode: "desktop-only", confirm: true },
        { num: 52, id: "volume_media", desc: "Volume up/down/mute; media play/pause/next/prev/stop", example: "volume up", altExample: "next track", mode: "desktop-only", confirm: false },
        { num: 53, id: "play_music", desc: "Play or shuffle local audio tracks from Music folder", example: "play music", altExample: "play song chill", mode: "desktop-only", confirm: false }
      ]
    },
    {
      code: "K",
      name: "Files, Folders & Checksums",
      skills: [
        { num: 54, id: "open_folders", desc: "Open user folders (Downloads, Documents, Desktop, Pictures, Music, Videos)", example: "open my downloads", mode: "desktop-only", confirm: false },
        { num: 55, id: "open_workspace", desc: "Open the dedicated Saanvi workspace folder", example: "open workspace", mode: "desktop-only", confirm: false },
        { num: 56, id: "find_file", desc: "Search across standard user directories by filename", example: "find file report", mode: "desktop-only", confirm: false },
        { num: 57, id: "open_file", desc: "Find and launch a file by partial name", example: "open file resume", mode: "desktop-only", confirm: false },
        { num: 58, id: "create_folder", desc: "Create a named folder on the Desktop", example: "create folder ProjectNotes", mode: "desktop-only", confirm: false },
        { num: 59, id: "rename_file", desc: "Rename a matched user file", example: "rename file draft.txt to final.txt", mode: "desktop-only", confirm: false },
        { num: 60, id: "delete_file", desc: "Delete a matched user file (confirmed)", example: "delete file temp.txt", mode: "desktop-only", confirm: true },
        { num: 61, id: "hash_file", desc: "Compute SHA-256 and MD5 checksums of a local file", example: "hash report.pdf", mode: "desktop-only", confirm: false }
      ]
    },
    {
      code: "L",
      name: "Clipboard, Typing & Desktop Input Automation",
      skills: [
        { num: 62, id: "clipboard", desc: "Read clipboard, save snippet, view history, clear history", example: "what's on my clipboard", altExample: "save clipboard", mode: "desktop-only", confirm: false },
        { num: 63, id: "type_text", desc: "Type or paste text into the active window", example: "type 'hello world'", mode: "desktop-only", confirm: false },
        { num: 64, id: "hotkey", desc: "Trigger shortcuts (copy, paste, undo, redo, save, new tab, close tab, refresh page, fullscreen, press ctrl+...)", example: "press ctrl+z", altExample: "new tab", mode: "desktop-only", confirm: false },
        { num: 65, id: "scroll_click", desc: "Mouse left-click, right-click, double-click, scroll up/down", example: "scroll down", altExample: "right click", mode: "desktop-only", confirm: false }
      ]
    },
    {
      code: "M",
      name: "Networking & Diagnostics",
      skills: [
        { num: 66, id: "network", desc: "Local LAN IP address + ICMP ping", example: "what's my ip", altExample: "ping 127.0.0.1", mode: "desktop-only", confirm: false },
        { num: 67, id: "public_ip", desc: "External public IP via api.ipify.org", example: "public ip", mode: "desktop-only", confirm: false },
        { num: 68, id: "dns", desc: "DNS lookup via system resolver", example: "dns google.com", mode: "desktop-only", confirm: false },
        { num: 69, id: "port_check", desc: "TCP port connectivity check on host/localhost", example: "check port 80 on 127.0.0.1", mode: "desktop-only", confirm: false },
        { num: 70, id: "wifi_status", desc: "Connected Wi-Fi SSID and link state (netsh)", example: "wifi status", mode: "desktop-only", confirm: false },
        { num: 71, id: "whois", desc: "WHOIS-lite DNS resolution + lookup link", example: "whois example.com", mode: "desktop-only", confirm: false }
      ]
    }
  ],

  shortcuts: [
    {
      num: 1,
      name: "Morning briefing",
      triggers: ["good morning", "rise and shine", "how is today looking", "what is on today", "wake up daddy's home"],
      expansion: "Short (<45s) morning briefing: local time, reminders, and top 3 focus suggestions.",
      scriptedReply: "Good morning! Here is your simulated briefing: focus on shipping one high-impact deliverable before noon, clear quick messages in a single 15-minute batch, and protect a deep-work block this afternoon."
    },
    {
      num: 2,
      name: "Sitrep",
      triggers: ["sitrep", "status report", "what is my status", "give me a sitrep"],
      expansion: "Two-sentence situation report of active capabilities (apps, files, web, notes, research, skills) and next prompt.",
      scriptedReply: "All 71 local skill handlers, spoken timers, and 12 voice shortcuts are online with zero-token dispatch ready for routine commands. What would you like to tackle next?"
    },
    {
      num: 3,
      name: "What needs me",
      triggers: ["what needs my attention", "anything urgent", "what is waiting on me"],
      expansion: "Top 3 priority items for a productive day, then asks which to tackle first.",
      scriptedReply: "Three things worth checking first: any unread urgent messages, your top milestone task for today, and upcoming calendar blocks. Which one should we knock out first?"
    },
    {
      num: 4,
      name: "House party protocol",
      triggers: ["house party protocol", "party mode"],
      expansion: "Playful, energetic tone switch suggesting a music or entertainment option to open on the PC.",
      scriptedReply: "House party protocol engaged! On the Windows desktop build I can launch your upbeat playlist or open YouTube music right away — ready to turn it up?"
    },
    {
      num: 5,
      name: "Check the post",
      triggers: ["check the post", "check my email", "any mail for me"],
      expansion: "Asks which inbox/app is used and proposes a 3-step, under-2-minute urgent email triage plan.",
      scriptedReply: "Which inbox are you checking — Gmail or Outlook? Quick 2-minute triage: 1) star only true blockers, 2) reply in two sentences to anything under 60 seconds, 3) archive the rest for later."
    },
    {
      num: 6,
      name: "Run a diagnostic",
      triggers: ["run a diagnostic", "run diagnostics", "health check"],
      expansion: "Spoken self-check summarizing which local skills run offline vs. which require external APIs.",
      scriptedReply: "Diagnostic complete: timers, clocks, math, converters, notes, reminders, calendar, and desktop automation run locally at 0 LLM tokens; optional web lookups and LLM reasoning activate only when needed."
    },
    {
      num: 7,
      name: "What's next",
      triggers: ["what's next", "whats next", "what should i do next"],
      expansion: "Asks one clarifying question about the user's goal, then proposes a single immediate next action.",
      scriptedReply: "Are you aiming to finish a coding task, clear admin work, or research a new topic? Pick one and I will narrow it down to a single 10-minute starting step."
    },
    {
      num: 8,
      name: "End of day",
      triggers: ["wrap up my day", "end of day summary", "close out the day"],
      expansion: "Under-40s 4-bullet shutdown ritual (save work, tomorrow's #1 task, tidy desktop, rest).",
      scriptedReply: "End-of-day wrap-up: 1) commit and save open work, 2) write down tomorrow's #1 priority, 3) close stray tabs and tidy the desktop, 4) step away and recharge."
    },
    {
      num: 9,
      name: "Focus mode",
      triggers: ["focus mode", "deep work", "help me focus"],
      expansion: "20-second deep-work kickoff: single next-task focus, silence notifications reminder, and task check-in.",
      scriptedReply: "Deep-work mode: silence notifications, pick one clear deliverable for the next 25 minutes, and tell me if you want a spoken focus timer started."
    },
    {
      num: 10,
      name: "Quick research",
      triggers: ["research mode", "help me research", "brief me on this"],
      expansion: "Asks for a topic, then outlines a 3-step spoken research plan (search, notes, summary).",
      scriptedReply: "What topic are we researching? Once you name it, we will gather key sources, capture bullet notes locally, and condense it into a 30-second spoken summary."
    },
    {
      num: 11,
      name: "Meeting prep",
      triggers: ["prep for meeting", "meeting prep", "get me ready for a call"],
      expansion: "Under-45s meeting prep: asks who/what, then gives 3 bullets (goal, questions to ask, follow-up).",
      scriptedReply: "Who is the meeting with and what is the topic? Keep three anchors ready: your single desired outcome, two clarifying questions to ask, and the follow-up owner before hanging up."
    },
    {
      num: 12,
      name: "Break reminder",
      triggers: ["i need a break", "stretch break", "break time"],
      expansion: "Suggests a 2-minute stretch/water/eyes-off-screen break and offers to set a 5-minute return timer.",
      scriptedReply: "Step away from the screen for two minutes: stand up, stretch your shoulders, and grab a glass of water. Want me to set a 5-minute return timer?"
    }
  ],

  unitTests: [
    "Skill inventory count check (>= 60 required, 71 active handlers registered)",
    "Safe local skill phrase matching across core utilities",
    "Spoken yes/no confirmation classification (yes / no / unclear + idioms like \"no problem\" and \"maybe\")",
    "Confirm-gated cancellation behavior (fail-closed defaults to NO on unclear input)",
    "Spoken timers lifecycle: start named timer, list active timers, cancel timer",
    "Voice shortcut trigger matching across Hey Spark–inspired expansions",
    "Compound command splitting (multi-action phrases chained with \"and\")",
    "Multi-provider LLM router module exports & fallback chain structure",
    "Patched desktop hotkey, mouse click, and close-app handler safety checks",
    "Regression check confirming removed stock & crypto handlers no longer match",
    "End-to-end non-destructive dispatch verification with 0 failures and 0 errors"
  ],

  credits: [
    {
      name: "Hey Spark",
      repo: "contextuai/hey-spark",
      license: "MIT",
      adopted: "Voice shortcuts, fail-closed spoken yes/no confirmation, attention/follow-up window, spoken timers, never-mind and new-topic controls."
    },
    {
      name: "VIJAY Voice Assistant",
      repo: "Sachitt-AV-08/vijay-voice-assistant",
      license: "MIT",
      adopted: "Local capability pack (system, clipboard, calculator, media/volume, passwords, notes, calendar, weather, news, translate, network/process/file utilities) and compound command splitting."
    },
    {
      name: "OpenDex",
      repo: "wassgha/opendex",
      license: "MIT",
      adopted: "Local skill-first action routing that skips the cloud LLM whenever a deterministic local handler applies."
    },
    {
      name: "Earshot",
      repo: "nirajkhetre/earshot",
      license: "MIT",
      adopted: "Always-ready follow-up attention UX patterns for natural multi-turn voice interaction."
    }
  ],

  demoPresets: [
    { label: "today news", kind: "safe" },
    { label: "tech news", kind: "safe" },
    { label: "weather in Austin", kind: "safe" },
    { label: "wikipedia Alan Turing", kind: "safe" },
    { label: "100 usd to inr", kind: "safe" },
    { label: "set a tea timer for 1 minute", kind: "safe" },
    { label: "calculate 25 percent of 80", kind: "safe" },
    { label: "generate password 16", kind: "safe" },
    { label: "good morning", kind: "shortcut" },
    { label: "shutdown the computer", kind: "desktop" },
    { label: "take a screenshot", kind: "desktop" }
  ]
};
