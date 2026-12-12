(async () => {
  if (window.siteContentReady) await window.siteContentReady;
  if (window.siteListingsReady) await window.siteListingsReady;
  const menuButton = document.querySelector(".menu-trigger");
  const searchButton = document.querySelector(".search-trigger");
  const menuPanel = document.querySelector("#menu-panel");
  const searchPanel = document.querySelector("#search-panel");
  const setPanel = (button, panel, open) => {
    button.setAttribute("aria-expanded", String(open));
    panel.hidden = !open;
  };

  menuButton.addEventListener("click", () => {
    const open = menuButton.getAttribute("aria-expanded") !== "true";
    setPanel(searchButton, searchPanel, false);
    setPanel(menuButton, menuPanel, open);
  });
  searchButton.addEventListener("click", () => {
    const open = searchButton.getAttribute("aria-expanded") !== "true";
    setPanel(menuButton, menuPanel, false);
    setPanel(searchButton, searchPanel, open);
    if (open) searchPanel.querySelector("input").focus();
  });
  document.querySelectorAll(".nav-panel a").forEach((link) => {
    link.addEventListener("click", () => setPanel(menuButton, menuPanel, false));
  });

  const cards = [...document.querySelectorAll("[data-filter-card]")];
  const filterButtons = [...document.querySelectorAll(".filter-button")];
  const count = document.querySelector("#filter-count");
  const noResults = document.querySelector("#no-results");
  const status = document.querySelector(".page-search-status");
  const searchInput = document.querySelector("#site-search");
  let activeFilter = "all";
  let activeQuery = "";

  const applyFilters = () => {
    let visible = 0;
    cards.forEach((card) => {
      const categories = (card.dataset.categories || "").split(/\s+/);
      const categoryMatch = activeFilter === "all" || categories.includes(activeFilter);
      const searchMatch = !activeQuery || card.textContent.toLowerCase().includes(activeQuery);
      card.hidden = !(categoryMatch && searchMatch);
      if (!card.hidden) visible += 1;
    });
    if (count) count.textContent = visible + (document.body.classList.contains("packages-page") ? " ROUTES" : " PLACES");
    if (noResults) noResults.hidden = visible > 0;
    if (status && activeQuery) {
      status.textContent = visible ? visible + " matching result" + (visible === 1 ? "" : "s") : "No matches on this page";
    }
  };

  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeFilter = button.dataset.filter;
      filterButtons.forEach((item) => {
        const selected = item === button;
        item.classList.toggle("is-active", selected);
        item.setAttribute("aria-pressed", String(selected));
      });
      applyFilters();
    });
  });

  searchPanel.addEventListener("submit", (event) => {
    event.preventDefault();
    activeQuery = searchInput.value.trim().toLowerCase();
    activeFilter = "all";
    filterButtons.forEach((item) => {
      const selected = item.dataset.filter === "all";
      item.classList.toggle("is-active", selected);
      item.setAttribute("aria-pressed", String(selected));
    });
    applyFilters();
    setPanel(searchButton, searchPanel, false);
    document.querySelector(".page-listing-section").scrollIntoView({ behavior: "smooth" });
  });

  const query = new URLSearchParams(location.search).get("search");
  if (query && searchInput) {
    searchInput.value = query;
    activeQuery = query.trim().toLowerCase();
    applyFilters();
    document.querySelector(".page-listing-section").scrollIntoView({ behavior: "smooth" });
  }

  const revealTargets = document.querySelectorAll(".page-section-heading, .filter-bar, .listing-card, .page-cta-card");
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("page-in");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: .12 });
    revealTargets.forEach((item) => observer.observe(item));
  } else {
    revealTargets.forEach((item) => item.classList.add("page-in"));
  }
})();
