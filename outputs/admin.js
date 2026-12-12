(() => {
  const loginView = document.querySelector("#login-view");
  const dashboardView = document.querySelector("#dashboard-view");
  const loginForm = document.querySelector("#login-form");
  const loginStatus = document.querySelector("#login-status");
  const logoutButton = document.querySelector("#logout-button");
  const contentForm = document.querySelector("#content-form");
  const contentGroups = document.querySelector("#content-groups");
  const contentStatus = document.querySelector("#content-status");
  const requestStatus = document.querySelector("#request-status");
  const requestList = document.querySelector("#request-list");
  const recentRequests = document.querySelector("#recent-requests");
  let requests = [];
  let requestCounts = { all: 0, new: 0, quote: 0, contact: 0 };
  let activeKind = "all";
  let listingKind = "destinations";
  let listingItems = [];
  let expandedListingSlug = null;

  const setMessage = (element, message, isError = false) => {
    element.textContent = message;
    element.classList.toggle("is-error", isError);
  };

  const api = async (path, options = {}) => {
    let response;
    try {
      response = await fetch(path, {
        credentials: "same-origin",
        ...options,
        headers: {
          ...(options.body ? { "Content-Type": "application/json" } : {}),
          ...(options.headers || {})
        }
      });
    } catch {
      throw new Error("Could not reach the website server. Start the local server and try again.");
    }
    let result = {};
    try { result = await response.json(); } catch { /* keep the generic response */ }
    if (!response.ok) {
      const error = new Error(result.error || "Something went wrong. Please try again.");
      error.status = response.status;
      throw error;
    }
    return result;
  };

  const showDashboard = async () => {
    loginView.hidden = true;
    dashboardView.hidden = false;
    logoutButton.hidden = false;
    document.querySelector("#today-label").textContent = new Intl.DateTimeFormat(undefined, {
      weekday: "long", month: "long", day: "numeric"
    }).format(new Date());
    await Promise.all([loadContent(), loadRequests(), loadListings()]);
  };

  const showLogin = () => {
    dashboardView.hidden = true;
    loginView.hidden = false;
    logoutButton.hidden = true;
  };

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = loginForm.querySelector("button[type=submit]");
    const password = document.querySelector("#portal-password").value;
    button.disabled = true;
    setMessage(loginStatus, "Signing in…");
    try {
      await api("/api/admin/login", { method: "POST", body: JSON.stringify({ password }) });
      document.querySelector("#portal-password").value = "";
      setMessage(loginStatus, "");
      await showDashboard();
    } catch (error) {
      setMessage(loginStatus, error.message, true);
    } finally {
      button.disabled = false;
    }
  });

  logoutButton.addEventListener("click", async () => {
    try { await api("/api/admin/logout", { method: "POST", body: "{}" }); } catch { /* clear the local view anyway */ }
    requests = [];
    showLogin();
  });

  const portalTabs = [...document.querySelectorAll("[data-portal-view]")];
  const selectView = (view) => {
    portalTabs.forEach((tab) => {
      const selected = tab.dataset.portalView === view;
      tab.classList.toggle("is-active", selected);
      tab.setAttribute("aria-selected", String(selected));
    });
    document.querySelectorAll("[data-view-panel]").forEach((panel) => {
      panel.hidden = panel.dataset.viewPanel !== view;
    });
  };
  portalTabs.forEach((tab) => tab.addEventListener("click", () => selectView(tab.dataset.portalView)));
  document.querySelectorAll("[data-open-requests]").forEach((button) => button.addEventListener("click", () => selectView("requests")));

  const listingContainer = document.querySelector("#listing-items");
  const listingStatus = document.querySelector("#listing-status");
  const renderListingItems = () => {
    listingContainer.replaceChildren();
    listingItems.forEach((item, index) => {
      const card = document.createElement("details");
      card.className = "content-group listing-edit-card";
      card.open = item.slug === expandedListingSlug;
      card.addEventListener("toggle", () => {
        if (card.open) expandedListingSlug = item.slug;
        else if (expandedListingSlug === item.slug) expandedListingSlug = null;
      });
      const summary = document.createElement("summary");
      const title = document.createElement("span");
      title.className = "content-group-title";
      title.textContent = item.name || "New listing";
      summary.append(title);
      const body = document.createElement("div");
      body.className = "content-group-body";
      const fields = listingKind === "destinations"
        ? [["name","Destination name"],["slug","Page address"],["area","Region label"],["kicker","Card eyebrow"],["description","Description"],["imageUrl","Photo URL"],["imageAlt","Photo description"],["categories","Filter category · culture, highlands, coast, wildlife"]]
        : [["name","Package name"],["slug","Page address"],["duration","Trip length"],["theme","Trip theme"],["kicker","Card eyebrow"],["description","Description"],["routeLine","Route stops"],["imageUrl","Photo URL"],["imageAlt","Photo description"],["categories","Filter category · short, classic, extended"]];
      fields.forEach(([key,label]) => {
        if (key === "duration" && listingKind !== "packages") return;
        const wrap = document.createElement("div"); wrap.className = "content-field" + (["description","imageUrl","imageAlt","routeLine"].includes(key)?" wide-field":"");
        const inputLabel = document.createElement("label"); inputLabel.textContent = label;
        const input = document.createElement(["description","routeLine"].includes(key) ? "textarea" : "input");
        input.value = Array.isArray(item[key]) ? item[key].join(", ") : (item[key] || ""); input.maxLength = key === "description" ? 600 : 1000;
        input.addEventListener("input", () => { item[key] = key === "categories" ? input.value.split(",").map(value => value.trim()).filter(Boolean) : input.value; if (key === "name") title.textContent = input.value || "New listing"; });
        wrap.append(inputLabel,input); body.append(wrap);
      });
      const remove = document.createElement("button"); remove.type = "button"; remove.className = "quiet-button"; remove.textContent = "Remove listing";
      remove.addEventListener("click", () => { listingItems.splice(index,1); renderListingItems(); });
      body.append(remove); card.append(summary,body); listingContainer.append(card);
    });
  };
  const loadListings = async () => {
    try {
      const result = await api("/api/admin/items/" + listingKind); listingItems = result.items; renderListingItems();
      document.querySelector("#listing-total").textContent = listingItems.length + (listingItems.length === 1 ? " LISTING" : " LISTINGS");
      document.querySelector("#listing-kind-description").textContent = listingKind === "packages" ? "Routes and experiences offered to travelers." : "Places travelers can visit in Sri Lanka.";
    }
    catch(error) { setMessage(listingStatus,error.message,true); }
  };
  document.querySelectorAll("[data-list-kind]").forEach(button => button.addEventListener("click", () => {
    listingKind = button.dataset.listKind;
    setMessage(listingStatus, "");
    document.querySelectorAll("[data-list-kind]").forEach(tab => tab.classList.toggle("is-active",tab===button));
    document.querySelector("#add-listing").innerHTML = "<span aria-hidden=\"true\">＋</span> Add " + (listingKind === "packages" ? "tour package" : "destination");
    loadListings();
  }));
  document.querySelector("#add-listing").addEventListener("click", () => {
    const newItem = listingKind === "destinations"
      ? {slug:"new-place-"+Date.now(),name:"",area:"",kicker:"",description:"",imageUrl:"https://images.unsplash.com/photo-1559038331-02f4bae92a3d?auto=format&fit=crop&w=1000&q=84",imageAlt:"",categories:["culture"]}
      : {slug:"new-route-"+Date.now(),name:"",duration:"7 DAYS",theme:"SRI LANKA",kicker:"",description:"",routeLine:"",imageUrl:"https://images.unsplash.com/photo-1559038331-02f4bae92a3d?auto=format&fit=crop&w=1000&q=84",imageAlt:"",categories:["classic"]};
    listingItems.unshift(newItem);
    expandedListingSlug = newItem.slug;
    renderListingItems();
    listingContainer.querySelector(".listing-edit-card input")?.focus();
    listingContainer.querySelector(".listing-edit-card")?.scrollIntoView({behavior:"smooth",block:"center"});
    setMessage(listingStatus, "");
  });
  document.querySelector("#save-listings").addEventListener("click", async event => {
    const button=event.currentTarget; button.disabled=true; setMessage(listingStatus,"Saving listings…");
    try { await api("/api/admin/items/"+listingKind,{method:"PUT",body:JSON.stringify({items:listingItems})}); await loadListings(); setMessage(listingStatus,"Saved. The public listing page now has these changes."); }
    catch(error) { setMessage(listingStatus,error.message,true); }
    finally { button.disabled=false; }
  });

  const loadContent = async () => {
    contentGroups.replaceChildren();
    const loading = document.createElement("p");
    loading.className = "loading-copy";
    loading.textContent = "Loading your editable content…";
    contentGroups.append(loading);
    try {
      const response = await api("/api/admin/content");
      contentGroups.replaceChildren();
      response.groups.forEach((group, groupIndex) => {
        const section = document.createElement("details");
        section.className = "content-group";
        if (groupIndex === 0) section.open = true;
        const summary = document.createElement("summary");
        const titleWrap = document.createElement("span");
        const title = document.createElement("span");
        title.className = "content-group-title";
        title.textContent = group.title;
        const description = document.createElement("span");
        description.className = "content-group-description";
        description.textContent = group.description;
        titleWrap.append(title, description);
        summary.append(titleWrap);
        const body = document.createElement("div");
        body.className = "content-group-body";
        group.fields.forEach((field, fieldIndex) => {
          const fieldWrap = document.createElement("div");
          fieldWrap.className = "content-field" + (field.multiline ? " wide-field" : "");
          const id = "cms-field-" + groupIndex + "-" + fieldIndex;
          const label = document.createElement("label");
          label.htmlFor = id;
          label.textContent = field.label;
          const input = document.createElement(field.multiline ? "textarea" : "input");
          input.id = id;
          input.dataset.contentKey = field.key;
          input.maxLength = field.limit;
          input.value = field.value;
          if (!field.multiline) input.type = "text";
          if (field.multiline) input.rows = 3;
          fieldWrap.append(label, input);
          if (field.help) {
            const help = document.createElement("small");
            help.textContent = field.help;
            fieldWrap.append(help);
          }
          body.append(fieldWrap);
        });
        section.append(summary, body);
        contentGroups.append(section);
      });
      setMessage(contentStatus, "Your current website copy is loaded.");
    } catch (error) {
      contentGroups.replaceChildren();
      setMessage(contentStatus, error.message, true);
    }
  };

  contentForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = contentForm.querySelector("button[type=submit]");
    const values = {};
    contentForm.querySelectorAll("[data-content-key]").forEach((input) => {
      values[input.dataset.contentKey] = input.value;
    });
    button.disabled = true;
    setMessage(contentStatus, "Saving your website copy…");
    try {
      await api("/api/admin/content", { method: "PUT", body: JSON.stringify({ values }) });
      setMessage(contentStatus, "Saved. Your public pages will show the new copy when refreshed.");
    } catch (error) {
      setMessage(contentStatus, error.message, true);
    } finally {
      button.disabled = false;
    }
  });

  const formatDate = (iso) => {
    const value = new Date(iso);
    return Number.isNaN(value.valueOf()) ? iso : new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium", timeStyle: "short"
    }).format(value);
  };

  const humanize = (value) => value.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/\b\w/g, (letter) => letter.toUpperCase());
  const friendlyLabel = (key) => ({
    fullName: "Name", name: "Name", email: "Email", arrival: "Arrival date", departure: "Departure date",
    guests: "Guests", children: "Children", rooms: "Rooms", roomType: "Room arrangement",
    roomNotes: "Room notes", accommodation: "Accommodation", interests: "Interests", phone: "Phone / WhatsApp",
    country: "Country", notes: "Additional notes", startingPoint: "Starting point", interest: "Travel interest",
    message: "Message"
  }[key] || humanize(key));

  const createRequestCard = (item) => {
    const card = document.createElement("article");
    card.className = "request-card";

    const header = document.createElement("div");
    header.className = "request-card-header";
    const client = document.createElement("div");
    client.className = "request-client";
    const name = document.createElement("strong");
    name.textContent = item.name || "Unnamed request";
    const email = document.createElement("a");
    email.href = "mailto:" + item.email;
    email.textContent = item.email;
    client.append(name, email);
    if (item.payload.phone) {
      const phone = document.createElement("a");
      phone.href = "tel:" + item.payload.phone.replace(/[^\d+]/g, "");
      phone.textContent = item.payload.phone;
      client.append(phone);
    }

    const meta = document.createElement("div");
    meta.className = "request-meta";
    const type = document.createElement("span");
    type.className = "request-kind-pill";
    type.textContent = item.kind === "quote" ? "Quote request" : "Contact note";
    const statusPill = document.createElement("span");
    statusPill.className = "request-status-pill status-" + item.status;
    statusPill.textContent = item.status;
    const received = document.createElement("time");
    received.className = "request-date";
    received.dateTime = item.receivedAt;
    received.textContent = formatDate(item.receivedAt);
    meta.append(type, statusPill, received);
    header.append(client, meta);

    const details = document.createElement("details");
    details.className = "request-details";
    const summary = document.createElement("summary");
    summary.textContent = "View request details";
    const grid = document.createElement("dl");
    grid.className = "request-detail-grid";
    Object.entries(item.payload).forEach(([key, value]) => {
      if (key === "email" || key === "name" || key === "fullName" || value === "" || value === null || value === undefined) return;
      const entry = document.createElement("div");
      const term = document.createElement("dt");
      term.textContent = friendlyLabel(key);
      const description = document.createElement("dd");
      description.textContent = Array.isArray(value) ? (value.length ? value.join(" · ") : "Not specified") : String(value);
      entry.append(term, description);
      grid.append(entry);
    });
    details.append(summary, grid);

    const management = document.createElement("div");
    management.className = "request-management";
    const statusLabel = document.createElement("label");
    statusLabel.textContent = "Follow-up status";
    const select = document.createElement("select");
    select.dataset.requestStatus = "";
    [["new", "New"], ["contacted", "Contacted"], ["archived", "Archived"]].forEach(([value, labelText]) => {
      const option = document.createElement("option");
      option.value = value;
      option.textContent = labelText;
      option.selected = item.status === value;
      select.append(option);
    });
    statusLabel.append(select);

    const noteLabel = document.createElement("label");
    noteLabel.textContent = "Private follow-up note";
    const note = document.createElement("textarea");
    note.rows = 1;
    note.maxLength = 2000;
    note.placeholder = "Add a reminder for your team…";
    note.value = item.internalNote || "";
    note.dataset.requestNote = "";
    noteLabel.append(note);

    const saveButton = document.createElement("button");
    saveButton.className = "save-request-button";
    saveButton.type = "button";
    saveButton.textContent = "Save updates";
    const saveMessage = document.createElement("p");
    saveMessage.className = "form-message request-save-message";
    saveMessage.setAttribute("role", "status");
    management.append(statusLabel, noteLabel, saveButton, saveMessage);
    saveButton.addEventListener("click", async () => {
      saveButton.disabled = true;
      saveMessage.textContent = "Saving…";
      try {
        await api("/api/admin/inquiries/" + item.id, {
          method: "PATCH",
          body: JSON.stringify({ status: select.value, internalNote: note.value })
        });
        saveMessage.textContent = "Saved.";
        await loadRequests();
      } catch (error) {
        saveMessage.textContent = error.message;
        saveMessage.classList.add("is-error");
      } finally {
        saveButton.disabled = false;
      }
    });

    card.append(header, details, management);
    return card;
  };

  const renderRecent = () => {
    recentRequests.replaceChildren();
    const latest = requests.slice(0, 5);
    if (!latest.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = "No requests yet. New quote requests and contact notes will appear here.";
      recentRequests.append(empty);
      return;
    }
    latest.forEach((item) => {
      const row = document.createElement("div");
      row.className = "recent-request-item";
      const copy = document.createElement("div");
      const name = document.createElement("strong");
      name.textContent = item.name || "Unnamed request";
      const date = document.createElement("small");
      date.textContent = formatDate(item.receivedAt) + " · " + (item.kind === "quote" ? "Quote request" : "Contact note");
      copy.append(name, date);
      const status = document.createElement("span");
      status.className = "request-status-pill status-" + item.status;
      status.textContent = item.status;
      row.append(copy, status);
      recentRequests.append(row);
    });
  };

  const renderRequests = () => {
    const query = document.querySelector("#request-search").value.trim().toLowerCase();
    const visible = requests.filter((item) => {
      const matchesKind = activeKind === "all" || item.kind === activeKind;
      const haystack = JSON.stringify([item.name, item.email, item.payload]).toLowerCase();
      return matchesKind && (!query || haystack.includes(query));
    });
    requestList.replaceChildren();
    if (!visible.length) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.textContent = requests.length ? "No requests match this search." : "Your inbox is clear. Submitted forms will appear here.";
      requestList.append(empty);
      return;
    }
    visible.forEach((item) => requestList.append(createRequestCard(item)));
  };

  const loadRequests = async () => {
    setMessage(requestStatus, "Refreshing your inbox…");
    try {
      const response = await api("/api/admin/inquiries?kind=all");
      requests = response.items;
      requestCounts = response.counts;
      document.querySelector("#all-count").textContent = requestCounts.all;
      document.querySelector("#new-count").textContent = requestCounts.new;
      document.querySelector("#quote-count").textContent = requestCounts.quote;
      document.querySelector("#contact-count").textContent = requestCounts.contact;
      document.querySelector("#tab-new-count").textContent = requestCounts.new;
      renderRecent();
      renderRequests();
      setMessage(requestStatus, "Inbox is up to date.");
    } catch (error) {
      setMessage(requestStatus, error.message, true);
      requestList.replaceChildren();
    }
  };

  document.querySelectorAll("[data-request-kind]").forEach((button) => {
    button.addEventListener("click", () => {
      activeKind = button.dataset.requestKind;
      document.querySelectorAll("[data-request-kind]").forEach((filter) => {
        const selected = filter === button;
        filter.classList.toggle("is-active", selected);
        filter.setAttribute("aria-pressed", String(selected));
      });
      renderRequests();
    });
  });
  document.querySelector("#request-search").addEventListener("input", renderRequests);
  document.querySelector("#refresh-requests").addEventListener("click", loadRequests);

  api("/api/admin/session").then(showDashboard).catch(() => showLogin());
})();
