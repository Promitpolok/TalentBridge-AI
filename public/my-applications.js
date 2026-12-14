// =========================================
// TALENTBRIDGE AI - MY APPLICATIONS
// =========================================

const APPLICATION_SESSION_KEY = "talentbridge_session";

let studentApplications = [];

// =========================================
// 1. AUTHENTICATION
// =========================================

function getApplicationSession() {
  const storageTypes = [localStorage, sessionStorage];

  for (const storage of storageTypes) {
    try {
      const storedSession = storage.getItem(APPLICATION_SESSION_KEY);

      if (storedSession) {
        const session = JSON.parse(storedSession);

        if (session && session.access_token) {
          return session;
        }
      }
    } catch (error) {
      console.error("Unable to read student session:", error);
    }
  }

  return null;
}

// =========================================
// 2. API REQUEST
// =========================================

async function applicationApiRequest(url, options = {}) {
  const session = getApplicationSession();

  if (!session) {
    throw new Error("Your login session has expired. Please log in again.");
  }

  const response = await fetch(url, {
    ...options,
    method: options.method || "GET",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const data = await response.json();

  if (response.status === 401) {
    throw new Error("Your session has expired. Please log in again.");
  }

  if (!response.ok || !data.success) {
    throw new Error(
      data.error || data.message || "Unable to load your applications.",
    );
  }

  return data;
}

// =========================================
// 3. HTML ELEMENT HELPER
// =========================================

function createApplicationElement(tag, className, text) {
  const element = document.createElement(tag);

  if (className) {
    element.className = className;
  }

  if (text !== undefined && text !== null) {
    element.textContent = text;
  }

  return element;
}

// =========================================
// 4. FORMAT APPLICATION STATUS
// =========================================

function getApplicationStatus(status) {
  const statusDetails = {
    submitted: {
      label: "Pending",
      className: "status-submitted",
    },
    reviewing: {
      label: "Reviewing",
      className: "status-reviewing",
    },
    shortlisted: {
      label: "Shortlisted",
      className: "status-shortlisted",
    },
    rejected: {
      label: "Rejected",
      className: "status-rejected",
    },
    accepted: {
      label: "Accepted",
      className: "status-accepted",
    },
  };

  return (
    statusDetails[status] || {
      label: "Unknown",
      className: "",
    }
  );
}

// =========================================
// 5. FORMAT APPLICATION DATE
// =========================================

function formatApplicationDate(dateValue) {
  if (!dateValue) {
    return "Date unavailable";
  }

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// =========================================
// 6. UPDATE APPLICATION STATISTICS
// =========================================

function updateApplicationStatistics(applications) {
  const total = applications.length;

  const counts = {
    submitted: 0,
    reviewing: 0,
    shortlisted: 0,
    rejected: 0,
    accepted: 0,
  };

  applications.forEach((application) => {
    const status = application.status;

    if (Object.prototype.hasOwnProperty.call(counts, status)) {
      counts[status]++;
    }
  });

  document.getElementById("totalApplicationsCount").textContent = total;

  document.getElementById("pendingApplicationsCount").textContent =
    counts.submitted;

  document.getElementById("reviewingApplicationsCount").textContent =
    counts.reviewing;

  document.getElementById("shortlistedApplicationsCount").textContent =
    counts.shortlisted;

  document.getElementById("rejectedApplicationsCount").textContent =
    counts.rejected;

  document.getElementById("acceptedApplicationsCount").textContent =
    counts.accepted;
}

// =========================================
// 7. CREATE APPLICATION CARD
// =========================================

function createApplicationCard(application) {
  const job = application.job || {};

  const card = createApplicationElement("article", "application-card");

  const main = createApplicationElement("div", "application-card-main");

  const jobTitle = createApplicationElement(
    "h3",
    "",
    job.title || "Job details unavailable",
  );

  const companyName = createApplicationElement(
    "p",
    "application-company",
    job.company_name || "Company not specified",
  );

  const metadata = createApplicationElement("div", "application-meta");

  const location = createApplicationElement("span", "");

  const locationIcon = document.createElement("i");
  locationIcon.className = "fa-solid fa-location-dot";

  location.appendChild(locationIcon);
  location.appendChild(
    document.createTextNode(job.location || "Location not specified"),
  );

  const employmentType = createApplicationElement("span", "");

  const employmentIcon = document.createElement("i");
  employmentIcon.className = "fa-solid fa-briefcase";

  employmentType.appendChild(employmentIcon);
  employmentType.appendChild(
    document.createTextNode(
      job.employment_type || "Employment type not specified",
    ),
  );

  metadata.appendChild(location);
  metadata.appendChild(employmentType);

  main.appendChild(jobTitle);
  main.appendChild(companyName);
  main.appendChild(metadata);

  const side = createApplicationElement("div", "application-card-side");

  const statusDetails = getApplicationStatus(application.status);

  const statusBadge = createApplicationElement(
    "span",
    `application-status ${statusDetails.className}`,
    statusDetails.label,
  );

  const appliedDate = createApplicationElement(
    "span",
    "application-date",
    `Applied: ${formatApplicationDate(application.applied_at)}`,
  );

  side.appendChild(statusBadge);
  side.appendChild(appliedDate);

  card.appendChild(main);
  card.appendChild(side);

  return card;
}

// =========================================
// 8. FILTER AND RENDER APPLICATIONS
// =========================================

function renderStudentApplications() {
  const applicationsList = document.getElementById("applicationsList");

  const resultCount = document.getElementById("applicationsResultCount");

  const searchInput = document.getElementById("applicationSearchInput");

  const statusFilter = document.getElementById("applicationStatusFilter");

  const searchTerm = searchInput.value.trim().toLowerCase();
  const selectedStatus = statusFilter.value;

  const filteredApplications = studentApplications.filter((application) => {
    const job = application.job || {};

    const title = (job.title || "").toLowerCase();
    const company = (job.company_name || "").toLowerCase();

    const matchesSearch =
      title.includes(searchTerm) || company.includes(searchTerm);

    const matchesStatus =
      selectedStatus === "all" || application.status === selectedStatus;

    return matchesSearch && matchesStatus;
  });

  resultCount.textContent = `Showing ${filteredApplications.length} of ${studentApplications.length} applications`;

  applicationsList.innerHTML = "";

  if (filteredApplications.length === 0) {
    const emptyState = createApplicationElement("div", "applications-empty");

    const emptyIcon = document.createElement("i");
    emptyIcon.className = "fa-solid fa-folder-open";

    const emptyTitle = createApplicationElement(
      "h3",
      "",
      studentApplications.length === 0
        ? "No Applications Yet"
        : "No Matching Applications",
    );

    const emptyDescription = createApplicationElement(
      "p",
      "",
      studentApplications.length === 0
        ? "You haven't applied for any jobs yet. Explore available opportunities to get started."
        : "Try changing your search term or selecting a different application status.",
    );

    emptyState.appendChild(emptyIcon);
    emptyState.appendChild(emptyTitle);
    emptyState.appendChild(emptyDescription);

    applicationsList.appendChild(emptyState);

    return;
  }

  filteredApplications.forEach((application) => {
    applicationsList.appendChild(createApplicationCard(application));
  });
}

// =========================================
// 9. LOAD STUDENT APPLICATIONS
// =========================================

async function loadStudentApplications() {
  const applicationsList = document.getElementById("applicationsList");

  const resultCount = document.getElementById("applicationsResultCount");

  const message = document.getElementById("applicationsMessage");

  const refreshButton = document.getElementById("refreshApplicationsBtn");

  applicationsList.innerHTML = `
    <div class="applications-loading">
      <i class="fa-solid fa-spinner fa-spin"></i>
      Loading your applications...
    </div>
  `;

  resultCount.textContent = "Loading your applications...";

  message.hidden = true;
  refreshButton.disabled = true;

  try {
    const data = await applicationApiRequest("/api/student/applications");

    studentApplications = Array.isArray(data.applications)
      ? data.applications
      : [];

    updateApplicationStatistics(studentApplications);

    renderStudentApplications();
  } catch (error) {
    console.error("Student applications loading error:", error);

    applicationsList.innerHTML = `
      <div class="applications-error">
        <i class="fa-solid fa-circle-exclamation"></i>
        <h3>Unable to Load Applications</h3>
        <p></p>
      </div>
    `;

    applicationsList.querySelector(".applications-error p").textContent =
      error.message;

    resultCount.textContent = "Unable to load applications.";

    message.textContent = error.message;
    message.className = "applications-message error";
    message.hidden = false;
  } finally {
    refreshButton.disabled = false;
  }
}

// =========================================
// 10. INITIALIZE PAGE
// =========================================

function initializeMyApplicationsPage() {
  const searchInput = document.getElementById("applicationSearchInput");

  const statusFilter = document.getElementById("applicationStatusFilter");

  const refreshButton = document.getElementById("refreshApplicationsBtn");

  searchInput.addEventListener("input", () => {
    renderStudentApplications();
  });

  statusFilter.addEventListener("change", () => {
    renderStudentApplications();
  });

  refreshButton.addEventListener("click", () => {
    loadStudentApplications();
  });

  loadStudentApplications();
}

// =========================================
// 11. PAGE STARTUP
// =========================================

document.addEventListener("DOMContentLoaded", () => {
  initializeMyApplicationsPage();
});
