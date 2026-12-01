const storageKey = "malawi-connect-demo-listings-v1";
let listings = loadListings();
let currentView = "pending";
let searchQuery = "";

function loadListings() {
  try {
    const saved = localStorage.getItem(storageKey);
    if (!saved) return [];
    return JSON.parse(saved).map(item => item.status ? item : { ...item, status: "approved" });
  } catch (error) {
    return [];
  }
}

function saveListings() {
  localStorage.setItem(storageKey, JSON.stringify(listings));
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[character]));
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
    const haystack = [item.name, item.category, item.location, item.description, item.person, item.phone].join(" ").toLowerCase();
    return !query || haystack.includes(query);
  });

  const rows = document.getElementById("listingRows");
  rows.innerHTML = visible.map(item => `
    <article class="listing-row">
      <div class="business-cell">
        <img src="${escapeHTML(item.image)}" alt="" onerror="this.src='https://images.unsplash.com/photo-1521737711867-e3b97375f902?w=100&auto=format&fit=crop&q=80'">
        <div><b>${escapeHTML(item.name)}</b><small>${escapeHTML(item.phone || "No phone")}</small></div>
      </div>
      <span>${escapeHTML(item.category)}</span>
      <span>${escapeHTML(item.location)}</span>
      <span class="status ${escapeHTML(item.status)}">${escapeHTML(item.status)}</span>
      <div class="actions">
        ${item.status === "pending" ? `
          <button class="approve" data-action="approved" data-id="${item.id}" title="Approve"><i class="fa-solid fa-check"></i> Approve</button>
          <button class="reject" data-action="rejected" data-id="${item.id}" title="Reject"><i class="fa-solid fa-xmark"></i> Reject</button>
        ` : `
          <button data-action="pending" data-id="${item.id}" title="Move to pending"><i class="fa-solid fa-clock"></i> Pending</button>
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

document.getElementById("listingRows").addEventListener("click", event => {
  const button = event.target.closest("[data-action]");
  if (!button) return;
  const id = Number(button.dataset.id);
  const status = button.dataset.action;
  const item = listings.find(listing => listing.id === id);
  if (!item) return;
  item.status = status;
  if (status === "approved") item.verified = false;
  saveListings();
  updateStats();
  renderListings();
  showToast(status === "approved" ? `${item.name} approved` : status === "rejected" ? `${item.name} rejected` : `${item.name} moved to pending`);
});

updateStats();
setView("pending");
