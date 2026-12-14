// ============================================
// TALENTBRIDGE AI — ADMIN DASHBOARD
// ============================================

// 1. SESSION MANAGEMENT
const SESSION_KEY = "talentbridge_session";
const USER_KEY = "talentbridge_user";

function getAdminSession() {
  const storageTypes = [localStorage, sessionStorage];

  for (const storage of storageTypes) {
    try {
      const session = JSON.parse(storage.getItem(SESSION_KEY) || "null");
      const user = JSON.parse(storage.getItem(USER_KEY) || "null");

      if (session && session.access_token && user) {
        return { session, user };
      }
    } catch (error) {
      console.error("Unable to read admin session:", error);
    }
  }

  return null;
}

function clearAdminSession() {
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(USER_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(USER_KEY);
}

// 2. AUTHENTICATED API REQUESTS
async function adminApiRequest(url, options = {}) {
  const auth = getAdminSession();

  if (!auth) {
    window.location.href = "login.html";
    throw new Error("Your session has expired. Please log in again.");
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${auth.session.access_token}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  let data;

  try {
    data = await response.json();
  } catch {
    data = {};
  }

  if (response.status === 401 || response.status === 403) {
    clearAdminSession();
    window.location.href = "login.html";
    throw new Error("Administrator access is required. Please log in again.");
  }

  if (!response.ok || !data.success) {
    throw new Error(
      data.error || data.message || "The request could not be completed.",
    );
  }

  return data;
}

// 3. HTML SAFETY
function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };

    return entities[character];
  });
}

// 4. DATE FORMATTING
function formatDate(dateValue) {
  if (!dateValue) return "—";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// 5. ADMIN INFORMATION

function loadAdminInformation() {
  const auth = getAdminSession();

  if (!auth) return;

  const name = auth.user.full_name || "Administrator";
  const email = auth.user.email || "—";

  const adminName = document.getElementById("adminName");
  const welcomeName = document.getElementById("welcomeAdminName");
  const profileName = document.getElementById("profileAdminName");
  const profileEmail = document.getElementById("profileAdminEmail");

  const profileFullName = document.getElementById("profileFullName");
  const profileEmailAddress = document.getElementById("profileEmailAddress");

  if (adminName) adminName.textContent = name;
  if (welcomeName) welcomeName.textContent = name;

  if (profileName) profileName.textContent = name;
  if (profileEmail) profileEmail.textContent = email;

  if (profileFullName) profileFullName.textContent = name;
  if (profileEmailAddress) profileEmailAddress.textContent = email;
}

// 6. DASHBOARD NAVIGATION

function initializeNavigation() {
  const navLinks = document.querySelectorAll(".nav-item[data-section]");

  const sectionTriggers = document.querySelectorAll("[data-section]");

  const sections = document.querySelectorAll(".admin-section");

  const sectionTitles = {
    overview: "Dashboard Overview",
    approvals: "Recruiter Approvals",
    users: "User Management",
    recruiters: "Recruiter Management",
    profile: "Admin Profile",
  };

  sectionTriggers.forEach((trigger) => {
    trigger.addEventListener("click", (event) => {
      event.preventDefault();

      const target = trigger.dataset.section;

      // Update sidebar active state
      navLinks.forEach((link) => {
        link.classList.toggle("active", link.dataset.section === target);
      });

      // Show the selected section
      sections.forEach((section) => {
        section.classList.toggle("active", section.id === target);
      });

      // Update page headings
      const title = sectionTitles[target] || "Admin Dashboard";

      const pageTitle = document.getElementById("pageTitle");
      const breadcrumb = document.getElementById("breadcrumbText");

      if (pageTitle) pageTitle.textContent = title;
      if (breadcrumb) breadcrumb.textContent = title;

      // Refresh recruiter applications when opening approvals
      if (target === "approvals") {
        loadPendingRecruiters();
      }
    });
  });
}

// 7. MESSAGE DISPLAY
function showAdminMessage(message, type = "success") {
  const messageBox = document.getElementById("approvalMessage");

  if (!messageBox) return;

  messageBox.textContent = message;
  messageBox.className = `admin-message ${type}`;
  messageBox.style.display = "block";

  window.setTimeout(() => {
    messageBox.style.display = "none";
  }, 5000);
}

// 8. RECRUITER TABLE ROWS

function createRecruiterRow(recruiter, showActions = false) {
  const name = escapeHTML(recruiter.full_name || "Unnamed Recruiter");
  const email = escapeHTML(recruiter.email || "—");
  const company = escapeHTML(recruiter.company_name || "—");
  const website = escapeHTML(recruiter.company_website || "—");
  const date = formatDate(recruiter.created_at);

  // Pending Applications table: 6 columns
  if (showActions) {
    return `
      <tr>
        <td>${name}</td>
        <td>${email}</td>
        <td>${company}</td>
        <td>${website}</td>
        <td>${date}</td>
        <td>
          <div class="action-buttons">
            <button
              class="btn-approve"
              data-action="approve"
              data-id="${escapeHTML(recruiter.id)}"
              type="button"
            >
              <i class="fas fa-check"></i> Approve
            </button>

            <button
              class="btn-reject"
              data-action="reject"
              data-id="${escapeHTML(recruiter.id)}"
              type="button"
            >
              <i class="fas fa-times"></i> Reject
            </button>
          </div>
        </td>
      </tr>
    `;
  }

  // Recent Applications table: 4 columns
  return `
    <tr>
      <td>${name}</td>
      <td>${company}</td>
      <td>${date}</td>
      <td><span class="status-badge pending">Pending</span></td>
    </tr>
  `;
}

// 9. LOAD PENDING RECRUITERS
async function loadPendingRecruiters() {
  const tableBody = document.getElementById("pendingRecruitersTable");
  const recentTable = document.getElementById("recentRecruitersTable");

  if (tableBody) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="6">Loading recruiter applications...</td>
      </tr>
    `;
  }

  if (recentTable) {
    recentTable.innerHTML = `
      <tr>
        <td colspan="4">Loading recent applications...</td>
      </tr>
    `;
  }

  try {
    const result = await adminApiRequest("/api/admin/recruiters/pending");

    const recruiters = Array.isArray(result.recruiters)
      ? result.recruiters
      : [];

    // Pending count
    const pendingCount = document.getElementById("pendingApprovals");
    const pendingText = document.getElementById("pendingCountText");

    if (pendingCount) pendingCount.textContent = recruiters.length;
    if (pendingText) {
      pendingText.textContent = `${recruiters.length} pending application(s)`;
    }

    // Pending recruiter table
    if (tableBody) {
      tableBody.innerHTML = recruiters.length
        ? recruiters
            .map((recruiter) => createRecruiterRow(recruiter, true))
            .join("")
        : `
          <tr>
            <td colspan="5">No pending recruiter applications.</td>
          </tr>
        `;
    }

    // Recent applications table
    if (recentTable) {
      recentTable.innerHTML = recruiters.length
        ? recruiters
            .slice(0, 5)
            .map((recruiter) => createRecruiterRow(recruiter, false))
            .join("")
        : `
          <tr>
            <td colspan="4">No pending applications.</td>
          </tr>
        `;
    }
  } catch (error) {
    console.error("Recruiter loading error:", error);

    if (tableBody) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="5">Unable to load recruiter applications.</td>
        </tr>
      `;
    }

    if (recentTable) {
      recentTable.innerHTML = `
        <tr>
          <td colspan="4">Unable to load recent applications.</td>
        </tr>
      `;
    }

    showAdminMessage(error.message, "error");
  }
}

// 10. APPROVE OR REJECT RECRUITER
async function updateRecruiterStatus(recruiterId, action) {
  const isApprove = action === "approve";

  const confirmationMessage = isApprove
    ? "Are you sure you want to approve this recruiter?"
    : "Are you sure you want to reject this recruiter?";

  if (!window.confirm(confirmationMessage)) return;

  try {
    const result = await adminApiRequest(
      `/api/admin/recruiters/${encodeURIComponent(recruiterId)}/${action}`,
      {
        method: "PATCH",
      },
    );

    showAdminMessage(
      result.message ||
        (isApprove
          ? "Recruiter approved successfully."
          : "Recruiter rejected successfully."),
      "success",
    );

    await loadPendingRecruiters();
  } catch (error) {
    console.error("Recruiter status update error:", error);
    showAdminMessage(error.message, "error");
  }
}

// 11. RECRUITER ACTION BUTTONS
function initializeRecruiterActions() {
  document.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-action][data-id]");

    if (!button) return;

    const action = button.dataset.action;
    const recruiterId = button.dataset.id;

    if (!["approve", "reject"].includes(action) || !recruiterId) {
      return;
    }

    updateRecruiterStatus(recruiterId, action);
  });
}

// 11.5 USER MANAGEMENT

// Store registered users for searching and filtering.
let allAdminUsers = [];

// Determine the status displayed for each user.
function getUserStatus(user) {
  if (user.role === "recruiter") {
    return user.recruiter_status || "pending";
  }

  return "active";
}

// Create one registered-user table row.
function createUserRow(user) {
  const name = escapeHTML(user.full_name || "Unnamed User");
  const email = escapeHTML(user.email || "—");
  const role = escapeHTML(user.role || "unknown");
  const company = escapeHTML(user.company_name || "—");
  const date = formatDate(user.created_at);

  const status = getUserStatus(user);
  const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);

  return `
    <tr>
      <td>${name}</td>
      <td>${email}</td>
      <td>${role.charAt(0).toUpperCase() + role.slice(1)}</td>
      <td>${company}</td>
      <td>
        <span class="status-badge ${escapeHTML(status)}">
          ${escapeHTML(statusLabel)}
        </span>
      </td>
      <td>${date}</td>
    </tr>
  `;
}

// Display users according to the current search and role filter.
function renderAdminUsers() {
  const tableBody = document.getElementById("usersTable");
  const searchInput = document.getElementById("userSearchInput");
  const roleFilter = document.getElementById("userRoleFilter");

  if (!tableBody) return;

  const searchTerm = searchInput ? searchInput.value.trim().toLowerCase() : "";

  const selectedRole = roleFilter ? roleFilter.value : "all";

  const filteredUsers = allAdminUsers.filter((user) => {
    const name = String(user.full_name || "").toLowerCase();
    const email = String(user.email || "").toLowerCase();

    const matchesSearch =
      name.includes(searchTerm) || email.includes(searchTerm);

    const matchesRole = selectedRole === "all" || user.role === selectedRole;

    return matchesSearch && matchesRole;
  });

  if (filteredUsers.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="6" class="empty-state">
          No matching users found.
        </td>
      </tr>
    `;
    return;
  }

  tableBody.innerHTML = filteredUsers
    .map((user) => createUserRow(user))
    .join("");
}

// Retrieve registered users from the backend API.
async function loadAdminUsers() {
  const tableBody = document.getElementById("usersTable");
  const message = document.getElementById("usersMessage");

  if (!tableBody) return;

  tableBody.innerHTML = `
    <tr>
      <td colspan="6" class="empty-state">
        Loading registered users...
      </td>
    </tr>
  `;

  if (message) {
    message.textContent = "";
  }

  try {
    const result = await adminApiRequest("/api/admin/users");

    allAdminUsers = Array.isArray(result.users) ? result.users : [];

    renderAdminUsers();
    renderRecruiterManagement();

    if (message) {
      message.textContent = `${allAdminUsers.length} registered user(s) found.`;
    }
  } catch (error) {
    console.error("Admin Users Loading Error:", error);

    tableBody.innerHTML = `
      <tr>
        <td colspan="6" class="empty-state">
          Unable to load registered users.
        </td>
      </tr>
    `;

    if (message) {
      message.textContent = error.message;
    }
  }
}

// Initialize user search, role filter, and refresh button.
function initializeUserManagement() {
  const searchInput = document.getElementById("userSearchInput");
  const roleFilter = document.getElementById("userRoleFilter");
  const refreshButton = document.getElementById("refreshUsersBtn");

  if (searchInput) {
    searchInput.addEventListener("input", renderAdminUsers);
  }

  if (roleFilter) {
    roleFilter.addEventListener("change", renderAdminUsers);
  }

  if (refreshButton) {
    refreshButton.addEventListener("click", loadAdminUsers);
  }
}

// 11.6 RECRUITER MANAGEMENT

// Display recruiter accounts using search and status filters.
function renderRecruiterManagement() {
  const tableBody = document.getElementById("allRecruitersTable");
  const searchInput = document.getElementById("recruiterSearchInput");
  const statusFilter = document.getElementById("recruiterStatusFilter");

  if (!tableBody) return;

  const searchTerm = searchInput ? searchInput.value.trim().toLowerCase() : "";

  const selectedStatus = statusFilter ? statusFilter.value : "all";

  const recruiters = allAdminUsers.filter((user) => {
    return user.role === "recruiter";
  });

  const filteredRecruiters = recruiters.filter((recruiter) => {
    const name = String(recruiter.full_name || "").toLowerCase();
    const email = String(recruiter.email || "").toLowerCase();
    const company = String(recruiter.company_name || "").toLowerCase();

    const status = String(
      recruiter.recruiter_status || "pending",
    ).toLowerCase();

    const matchesSearch =
      name.includes(searchTerm) ||
      email.includes(searchTerm) ||
      company.includes(searchTerm);

    const matchesStatus = selectedStatus === "all" || status === selectedStatus;

    return matchesSearch && matchesStatus;
  });

  if (filteredRecruiters.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="5" class="empty-state">
          No matching recruiter accounts found.
        </td>
      </tr>
    `;
    return;
  }

  tableBody.innerHTML = filteredRecruiters
    .map((recruiter) => {
      const name = escapeHTML(recruiter.full_name || "Unnamed Recruiter");

      const email = escapeHTML(recruiter.email || "—");
      const company = escapeHTML(recruiter.company_name || "—");
      const date = formatDate(recruiter.created_at);

      const status = String(
        recruiter.recruiter_status || "pending",
      ).toLowerCase();

      const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);

      return `
        <tr>
          <td>${name}</td>
          <td>${email}</td>
          <td>${company}</td>
          <td>
            <span class="status-badge ${escapeHTML(status)}">
              ${escapeHTML(statusLabel)}
            </span>
          </td>
          <td>${date}</td>
        </tr>
      `;
    })
    .join("");
}

// Initialize recruiter search, status filter, and refresh.
function initializeRecruiterManagement() {
  const searchInput = document.getElementById("recruiterSearchInput");
  const statusFilter = document.getElementById("recruiterStatusFilter");
  const refreshButton = document.getElementById("refreshRecruitersListBtn");

  if (searchInput) {
    searchInput.addEventListener("input", renderRecruiterManagement);
  }

  if (statusFilter) {
    statusFilter.addEventListener("change", renderRecruiterManagement);
  }

  if (refreshButton) {
    refreshButton.addEventListener("click", async () => {
      const tableBody = document.getElementById("allRecruitersTable");
      const message = document.getElementById("recruitersMessage");

      if (tableBody) {
        tableBody.innerHTML = `
        <tr>
          <td colspan="5" class="empty-state">
            Refreshing recruiter accounts...
          </td>
        </tr>
      `;
      }

      if (message) {
        message.textContent = "";
      }

      await loadAdminUsers();

      if (message) {
        message.textContent = "Recruiter accounts refreshed successfully.";
      }
    });
  }
}

// 12. REFRESH BUTTON
function initializeRefreshButton() {
  const refreshButton = document.getElementById("refreshRecruitersBtn");

  if (refreshButton) {
    refreshButton.addEventListener("click", () => {
      loadPendingRecruiters();
    });
  }
}

// 13. LOGOUT
function initializeLogout() {
  const logoutButton = document.getElementById("logoutBtn");

  if (!logoutButton) return;

  logoutButton.addEventListener("click", () => {
    const confirmed = window.confirm("Are you sure you want to log out?");

    if (!confirmed) return;

    clearAdminSession();
    window.location.href = "login.html";
  });
}

// 13.5 LOAD DASHBOARD STATISTICS
async function loadDashboardStatistics() {
  try {
    const result = await adminApiRequest("/api/admin/dashboard-stats");

    const stats = result.statistics;

    const totalStudents = document.getElementById("totalStudents");
    const totalRecruiters = document.getElementById("totalRecruiters");
    const pendingApprovals = document.getElementById("pendingApprovals");
    const approvedRecruiters = document.getElementById("approvedRecruiters");

    if (totalStudents) {
      totalStudents.textContent = stats.totalStudents ?? 0;
    }

    if (totalRecruiters) {
      totalRecruiters.textContent = stats.totalRecruiters ?? 0;
    }

    if (pendingApprovals) {
      pendingApprovals.textContent = stats.pendingApprovals ?? 0;
    }

    if (approvedRecruiters) {
      approvedRecruiters.textContent = stats.approvedRecruiters ?? 0;
    }
  } catch (error) {
    console.error("Dashboard statistics loading error:", error);
  }
}

// 14. INITIALIZE ADMIN DASHBOARD
document.addEventListener("DOMContentLoaded", async () => {
  const auth = getAdminSession();

  if (!auth) {
    window.location.href = "login.html";
    return;
  }

  if (auth.user.role !== "admin") {
    clearAdminSession();
    window.location.href = "login.html";
    return;
  }

  loadAdminInformation();
  await loadDashboardStatistics();
  initializeNavigation();
  initializeRecruiterActions();
  initializeRefreshButton();
  initializeUserManagement(); // NEW
  initializeRecruiterManagement();
  initializeLogout();

  // Backend verifies the actual administrator role.
  await loadPendingRecruiters();
  await loadAdminUsers(); // NEW
});
