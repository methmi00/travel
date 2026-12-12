const buildQuoteLink = (kind, item) => {
  const params = new URLSearchParams({ [kind === "packages" ? "route" : "destination"]: item.slug, startingPoint: item.name });
  return "quote.html?" + params.toString();
};

const listingImage = (item) => {
  const image = document.createElement("img");
  image.src = item.imageUrl;
  image.alt = item.imageAlt;
  image.loading = "lazy";
  return image;
};

const renderDestinationPage = (items) => {
  const grid = document.querySelector(".destination-listing-grid");
  if (!grid) return;
  grid.replaceChildren();
  items.forEach((item, index) => {
    const card = document.createElement("article");
    card.className = "listing-card destination-listing-card";
    card.id = item.slug;
    card.dataset.filterCard = "";
    card.dataset.categories = item.categories.join(" ");

    const imageWrap = document.createElement("div");
    imageWrap.className = "listing-image";
    imageWrap.append(listingImage(item));
    const area = document.createElement("span");
    area.textContent = item.area || String(index + 1).padStart(2, "0");
    imageWrap.append(area);

    const copy = document.createElement("div");
    copy.className = "listing-card-copy";
    const kicker = document.createElement("p");
    kicker.className = "listing-kicker";
    kicker.textContent = item.kicker;
    const title = document.createElement("h3");
    title.textContent = item.name;
    const description = document.createElement("p");
    description.textContent = item.description;
    const link = document.createElement("a");
    link.href = buildQuoteLink("destinations", item);
    link.append(document.createTextNode("PLAN A ROUTE "));
    const arrow = document.createElement("span");
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "↗";
    link.append(arrow);
    copy.append(kicker, title, description, link);
    card.append(imageWrap, copy);
    grid.append(card);
  });
};

const renderPackagePage = (items) => {
  const grid = document.querySelector(".tour-listing-grid");
  if (!grid) return;
  grid.replaceChildren();
  items.forEach((item, index) => {
    const card = document.createElement("article");
    card.className = "listing-card tour-listing-card";
    card.id = item.slug;
    card.dataset.filterCard = "";
    card.dataset.categories = item.categories.join(" ");

    const imageWrap = document.createElement("div");
    imageWrap.className = "listing-image";
    imageWrap.append(listingImage(item));
    const imageLabel = document.createElement("span");
    imageLabel.textContent = [item.duration, item.theme].filter(Boolean).join(" · ");
    imageWrap.append(imageLabel);

    const copy = document.createElement("div");
    copy.className = "listing-card-copy";
    const kicker = document.createElement("p");
    kicker.className = "listing-kicker";
    kicker.textContent = item.kicker;
    const title = document.createElement("h3");
    title.textContent = item.name;
    const description = document.createElement("p");
    description.textContent = item.description;
    const route = document.createElement("p");
    route.className = "route-line";
    route.textContent = item.routeLine;
    const link = document.createElement("a");
    link.href = buildQuoteLink("packages", item);
    link.append(document.createTextNode("REQUEST A FREE QUOTE "));
    const arrow = document.createElement("span");
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "↗";
    link.append(arrow);
    copy.append(kicker, title, description, route, link);
    card.append(imageWrap, copy);
    grid.append(card);
  });
};

const renderHomeDestinations = (items) => {
  const grid = document.querySelector("#destinations .destination-grid");
  if (!grid) return;
  grid.replaceChildren();
  items.slice(0, 4).forEach((item, index) => {
    const card = document.createElement("a");
    card.className = "destination-card" + (index === 0 || index === 3 ? " destination-wide" : "");
    card.href = "destinations.html#" + encodeURIComponent(item.slug);
    card.append(listingImage(item));
    const label = document.createElement("span");
    label.className = "destination-index";
    label.textContent = item.area || String(index + 1).padStart(2, "0");
    const name = document.createElement("span");
    name.className = "destination-name";
    name.append(document.createTextNode(item.name.toLocaleUpperCase()));
    const arrow = document.createElement("i");
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "↗";
    name.append(arrow);
    const caption = document.createElement("span");
    caption.className = "destination-caption";
    caption.textContent = item.kicker;
    card.append(label, name, caption);
    grid.append(card);
  });
};

const renderHomePackages = (items) => {
  const grid = document.querySelector("#packages .package-grid");
  if (!grid) return;
  grid.replaceChildren();
  items.slice(0, 3).forEach((item, index) => {
    const card = document.createElement("article");
    card.className = "package-card";
    card.style.setProperty("--card-delay", (index * 130) + "ms");
    const imageWrap = document.createElement("div");
    imageWrap.className = "package-image-wrap";
    imageWrap.append(listingImage(item));
    const number = document.createElement("span");
    number.className = "image-number";
    number.textContent = String(index + 1).padStart(2, "0") + " / " + item.theme;
    imageWrap.append(number);
    const meta = document.createElement("div");
    meta.className = "package-meta";
    const duration = document.createElement("span");
    duration.textContent = item.duration;
    const theme = document.createElement("span");
    theme.textContent = item.kicker;
    meta.append(duration, theme);
    const title = document.createElement("h3");
    title.className = "package-title";
    title.textContent = item.name.toLocaleUpperCase();
    const description = document.createElement("p");
    description.textContent = item.description;
    const link = document.createElement("a");
    link.href = buildQuoteLink("packages", item);
    link.className = "text-link";
    link.append(document.createTextNode("ASK ABOUT THIS ROUTE "));
    const arrow = document.createElement("span");
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "↗";
    link.append(arrow);
    card.append(imageWrap, meta, title, description, link);
    grid.append(card);
  });
};

window.siteListingsReady = (async () => {
  try {
    const isHome = Boolean(document.querySelector("#page-content"));
    const isDestinations = document.body.classList.contains("destinations-page");
    const isPackages = document.body.classList.contains("packages-page");
    if (!isHome && !isDestinations && !isPackages) return;
    const kinds = isHome ? ["destinations", "packages"] : [isDestinations ? "destinations" : "packages"];
    const results = await Promise.all(kinds.map(async (kind) => {
      const response = await fetch("/api/items/" + kind, { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load website listings.");
      const result = await response.json();
      return [kind, result.items];
    }));
    const listings = Object.fromEntries(results);
    if (isHome) {
      renderHomeDestinations(listings.destinations);
      renderHomePackages(listings.packages);
    } else if (isDestinations) {
      renderDestinationPage(listings.destinations);
    } else {
      renderPackagePage(listings.packages);
    }
    return listings;
  } catch {
    return {};
  }
})();
