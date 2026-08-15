const STORAGE_KEY = "smartLibraryState.v1";
const SESSION_KEY = "smartLibrarySession.v1";

const viewMeta = {
  dashboard: ["Dashboard", "Library overview and activity"],
  books: ["Books", "Catalog, stock, and shelf management"],
  members: ["Members", "Student and member records"],
  issue: ["Issue Book", "Create active borrowing transactions"],
  return: ["Return Book", "Close transactions and calculate fines"],
  transactions: ["Transactions", "Search the complete circulation history"],
  reports: ["Reports", "Fine, stock, overdue, and activity summaries"],
  settings: ["Settings", "Rules, credentials, and data tools"]
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => Array.from(document.querySelectorAll(selector));

let state = loadState();
let activeView = "dashboard";

document.addEventListener("DOMContentLoaded", init);

function init() {
  wireEvents();
  hydrateSession();
  renderAll();
}

function wireEvents() {
  $("#login-form").addEventListener("submit", handleLogin);
  $("#logout-button").addEventListener("click", handleLogout);
  $("#menu-toggle").addEventListener("click", () => document.body.classList.toggle("sidebar-open"));

  $$(".nav-item").forEach((button) => {
    button.addEventListener("click", () => showView(button.dataset.view));
  });

  $("#book-form").addEventListener("submit", handleBookSubmit);
  $("#cancel-book-edit").addEventListener("click", resetBookForm);
  $("#book-search").addEventListener("input", renderBooks);
  $("#book-category-filter").addEventListener("change", renderBooks);
  $("#book-availability-filter").addEventListener("change", renderBooks);
  $("#books-table-body").addEventListener("click", handleBookAction);

  $("#member-form").addEventListener("submit", handleMemberSubmit);
  $("#cancel-member-edit").addEventListener("click", resetMemberForm);
  $("#member-search").addEventListener("input", renderMembers);
  $("#member-status-filter").addEventListener("change", renderMembers);
  $("#members-table-body").addEventListener("click", handleMemberAction);

  $("#issue-form").addEventListener("submit", handleIssueSubmit);
  $("#issue-date").addEventListener("change", syncDueDate);

  $("#return-form").addEventListener("submit", handleReturnSubmit);
  $("#return-transaction").addEventListener("change", renderReturnPreview);
  $("#return-date").addEventListener("change", renderReturnPreview);

  $("#transaction-search").addEventListener("input", renderTransactions);
  $("#transaction-status-filter").addEventListener("change", renderTransactions);
  $("#transactions-table-body").addEventListener("click", handleTransactionAction);

  $("#settings-form").addEventListener("submit", handleSettingsSubmit);
  $("#export-data").addEventListener("click", exportData);
  $("#import-data").addEventListener("change", importData);
  $("#reset-demo-data").addEventListener("click", resetDemoData);
  $("#clear-data").addEventListener("click", clearLibraryData);
}

function hydrateSession() {
  const isSignedIn = localStorage.getItem(SESSION_KEY) === "true";
  $("#login-screen").classList.toggle("hidden", isSignedIn);
  $("#app-shell").classList.toggle("hidden", !isSignedIn);
  setDefaultDates();
}

function handleLogin(event) {
  event.preventDefault();
  const form = new FormData(event.currentTarget);
  const username = String(form.get("username") || "").trim();
  const password = String(form.get("password") || "");
  const error = $("#login-error");

  if (username === state.settings.username && password === state.settings.password) {
    localStorage.setItem(SESSION_KEY, "true");
    error.textContent = "";
    $("#login-form").reset();
    hydrateSession();
    renderAll();
    toast("Logged in successfully.", "success");
    return;
  }

  error.textContent = "Invalid username or password.";
}

function handleLogout() {
  localStorage.removeItem(SESSION_KEY);
  hydrateSession();
  toast("Logged out.");
}

function showView(view) {
  activeView = view;
  const meta = viewMeta[view] || viewMeta.dashboard;
  $("#view-title").textContent = meta[0];
  $("#view-subtitle").textContent = meta[1];

  $$(".view").forEach((section) => section.classList.remove("active-view"));
  $(`#view-${view}`).classList.add("active-view");

  $$(".nav-item").forEach((button) => button.classList.toggle("active", button.dataset.view === view));
  document.body.classList.remove("sidebar-open");
  renderAll();
}

function createDefaultState() {
  const today = todayISO();
  const twoWeeks = addDaysISO(today, 14);

  return {
    settings: {
      libraryName: "Smart Library",
      fineRate: 5,
      defaultLoanDays: 14,
      username: "admin",
      password: "library123"
    },
    books: [
      {
        id: "B001",
        isbn: "9780071808552",
        title: "Java Programming",
        author: "Herbert Schildt",
        category: "Programming",
        publisher: "McGraw Hill",
        year: 2022,
        quantity: 10,
        available: 8,
        shelf: "A-12"
      },
      {
        id: "B002",
        isbn: "9789332549449",
        title: "Database Management Systems",
        author: "Raghu Ramakrishnan",
        category: "Database",
        publisher: "Pearson",
        year: 2021,
        quantity: 8,
        available: 8,
        shelf: "B-04"
      },
      {
        id: "B003",
        isbn: "9780132350884",
        title: "Clean Code",
        author: "Robert C. Martin",
        category: "Software Engineering",
        publisher: "Prentice Hall",
        year: 2020,
        quantity: 6,
        available: 5,
        shelf: "A-03"
      },
      {
        id: "B004",
        isbn: "9780262033848",
        title: "Introduction to Algorithms",
        author: "Cormen, Leiserson, Rivest, Stein",
        category: "Algorithms",
        publisher: "MIT Press",
        year: 2019,
        quantity: 5,
        available: 5,
        shelf: "C-10"
      },
      {
        id: "B005",
        isbn: "9789353162344",
        title: "Computer Networks",
        author: "Andrew S. Tanenbaum",
        category: "Networking",
        publisher: "Pearson",
        year: 2021,
        quantity: 9,
        available: 9,
        shelf: "D-02"
      },
      {
        id: "B006",
        isbn: "9781491957660",
        title: "Artificial Intelligence",
        author: "Stuart Russell",
        category: "AI/ML",
        publisher: "Pearson",
        year: 2022,
        quantity: 7,
        available: 6,
        shelf: "E-07"
      }
    ],
    members: [
      {
        id: "M001",
        name: "Piyush Kumar",
        registrationNo: "23105128002",
        email: "piyush@example.com",
        phone: "9876543210",
        department: "CSE",
        semester: 6,
        address: "Patna",
        joinDate: addDaysISO(today, -220),
        status: "Active"
      },
      {
        id: "M002",
        name: "Rahul Sharma",
        registrationNo: "23105128017",
        email: "rahul@example.com",
        phone: "9876501234",
        department: "IT",
        semester: 5,
        address: "Ranchi",
        joinDate: addDaysISO(today, -180),
        status: "Active"
      },
      {
        id: "M003",
        name: "Ananya Singh",
        registrationNo: "23105128024",
        email: "ananya@example.com",
        phone: "9876512345",
        department: "CSE",
        semester: 6,
        address: "Delhi",
        joinDate: addDaysISO(today, -160),
        status: "Active"
      },
      {
        id: "M004",
        name: "Sneha Verma",
        registrationNo: "23105128039",
        email: "sneha@example.com",
        phone: "9876523456",
        department: "ECE",
        semester: 4,
        address: "Lucknow",
        joinDate: addDaysISO(today, -120),
        status: "Blocked"
      },
      {
        id: "M005",
        name: "Arjun Mehta",
        registrationNo: "23105128048",
        email: "arjun@example.com",
        phone: "9876534567",
        department: "AI",
        semester: 3,
        address: "Jaipur",
        joinDate: addDaysISO(today, -90),
        status: "Active"
      }
    ],
    transactions: [
      {
        transactionId: "T001",
        memberId: "M001",
        bookId: "B001",
        issueDate: today,
        dueDate: twoWeeks,
        returnDate: null,
        status: "Issued",
        fine: 0,
        finePaid: false
      },
      {
        transactionId: "T002",
        memberId: "M002",
        bookId: "B002",
        issueDate: addDaysISO(today, -18),
        dueDate: addDaysISO(today, -4),
        returnDate: addDaysISO(today, -2),
        status: "Returned",
        fine: 10,
        finePaid: true
      },
      {
        transactionId: "T003",
        memberId: "M003",
        bookId: "B001",
        issueDate: addDaysISO(today, -24),
        dueDate: addDaysISO(today, -10),
        returnDate: null,
        status: "Issued",
        fine: 0,
        finePaid: false
      },
      {
        transactionId: "T004",
        memberId: "M001",
        bookId: "B003",
        issueDate: addDaysISO(today, -12),
        dueDate: addDaysISO(today, 2),
        returnDate: null,
        status: "Issued",
        fine: 0,
        finePaid: false
      },
      {
        transactionId: "T005",
        memberId: "M004",
        bookId: "B004",
        issueDate: addDaysISO(today, -30),
        dueDate: addDaysISO(today, -16),
        returnDate: addDaysISO(today, -11),
        status: "Returned",
        fine: 25,
        finePaid: false
      },
      {
        transactionId: "T006",
        memberId: "M005",
        bookId: "B006",
        issueDate: addDaysISO(today, -28),
        dueDate: addDaysISO(today, -14),
        returnDate: null,
        status: "Issued",
        fine: 0,
        finePaid: false
      },
      {
        transactionId: "T007",
        memberId: "M002",
        bookId: "B005",
        issueDate: addDaysISO(today, -8),
        dueDate: addDaysISO(today, 6),
        returnDate: addDaysISO(today, -1),
        status: "Returned",
        fine: 0,
        finePaid: true
      }
    ]
  };
}

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (saved && Array.isArray(saved.books) && Array.isArray(saved.members) && Array.isArray(saved.transactions)) {
      return normalizeState(saved);
    }
  } catch (error) {
    console.warn("Could not load saved library data.", error);
  }

  const defaults = createDefaultState();
  localStorage.setItem(STORAGE_KEY, JSON.stringify(defaults));
  return defaults;
}

function normalizeState(data) {
  const defaults = createDefaultState();
  return {
    settings: { ...defaults.settings, ...(data.settings || {}) },
    books: data.books || [],
    members: data.members || [],
    transactions: (data.transactions || []).map((transaction) => ({
      ...transaction,
      finePaid: Boolean(transaction.finePaid)
    }))
  };
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function renderAll() {
  renderHeader();
  renderDashboard();
  renderBooks();
  renderMembers();
  renderIssue();
  renderReturn();
  renderTransactions();
  renderReports();
  renderSettings();
  refreshIcons();
}

function renderHeader() {
  $("#current-date").textContent = formatDateLong(todayISO());
  $("#sidebar-org-name").textContent = state.settings.libraryName;
  $("#active-user-label").textContent = state.settings.username;
  const meta = viewMeta[activeView] || viewMeta.dashboard;
  $("#view-title").textContent = meta[0];
  $("#view-subtitle").textContent = meta[1];
}

function renderDashboard() {
  const stats = getStats();
  renderStats("#dashboard-stats", [
    ["Book Copies", stats.totalCopies, "book-copy"],
    ["Available", stats.availableCopies, "check-circle-2"],
    ["Issued", stats.issuedCount, "arrow-up-right"],
    ["Members", stats.totalMembers, "users-round"],
    ["Overdue", stats.overdueCount, "alarm-clock"],
    ["Pending Fine", formatMoney(stats.pendingFine), "indian-rupee"]
  ]);

  const recent = [...state.transactions]
    .sort((a, b) => compareDate(descDate(a), descDate(b)))
    .slice(0, 6);

  $("#recent-transactions-body").innerHTML = recent.map((transaction) => `
    <tr>
      <td>${escapeHTML(transaction.transactionId)}</td>
      <td>${escapeHTML(memberName(transaction.memberId))}</td>
      <td>${escapeHTML(bookTitle(transaction.bookId))}</td>
      <td>${formatDate(transaction.dueDate)}</td>
      <td>${statusBadge(displayStatus(transaction))}</td>
    </tr>
  `).join("") || emptyRow(5, "No transactions yet.");

  renderBarChart("#dashboard-category-chart", categoryTotals());
}

function renderBooks() {
  populateCategoryFilter();
  const search = $("#book-search").value.trim().toLowerCase();
  const category = $("#book-category-filter").value;
  const availability = $("#book-availability-filter").value;

  const filtered = state.books.filter((book) => {
    const haystack = [book.id, book.isbn, book.title, book.author, book.category].join(" ").toLowerCase();
    const matchesSearch = !search || haystack.includes(search);
    const matchesCategory = !category || book.category === category;
    const matchesAvailability = !availability
      || (availability === "available" && Number(book.available) > 0)
      || (availability === "out" && Number(book.available) <= 0);
    return matchesSearch && matchesCategory && matchesAvailability;
  });

  $("#book-count-label").textContent = `${filtered.length} of ${state.books.length} titles shown`;
  $("#books-table-body").innerHTML = filtered.map((book) => `
    <tr>
      <td>${escapeHTML(book.id)}</td>
      <td>${escapeHTML(book.title)}</td>
      <td>${escapeHTML(book.author)}</td>
      <td>${escapeHTML(book.category)}</td>
      <td>${Number(book.quantity)}</td>
      <td>${Number(book.available)}</td>
      <td>${escapeHTML(book.shelf || "-")}</td>
      <td>${bookStatusBadge(book)}</td>
      <td>
        <div class="table-actions">
          <button class="table-action" type="button" data-action="edit" data-id="${escapeHTML(book.id)}" aria-label="Edit ${escapeHTML(book.title)}" title="Edit">
            <i data-lucide="pencil"></i>
          </button>
          <button class="table-action danger" type="button" data-action="delete" data-id="${escapeHTML(book.id)}" aria-label="Delete ${escapeHTML(book.title)}" title="Delete">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      </td>
    </tr>
  `).join("") || emptyRow(9, "No books match the current filters.");
  refreshIcons();
}

function renderMembers() {
  const search = $("#member-search").value.trim().toLowerCase();
  const status = $("#member-status-filter").value;

  const filtered = state.members.filter((member) => {
    const haystack = [member.id, member.name, member.registrationNo, member.email, member.phone, member.department].join(" ").toLowerCase();
    return (!search || haystack.includes(search)) && (!status || member.status === status);
  });

  $("#member-count-label").textContent = `${filtered.length} of ${state.members.length} members shown`;
  $("#members-table-body").innerHTML = filtered.map((member) => `
    <tr>
      <td>${escapeHTML(member.id)}</td>
      <td>${escapeHTML(member.name)}</td>
      <td>${escapeHTML(member.registrationNo)}</td>
      <td>${escapeHTML(member.department || "-")}</td>
      <td>${escapeHTML(member.semester || "-")}</td>
      <td>${escapeHTML(member.phone || "-")}</td>
      <td>${statusBadge(member.status)}</td>
      <td>
        <div class="table-actions">
          <button class="table-action" type="button" data-action="edit" data-id="${escapeHTML(member.id)}" aria-label="Edit ${escapeHTML(member.name)}" title="Edit">
            <i data-lucide="pencil"></i>
          </button>
          <button class="table-action" type="button" data-action="toggle" data-id="${escapeHTML(member.id)}" aria-label="Toggle status for ${escapeHTML(member.name)}" title="${member.status === "Active" ? "Block" : "Unblock"}">
            <i data-lucide="${member.status === "Active" ? "ban" : "circle-check"}"></i>
          </button>
          <button class="table-action danger" type="button" data-action="delete" data-id="${escapeHTML(member.id)}" aria-label="Delete ${escapeHTML(member.name)}" title="Delete">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      </td>
    </tr>
  `).join("") || emptyRow(8, "No members match the current filters.");
  refreshIcons();
}

function renderIssue() {
  populateSelect("#issue-member", state.members.filter((member) => member.status === "Active"), "id", (member) => `${member.id} - ${member.name}`);
  populateSelect("#issue-book", state.books.filter((book) => Number(book.available) > 0), "id", (book) => `${book.id} - ${book.title} (${book.available} available)`);

  $("#issue-available-body").innerHTML = state.books
    .filter((book) => Number(book.available) > 0)
    .map((book) => `
      <tr>
        <td>${escapeHTML(book.id)}</td>
        <td>${escapeHTML(book.title)}</td>
        <td>${escapeHTML(book.author)}</td>
        <td>${Number(book.available)}</td>
        <td>${escapeHTML(book.shelf || "-")}</td>
      </tr>
    `).join("") || emptyRow(5, "No books are currently available.");
}

function renderReturn() {
  const openTransactions = issuedTransactions();
  populateSelect("#return-transaction", openTransactions, "transactionId", (transaction) => {
    return `${transaction.transactionId} - ${memberName(transaction.memberId)} / ${bookTitle(transaction.bookId)}`;
  });

  $("#open-transactions-body").innerHTML = openTransactions.map((transaction) => `
    <tr>
      <td>${escapeHTML(transaction.transactionId)}</td>
      <td>${escapeHTML(memberName(transaction.memberId))}</td>
      <td>${escapeHTML(bookTitle(transaction.bookId))}</td>
      <td>${formatDate(transaction.issueDate)}</td>
      <td>${formatDate(transaction.dueDate)}</td>
      <td>${statusBadge(displayStatus(transaction))}</td>
    </tr>
  `).join("") || emptyRow(6, "No books are currently issued.");

  renderReturnPreview();
}

function renderTransactions() {
  const search = $("#transaction-search").value.trim().toLowerCase();
  const status = $("#transaction-status-filter").value;

  const filtered = state.transactions.filter((transaction) => {
    const display = displayStatus(transaction);
    const haystack = [
      transaction.transactionId,
      transaction.memberId,
      transaction.bookId,
      memberName(transaction.memberId),
      bookTitle(transaction.bookId),
      transaction.issueDate,
      transaction.dueDate,
      transaction.returnDate || "",
      display
    ].join(" ").toLowerCase();

    return (!search || haystack.includes(search)) && (!status || display === status);
  }).sort((a, b) => compareDate(descDate(a), descDate(b)));

  $("#transaction-count-label").textContent = `${filtered.length} of ${state.transactions.length} transactions shown`;
  $("#transactions-table-body").innerHTML = filtered.map((transaction) => {
    const canMarkPaid = transaction.status === "Returned" && Number(transaction.fine) > 0 && !transaction.finePaid;
    return `
      <tr>
        <td>${escapeHTML(transaction.transactionId)}</td>
        <td>${escapeHTML(memberName(transaction.memberId))}</td>
        <td>${escapeHTML(bookTitle(transaction.bookId))}</td>
        <td>${formatDate(transaction.issueDate)}</td>
        <td>${formatDate(transaction.dueDate)}</td>
        <td>${transaction.returnDate ? formatDate(transaction.returnDate) : "-"}</td>
        <td>${formatMoney(transaction.fine)} ${fineBadge(transaction)}</td>
        <td>${statusBadge(displayStatus(transaction))}</td>
        <td>
          ${canMarkPaid ? `
            <button class="table-action" type="button" data-action="mark-paid" data-id="${escapeHTML(transaction.transactionId)}" aria-label="Mark fine paid" title="Mark paid">
              <i data-lucide="badge-check"></i>
            </button>
          ` : "-"}
        </td>
      </tr>
    `;
  }).join("") || emptyRow(9, "No transactions match the current filters.");
  refreshIcons();
}

function renderReports() {
  const stats = getStats();
  renderStats("#report-stats", [
    ["Titles", state.books.length, "book-open"],
    ["Copies", stats.totalCopies, "book-copy"],
    ["Active Members", stats.activeMembers, "user-check"],
    ["Blocked", stats.blockedMembers, "user-x"],
    ["Returned", stats.returnedCount, "circle-check"],
    ["Total Fine", formatMoney(stats.totalFine), "receipt"]
  ]);

  renderBarChart("#report-category-chart", categoryTotals());
  renderBarChart("#report-month-chart", monthlyTransactionTotals());

  const overdue = issuedTransactions().filter((transaction) => isOverdue(transaction));
  $("#overdue-report-body").innerHTML = overdue.map((transaction) => {
    const lateDays = lateDaysFor(transaction, todayISO());
    return `
      <tr>
        <td>${escapeHTML(transaction.transactionId)}</td>
        <td>${escapeHTML(memberName(transaction.memberId))}</td>
        <td>${escapeHTML(bookTitle(transaction.bookId))}</td>
        <td>${formatDate(transaction.dueDate)}</td>
        <td>${lateDays}</td>
        <td>${formatMoney(lateDays * Number(state.settings.fineRate))}</td>
      </tr>
    `;
  }).join("") || emptyRow(6, "No overdue books today.");
}

function renderSettings() {
  $("#setting-library-name").value = state.settings.libraryName;
  $("#setting-fine-rate").value = state.settings.fineRate;
  $("#setting-loan-days").value = state.settings.defaultLoanDays;
  $("#setting-username").value = state.settings.username;
  $("#setting-password").value = "";
}

function renderStats(target, stats) {
  $(target).innerHTML = stats.map(([label, value, icon]) => `
    <article class="stat-card">
      <span class="stat-icon"><i data-lucide="${icon}"></i></span>
      <div>
        <div class="stat-value">${escapeHTML(value)}</div>
        <p class="stat-label">${escapeHTML(label)}</p>
      </div>
    </article>
  `).join("");
}

function renderBarChart(target, rows) {
  const max = Math.max(1, ...rows.map((row) => Number(row.value)));
  $(target).innerHTML = rows.map((row) => `
    <div class="bar-row">
      <span class="bar-label" title="${escapeHTML(row.label)}">${escapeHTML(row.label)}</span>
      <span class="bar-track"><span class="bar-fill" style="width: ${Math.max(3, (Number(row.value) / max) * 100)}%"></span></span>
      <span class="bar-value">${escapeHTML(row.value)}</span>
    </div>
  `).join("") || `<p class="subtle">No data available.</p>`;
}

function handleBookSubmit(event) {
  event.preventDefault();
  const editId = $("#book-edit-id").value;
  const book = {
    id: ($("#book-id").value.trim() || nextId("B", state.books, "id")).toUpperCase(),
    isbn: $("#book-isbn").value.trim(),
    title: $("#book-title").value.trim(),
    author: $("#book-author").value.trim(),
    category: $("#book-category").value.trim(),
    publisher: $("#book-publisher").value.trim(),
    year: Number($("#book-year").value),
    quantity: Number($("#book-quantity").value),
    available: Number($("#book-available").value),
    shelf: $("#book-shelf").value.trim()
  };

  const duplicate = state.books.some((item) => item.id === book.id && item.id !== editId);
  if (duplicate) {
    toast("Book ID already exists.", "error");
    return;
  }

  if (book.available > book.quantity) {
    toast("Available copies cannot be greater than total quantity.", "error");
    return;
  }

  const issuedCount = editId
    ? state.transactions.filter((transaction) => transaction.bookId === editId && transaction.status === "Issued").length
    : 0;
  const maxAvailable = book.quantity - issuedCount;

  if (editId && book.quantity < issuedCount) {
    toast("Quantity cannot be lower than active issued copies.", "error");
    return;
  }

  if (book.available > maxAvailable) {
    toast(`Available copies cannot exceed ${maxAvailable} while ${issuedCount} copies are issued.`, "error");
    return;
  }

  if (editId) {
    state.books = state.books.map((item) => item.id === editId ? book : item);
    state.transactions = state.transactions.map((transaction) => transaction.bookId === editId ? { ...transaction, bookId: book.id } : transaction);
    toast("Book updated.", "success");
  } else {
    state.books.push(book);
    toast("Book added.", "success");
  }

  saveState();
  resetBookForm();
  renderAll();
}

function handleBookAction(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const id = button.dataset.id;
  const action = button.dataset.action;
  const book = state.books.find((item) => item.id === id);
  if (!book) return;

  if (action === "edit") {
    $("#book-form-title").textContent = "Edit Book";
    $("#cancel-book-edit").classList.remove("hidden");
    $("#book-edit-id").value = book.id;
    $("#book-id").value = book.id;
    $("#book-isbn").value = book.isbn;
    $("#book-title").value = book.title;
    $("#book-author").value = book.author;
    $("#book-category").value = book.category;
    $("#book-publisher").value = book.publisher;
    $("#book-year").value = book.year;
    $("#book-quantity").value = book.quantity;
    $("#book-available").value = book.available;
    $("#book-shelf").value = book.shelf;
    $("#book-title").focus();
  }

  if (action === "delete") {
    const hasTransactions = state.transactions.some((transaction) => transaction.bookId === id);
    if (hasTransactions) {
      toast("Books with transactions are kept for history.", "error");
      return;
    }
    if (confirm(`Delete ${book.title}?`)) {
      state.books = state.books.filter((item) => item.id !== id);
      saveState();
      renderAll();
      toast("Book deleted.", "success");
    }
  }
}

function resetBookForm() {
  $("#book-form").reset();
  $("#book-edit-id").value = "";
  $("#book-form-title").textContent = "Add Book";
  $("#cancel-book-edit").classList.add("hidden");
  $("#book-year").value = new Date().getFullYear();
  $("#book-quantity").value = 1;
  $("#book-available").value = 1;
}

function handleMemberSubmit(event) {
  event.preventDefault();
  const editId = $("#member-edit-id").value;
  const member = {
    id: ($("#member-id").value.trim() || nextId("M", state.members, "id")).toUpperCase(),
    name: $("#member-name").value.trim(),
    registrationNo: $("#member-registration").value.trim(),
    email: $("#member-email").value.trim(),
    phone: $("#member-phone").value.trim(),
    department: $("#member-department").value.trim(),
    semester: $("#member-semester").value ? Number($("#member-semester").value) : "",
    address: $("#member-address").value.trim(),
    joinDate: $("#member-join-date").value,
    status: $("#member-status").value
  };

  const duplicate = state.members.some((item) => item.id === member.id && item.id !== editId);
  if (duplicate) {
    toast("Member ID already exists.", "error");
    return;
  }

  if (editId) {
    state.members = state.members.map((item) => item.id === editId ? member : item);
    state.transactions = state.transactions.map((transaction) => transaction.memberId === editId ? { ...transaction, memberId: member.id } : transaction);
    toast("Member updated.", "success");
  } else {
    state.members.push(member);
    toast("Member added.", "success");
  }

  saveState();
  resetMemberForm();
  renderAll();
}

function handleMemberAction(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const id = button.dataset.id;
  const action = button.dataset.action;
  const member = state.members.find((item) => item.id === id);
  if (!member) return;

  if (action === "edit") {
    $("#member-form-title").textContent = "Edit Member";
    $("#cancel-member-edit").classList.remove("hidden");
    $("#member-edit-id").value = member.id;
    $("#member-id").value = member.id;
    $("#member-name").value = member.name;
    $("#member-registration").value = member.registrationNo;
    $("#member-email").value = member.email;
    $("#member-phone").value = member.phone;
    $("#member-department").value = member.department;
    $("#member-semester").value = member.semester;
    $("#member-address").value = member.address;
    $("#member-join-date").value = member.joinDate;
    $("#member-status").value = member.status;
    $("#member-name").focus();
  }

  if (action === "toggle") {
    member.status = member.status === "Active" ? "Blocked" : "Active";
    saveState();
    renderAll();
    toast(`Member ${member.status.toLowerCase()}.`, "success");
  }

  if (action === "delete") {
    const hasTransactions = state.transactions.some((transaction) => transaction.memberId === id);
    if (hasTransactions) {
      toast("Members with transactions are kept for history.", "error");
      return;
    }
    if (confirm(`Delete ${member.name}?`)) {
      state.members = state.members.filter((item) => item.id !== id);
      saveState();
      renderAll();
      toast("Member deleted.", "success");
    }
  }
}

function resetMemberForm() {
  $("#member-form").reset();
  $("#member-edit-id").value = "";
  $("#member-form-title").textContent = "Add Member";
  $("#cancel-member-edit").classList.add("hidden");
  $("#member-join-date").value = todayISO();
  $("#member-status").value = "Active";
}

function handleIssueSubmit(event) {
  event.preventDefault();
  const memberId = $("#issue-member").value;
  const bookId = $("#issue-book").value;
  const issueDate = $("#issue-date").value;
  const dueDate = $("#due-date").value;
  const member = state.members.find((item) => item.id === memberId);
  const book = state.books.find((item) => item.id === bookId);

  if (!member || member.status !== "Active") {
    toast("Select an active member.", "error");
    return;
  }

  if (!book || Number(book.available) <= 0) {
    toast("Selected book is not available.", "error");
    return;
  }

  if (compareDate(issueDate, dueDate) > 0) {
    toast("Due date must be after issue date.", "error");
    return;
  }

  state.transactions.push({
    transactionId: nextId("T", state.transactions, "transactionId"),
    memberId,
    bookId,
    issueDate,
    dueDate,
    returnDate: null,
    status: "Issued",
    fine: 0,
    finePaid: false
  });

  book.available = Number(book.available) - 1;
  saveState();
  setDefaultDates();
  renderAll();
  toast("Book issued.", "success");
}

function handleReturnSubmit(event) {
  event.preventDefault();
  const transactionId = $("#return-transaction").value;
  const returnDate = $("#return-date").value;
  const transaction = state.transactions.find((item) => item.transactionId === transactionId);
  if (!transaction || transaction.status !== "Issued") {
    toast("Select an issued transaction.", "error");
    return;
  }

  if (compareDate(transaction.issueDate, returnDate) > 0) {
    toast("Return date cannot be before issue date.", "error");
    return;
  }

  const lateDays = lateDaysFor(transaction, returnDate);
  transaction.returnDate = returnDate;
  transaction.status = "Returned";
  transaction.fine = lateDays * Number(state.settings.fineRate);
  transaction.finePaid = transaction.fine === 0 || $("#fine-paid").checked;

  const book = state.books.find((item) => item.id === transaction.bookId);
  if (book) {
    book.available = Math.min(Number(book.quantity), Number(book.available) + 1);
  }

  saveState();
  setDefaultDates();
  renderAll();
  toast(`Book returned. Fine: ${formatMoney(transaction.fine)}.`, "success");
}

function handleTransactionAction(event) {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const transaction = state.transactions.find((item) => item.transactionId === button.dataset.id);
  if (!transaction) return;

  if (button.dataset.action === "mark-paid") {
    transaction.finePaid = true;
    saveState();
    renderAll();
    toast("Fine marked as paid.", "success");
  }
}

function handleSettingsSubmit(event) {
  event.preventDefault();
  const nextPassword = $("#setting-password").value;
  state.settings = {
    ...state.settings,
    libraryName: $("#setting-library-name").value.trim(),
    fineRate: Number($("#setting-fine-rate").value),
    defaultLoanDays: Number($("#setting-loan-days").value),
    username: $("#setting-username").value.trim(),
    password: nextPassword ? nextPassword : state.settings.password
  };
  saveState();
  renderAll();
  toast("Settings saved.", "success");
}

function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "smart-library-data.json";
  link.click();
  URL.revokeObjectURL(url);
}

function importData(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const imported = normalizeState(JSON.parse(reader.result));
      state = imported;
      saveState();
      renderAll();
      toast("Library data imported.", "success");
    } catch (error) {
      console.error(error);
      toast("Import failed. Choose a valid JSON export.", "error");
    } finally {
      event.target.value = "";
    }
  };
  reader.readAsText(file);
}

function resetDemoData() {
  if (!confirm("Reset all records to the demo library data?")) return;
  state = createDefaultState();
  saveState();
  setDefaultDates();
  renderAll();
  toast("Demo data restored.", "success");
}

function clearLibraryData() {
  if (!confirm("Clear all books, members, and transactions?")) return;
  state = {
    settings: { ...state.settings },
    books: [],
    members: [],
    transactions: []
  };
  saveState();
  renderAll();
  toast("Library records cleared.");
}

function setDefaultDates() {
  const today = todayISO();
  const due = addDaysISO(today, Number(state.settings.defaultLoanDays));
  $("#issue-date").value = today;
  $("#due-date").value = due;
  $("#return-date").value = today;
  resetBookForm();
  resetMemberForm();
}

function syncDueDate() {
  const issueDate = $("#issue-date").value || todayISO();
  $("#due-date").value = addDaysISO(issueDate, Number(state.settings.defaultLoanDays));
}

function renderReturnPreview() {
  const transaction = state.transactions.find((item) => item.transactionId === $("#return-transaction").value);
  const target = $("#return-preview");
  if (!transaction) {
    target.innerHTML = `<div class="preview-cell"><span>Status</span><strong>No issued transaction selected</strong></div>`;
    return;
  }

  const returnDate = $("#return-date").value || todayISO();
  const lateDays = lateDaysFor(transaction, returnDate);
  const fine = lateDays * Number(state.settings.fineRate);
  target.innerHTML = `
    <div class="preview-cell"><span>Member</span><strong>${escapeHTML(memberName(transaction.memberId))}</strong></div>
    <div class="preview-cell"><span>Book</span><strong>${escapeHTML(bookTitle(transaction.bookId))}</strong></div>
    <div class="preview-cell"><span>Late Days</span><strong>${lateDays}</strong></div>
    <div class="preview-cell"><span>Fine</span><strong>${formatMoney(fine)}</strong></div>
  `;
}

function populateCategoryFilter() {
  const select = $("#book-category-filter");
  const current = select.value;
  const categories = [...new Set(state.books.map((book) => book.category).filter(Boolean))].sort();
  select.innerHTML = `<option value="">All categories</option>` + categories.map((category) => (
    `<option value="${escapeHTML(category)}">${escapeHTML(category)}</option>`
  )).join("");
  select.value = categories.includes(current) ? current : "";
}

function populateSelect(selector, items, valueKey, labelFactory) {
  const select = $(selector);
  const previous = select.value;
  select.innerHTML = items.map((item) => {
    const value = item[valueKey];
    return `<option value="${escapeHTML(value)}">${escapeHTML(labelFactory(item))}</option>`;
  }).join("");
  if (items.some((item) => String(item[valueKey]) === previous)) {
    select.value = previous;
  }
}

function getStats() {
  const totalCopies = sum(state.books, "quantity");
  const availableCopies = sum(state.books, "available");
  const issued = issuedTransactions();
  const returned = state.transactions.filter((transaction) => transaction.status === "Returned");
  const overdue = issued.filter((transaction) => isOverdue(transaction));
  const totalFine = state.transactions.reduce((total, transaction) => total + Number(transaction.fine || 0), 0);
  const paidFine = state.transactions
    .filter((transaction) => transaction.finePaid)
    .reduce((total, transaction) => total + Number(transaction.fine || 0), 0);

  return {
    totalCopies,
    availableCopies,
    issuedCount: issued.length,
    returnedCount: returned.length,
    overdueCount: overdue.length,
    totalMembers: state.members.length,
    activeMembers: state.members.filter((member) => member.status === "Active").length,
    blockedMembers: state.members.filter((member) => member.status === "Blocked").length,
    totalFine,
    paidFine,
    pendingFine: totalFine - paidFine
  };
}

function categoryTotals() {
  const totals = new Map();
  state.books.forEach((book) => {
    const category = book.category || "Uncategorized";
    totals.set(category, (totals.get(category) || 0) + Number(book.quantity || 0));
  });
  return [...totals.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
}

function monthlyTransactionTotals() {
  const totals = new Map();
  state.transactions.forEach((transaction) => {
    const date = parseISO(transaction.issueDate);
    const label = date.toLocaleString(undefined, { month: "short", year: "2-digit" });
    totals.set(label, (totals.get(label) || 0) + 1);
  });
  return [...totals.entries()].map(([label, value]) => ({ label, value }));
}

function issuedTransactions() {
  return state.transactions.filter((transaction) => transaction.status === "Issued");
}

function memberName(memberId) {
  return state.members.find((member) => member.id === memberId)?.name || memberId;
}

function bookTitle(bookId) {
  return state.books.find((book) => book.id === bookId)?.title || bookId;
}

function displayStatus(transaction) {
  if (transaction.status === "Issued" && isOverdue(transaction)) return "Overdue";
  return transaction.status;
}

function isOverdue(transaction) {
  return transaction.status === "Issued" && compareDate(transaction.dueDate, todayISO()) < 0;
}

function lateDaysFor(transaction, returnDate) {
  return Math.max(0, daysBetween(transaction.dueDate, returnDate));
}

function bookStatusBadge(book) {
  const available = Number(book.available);
  if (available <= 0) return `<span class="badge out">Out of Stock</span>`;
  if (available <= 2) return `<span class="badge low">Low Stock</span>`;
  return `<span class="badge available">Available</span>`;
}

function statusBadge(status) {
  const key = String(status).toLowerCase();
  return `<span class="badge ${escapeHTML(key)}">${escapeHTML(status)}</span>`;
}

function fineBadge(transaction) {
  const fine = Number(transaction.fine || 0);
  if (fine <= 0) return "";
  return transaction.finePaid
    ? `<span class="badge paid">Paid</span>`
    : `<span class="badge unpaid">Pending</span>`;
}

function emptyRow(colspan, text) {
  return `<tr><td class="empty-row" colspan="${colspan}">${escapeHTML(text)}</td></tr>`;
}

function sum(collection, key) {
  return collection.reduce((total, item) => total + Number(item[key] || 0), 0);
}

function nextId(prefix, collection, field) {
  const max = collection.reduce((current, item) => {
    const number = Number(String(item[field] || "").replace(prefix, ""));
    return Number.isFinite(number) ? Math.max(current, number) : current;
  }, 0);
  return `${prefix}${String(max + 1).padStart(3, "0")}`;
}

function descDate(transaction) {
  return transaction.returnDate || transaction.issueDate;
}

function compareDate(a, b) {
  return parseISO(a).getTime() - parseISO(b).getTime();
}

function daysBetween(startDate, endDate) {
  const ms = parseISO(endDate).getTime() - parseISO(startDate).getTime();
  return Math.floor(ms / 86400000);
}

function todayISO() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDaysISO(isoDate, days) {
  const date = parseISO(isoDate);
  date.setDate(date.getDate() + Number(days));
  return toISO(date);
}

function toISO(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseISO(isoDate) {
  const [year, month, day] = String(isoDate).split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDate(isoDate) {
  if (!isoDate) return "-";
  return parseISO(isoDate).toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function formatDateLong(isoDate) {
  return parseISO(isoDate).toLocaleDateString(undefined, {
    weekday: "long",
    day: "2-digit",
    month: "long",
    year: "numeric"
  });
}

function formatMoney(value) {
  return `Rs. ${Number(value || 0).toLocaleString("en-IN")}`;
}

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  }[character]));
}

function toast(message, type = "") {
  const toastNode = document.createElement("div");
  toastNode.className = `toast ${type}`;
  toastNode.textContent = message;
  $("#toast-region").appendChild(toastNode);
  setTimeout(() => toastNode.remove(), 2800);
}

function refreshIcons() {
  if (window.lucide) {
    window.lucide.createIcons();
  }
}
