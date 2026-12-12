(async () => {
  if (window.siteContentReady) await window.siteContentReady;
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
  searchPanel.addEventListener("submit", (event) => {
    event.preventDefault();
    const term = searchPanel.querySelector("input").value.trim();
    if (term) window.location.href = "destinations.html?search=" + encodeURIComponent(term);
  });

  const form = document.querySelector("#full-quote-form");
  const arrival = document.querySelector("#arrival");
  const departure = document.querySelector("#departure");
  const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  arrival.min = today;
  departure.min = today;
  arrival.addEventListener("change", () => {
    departure.min = arrival.value || today;
    if (departure.value && departure.value < departure.min) departure.value = "";
  });

  const params = new URLSearchParams(location.search);
  const arrivalParam = params.get("arrival");
  const departureParam = params.get("departure");
  if (arrivalParam) arrival.value = arrivalParam;
  if (departureParam) departure.value = departureParam;
  departure.min = arrival.value || today;
  if (departure.value && departure.value < departure.min) departure.value = "";

  const guestsParam = params.get("guests") || params.get("travelers");
  if (guestsParam) {
    const parsedGuests = guestsParam.match(/\d+/);
    document.querySelector("#guests").value = parsedGuests ? parsedGuests[0] : 1;
  }

  const style = params.get("style");
  const interestMap = {
    "Culture & highlands": ["Culture & heritage", "Hill country"],
    "Wildlife & wilderness": ["Wildlife"],
    "Southern coast": ["Beaches"],
    "A little of everything": ["Culture & heritage", "Wildlife", "Hill country", "Beaches", "Food & local life", "Adventure", "Scenic railways", "Slow travel"]
  };
  (interestMap[style] || []).forEach((interest) => {
    const checkbox = [...document.querySelectorAll('input[name="interests"]')].find((item) => item.value === interest);
    if (checkbox) checkbox.checked = true;
  });

  const routeNames = {
    "island-in-layers": "The Island in Layers",
    "wild-heart": "Follow the Wild",
    "coast-country": "Coast & Country",
    "tea-trails": "Tea Trail Pause",
    "southern-light": "Southern Light",
    "grand-island": "Grand Island Loop"
  };
  const destinationNames = {
    sigiriya: "Sigiriya & Dambulla",
    kandy: "Kandy",
    ella: "Ella",
    "nuwara-eliya": "Nuwara Eliya",
    galle: "Galle",
    yala: "Yala & the wild south"
  };
  const routeKey = params.get("route");
  const destinationKey = params.get("destination");
  const startName = params.get("startingPoint") || routeNames[routeKey] || destinationNames[destinationKey] || "";
  if (startName) {
    document.querySelector("#starting-point").hidden = false;
    document.querySelector("#starting-point-name").textContent = startName;
    document.querySelector("#starting-point-value").value = startName;
  }

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const data = new FormData(form);
    const guestCount = data.get("guests");
    const interests = data.getAll("interests");
    const tripName = startName ? startName : "A tailor-made Sri Lanka journey";
    const interestText = interests.length ? interests.join(" · ") : "Interests to be decided";
    const status = document.querySelector("#quote-submit-status");
    const submitButton = form.querySelector(".quote-submit");
    const buttonLabel = submitButton.firstChild.textContent;
    const payload = {
      arrival: data.get("arrival"),
      departure: data.get("departure"),
      guests: data.get("guests"),
      children: data.get("children"),
      rooms: data.get("rooms"),
      roomType: data.get("roomType"),
      roomNotes: data.get("roomNotes"),
      accommodation: data.get("accommodation"),
      interests,
      fullName: data.get("fullName"),
      email: data.get("email"),
      phone: data.get("phone"),
      country: data.get("country"),
      notes: data.get("notes"),
      startingPoint: data.get("startingPoint")
    };

    submitButton.disabled = true;
    submitButton.firstChild.textContent = "SENDING YOUR REQUEST ";
    status.textContent = "Sending your trip request…";
    try {
      const response = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Unable to send your request.");
      document.querySelector("#preview-summary").textContent =
        tripName + " · " + guestCount + (Number(guestCount) === 1 ? " guest" : " guests") + " · " + interestText;
      document.querySelector("#quote-preview").hidden = false;
      status.textContent = "Your request has been sent to Nehar Travels.";
      document.querySelector("#quote-preview").scrollIntoView({ behavior: "smooth", block: "nearest" });
    } catch (error) {
      status.textContent = error instanceof TypeError
        ? "We couldn’t reach the server. Please try again or contact us on WhatsApp."
        : (error.message || "We couldn’t send your request. Please try again.");
    } finally {
      submitButton.disabled = false;
      submitButton.firstChild.textContent = buttonLabel;
    }
  });
})();
