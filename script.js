// ==========================================
// CAMPUS LOST & FOUND PORTAL
// Plain JavaScript + Local Storage
// ==========================================

const USERS_KEY = "lf_users";
const ITEMS_KEY = "lf_items";
const CLAIMS_KEY = "lf_claims";
const SESSION_KEY = "lf_session";
const SEEDED_KEY = "lf_seeded";

const CATEGORIES = {
    "Electronics": "🎧",
    "ID Cards": "🪪",
    "Books & Notes": "📚",
    "Bags": "🎒",
    "Keys": "🔑",
    "Wallets": "👛",
    "Bottles": "🧴",
    "Clothing": "🧥",
    "Accessories": "⌚",
    "Other": "📦"
};

const CARD_COLOURS = ["#E3F0FF", "#EEE9FF", "#E0F6EC", "#FFEADF", "#FFE6EF", "#FFF6D9"];

let currentUser = null;
let currentView = "all";

// ---------- ELEMENTS ----------

const authScreen = document.getElementById("authScreen");
const appScreen = document.getElementById("appScreen");
const loginForm = document.getElementById("loginForm");
const signupForm = document.getElementById("signupForm");
const authMessage = document.getElementById("authMessage");

const contentArea = document.getElementById("contentArea");
const toolbar = document.getElementById("toolbar");
const searchInput = document.getElementById("searchInput");
const categoryFilter = document.getElementById("categoryFilter");

const itemModal = document.getElementById("itemModal");
const itemForm = document.getElementById("itemForm");
const itemImage = document.getElementById("itemImage");
const imagePreview = document.getElementById("imagePreview");

const detailModal = document.getElementById("detailModal");
const detailBody = document.getElementById("detailBody");

const profileModal = document.getElementById("profileModal");
const profileForm = document.getElementById("profileForm");

let uploadedImage = "";

// ---------- STORAGE HELPERS ----------

function load(key) {
    try {
        return JSON.parse(localStorage.getItem(key)) || [];
    } catch (error) {
        return [];
    }
}

function save(key, data) {
    try {
        localStorage.setItem(key, JSON.stringify(data));
        return true;
    } catch (error) {
        showToast("Storage is full. Try a smaller photo.");
        return false;
    }
}

function makeId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function findUser(email) {
    return load(USERS_KEY).find(user => user.email === email);
}

// ---------- SAMPLE DATA (first visit only) ----------

function seedData() {
    if (localStorage.getItem(SEEDED_KEY)) return;

    const users = [
        { name: "Campus Admin", email: "admin@campus.edu", phone: "0000000000",
          department: "Administration", password: "admin123", role: "admin" },
        { name: "Priya Sharma", email: "priya@campus.edu", phone: "9876543210",
          department: "Computer Science", password: "priya123", role: "student" },
        { name: "Rahul Mehta", email: "rahul@campus.edu", phone: "9123456780",
          department: "Mechanical", password: "rahul123", role: "student" }
    ];

    const today = new Date();
    const daysAgo = n => new Date(today - n * 86400000).toISOString().slice(0, 10);

    const items = [
        { type: "lost", name: "Black Wireless Earbuds", category: "Electronics",
          description: "Black case with a small sticker of a cat on the lid.",
          location: "Central Library, 2nd floor", date: daysAgo(1), ownerEmail: "priya@campus.edu" },
        { type: "found", name: "Student ID Card", category: "ID Cards",
          description: "ID card of a first-year ECE student. Name starts with 'A'.",
          location: "Canteen near counter 3", date: daysAgo(2), ownerEmail: "rahul@campus.edu" },
        { type: "found", name: "Pastel Blue Water Bottle", category: "Bottles",
          description: "Steel bottle, light blue, has a few dents at the bottom.",
          location: "Basketball court", date: daysAgo(3), ownerEmail: "priya@campus.edu" },
        { type: "lost", name: "Engineering Maths Notebook", category: "Books & Notes",
          description: "Spiral notebook with a green cover, Unit 3 & 4 notes inside.",
          location: "Room 204, Main Block", date: daysAgo(4), ownerEmail: "rahul@campus.edu" },
        { type: "found", name: "Bunch of Keys", category: "Keys",
          description: "Three keys on a ring with a small Eiffel Tower keychain.",
          location: "Parking lot, near gate 2", date: daysAgo(5), ownerEmail: "rahul@campus.edu" }
    ].map((item, index) => ({
        ...item,
        id: makeId() + index,
        image: "",
        status: "open",
        createdAt: Date.now() - index * 3600000
    }));

    save(USERS_KEY, users);
    save(ITEMS_KEY, items);
    save(CLAIMS_KEY, []);
    localStorage.setItem(SEEDED_KEY, "yes");
}

// ---------- AUTH ----------

function showAuthMessage(message, isSuccess = false) {
    authMessage.textContent = message;
    authMessage.classList.toggle("success", isSuccess);
}

function switchAuthTab(tab) {
    const isLogin = tab === "login";
    loginForm.classList.toggle("hidden", !isLogin);
    signupForm.classList.toggle("hidden", isLogin);
    document.getElementById("showLogin").classList.toggle("active", isLogin);
    document.getElementById("showSignup").classList.toggle("active", !isLogin);
    showAuthMessage("");
}

document.getElementById("showLogin").addEventListener("click", () => switchAuthTab("login"));
document.getElementById("showSignup").addEventListener("click", () => switchAuthTab("signup"));

signupForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const email = document.getElementById("signupEmail").value.trim().toLowerCase();
    const users = load(USERS_KEY);

    if (users.some(user => user.email === email)) {
        showAuthMessage("An account with this email already exists.");
        return;
    }

    users.push({
        name: document.getElementById("signupName").value.trim(),
        email: email,
        phone: document.getElementById("signupPhone").value.trim(),
        department: document.getElementById("signupDepartment").value.trim(),
        password: document.getElementById("signupPassword").value,
        role: "student"
    });
    save(USERS_KEY, users);

    signupForm.reset();
    switchAuthTab("login");
    document.getElementById("loginEmail").value = email;
    showAuthMessage("Account created! Please log in.", true);
});

loginForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;
    const user = findUser(email);

    if (!user || user.password !== password) {
        showAuthMessage("Incorrect email or password.");
        return;
    }

    currentUser = user;
    localStorage.setItem(SESSION_KEY, email);
    loginForm.reset();
    showAuthMessage("");
    openApplication();
});

document.getElementById("logoutButton").addEventListener("click", function () {
    currentUser = null;
    localStorage.removeItem(SESSION_KEY);
    appScreen.classList.add("hidden");
    authScreen.classList.remove("hidden");
});

function openApplication() {
    authScreen.classList.add("hidden");
    appScreen.classList.remove("hidden");
    document.getElementById("adminNav").classList.toggle("hidden", currentUser.role !== "admin");
    updateUserDetails();
    setView("all");
}

function updateUserDetails() {
    const firstName = currentUser.name.split(" ")[0];
    const hour = new Date().getHours();
    const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

    document.getElementById("welcomeHeading").textContent = `${greeting}, ${firstName}!`;
    document.getElementById("sidebarName").textContent = currentUser.name;
    document.getElementById("sidebarDept").textContent = currentUser.department;
    document.getElementById("sidebarAvatar").textContent = currentUser.name.charAt(0).toUpperCase();
}

// ---------- PROFILE ----------

document.getElementById("profileButton").addEventListener("click", function () {
    document.getElementById("profileName").value = currentUser.name;
    document.getElementById("profileEmail").value = currentUser.email;
    document.getElementById("profilePhone").value = currentUser.phone;
    document.getElementById("profileDepartment").value = currentUser.department;
    document.getElementById("profileMessage").textContent = "";
    openModal(profileModal);
});

profileForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const users = load(USERS_KEY);
    const user = users.find(u => u.email === currentUser.email);
    user.name = document.getElementById("profileName").value.trim();
    user.phone = document.getElementById("profilePhone").value.trim();
    user.department = document.getElementById("profileDepartment").value.trim();
    save(USERS_KEY, users);

    currentUser = user;
    updateUserDetails();
    document.getElementById("profileMessage").textContent = "Profile saved ✓";
});

// ---------- MODALS & TOAST ----------

function openModal(modal) {
    modal.classList.remove("hidden");
}

function closeModal(modal) {
    modal.classList.add("hidden");
}

document.querySelectorAll(".modal").forEach(modal => {
    modal.addEventListener("click", function (event) {
        if (event.target.hasAttribute("data-close")) closeModal(modal);
    });
});

document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") document.querySelectorAll(".modal").forEach(closeModal);
});

let toastTimer;
function showToast(message) {
    const toast = document.getElementById("toast");
    toast.textContent = message;
    toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add("hidden"), 2600);
}

// ---------- SMALL HELPERS ----------

function el(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
}

function formatDate(value) {
    return new Date(value).toLocaleDateString("en-IN", {
        day: "numeric", month: "short", year: "numeric"
    });
}

function colourFor(id) {
    let total = 0;
    for (const char of id) total += char.charCodeAt(0);
    return CARD_COLOURS[total % CARD_COLOURS.length];
}

function itemVisual(item, className) {
    const box = el("div", className);
    if (item.image) {
        const img = el("img");
        img.src = item.image;
        img.alt = item.name;
        box.appendChild(img);
    } else {
        box.textContent = CATEGORIES[item.category] || "📦";
        box.style.background = colourFor(item.id);
    }
    return box;
}

function emptyState(icon, title, text) {
    const box = el("div", "empty-state");
    box.append(el("div", "empty-icon", icon), el("h3", "", title), el("p", "", text));
    return box;
}

function setHeading(eyebrow, title, countText) {
    document.getElementById("sectionEyebrow").textContent = eyebrow;
    document.getElementById("sectionTitle").textContent = title;
    document.getElementById("itemCount").textContent = countText;
}

// ---------- NAVIGATION ----------

document.querySelectorAll(".nav-item").forEach(button => {
    button.addEventListener("click", () => setView(button.dataset.view));
});

function setView(view) {
    currentView = view;
    document.querySelectorAll(".nav-item").forEach(button => {
        button.classList.toggle("active", button.dataset.view === view);
    });
    render();
}

function render() {
    updateCounts();
    const isItemView = ["all", "lost", "found", "mine"].includes(currentView);
    toolbar.classList.toggle("hidden", !isItemView);
    contentArea.innerHTML = "";

    if (isItemView) renderItems();
    else if (currentView === "claims") renderClaims();
    else if (currentView === "admin") renderAdmin();
}

function updateCounts() {
    const items = load(ITEMS_KEY);
    document.getElementById("allCount").textContent = items.length;

    const myItemIds = items.filter(i => i.ownerEmail === currentUser.email).map(i => i.id);
    const pending = load(CLAIMS_KEY).filter(c => c.status === "pending" && myItemIds.includes(c.itemId)).length;
    const claimCount = document.getElementById("claimCount");
    claimCount.textContent = pending;
    claimCount.classList.toggle("hidden", pending === 0);
}

// ---------- BROWSE & SEARCH ----------

searchInput.addEventListener("input", render);
categoryFilter.addEventListener("change", render);

function getVisibleItems() {
    const keyword = searchInput.value.trim().toLowerCase();
    const category = categoryFilter.value;

    return load(ITEMS_KEY)
        .filter(item => {
            if (currentView === "lost" && item.type !== "lost") return false;
            if (currentView === "found" && item.type !== "found") return false;
            if (currentView === "mine" && item.ownerEmail !== currentUser.email) return false;
            if (category !== "all" && item.category !== category) return false;
            if (keyword) {
                const text = `${item.name} ${item.description} ${item.location} ${item.category}`.toLowerCase();
                if (!text.includes(keyword)) return false;
            }
            return true;
        })
        .sort((a, b) => b.createdAt - a.createdAt);
}

function renderItems() {
    const headings = {
        all: ["EVERYTHING ON CAMPUS", "All Items"],
        lost: ["HELP FIND THESE", "Lost Items"],
        found: ["WAITING FOR THEIR OWNERS", "Found Items"],
        mine: ["POSTED BY YOU", "My Posts"]
    };
    const items = getVisibleItems();
    const [eyebrow, title] = headings[currentView];
    setHeading(eyebrow, title, `${items.length} item${items.length === 1 ? "" : "s"}`);

    if (items.length === 0) {
        const searching = searchInput.value || categoryFilter.value !== "all";
        contentArea.appendChild(searching
            ? emptyState("🔍", "No matches", "Try a different keyword or category.")
            : emptyState("🌸", "Nothing here yet", "Click “Report an Item” to add the first post."));
        return;
    }

    const grid = el("div", "items-grid");
    items.forEach(item => grid.appendChild(makeItemCard(item)));
    contentArea.appendChild(grid);
}

function makeItemCard(item) {
    const card = el("button", "item-card");
    if (item.status === "returned") card.classList.add("is-returned");

    const visual = itemVisual(item, "item-image");
    visual.appendChild(el("span", `badge ${item.type}`, item.type));
    if (item.status === "returned") visual.appendChild(el("span", "badge returned", "Returned"));

    const info = el("div", "item-info");
    info.appendChild(el("h3", "", item.name));
    const meta = el("p", "item-meta");
    meta.append(`📍 ${item.location}`, el("br"), `🗓 ${formatDate(item.date)} · ${item.category}`);
    info.appendChild(meta);

    card.append(visual, info);
    card.addEventListener("click", () => openDetails(item.id));
    return card;
}

// ---------- POST AN ITEM ----------

Object.keys(CATEGORIES).forEach(name => {
    categoryFilter.appendChild(new Option(name, name));
    document.getElementById("itemCategory").appendChild(new Option(name, name));
});

document.getElementById("addItemButton").addEventListener("click", function () {
    itemForm.reset();
    uploadedImage = "";
    imagePreview.classList.add("hidden");
    document.getElementById("itemDate").value = new Date().toISOString().slice(0, 10);
    openModal(itemModal);
});

// Shrink the photo so it fits comfortably in Local Storage
itemImage.addEventListener("change", function () {
    const file = itemImage.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function () {
        const img = new Image();
        img.onload = function () {
            const scale = Math.min(1, 600 / img.width);
            const canvas = document.createElement("canvas");
            canvas.width = img.width * scale;
            canvas.height = img.height * scale;
            canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
            uploadedImage = canvas.toDataURL("image/jpeg", 0.7);
            imagePreview.src = uploadedImage;
            imagePreview.classList.remove("hidden");
        };
        img.src = reader.result;
    };
    reader.readAsDataURL(file);
});

itemForm.addEventListener("submit", function (event) {
    event.preventDefault();

    const items = load(ITEMS_KEY);
    const item = {
        id: makeId(),
        type: itemForm.querySelector("input[name='itemType']:checked").value,
        name: document.getElementById("itemName").value.trim(),
        category: document.getElementById("itemCategory").value,
        description: document.getElementById("itemDescription").value.trim(),
        location: document.getElementById("itemLocation").value.trim(),
        date: document.getElementById("itemDate").value,
        image: uploadedImage,
        status: "open",
        ownerEmail: currentUser.email,
        createdAt: Date.now()
    };
    items.push(item);
    if (!save(ITEMS_KEY, items)) return;

    closeModal(itemModal);
    showToast(`Your ${item.type} item has been posted ✿`);
    setView(item.type);
});

// ---------- ITEM DETAILS & CLAIMING ----------

function openDetails(itemId) {
    const item = load(ITEMS_KEY).find(i => i.id === itemId);
    if (!item) return;

    const owner = findUser(item.ownerEmail);
    const isOwner = item.ownerEmail === currentUser.email;
    const myClaim = load(CLAIMS_KEY).find(c => c.itemId === itemId && c.claimantEmail === currentUser.email);

    document.getElementById("detailEyebrow").textContent = item.type === "lost" ? "LOST ITEM" : "FOUND ITEM";
    document.getElementById("detailTitle").textContent = item.name;
    detailBody.innerHTML = "";

    detailBody.appendChild(itemVisual(item, "detail-image"));

    const badges = el("div", "detail-badges");
    badges.appendChild(el("span", `badge ${item.type}`, item.type));
    if (item.status === "returned") badges.appendChild(el("span", "badge returned", "Returned"));
    detailBody.append(badges, el("p", "detail-description", item.description));

    const grid = el("div", "detail-grid");
    [
        ["CATEGORY", item.category],
        ["DATE", formatDate(item.date)],
        ["LOCATION", item.location],
        ["POSTED BY", owner ? `${owner.name} · ${owner.department}` : "Unknown"]
    ].forEach(([label, value]) => {
        const box = el("div");
        box.append(el("small", "", label), el("span", "", value));
        grid.appendChild(box);
    });
    detailBody.appendChild(grid);

    // What can this user do with the item?
    if (isOwner) {
        detailBody.appendChild(el("div", "info-box",
            "This is your post. Any claim requests will appear under “Claim Requests”."));
    } else if (item.status === "returned") {
        detailBody.appendChild(el("div", "info-box success", "This item has already been returned to its owner 🎉"));
    } else if (myClaim) {
        detailBody.appendChild(claimStatusBox(myClaim, owner));
    } else {
        detailBody.appendChild(claimForm(item));
    }

    if (isOwner || currentUser.role === "admin") {
        const footer = el("div", "modal-footer");
        const deleteButton = el("button", "small-button btn-delete", "Delete post");
        deleteButton.addEventListener("click", () => {
            if (confirm("Delete this post?")) {
                deleteItem(item.id);
                closeModal(detailModal);
            }
        });
        footer.appendChild(deleteButton);
        detailBody.appendChild(footer);
    }

    openModal(detailModal);
}

function claimForm(item) {
    const box = el("form", "claim-box");
    const isFound = item.type === "found";

    const label = el("label", "", isFound
        ? "Is this yours? Send a claim request"
        : "Found this? Let the owner know");
    label.htmlFor = "claimMessage";

    const textarea = el("textarea");
    textarea.id = "claimMessage";
    textarea.rows = 3;
    textarea.required = true;
    textarea.placeholder = isFound
        ? "Describe something only the owner would know (colour, marks, contents)..."
        : "Where did you find it and where can they collect it?";

    const button = el("button", "primary-button", isFound ? "Request to Claim" : "Send Message");
    button.type = "submit";

    box.append(label, textarea, button);
    box.addEventListener("submit", function (event) {
        event.preventDefault();
        const claims = load(CLAIMS_KEY);
        claims.push({
            id: makeId(),
            itemId: item.id,
            claimantEmail: currentUser.email,
            message: textarea.value.trim(),
            status: "pending",
            createdAt: Date.now()
        });
        save(CLAIMS_KEY, claims);
        showToast("Request sent! The poster will review it.");
        openDetails(item.id);
    });
    return box;
}

function claimStatusBox(claim, owner) {
    if (claim.status === "approved") {
        return el("div", "info-box success",
            `Approved! Contact ${owner.name} at ${owner.phone} or ${owner.email} to arrange the handover.`);
    }
    if (claim.status === "rejected") {
        return el("div", "info-box", "Your request was not approved by the poster.");
    }
    return el("div", "info-box", "You've sent a request for this item. Waiting for the poster to respond ⏳");
}

// ---------- CLAIM REQUESTS VIEW ----------

function renderClaims() {
    const items = load(ITEMS_KEY);
    const claims = load(CLAIMS_KEY).sort((a, b) => b.createdAt - a.createdAt);

    const incoming = claims.filter(c => {
        const item = items.find(i => i.id === c.itemId);
        return item && item.ownerEmail === currentUser.email;
    });
    const outgoing = claims.filter(c => c.claimantEmail === currentUser.email);

    setHeading("CONNECTING OWNERS", "Claim Requests",
        `${incoming.filter(c => c.status === "pending").length} pending`);

    // Requests other people sent about my posts
    const incomingPanel = el("div", "panel");
    incomingPanel.appendChild(el("h3", "", "Requests on your posts"));
    if (incoming.length === 0) {
        incomingPanel.appendChild(el("p", "muted-note", "No one has responded to your posts yet."));
    }
    incoming.forEach(claim => {
        const item = items.find(i => i.id === claim.itemId);
        const claimant = findUser(claim.claimantEmail);
        const row = el("div", "list-row");
        row.appendChild(itemVisual(item, "list-thumb"));

        const main = el("div", "list-main");
        main.append(
            el("strong", "", item.name),
            el("p", "", claimant
                ? `${claimant.name} · ${claimant.department} · ${formatDate(claim.createdAt)}`
                : "Deleted user"),
            el("p", "claim-message", `“${claim.message}”`)
        );
        if (claim.status === "approved" && claimant) {
            main.appendChild(el("p", "", `📞 ${claimant.phone} · ✉ ${claimant.email}`));
        }
        row.appendChild(main);

        const actions = el("div", "list-actions");
        if (claim.status === "pending") {
            const approve = el("button", "small-button btn-approve", "Approve");
            const reject = el("button", "small-button btn-reject", "Reject");
            approve.addEventListener("click", () => respondToClaim(claim.id, "approved"));
            reject.addEventListener("click", () => respondToClaim(claim.id, "rejected"));
            actions.append(approve, reject);
        } else {
            actions.appendChild(el("span", `badge ${claim.status}`, claim.status));
        }
        row.appendChild(actions);
        incomingPanel.appendChild(row);
    });

    // Requests I sent
    const outgoingPanel = el("div", "panel");
    outgoingPanel.appendChild(el("h3", "", "Your requests"));
    if (outgoing.length === 0) {
        outgoingPanel.appendChild(el("p", "muted-note", "You haven't sent any requests yet."));
    }
    outgoing.forEach(claim => {
        const item = items.find(i => i.id === claim.itemId);
        if (!item) return;
        const owner = findUser(item.ownerEmail);
        const row = el("div", "list-row");
        row.appendChild(itemVisual(item, "list-thumb"));

        const main = el("div", "list-main");
        main.append(el("strong", "", item.name), el("p", "", `Sent ${formatDate(claim.createdAt)}`));
        if (claim.status === "approved" && owner) {
            main.appendChild(el("p", "", `📞 ${owner.name}: ${owner.phone} · ✉ ${owner.email}`));
        }
        row.append(main, el("span", `badge ${claim.status}`, claim.status));
        outgoingPanel.appendChild(row);
    });

    contentArea.append(incomingPanel, outgoingPanel);
}

function respondToClaim(claimId, decision) {
    const claims = load(CLAIMS_KEY);
    const claim = claims.find(c => c.id === claimId);
    claim.status = decision;

    if (decision === "approved") {
        // Item goes back to its owner; other pending requests are closed
        claims.forEach(c => {
            if (c.itemId === claim.itemId && c.status === "pending") c.status = "rejected";
        });
        const items = load(ITEMS_KEY);
        items.find(i => i.id === claim.itemId).status = "returned";
        save(ITEMS_KEY, items);
    }

    save(CLAIMS_KEY, claims);
    showToast(decision === "approved" ? "Request approved — contact details shared." : "Request rejected.");
    render();
}

// ---------- ADMIN PANEL ----------

function deleteItem(itemId) {
    save(ITEMS_KEY, load(ITEMS_KEY).filter(i => i.id !== itemId));
    save(CLAIMS_KEY, load(CLAIMS_KEY).filter(c => c.itemId !== itemId));
    showToast("Post deleted.");
    render();
}

function deleteUser(email) {
    const removedItemIds = load(ITEMS_KEY).filter(i => i.ownerEmail === email).map(i => i.id);
    save(USERS_KEY, load(USERS_KEY).filter(u => u.email !== email));
    save(ITEMS_KEY, load(ITEMS_KEY).filter(i => i.ownerEmail !== email));
    save(CLAIMS_KEY, load(CLAIMS_KEY).filter(c =>
        c.claimantEmail !== email && !removedItemIds.includes(c.itemId)));
    showToast("User and their posts removed.");
    render();
}

function renderAdmin() {
    if (currentUser.role !== "admin") return setView("all");

    const users = load(USERS_KEY);
    const items = load(ITEMS_KEY).sort((a, b) => b.createdAt - a.createdAt);
    const claims = load(CLAIMS_KEY);

    setHeading("KEEP THINGS TIDY", "Admin Panel", `${items.length} posts · ${users.length} users`);

    const stats = el("div", "stats-grid");
    [
        [items.length, "Total posts"],
        [items.filter(i => i.type === "lost").length, "Lost items"],
        [items.filter(i => i.status === "returned").length, "Returned"],
        [claims.filter(c => c.status === "pending").length, "Pending claims"]
    ].forEach(([value, label]) => {
        const card = el("div", "stat-card");
        card.append(el("strong", "", value), el("span", "", label));
        stats.appendChild(card);
    });

    // Posts — flag ones that look like duplicates (same type + name by the same user)
    const seen = new Set();
    const postsPanel = el("div", "panel");
    postsPanel.appendChild(el("h3", "", "Manage posts"));
    if (items.length === 0) postsPanel.appendChild(el("p", "muted-note", "No posts yet."));

    [...items].reverse().forEach(item => {
        const key = `${item.ownerEmail}|${item.type}|${item.name.toLowerCase()}`;
        item.isDuplicate = seen.has(key);
        seen.add(key);
    });

    items.forEach(item => {
        const owner = findUser(item.ownerEmail);
        const row = el("div", "list-row");
        row.appendChild(itemVisual(item, "list-thumb"));

        const main = el("div", "list-main");
        const title = el("strong", "", item.name);
        if (item.isDuplicate) title.appendChild(el("span", "dup-tag", "Possible duplicate"));
        main.append(title, el("p", "",
            `${item.type.toUpperCase()} · ${item.category} · by ${owner ? owner.name : "unknown"} · ${formatDate(item.createdAt)}`));
        row.appendChild(main);

        const actions = el("div", "list-actions");
        const view = el("button", "small-button secondary-button", "View");
        const remove = el("button", "small-button btn-delete", "Delete");
        view.addEventListener("click", () => openDetails(item.id));
        remove.addEventListener("click", () => {
            if (confirm(`Delete "${item.name}"?`)) deleteItem(item.id);
        });
        actions.append(view, remove);
        row.appendChild(actions);
        postsPanel.appendChild(row);
    });

    // Users
    const usersPanel = el("div", "panel");
    usersPanel.appendChild(el("h3", "", "Manage users"));
    users.forEach(user => {
        const row = el("div", "list-row");
        row.appendChild(el("span", "avatar", user.name.charAt(0).toUpperCase()));

        const postCount = items.filter(i => i.ownerEmail === user.email).length;
        const main = el("div", "list-main");
        main.append(el("strong", "", user.name),
            el("p", "", `${user.email} · ${user.department} · ${user.phone} · ${postCount} post${postCount === 1 ? "" : "s"}`));
        row.appendChild(main);

        if (user.role === "admin") {
            row.appendChild(el("span", "badge returned", "Admin"));
        } else {
            const remove = el("button", "small-button btn-delete", "Remove");
            remove.addEventListener("click", () => {
                if (confirm(`Remove ${user.name} and all their posts?`)) deleteUser(user.email);
            });
            row.appendChild(remove);
        }
        usersPanel.appendChild(row);
    });

    contentArea.append(stats, postsPanel, usersPanel);
}

// ---------- START ----------

function restoreSession() {
    seedData();
    const savedEmail = localStorage.getItem(SESSION_KEY);
    if (!savedEmail) return;

    const user = findUser(savedEmail);
    if (user) {
        currentUser = user;
        openApplication();
    } else {
        localStorage.removeItem(SESSION_KEY);
    }
}

restoreSession();
