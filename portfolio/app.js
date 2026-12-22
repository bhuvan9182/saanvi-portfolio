(() => {
  "use strict";

  const SKILL_GROUPS = [
    {
      id: "programming",
      label: "Programming",
      items: ["Python", "Java", "JavaScript", "TypeScript", "SQL", "C", "C++"]
    },
    {
      id: "applied-ai",
      label: "Applied AI",
      items: [
        "AI application development",
        "Agentic engineering",
        "Agentic workflows",
        "Intent formalization",
        "Retrieval-augmented generation (RAG)",
        "LLM APIs",
        "LLM tool calling",
        "LangChain4j",
        "LangChain, Saanvi upgrade PR",
        "Gemini API",
        "Whisper",
        "Optical character recognition (OCR)",
        "Document AI"
      ]
    },
    {
      id: "software-data",
      label: "Software & Data",
      items: [
        "Software engineering",
        "Software development",
        "Application development",
        "FastAPI",
        "REST APIs",
        "React",
        "Database management",
        "Data pipelines",
        "Data analysis"
      ]
    },
    {
      id: "cloud-security",
      label: "Cloud & Security",
      items: [
        "Cloud computing",
        "Cloud deployment",
        "AWS",
        "Version control (Git)",
        "CI/CD",
        "Prometheus",
        "Grafana, Saanvi upgrade PR",
        "Authentication",
        "Secure application design"
      ]
    },
    {
      id: "testing",
      label: "Testing & Verification",
      items: [
        "Software testing",
        "Application testing",
        "Automated testing",
        "End-to-end testing",
        "Regression testing",
        "Model-based testing",
        "Debugging",
        "Schema validation",
        "Playwright"
      ]
    },
    {
      id: "research",
      label: "Research & Formal Methods",
      items: [
        "Research methods",
        "Experimental design",
        "Machine learning systems",
        "GPU programming",
        "Software specification",
        "Theorem provers",
        "Program proof tools"
      ]
    },
    {
      id: "collaboration",
      label: "Collaboration",
      items: [
        "Communication",
        "Technical documentation",
        "Critical thinking",
        "Problem-solving",
        "Teamwork",
        "Organizational skills"
      ]
    }
  ];

  let activeCategory = "all";

  function renderFilterButtons() {
    const bar = document.getElementById("skill-filter-bar");
    if (!bar) return;
    bar.replaceChildren();

    const allBtn = document.createElement("button");
    allBtn.type = "button";
    allBtn.className = "filter-btn" + (activeCategory === "all" ? " is-active" : "");
    allBtn.textContent = "All Categories (7)";
    allBtn.addEventListener("click", () => {
      activeCategory = "all";
      renderFilterButtons();
      renderSkills();
    });
    bar.appendChild(allBtn);

    SKILL_GROUPS.forEach((group) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "filter-btn" + (activeCategory === group.id ? " is-active" : "");
      btn.textContent = group.label;
      btn.addEventListener("click", () => {
        activeCategory = group.id;
        renderFilterButtons();
        renderSkills();
      });
      bar.appendChild(btn);
    });
  }

  function renderSkills() {
    const grid = document.getElementById("skills-grid");
    if (!grid) return;
    grid.replaceChildren();

    const visible = activeCategory === "all"
      ? SKILL_GROUPS
      : SKILL_GROUPS.filter((g) => g.id === activeCategory);

    visible.forEach((group) => {
      const card = document.createElement("article");
      card.className = "card skill-card";

      const heading = document.createElement("h3");
      heading.textContent = group.label;
      const count = document.createElement("span");
      count.className = "skill-count";
      count.textContent = group.items.length + " skills";
      heading.appendChild(count);
      card.appendChild(heading);

      const chipList = document.createElement("div");
      chipList.className = "chip-list";
      group.items.forEach((skill) => {
        const chip = document.createElement("span");
        chip.className = "skill-chip";
        chip.textContent = skill;
        chipList.appendChild(chip);
      });

      card.appendChild(chipList);
      grid.appendChild(card);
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

  function initCopyEmail() {
    const btn = document.getElementById("copy-email-btn");
    const feedback = document.getElementById("copy-feedback");
    if (!btn || !feedback) return;

    btn.addEventListener("click", async () => {
      const email = "bhuvan3246@gmail.com";
      try {
        await navigator.clipboard.writeText(email);
        feedback.textContent = "Copied bhuvan3246@gmail.com to clipboard.";
      } catch (_err) {
        feedback.textContent = "Email: bhuvan3246@gmail.com";
      }
      setTimeout(() => {
        feedback.textContent = "";
      }, 3000);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderFilterButtons();
    renderSkills();
    initMobileNav();
    initCopyEmail();
  });
})();
