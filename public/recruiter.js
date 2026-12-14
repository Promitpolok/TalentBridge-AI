/* =========================================
   TALENTBRIDGE AI - RECRUITER DASHBOARD
========================================= */

// =========================================
// 1. GET RECRUITER SESSION
// =========================================

function getRecruiterSession() {
  const savedSession =
    localStorage.getItem("talentbridge_session") ||
    sessionStorage.getItem("talentbridge_session");

  const savedUser =
    localStorage.getItem("talentbridge_user") ||
    sessionStorage.getItem("talentbridge_user");

  if (!savedSession || !savedUser) {
    return null;
  }

  try {
    return {
      session: JSON.parse(savedSession),
      user: JSON.parse(savedUser),
    };
  } catch (error) {
    console.error("Unable to read recruiter session:", error);
    return null;
  }
}

// =========================================
// 2. AUTHENTICATION CHECK
// =========================================

const recruiterAuth = getRecruiterSession();

if (
  !recruiterAuth ||
  !recruiterAuth.session.access_token ||
  recruiterAuth.user.role !== "recruiter"
) {
  localStorage.removeItem("talentbridge_session");
  localStorage.removeItem("talentbridge_user");

  sessionStorage.removeItem("talentbridge_session");
  sessionStorage.removeItem("talentbridge_user");

  window.location.href = "login.html";
}

// =========================================
// 3. PAGE INITIALIZATION
// =========================================

document.addEventListener("DOMContentLoaded", () => {
  if (!recruiterAuth) {
    return;
  }

  initializeRecruiterNavigation();
  initializeMobileMenu();
  loadRecruiterInformation();
  displayCurrentDate();
  loadRecruiterDashboardStats();

  initializeJobForm();
  loadRecruiterJobs();
  initializeApplicationFilters();
  loadRecruiterApplications();

  // Initialize AI evaluation history
  initializeEvaluationHistoryControls();
  loadRecruiterEvaluations();
});

// =========================================
// 4. RECRUITER NAVIGATION
// =========================================

function initializeRecruiterNavigation() {
  const navigationItems = document.querySelectorAll(".nav-item[data-section]");

  const dashboardSections = document.querySelectorAll(".dashboard-section");

  const pageTitle = document.getElementById("pageTitle");

  const sectionTitles = {
    overview: "Recruiter Overview",
    jobs: "Job Management",
    applications: "Candidate Applications",
    evaluation: "AI Candidate Evaluation",
    profile: "Company Profile",
  };

  function showSection(sectionId) {
    const targetSection = document.getElementById(sectionId);

    if (!targetSection) {
      return;
    }

    navigationItems.forEach((item) => {
      item.classList.toggle("active", item.dataset.section === sectionId);
    });

    dashboardSections.forEach((section) => {
      section.classList.toggle("active", section.id === sectionId);
    });

    if (pageTitle) {
      pageTitle.textContent = sectionTitles[sectionId] || "Recruiter Dashboard";
    }

    document.getElementById("sidebar")?.classList.remove("open");
    if (sectionId === "applications") {
      loadRecruiterApplications();
    }

    if (sectionId === "evaluation") {
      loadRecruiterEvaluations();
    }
  }

  navigationItems.forEach((item) => {
    item.addEventListener("click", (event) => {
      event.preventDefault();

      showSection(item.dataset.section);
    });
  });

  // Quick action buttons
  document.querySelectorAll("[data-target]").forEach((button) => {
    // Pending Review card: open applications filtered by Pending.
    const pendingReviewCard = document.getElementById("pendingReviewCard");

    if (pendingReviewCard) {
      pendingReviewCard.style.cursor = "pointer";

      pendingReviewCard.addEventListener("click", () => {
        showSection("applications");

        const statusFilter = document.getElementById("applicationStatusFilter");

        if (statusFilter) {
          statusFilter.value = "submitted";
          renderRecruiterApplications();
        }
      });
    }
    button.addEventListener("click", () => {
      showSection(button.dataset.target);
    });
  });
}

// =========================================
// 5. MOBILE SIDEBAR
// =========================================

function initializeMobileMenu() {
  const menuToggle = document.getElementById("menuToggle");
  const sidebar = document.getElementById("sidebar");

  if (!menuToggle || !sidebar) {
    return;
  }

  menuToggle.addEventListener("click", () => {
    sidebar.classList.toggle("open");
  });

  document.addEventListener("click", (event) => {
    if (
      window.innerWidth <= 768 &&
      !sidebar.contains(event.target) &&
      !menuToggle.contains(event.target)
    ) {
      sidebar.classList.remove("open");
    }
  });
}

// =========================================
// 6. LOAD RECRUITER INFORMATION
// =========================================

function loadRecruiterInformation() {
  const user = recruiterAuth.user;

  const fullName = user.full_name || "Recruiter";
  const email = user.email || "Not available";

  const companyName = user.company_name || "Company Account";

  const companyWebsite = user.company_website || "Not provided";

  const elements = {
    sidebarRecruiterName: fullName,
    sidebarCompanyName: companyName,

    welcomeRecruiterName: fullName,

    profileRecruiterName: fullName,
    profileEmail: email,
    profileCompany: companyName,
    profileCompanyName: companyName,
    profileWebsite: companyWebsite,
  };

  Object.entries(elements).forEach(([id, value]) => {
    const element = document.getElementById(id);

    if (element) {
      element.textContent = value;
    }
  });

  const approvalStatus = document.getElementById("profileApprovalStatus");

  if (approvalStatus) {
    approvalStatus.textContent = "Approved";
    approvalStatus.style.color = "#16A36A";
  }
}

// =========================================
// 7. DISPLAY CURRENT DATE
// =========================================

function displayCurrentDate() {
  const dateElement = document.getElementById("currentDate");

  if (!dateElement) {
    return;
  }

  const today = new Date();

  dateElement.textContent = today.toLocaleDateString("en-US", {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

// =========================================
// 8. LOAD RECRUITER DASHBOARD STATISTICS
// =========================================

async function loadRecruiterDashboardStats() {
  const session = recruiterAuth.session;

  try {
    const response = await fetch("/api/recruiter/dashboard-stats", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.error || "Unable to load dashboard statistics.");
    }

    const statistics = result.statistics;

    document.getElementById("totalJobs").textContent =
      statistics.totalJobs ?? 0;

    document.getElementById("activeJobs").textContent =
      statistics.activeJobs ?? 0;

    document.getElementById("totalApplications").textContent =
      statistics.totalApplications ?? 0;

    document.getElementById("pendingReview").textContent =
      statistics.pendingReview ?? 0;

    document.getElementById("shortlisted").textContent =
      statistics.shortlisted ?? 0;
    document.getElementById("reviewingApplications").textContent =
      statistics.reviewingApplications ?? 0;

    document.getElementById("rejectedApplications").textContent =
      statistics.rejectedApplications ?? 0;

    document.getElementById("acceptedApplications").textContent =
      statistics.acceptedApplications ?? 0;
  } catch (error) {
    console.error("Recruiter dashboard statistics error:", error);
  }
}

// =========================================
// 8. LOGOUT
// =========================================

const logoutButton = document.getElementById("logoutBtn");

if (logoutButton) {
  logoutButton.addEventListener("click", (event) => {
    event.preventDefault();

    localStorage.removeItem("talentbridge_session");
    localStorage.removeItem("talentbridge_user");

    sessionStorage.removeItem("talentbridge_session");
    sessionStorage.removeItem("talentbridge_user");

    window.location.href = "login.html";
  });
}

// =========================================
// 9. RECRUITER JOB FORM INITIALIZATION
// =========================================

function initializeJobForm() {
  const createJobBtn = document.getElementById("createJobBtn");
  const jobFormContainer = document.getElementById("jobFormContainer");
  const createJobForm = document.getElementById("createJobForm");
  const cancelJobBtn = document.getElementById("cancelJobBtn");

  if (!createJobBtn || !jobFormContainer || !createJobForm) {
    return;
  }

  createJobBtn.addEventListener("click", () => {
    jobFormContainer.hidden = false;
    jobFormContainer.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  });

  if (cancelJobBtn) {
    cancelJobBtn.addEventListener("click", () => {
      createJobForm.reset();
      editingJobId = null;
      jobFormContainer.hidden = true;
      document.getElementById("customSkillsList").innerHTML = "";
      customJobSkills = [];
    });
  }

  initializeCustomSkills();
  createJobForm.addEventListener("submit", handleCreateJobSubmit);
}

// =========================================
// OPEN EXISTING JOB FOR EDITING
// =========================================

function openJobForEditing(job) {
  const jobFormContainer = document.getElementById("jobFormContainer");
  const form = document.getElementById("createJobForm");
  const message = document.getElementById("jobFormMessage");

  if (!jobFormContainer || !form) return;

  editingJobId = job.id;

  form.reset();
  customJobSkills = [];
  renderCustomJobSkills();

  document.getElementById("jobTitle").value = job.title || "";
  document.getElementById("jobDescription").value = job.description || "";
  document.getElementById("jobLocation").value = job.location || "";
  document.getElementById("employmentType").value = job.employment_type || "";

  const requiredSkills = Array.isArray(job.required_skills)
    ? job.required_skills
    : [];

  document
    .querySelectorAll('input[name="requiredSkill"]')
    .forEach((checkbox) => {
      checkbox.checked = requiredSkills.includes(checkbox.value);
    });

  const predefinedSkills = Array.from(
    document.querySelectorAll('input[name="requiredSkill"]'),
  ).map((checkbox) => checkbox.value);

  customJobSkills = requiredSkills.filter(
    (skill) => !predefinedSkills.includes(skill),
  );

  renderCustomJobSkills();

  if (message) {
    message.textContent = `Editing: ${job.title}`;
    message.style.color = "#77738a";
  }

  jobFormContainer.hidden = false;
  jobFormContainer.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

// =========================================
// 10. CUSTOM JOB SKILLS
// =========================================

let customJobSkills = [];
let editingJobId = null;

function initializeCustomSkills() {
  const addButton = document.getElementById("addCustomSkillBtn");
  const skillInput = document.getElementById("customSkillInput");

  if (!addButton || !skillInput) {
    return;
  }

  addButton.addEventListener("click", addCustomJobSkill);

  skillInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addCustomJobSkill();
    }
  });
}

function addCustomJobSkill() {
  const skillInput = document.getElementById("customSkillInput");
  const skillName = skillInput.value.trim();

  if (!skillName) {
    return;
  }

  const existingSkills = [
    ...document.querySelectorAll('input[name="requiredSkill"]:checked'),
  ].map((checkbox) => checkbox.value.toLowerCase());

  const duplicate =
    existingSkills.includes(skillName.toLowerCase()) ||
    customJobSkills.some(
      (skill) => skill.toLowerCase() === skillName.toLowerCase(),
    );

  if (duplicate) {
    alert("This skill has already been selected.");
    return;
  }

  customJobSkills.push(skillName);
  skillInput.value = "";

  renderCustomJobSkills();
}

function renderCustomJobSkills() {
  const container = document.getElementById("customSkillsList");

  container.innerHTML = "";

  customJobSkills.forEach((skill, index) => {
    const tag = document.createElement("span");
    tag.className = "custom-skill-tag";

    const name = document.createElement("span");
    name.textContent = skill;

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.textContent = "×";
    removeButton.setAttribute("aria-label", `Remove ${skill}`);

    removeButton.addEventListener("click", () => {
      customJobSkills.splice(index, 1);
      renderCustomJobSkills();
    });

    tag.appendChild(name);
    tag.appendChild(removeButton);
    container.appendChild(tag);
  });
}

// =========================================
// 11. CREATE JOB POSTING
// =========================================

async function handleCreateJobSubmit(event) {
  event.preventDefault();

  const form = event.currentTarget;
  const message = document.getElementById("jobFormMessage");
  const submitButtons = form.querySelectorAll('button[type="submit"]');

  const selectedSkills = Array.from(
    form.querySelectorAll('input[name="requiredSkill"]:checked'),
  ).map((checkbox) => checkbox.value);

  const requiredSkills = [...selectedSkills, ...customJobSkills];

  if (requiredSkills.length === 0) {
    message.textContent = "Please select or add at least one required skill.";
    message.style.color = "#dc2626";
    return;
  }

  const status = event.submitter?.dataset.status === "open" ? "open" : "draft";

  const payload = {
    title: document.getElementById("jobTitle").value.trim(),
    description: document.getElementById("jobDescription").value.trim(),
    location: document.getElementById("jobLocation").value.trim(),
    employment_type: document.getElementById("employmentType").value,
    required_skills: requiredSkills,
    status,
  };

  submitButtons.forEach((button) => {
    button.disabled = true;
  });

  message.textContent = "Saving job posting...";
  message.style.color = "#77738a";

  try {
    const requestUrl = editingJobId
      ? `/api/recruiter/jobs/${editingJobId}`
      : "/api/recruiter/jobs";

    const requestMethod = editingJobId ? "PATCH" : "POST";

    const response = await fetch(requestUrl, {
      method: requestMethod,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${recruiterAuth.session.access_token}`,
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.error || "Unable to save job posting.");
    }

    if (editingJobId) {
      message.textContent = "Job posting updated successfully!";
    } else {
      message.textContent =
        status === "open"
          ? "Job published successfully!"
          : "Job saved as draft successfully!";
    }

    message.style.color = "#15803d";

    form.reset();
    editingJobId = null;
    customJobSkills = [];
    renderCustomJobSkills();

    await loadRecruiterJobs();
    await loadRecruiterDashboardStats();

    document.getElementById("jobFormContainer").hidden = true;
  } catch (error) {
    console.error("Create job error:", error);

    message.textContent = error.message;
    message.style.color = "#dc2626";
  } finally {
    submitButtons.forEach((button) => {
      button.disabled = false;
    });
  }
}

// =========================================
// 12A. HANDLE JOB TABLE ACTIONS
// =========================================

async function handleJobTableAction(jobId, action) {
  const job = recruiterJobsList.find((item) => item.id === jobId);

  if (!job) {
    alert("Job posting not found.");
    return;
  }

  if (action === "edit") {
    openJobForEditing(job);
    return;
  }

  let newStatus = "";

  if (action === "publish") {
    newStatus = "open";

    if (!confirm("Are you sure you want to publish this job posting?")) {
      return;
    }
  } else if (action === "close") {
    newStatus = "closed";

    if (!confirm("Are you sure you want to close this job posting?")) {
      return;
    }
  } else {
    return;
  }

  try {
    const response = await fetch(`/api/recruiter/jobs/${jobId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${recruiterAuth.session.access_token}`,
      },
      body: JSON.stringify({ status: newStatus }),
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.error || "Unable to update job posting.");
    }

    alert(result.message || "Job posting updated successfully.");

    await loadRecruiterJobs();
    await loadRecruiterDashboardStats();
  } catch (error) {
    console.error("Job action error:", error);
    alert(error.message || "An error occurred while updating the job.");
  }
}

// =========================================
// 12. LOAD RECRUITER JOB POSTINGS
// =========================================

let recruiterJobsList = [];
let recruiterApplicationsList = [];

async function loadRecruiterJobs() {
  const tableBody = document.getElementById("jobsTableBody");

  if (!tableBody) return;

  tableBody.innerHTML = `
    <tr>
      <td colspan="6" class="table-empty">Loading job postings...</td>
    </tr>
  `;

  try {
    const response = await fetch("/api/recruiter/jobs", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${recruiterAuth.session.access_token}`,
      },
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.error || "Unable to load job postings.");
    }

    recruiterJobsList = Array.isArray(result.jobs) ? result.jobs : [];

    tableBody.innerHTML = "";

    if (recruiterJobsList.length === 0) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="6" class="table-empty">
            No job postings available yet.
          </td>
        </tr>
      `;
      return;
    }

    recruiterJobsList.forEach((job) => {
      const row = document.createElement("tr");

      const values = [
        job.title,
        job.location,
        job.employment_type,
        job.status,
        job.created_at ? new Date(job.created_at).toLocaleDateString() : "—",
      ];

      values.forEach((value) => {
        const cell = document.createElement("td");
        cell.textContent = value || "—";
        row.appendChild(cell);
      });

      const actionsCell = document.createElement("td");

      const editButton = document.createElement("button");
      editButton.type = "button";
      editButton.className = "job-action-btn edit-job-btn";
      editButton.dataset.action = "edit";
      editButton.dataset.jobId = job.id;
      editButton.textContent = "Edit";

      actionsCell.appendChild(editButton);

      if (job.status === "draft") {
        const publishButton = document.createElement("button");
        publishButton.type = "button";
        publishButton.className = "job-action-btn publish-job-btn";
        publishButton.dataset.action = "publish";
        publishButton.dataset.jobId = job.id;
        publishButton.textContent = "Publish";

        actionsCell.appendChild(publishButton);
      }

      if (job.status === "open") {
        const closeButton = document.createElement("button");
        closeButton.type = "button";
        closeButton.className = "job-action-btn close-job-btn";
        closeButton.dataset.action = "close";
        closeButton.dataset.jobId = job.id;
        closeButton.textContent = "Close";

        actionsCell.appendChild(closeButton);
      }

      row.appendChild(actionsCell);
      tableBody.appendChild(row);
    });

    // Handle job actions using event delegation.
    tableBody.onclick = (event) => {
      const button = event.target.closest("button[data-action]");

      if (!button) return;

      const jobId = button.dataset.jobId;
      const action = button.dataset.action;

      handleJobTableAction(jobId, action);
    };
  } catch (error) {
    console.error("Load recruiter jobs error:", error);

    tableBody.innerHTML = `
      <tr>
        <td colspan="6" class="table-empty">
          Unable to load job postings. Please refresh the page.
        </td>
      </tr>
    `;
  }
}

// =========================================
// 13. LOAD RECRUITER APPLICATIONS
// =========================================

async function loadRecruiterApplications() {
  const tableBody = document.getElementById("applicationsTableBody");

  if (!tableBody) {
    return;
  }

  tableBody.innerHTML = `
    <tr>
      <td colspan="7" class="table-empty">
        Loading candidate applications...
      </td>
    </tr>
  `;

  try {
    const response = await fetch("/api/recruiter/applications", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${recruiterAuth.session.access_token}`,
      },
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.error || "Unable to load applications.");
    }

    recruiterApplicationsList = Array.isArray(result.applications)
      ? result.applications
      : [];

    renderRecruiterApplications();
    renderRecentApplications();
  } catch (error) {
    console.error("Load recruiter applications error:", error);

    tableBody.innerHTML = `
      <tr>
        <td colspan="7" class="table-empty">
          Unable to load applications. Please refresh the page.
        </td>
      </tr>
    `;
  }
}

// Update candidate application status.
async function updateApplicationStatus(applicationId, newStatus) {
  try {
    const response = await fetch(
      `/api/recruiter/applications/${applicationId}/status`,
      {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${recruiterAuth.session.access_token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      },
    );

    const result = await response.json();

    if (!response.ok || !result.success) {
      throw new Error(result.error || "Unable to update application status.");
    }

    const application = recruiterApplicationsList.find(
      (item) => item.id === applicationId,
    );

    if (application) {
      application.status = result.application.status;
    }

    renderRecruiterApplications();
    renderRecentApplications();
    loadRecruiterDashboardStats();

    alert("Application status updated successfully.");
  } catch (error) {
    console.error("Application status update error:", error);

    alert(error.message || "Unable to update application status.");

    loadRecruiterApplications();
  }
}

function initializeApplicationFilters() {
  const searchInput = document.getElementById("applicationSearch");
  const statusFilter = document.getElementById("applicationStatusFilter");

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      renderRecruiterApplications();
    });
  }

  if (statusFilter) {
    statusFilter.addEventListener("change", () => {
      renderRecruiterApplications();
    });
  }
}

function renderRecruiterApplications() {
  const tableBody = document.getElementById("applicationsTableBody");
  const searchInput = document.getElementById("applicationSearch");
  const statusFilter = document.getElementById("applicationStatusFilter");

  if (!tableBody) return;

  const searchTerm = searchInput ? searchInput.value.trim().toLowerCase() : "";

  const selectedStatus = statusFilter ? statusFilter.value : "all";

  const filteredApplications = recruiterApplicationsList.filter(
    (application) => {
      const candidateName = application.student?.full_name || "";
      const candidateEmail = application.student?.email || "";
      const jobTitle = application.job?.title || "";

      const matchesSearch = [candidateName, candidateEmail, jobTitle].some(
        (value) => value.toLowerCase().includes(searchTerm),
      );

      const matchesStatus =
        selectedStatus === "all" || application.status === selectedStatus;

      return matchesSearch && matchesStatus;
    },
  );

  tableBody.replaceChildren();

  if (filteredApplications.length === 0) {
    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = 7;
    cell.className = "table-empty";
    cell.textContent =
      recruiterApplicationsList.length === 0
        ? "No candidate applications available yet."
        : "No applications match your search or filter.";

    row.appendChild(cell);
    tableBody.appendChild(row);
    return;
  }

  filteredApplications.forEach((application) => {
    const row = document.createElement("tr");

    const candidateCell = document.createElement("td");
    const candidateName = document.createElement("strong");
    const candidateEmail = document.createElement("small");

    candidateName.textContent =
      application.student?.full_name || "Unknown Candidate";

    candidateEmail.textContent =
      application.student?.email || "Email unavailable";

    candidateCell.append(
      candidateName,
      document.createElement("br"),
      candidateEmail,
    );

    const jobCell = document.createElement("td");
    jobCell.textContent = application.job?.title || "Unknown Job";

    const dateCell = document.createElement("td");

    dateCell.textContent = application.applied_at
      ? new Date(application.applied_at).toLocaleDateString()
      : "Not available";

    const scoreCell = document.createElement("td");

    scoreCell.textContent =
      application.recruiter_match_score !== null &&
      application.recruiter_match_score !== undefined
        ? `${application.recruiter_match_score}/100`
        : "Not Evaluated";

    const atsScoreCell = document.createElement("td");

    atsScoreCell.textContent =
      application.recruiter_ats_score !== null &&
      application.recruiter_ats_score !== undefined
        ? `${application.recruiter_ats_score}%`
        : "Not Evaluated";

    const statusCell = document.createElement("td");

    const statusSelect = document.createElement("select");
    statusSelect.className = "application-status-select";
    statusSelect.dataset.applicationId = application.id;

    const statusOptions = [
      { value: "submitted", label: "Pending" },
      { value: "reviewing", label: "Reviewing" },
      { value: "shortlisted", label: "Shortlisted" },
      { value: "rejected", label: "Rejected" },
      { value: "accepted", label: "Accepted" },
    ];

    statusOptions.forEach((option) => {
      const optionElement = document.createElement("option");
      optionElement.value = option.value;
      optionElement.textContent = option.label;

      statusSelect.appendChild(optionElement);
    });

    statusSelect.value = application.status || "submitted";
    statusSelect.addEventListener("change", () => {
      updateApplicationStatus(application.id, statusSelect.value);
    });

    statusCell.appendChild(statusSelect);

    const actionsCell = document.createElement("td");

    // View Resume button
    const viewResumeButton = document.createElement("button");
    viewResumeButton.type = "button";
    viewResumeButton.className = "btn btn-sm btn-primary";
    viewResumeButton.textContent = "View Resume";

    viewResumeButton.addEventListener("click", () => {
      viewCandidateResume(application.id);
    });

    // AI Evaluation button
    const evaluateButton = document.createElement("button");
    evaluateButton.type = "button";
    evaluateButton.className = "btn btn-sm btn-secondary";
    evaluateButton.textContent = "Evaluate Candidate";

    evaluateButton.addEventListener("click", () => {
      evaluateCandidate(application.id, evaluateButton);
    });

    actionsCell.append(viewResumeButton, evaluateButton);

    row.append(
      candidateCell,
      jobCell,
      dateCell,
      scoreCell,
      atsScoreCell,
      statusCell,
      actionsCell,
    );

    tableBody.appendChild(row);
  });
}

// Display the latest applications on the recruiter dashboard.
function renderRecentApplications() {
  const container = document.getElementById("recentApplicationsContainer");

  if (!container) return;

  const recentApplications = [...recruiterApplicationsList]
    .sort((a, b) => new Date(b.applied_at || 0) - new Date(a.applied_at || 0))
    .slice(0, 5);

  if (recentApplications.length === 0) {
    container.className = "empty-state";
    container.innerHTML = `
      <i class="fas fa-inbox"></i>
      <h3>No Applications Yet</h3>
      <p>Applications for your job openings will appear here.</p>
    `;
    return;
  }

  container.className = "recent-applications-list";
  container.replaceChildren();

  recentApplications.forEach((application) => {
    const item = document.createElement("div");
    item.className = "recent-application-item";

    const details = document.createElement("div");
    details.className = "recent-application-details";

    const candidate = document.createElement("strong");
    candidate.textContent =
      application.student?.full_name || "Unknown Candidate";

    const job = document.createElement("p");
    job.textContent = application.job?.title || "Unknown Job";

    const email = document.createElement("small");
    email.textContent = application.student?.email || "Email unavailable";

    details.append(candidate, job, email);

    const meta = document.createElement("div");
    meta.className = "recent-application-meta";

    const date = document.createElement("small");
    date.textContent = application.applied_at
      ? new Date(application.applied_at).toLocaleDateString()
      : "Date unavailable";

    const status = document.createElement("span");
    status.className = "recent-application-status";
    status.textContent = application.status || "Submitted";

    meta.append(date, status);
    item.append(details, meta);
    container.appendChild(item);
  });
}

// =========================================
// VIEW CANDIDATE RESUME
// =========================================

async function viewCandidateResume(applicationId) {
  // Open a new tab immediately to avoid popup blocking.
  const resumeWindow = window.open("about:blank", "_blank");

  if (!resumeWindow) {
    alert("Please allow pop-ups to view candidate resumes.");
    return;
  }

  try {
    const response = await fetch(
      `/api/recruiter/applications/${applicationId}/resume`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${recruiterAuth.session.access_token}`,
        },
      },
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Unable to open candidate resume.");
    }

    resumeWindow.location.href = data.resume.signedUrl;
  } catch (error) {
    console.error("View candidate resume error:", error);

    resumeWindow.close();

    alert(error.message || "Unable to open candidate resume.");
  }
}

// =========================================
// AI CANDIDATE EVALUATION
// =========================================

async function evaluateCandidate(applicationId, button) {
  const originalText = button.textContent;

  try {
    button.disabled = true;
    button.textContent = "Evaluating...";

    const response = await fetch(
      `/api/recruiter/applications/${applicationId}/evaluate`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${recruiterAuth.session.access_token}`,
        },
      },
    );

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Unable to evaluate this candidate.");
    }

    const evaluation = data.evaluation;
    const result = evaluation.evaluation_result;

    console.log("CANDIDATE AI EVALUATION:", evaluation);

    const identity = result.identityVerification || {};

    alert(
      `AI Evaluation Completed Successfully!\n\n` +
        `IDENTITY VERIFICATION\n` +
        `Status: ${identity.status || "Unable to Verify"}\n` +
        `Registered Name: ${identity.profileName || "Not provided"}\n` +
        `Resume Name: ${identity.resumeName || "Unable to identify"}\n` +
        `Details: ${identity.message || "Identity verification unavailable."}\n\n` +
        `OVERALL SCORE: ${evaluation.match_score}/100\n\n` +
        `RECOMMENDATION: ${result.decisionRecommendation}\n\n` +
        `${result.summary}`,
    );

    await loadRecruiterApplications();
    button.textContent = "Evaluation Complete";
  } catch (error) {
    console.error("Candidate evaluation error:", error);

    alert(error.message || "Unable to evaluate this candidate.");

    button.textContent = originalText;
  } finally {
    button.disabled = false;
  }
}

// =========================================
// RECRUITER AI EVALUATION HISTORY
// =========================================

function initializeEvaluationHistoryControls() {
  const refreshButton = document.getElementById("refreshEvaluationsBtn");

  if (refreshButton) {
    refreshButton.addEventListener("click", () => {
      loadRecruiterEvaluations();
    });
  }
}

// Load evaluation history from backend
async function loadRecruiterEvaluations() {
  const tableBody = document.getElementById("evaluationHistoryTableBody");

  if (!tableBody) return;

  try {
    tableBody.innerHTML = `
      <tr>
        <td colspan="6" class="empty-state">
          <i class="fas fa-spinner fa-spin"></i>
          <p>Loading evaluation history...</p>
        </td>
      </tr>
    `;

    const response = await fetch("/api/recruiter/evaluations", {
      method: "GET",
      headers: {
        Authorization: `Bearer ${recruiterAuth.session.access_token}`,
      },
    });

    const data = await response.json();

    if (!response.ok || !data.success) {
      throw new Error(data.error || "Unable to load evaluation history.");
    }

    updateEvaluationStatistics(data.statistics);
    renderEvaluationHistory(data.evaluations);
  } catch (error) {
    console.error("Recruiter evaluation history error:", error);

    tableBody.innerHTML = `
      <tr>
        <td colspan="6" class="empty-state">
          <i class="fas fa-exclamation-circle"></i>
          <h3>Unable to Load Evaluations</h3>
          <p>${escapeHTML(error.message)}</p>
        </td>
      </tr>
    `;
  }
}

// Update evaluation statistics
function updateEvaluationStatistics(statistics) {
  document.getElementById("totalEvaluatedCount").textContent =
    statistics.totalEvaluated ?? 0;

  document.getElementById("averageEvaluationScore").textContent =
    `${statistics.averageScore ?? 0}/100`;

  document.getElementById("shortlistedCount").textContent =
    statistics.shortlisted ?? 0;

  document.getElementById("consideredCount").textContent =
    statistics.considered ?? 0;

  document.getElementById("notRecommendedCount").textContent =
    statistics.notRecommended ?? 0;
}

// Render evaluation history table
function renderEvaluationHistory(evaluations) {
  const tableBody = document.getElementById("evaluationHistoryTableBody");

  if (!tableBody) return;

  if (!evaluations || evaluations.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="6" class="empty-state">
          <i class="fas fa-brain"></i>
          <h3>No Evaluations Yet</h3>
          <p>
            Evaluate candidates from Candidate Applications
            to see their results here.
          </p>
        </td>
      </tr>
    `;

    return;
  }

  tableBody.innerHTML = "";

  evaluations.forEach((evaluation) => {
    const row = document.createElement("tr");

    const candidateName = evaluation.student?.full_name || "Unknown Candidate";

    const jobTitle = evaluation.job?.title || "Unknown Job";

    const score = evaluation.match_score ?? 0;

    const recommendation =
      evaluation.evaluation_result?.decisionRecommendation || "Not Available";

    const evaluationDate = evaluation.updated_at
      ? new Date(evaluation.updated_at).toLocaleDateString()
      : "N/A";

    row.innerHTML = `
      <td>${escapeHTML(candidateName)}</td>
      <td>${escapeHTML(jobTitle)}</td>
      <td><strong>${score}/100</strong></td>
      <td>${escapeHTML(recommendation)}</td>
      <td>${escapeHTML(evaluationDate)}</td>
      <td>
        <button
          type="button"
          class="btn btn-sm btn-primary"
          disabled
          title="Evaluation report will be available in the next step"
        >
          View Report
        </button>
      </td>
    `;

    tableBody.appendChild(row);
  });
}

// =========================================
// HTML ESCAPING HELPER
// =========================================

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[character];
  });
}
