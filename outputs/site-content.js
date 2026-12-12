window.siteContentReady = (async () => {
  try {
    const response = await fetch("/api/content", { cache: "no-store" });
    if (!response.ok) return {};
    const values = await response.json();
    document.querySelectorAll("[data-cms-key]").forEach((element) => {
      const value = values[element.dataset.cmsKey];
      if (typeof value === "string") element.textContent = value;
    });
    return values;
  } catch {
    return {};
  }
})();

window.siteListingsReady = (async () => {
  const kind = document.querySelector(".destinations-page") ? "destinations" : document.querySelector(".packages-page") ? "packages" : "";
  if (!kind) return;
  try {
    const response = await fetch("/api/items/" + kind, { cache: "no-store" });
    if (!response.ok) return;
    const { items } = await response.json();
    const grid = document.querySelector(kind === "destinations" ? ".destination-listing-grid" : ".tour-listing-grid");
    if (!grid || !Array.isArray(items)) return;
    grid.replaceChildren();
    items.forEach((item, index) => {
      const card = document.createElement("article");
      card.className = "listing-card " + (kind === "destinations" ? "destination-listing-card" : "tour-listing-card");
      card.id = item.slug;
      card.dataset.filterCard = "";
      card.dataset.categories = (item.categories || []).join(" ");
      const imageWrap = document.createElement("div"); imageWrap.className = "listing-image";
      const image = document.createElement("img"); image.src = item.imageUrl; image.alt = item.imageAlt || item.name; image.loading = "lazy";
      const badge = document.createElement("span"); badge.textContent = kind === "destinations" ? (item.area || "SRI LANKA") : [item.duration,item.theme].filter(Boolean).join(" · ");
      imageWrap.append(image,badge);
      const copy = document.createElement("div"); copy.className = "listing-card-copy";
      const kicker = document.createElement("p"); kicker.className = "listing-kicker"; kicker.textContent = item.kicker || "SRI LANKA · MADE FOR YOU";
      const title = document.createElement("h3"); title.textContent = item.name;
      const description = document.createElement("p"); description.textContent = item.description;
      copy.append(kicker,title,description);
      if (kind === "packages") {
        const route = document.createElement("p"); route.className = "route-line"; route.textContent = item.routeLine || "SRI LANKA"; copy.append(route);
      }
      const link = document.createElement("a"); link.href = "quote.html?" + (kind === "destinations" ? "destination=" : "route=") + encodeURIComponent(item.slug);
      link.append(document.createTextNode(kind === "destinations" ? "PLAN A ROUTE " : "REQUEST A FREE QUOTE "));
      const arrow = document.createElement("span"); arrow.setAttribute("aria-hidden","true"); arrow.textContent = "↗"; link.append(arrow);
      copy.append(link); card.append(imageWrap,copy); grid.append(card);
    });
    const count = document.querySelector("#filter-count");
    if (count) count.textContent = items.length + (kind === "packages" ? " ROUTES" : " PLACES");
  } catch { /* Keep the built-in cards if the API is unavailable. */ }
})();
