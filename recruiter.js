(() => {
  "use strict";

  const SKILL_GROUPS = [
    { id: "programming", label: "Programming", items: ["Python", "Java", "JavaScript", "TypeScript", "SQL", "C", "C++"] },
    {
      id: "applied-ai",
      label: "Applied AI",
      items: [
        "AI application development",
        "Retrieval-augmented generation (RAG)",
        "LLM APIs",
        "LLM tool calling",
        "LangChain4j",
        "LangChain, Saanvi upgrade PR",
        "Gemini API",
        "Whisper auto language detection"
      ]
    },
    {
      id: "software-data",
      label: "Software and data",
      items: ["Software engineering", "REST APIs", "FastAPI", "SQL investigation", "Data analysis"]
    },
    {
      id: "cloud-security",
      label: "Cloud and observability",
      items: ["AWS", "Git", "CI/CD", "Prometheus", "Grafana, Saanvi upgrade PR"]
    },
    {
      id: "testing",
      label: "Testing",
      items: ["Regression testing", "pytest", "Debugging", "Playwright"]
    }
  ];

  function initProjectFilters() {
    const buttons = Array.from(document.querySelectorAll("#project-filters .filter-btn"));
    const cards = Array.from(document.querySelectorAll("#project-grid .project-card"));
    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        const filter = button.getAttribute("data-filter") || "all";
        buttons.forEach((item) => {
          const active = item === button;
          item.classList.toggle("is-active", active);
          item.setAttribute("aria-pressed", String(active));
        });
        cards.forEach((card) => {
          const tags = card.getAttribute("data-tags") || "";
          card.hidden = filter !== "all" && !tags.split(" ").includes(filter);
        });
      });
    });
  }

  function renderSkills(active) {
    const bar = document.getElementById("skill-filter-bar");
    const grid = document.getElementById("skills-grid");
    if (!bar || !grid) return;

    bar.replaceChildren();
    const allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.className = "filter-btn" + (active === "all" ? " is-active" : "");
    allBtn.setAttribute("aria-pressed", String(active === "all"));
    allBtn.textContent = "All";
    allBtn.addEventListener("click", () => renderSkills("all"));
    bar.appendChild(allBtn);

    SKILL_GROUPS.forEach((group) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-btn" + (active === group.id ? " is-active" : "");
      btn.setAttribute("aria-pressed", String(active === group.id));
      btn.textContent = group.label;
      btn.addEventListener("click", () => renderSkills(group.id));
      bar.appendChild(btn);
    });

    grid.replaceChildren();
    SKILL_GROUPS.filter((group) => active === "all" || group.id === active).forEach((group) => {
      const card = document.createElement("article");
      card.className = "card skill-card";
      const heading = document.createElement("h3");
      heading.textContent = group.label;
      const count = document.createElement("span");
      count.className = "skill-count";
      count.textContent = group.items.length + " skills";
      heading.appendChild(count);
      card.appendChild(heading);
      const chips = document.createElement("div");
      chips.className = "chip-list";
      group.items.forEach((skill) => {
        const chip = document.createElement("span");
        chip.className = "skill-chip";
        chip.textContent = skill;
        chips.appendChild(chip);
      });
      card.appendChild(chips);
      grid.appendChild(card);
    });
  }

  function initCopyEmail() {
    const btn = document.getElementById("copy-email-btn");
    const feedback = document.getElementById("copy-feedback");
    if (!btn || !feedback) return;
    btn.addEventListener("click", async () => {
      const email = "bhuvan3246@gmail.com";
      try {
        await navigator.clipboard.writeText(email);
        feedback.textContent = "Copied bhuvan3246@gmail.com to the clipboard.";
      } catch (_err) {
        feedback.textContent = "Email: bhuvan3246@gmail.com";
      }
      window.setTimeout(() => {
        feedback.textContent = "";
      }, 3000);
    });
  }

  function metric(label, value) {
    const item = document.createElement("div");
    item.className = "github-metric";
    const strong = document.createElement("strong");
    strong.textContent = String(value);
    const span = document.createElement("span");
    span.textContent = label;
    item.appendChild(strong);
    item.appendChild(span);
    return item;
  }

  async function loadGitHubStats() {
    const root = document.getElementById("github-stats");
    const status = document.getElementById("github-status");
    if (!root || !status) return;

    try {
      const [userRes, repoRes] = await Promise.all([
        fetch("https://api.github.com/users/bhuvan9182"),
        fetch("https://api.github.com/users/bhuvan9182/repos?per_page=100&sort=updated")
      ]);
      if (!userRes.ok || !repoRes.ok) {
        throw new Error("GitHub API request failed");
      }
      const user = await userRes.json();
      const repos = await repoRes.json();
      const publicRepos = Array.isArray(repos) ? repos.filter((repo) => !repo.private) : [];
      const stars = publicRepos.reduce((sum, repo) => sum + (repo.stargazers_count || 0), 0);

      root.replaceChildren();
      const metrics = document.createElement("div");
      metrics.className = "github-metrics";
      metrics.appendChild(metric("Public repos", user.public_repos ?? publicRepos.length));
      metrics.appendChild(metric("Followers", user.followers ?? 0));
      metrics.appendChild(metric("Public stars", stars));
      metrics.appendChild(metric("Listed public repos", publicRepos.length));
      root.appendChild(metrics);

      const list = document.createElement("ul");
      list.className = "repo-list";
      publicRepos.forEach((repo) => {
        const item = document.createElement("li");
        const link = document.createElement("a");
        link.href = repo.html_url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = repo.full_name;
        item.appendChild(link);
        const meta = document.createElement("span");
        const language = repo.language ? repo.language : "Language not listed";
        meta.textContent = " · " + language + " · " + (repo.stargazers_count || 0) + " stars";
        item.appendChild(meta);
        list.appendChild(item);
      });
      root.appendChild(list);
    } catch (_err) {
      status.textContent = "Public GitHub stats could not be loaded. Open the GitHub profile link above.";
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    initProjectFilters();
    renderSkills("all");
    initCopyEmail();
    loadGitHubStats();
  });
})();
