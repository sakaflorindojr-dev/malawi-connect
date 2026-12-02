let listings = [];
let currentView = "pending";
let searchQuery = "";

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[character]));
}

function showToast(message) {
  const toast = document.getElementById("adminToast");
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2600);
}

function updateStats() {
  const counts = {
    pending: listings.filter(item => item.status === "pending").length,
    approved: listings.filter(item => item.status === "approved").length,
    rejected: listings.filter(item => item.status === "rejected").length
  };
  document.getElementById("pendingCount").textContent = counts.pending;
  document.getElementById("pendingStat").textContent = counts.pending;
  document.getElementById("approvedStat").textContent = counts.approved;
  document.getElementById("rejectedStat").textContent = counts.rejected;
  document.getElementById("totalStat").textContent = listings.length;
}

function renderListings() {
  const query = searchQuery.trim().toLowerCase();
  const visible = listings.filter(item => {
    if (item.status !== currentView) return false;
    const haystack = [item.name, item.category, item.location, item.description, item.person, item.phone]
      .join(" ")
      .toLowerCase();
    return !query || haystack.includes(query);
  });

  const rows = document.getElementById("listingRows");
  rows.innerHTML = visible.map(item => `
    <article class="listing-row">
      <div class="business-cell">
        <img src="${escapeHTML(item.image)}" alt="">
        <div><b>${escapeHTML(item.name)}</b><small>${escapeHTML(item.phone || "No phone")}</small></div>
      </div>
      <span>${escapeHTML(item.category)}</span>
      <span>${escapeHTML(item.location)}</span>
      <span class="status ${escapeHTML(item.status)}">${escapeHTML(item.status)}</span>
      <div class="actions">
        ${item.status === "pending" ? `
          <button class="approve" data-action="approved" data-id="${escapeHTML(item.id)}" title="Approve"><i class="fa-solid fa-check"></i> Approve</button>
          <button class="reject" data-action="rejected" data-id="${escapeHTML(item.id)}" title="Reject"><i class="fa-solid fa-xmark"></i> Reject</button>
        ` : `
          <button data-action="pending" data-id="${escapeHTML(item.id)}" title="Move to pending"><i class="fa-solid fa-clock"></i> Pending</button>
        `}
      </div>
    </article>
  `).join("");

  document.getElementById("adminEmpty").classList.toggle("hidden", visible.length !== 0);
}

function setView(view) {
  currentView = view;
  document.querySelectorAll(".side-link").forEach(button => button.classList.toggle("active", button.dataset.view === view));
  const titles = {
    pending: ["Pending applications", "Review and approve new business registrations."],
    approved: ["Approved businesses", "Listings currently visible in the public directory."],
    rejected: ["Rejected applications", "Listings that are not visible in the public directory."]
  };
  document.getElementById("pageTitle").textContent = view === "pending" ? "Business approvals" : `${view[0].toUpperCase()}${view.slice(1)} businesses`;
  document.getElementById("panelTitle").textContent = titles[view][0];
  document.getElementById("panelDescription").textContent = titles[view][1];
  renderListings();
}

document.querySelectorAll(".side-link").forEach(button => {
  button.addEventListener("click", () => setView(button.dataset.view));
});

document.getElementById("adminSearch").addEventListener("input", event => {
  searchQuery = event.target.value;
  renderListings();
});

document.getElementById("listingRows").addEventListener("click", async event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;

  button.disabled = true;
  try {
    await MalawiConnectApi.request(`/api/admin/listings/${encodeURIComponent(button.dataset.id)}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status: button.dataset.action })
    });
    const result = await MalawiConnectApi.request("/api/admin/listings");
    listings = result.listings;
    updateStats();
    renderListings();
    const item = listings.find(listing => String(listing.id) === button.dataset.id);
    showToast(item ? `${item.name} ${button.dataset.action}` : "Listing status updated.");
  } catch (error) {
    button.disabled = false;
    showToast(error.message);
  }
});

document.getElementById("listingRows").addEventListener("error", event => {
  if (event.target instanceof HTMLImageElement && !event.target.dataset.imageFallback) {
    event.target.dataset.imageFallback = "true";
    event.target.src = "https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=100&auto=format&fit=crop&q=80";
  }
}, true);

document.getElementById("adminLogoutBtn").addEventListener("click", async event => {
  event.currentTarget.disabled = true;
  try {
    await MalawiConnectApi.request("/api/auth/logout", { method: "POST" });
    window.location.replace("/");
  } catch (error) {
    event.currentTarget.disabled = false;
    showToast(error.message);
  }
});

async function initializeAdmin() {
  try {
    const { user } = await MalawiConnectApi.request("/api/auth/me");
    if (!user || user.role !== "admin") {
      window.location.replace("/");
      return;
    }

    document.getElementById("adminName").textContent = user.name;
    document.getElementById("adminEmail").textContent = user.email;
    document.getElementById("adminInitials").textContent = user.name
      .split(/\s+/)
      .slice(0, 2)
      .map(part => part[0])
      .join("")
      .toUpperCase();

    const result = await MalawiConnectApi.request("/api/admin/listings");
    listings = result.listings;
    updateStats();
    setView(currentView);
  } catch (error) {
    showToast(error.message);
  }
}

initializeAdmin();
