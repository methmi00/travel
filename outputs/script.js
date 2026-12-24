// Start the testimonial motion when it is first visible, independently of CMS requests.
(() => {
  const toggle = document.querySelector(".review-toggle");
  const marquee = document.querySelector(".review-marquee");
  if (!toggle || !marquee) return;

  toggle.addEventListener("click", () => {
    const paused = toggle.getAttribute("aria-pressed") !== "true";
    toggle.setAttribute("aria-pressed", String(paused));
    toggle.setAttribute("aria-label", paused ? "Play traveler reviews" : "Pause traveler reviews");
    toggle.firstChild.textContent = paused ? "PLAY " : "PAUSE ";
    toggle.querySelector("span").textContent = paused ? "\u25b6\ufe0e" : "Ⅱ";
    marquee.classList.toggle("is-paused", paused);
  });

  const start = () => marquee.classList.add("is-in-view");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        start();
        observer.disconnect();
      }
    }, { rootMargin: "0px 0px 80px 0px", threshold: 0 });
    observer.observe(marquee);
  } else {
    start();
  }
})();

(async () => {
  if (window.siteContentReady) await window.siteContentReady;
  if (window.siteListingsReady) await window.siteListingsReady;
  const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
  const hero = document.querySelector(".hero");
  const heroStage = document.querySelector(".hero-stage");
  const heroPhoto = document.querySelector(".hero-photo");
  const melt = document.querySelector(".hero-melt");
  const portrait = document.querySelector(".portrait-image");
  const page = document.querySelector(".site");
  const sectionStatement = document.querySelector("#statement");
  const sectionFacts = document.querySelector("#field-notes");
  const recorderMode = new URLSearchParams(location.search).get("rec") === "1";
  let currentScroll = window.scrollY;
  let recorderAnimation = null;


const splitWord = (word) => {
  if (!word || word.dataset.split === "true") return;

  word.dataset.split = "true";
  const source = word.textContent;
  word.textContent = "";

  for (const character of source) {
    if (character === " ") {
      word.append(document.createTextNode("\u00A0"));
      continue;
    }

    const letter = document.createElement("span");
    letter.className = "letter";
    letter.textContent = character;
    word.append(letter);
  }
};

  splitWord(document.querySelector("[data-hero-title]"));
  document.querySelectorAll("[data-word]").forEach(splitWord);

  const heroLetters = document.querySelectorAll("[data-hero-title] .letter");
  heroLetters.forEach((letter, index) => {
    letter.style.animationDelay = (index * 95) + "ms";
  });

  const statement = document.querySelector(".statement-inner");
  const statementLetters = [...statement.querySelectorAll(".letter")];
  statementLetters.forEach((letter, index) => {
    letter.style.setProperty("--delay", (index * 26) + "ms");
  });
  statement.querySelectorAll(".photo-pill").forEach((pill, index) => {
    const beforeCount = [...statement.querySelectorAll(".letter")].filter((letter) => {
      return Boolean(letter.compareDocumentPosition(pill) & Node.DOCUMENT_POSITION_FOLLOWING);
    }).length;
    pill.style.setProperty("--pill-delay", (beforeCount * 26 + index * 30) + "ms");
  });

  const factsTitle = document.querySelector(".facts-title");
  const factLetters = [...factsTitle.querySelectorAll(".letter")];
  factLetters.forEach((letter, index) => {
    letter.style.setProperty("--delay", (index * 30) + "ms");
  });
  document.querySelectorAll("#quote, #packages, #destinations, #reviews, #about, #faq, #contact").forEach((section) => {
    const letters = section.querySelectorAll(".editorial-title .letter, .package-title .letter");
    letters.forEach((letter, index) => {
      letter.style.setProperty("--delay", (index * 22) + "ms");
    });
  });

  const ticks = document.querySelector(".route-ticks");
  for (let index = 0; index < 48; index += 1) {
    const tick = document.createElement("i");
    tick.style.transform = "rotate(" + (index * 7.5) + "deg)";
    ticks.append(tick);
  }

  const updateScrollEffects = (scrollValue) => {
    currentScroll = scrollValue;
    const viewportHeight = window.innerHeight || 1;
    const stageCrop = Math.max(0, (heroStage.offsetHeight - hero.clientHeight) / 2);
    heroStage.style.setProperty("--stage-crop-y", stageCrop + "px");
    const heroProgress = clamp(scrollValue / (viewportHeight * .6), 0, 1);
    heroStage.style.transform = "translate3d(-50%, calc(-50% + " + (scrollValue * .32) + "px), 0)";
    heroPhoto.style.filter = "saturate(.78) brightness(.94) blur(" + (heroProgress * 6) + "px)";
    melt.style.setProperty("--melt-height", (34 + heroProgress * 66) + "%");
    melt.style.setProperty("--melt-opacity", heroProgress.toFixed(3));

    const rect = portrait.getBoundingClientRect();
    const travel = (rect.top + rect.height * .5 - viewportHeight * .5) / (viewportHeight + rect.height);
    portrait.style.setProperty("--portrait-scale", (1 + clamp(travel, -1, 1) * .07).toFixed(3));
  };

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      updateScrollEffects(window.scrollY);
      ticking = false;
    });
  };

  const reveal = (element) => element.classList.add("is-revealed");
  if (!recorderMode && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          reveal(entry.target);
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: .05 });
    document.querySelectorAll(".reveal-group").forEach((group) => observer.observe(group));
  } else if (!recorderMode) {
    document.querySelectorAll(".reveal-group").forEach(reveal);
  }

  const menuButton = document.querySelector(".menu-trigger");
  const searchButton = document.querySelector(".search-trigger");
  const menuPanel = document.querySelector("#menu-panel");
  const searchPanel = document.querySelector("#search-panel");
  const setPanel = (button, panel, open) => { button.setAttribute("aria-expanded", String(open)); panel.hidden = !open; };
  menuButton.addEventListener("click", () => {
    const open = menuButton.getAttribute("aria-expanded") !== "true";
    setPanel(searchButton, searchPanel, false);
    setPanel(menuButton, menuPanel, open);
  });
  searchButton.addEventListener("click", () => {
    setPanel(menuButton, menuPanel, false);
    const open = searchButton.getAttribute("aria-expanded") !== "true";
    setPanel(searchButton, searchPanel, open);
    if (open) searchPanel.querySelector("input").focus();
  });
  document.querySelectorAll(".nav-panel a").forEach((link) => {
    link.addEventListener("click", () => setPanel(menuButton, menuPanel, false));
  });
  document.querySelector("#search-panel").addEventListener("submit", (event) => {
    event.preventDefault();
    setPanel(searchButton, searchPanel, false);
    const query = document.querySelector("#site-search").value.trim().toLowerCase();
    if (query) {
      window.location.href = "./destinations.html?search=" + encodeURIComponent(query);
    } else {
      document.querySelector("#destinations").scrollIntoView({ behavior: "smooth" });
    }
  });

  document.querySelector("#quick-quote-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const params = new URLSearchParams();
    ["arrival", "departure", "travelers", "style"].forEach((key) => {
      const value = String(data.get(key) || "").trim();
      if (value) params.set(key, value);
    });
    window.location.href = "./quote.html?" + params.toString();
  });

  document.querySelector("#contact-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const status = document.querySelector("#form-status");
    const submitButton = form.querySelector(".contact-submit");
    const buttonLabel = submitButton.firstChild.textContent;
    const payload = Object.fromEntries(new FormData(form));

    submitButton.disabled = true;
    submitButton.firstChild.textContent = "SENDING YOUR NOTE ";
    status.textContent = "Sending your note…";
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to send your note.");
      status.textContent = "Thanks — your note has been sent to ODL Travels.";
      form.reset();
    } catch (error) {
      status.textContent = error instanceof TypeError
        ? "We couldn’t reach the server. Please try again or contact us on WhatsApp."
        : (error.message || "We couldn’t send your note. Please try again.");
    } finally {
      submitButton.disabled = false;
      submitButton.firstChild.textContent = buttonLabel;
    }
  });

  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => updateScrollEffects(recorderMode ? currentScroll : window.scrollY), { passive: true });

  if (recorderMode) {
    document.documentElement.classList.add("recorder-mode");
    document.body.style.overflow = "hidden";
    const sectionTop = (element) => element.getBoundingClientRect().top + window.scrollY;
    const startRecorder = () => {
      const secondY = sectionTop(sectionStatement);
      const thirdY = sectionTop(sectionFacts);
      const frames = [
        { transform: "translateY(0px)", offset: 0 },
        { transform: "translateY(0px)", offset: 1.95 / 6.5 },
        { transform: "translateY(-" + secondY + "px)", offset: 3.35 / 6.5 },
        { transform: "translateY(-" + secondY + "px)", offset: 4.25 / 6.5 },
        { transform: "translateY(-" + thirdY + "px)", offset: 5.55 / 6.5 },
        { transform: "translateY(-" + thirdY + "px)", offset: 1 }
      ];
      recorderAnimation = page.animate(frames, { duration: 6500, fill: "forwards", easing: "linear" });
      const start = performance.now();
      const recorderFrame = (now) => {
        const elapsed = Math.min(6.5, (now - start) / 1000);
        if (elapsed >= 1.95) reveal(document.querySelector(".quote-shell"));
        if (elapsed >= 2.65) reveal(statement);
        if (elapsed >= 4.85) reveal(document.querySelector(".facts-shell"));
        const transform = getComputedStyle(page).transform;
        let translateY = 0;
        if (transform && transform !== "none") {
          translateY = new DOMMatrixReadOnly(transform).m42;
        }
        updateScrollEffects(-translateY);
        if (elapsed < 6.5 && recorderAnimation.playState !== "finished") requestAnimationFrame(recorderFrame);
      };
      requestAnimationFrame(recorderFrame);
    };
    document.fonts.ready.then(() => requestAnimationFrame(startRecorder));
  } else {
    updateScrollEffects(window.scrollY);
  }
})();
