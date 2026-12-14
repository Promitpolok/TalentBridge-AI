// =========================================
// TALENTBRIDGE AI - BROWSE JOBS
// =========================================

const JOB_SESSION_KEY = "talentbridge_session";

let availableJobs = [];

// =========================================
// 1. AUTHENTICATION
// =========================================

function getJobSession() {
  const storageTypes = [localStorage, sessionStorage];

  for (const storage of storageTypes) {
    try {
      const storedSession = storage.getItem(JOB_SESSION_KEY);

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

async function jobApiRequest(url, options = {}) {
  const session = getJobSession();

  if (!session) {
    throw new Error("Your login session has expired. Please log in again.");
  }

  const response = await fetch(url, {
    ...options,
    method: options.method || "GET",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      ...(options.body && !(options.body instanceof FormData)
        ? { "Content-Type": "application/json" }
        : {}),
      ...options.headers,
    },
  });

  const data = await response.json();

  if (response.status === 401) {
    throw new Error("Your session has expired. Please log in again.");
  }

  if (!response.ok || !data.success) {
    throw new Error(
      data.error || data.message || "Unable to complete your request.",
    );
  }

  return data;
}

// =========================================
// 3. HTML ELEMENT HELPER
// =========================================

function createJobElement(tag, className, text) {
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
// 4. LOAD AVAILABLE JOBS
// =========================================

async function loadAvailableJobs() {
  const jobsList = document.getElementById("jobsList");
  const resultCount = document.getElementById("jobsResultCount");
  const message = document.getElementById("jobsMessage");

  jobsList.innerHTML = `
    <div class="jobs-loading">
      <i class="fa-solid fa-spinner fa-spin"></i>
      Loading available jobs...
    </div>
  `;

  resultCount.textContent = "Loading opportunities...";
  message.hidden = true;

  try {
    const result = await jobApiRequest("/api/student/jobs");

    availableJobs = Array.isArray(result.jobs) ? result.jobs : [];

    renderAvailableJobs();
  } catch (error) {
    console.error("Browse jobs loading error:", error);

    availableJobs = [];

    jobsList.innerHTML = "";

    const errorElement = createJobElement("div", "jobs-error");

    const errorIcon = createJobElement("i", "fa-solid fa-circle-exclamation");

    const errorText = createJobElement("p", "", error.message);

    errorElement.append(errorIcon, errorText);
    jobsList.appendChild(errorElement);

    resultCount.textContent = "Unable to load opportunities.";

    message.textContent = "Please log in again if your session has expired.";

    message.hidden = false;
  }
}

// =========================================
// 5. FILTER JOBS
// =========================================

function getFilteredJobs() {
  const searchInput = document
    .getElementById("jobSearchInput")
    .value.trim()
    .toLowerCase();

  const employmentType = document
    .getElementById("employmentTypeFilter")
    .value.trim()
    .toLowerCase();

  const location = document
    .getElementById("locationFilter")
    .value.trim()
    .toLowerCase();

  return availableJobs.filter((job) => {
    const skills = Array.isArray(job.required_skills)
      ? job.required_skills.join(" ")
      : "";

    const searchableContent = [
      job.title,
      job.company_name,
      job.description,
      skills,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const matchesSearch =
      !searchInput || searchableContent.includes(searchInput);

    const matchesEmploymentType =
      !employmentType ||
      String(job.employment_type || "").toLowerCase() === employmentType;

    const matchesLocation =
      !location ||
      String(job.location || "")
        .toLowerCase()
        .includes(location);

    return matchesSearch && matchesEmploymentType && matchesLocation;
  });
}

// =========================================
// 6. FORMAT JOB DATE
// =========================================

function formatJobDate(dateValue) {
  if (!dateValue) {
    return "Date unavailable";
  }

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// =========================================
// 7. CREATE JOB CARD
// =========================================

function createJobCard(job) {
  const card = createJobElement("article", "job-card");

  // Header
  const header = createJobElement("div", "job-card-header");

  const companyIcon = createJobElement("div", "job-company-icon");

  const icon = createJobElement("i", "fa-solid fa-building");

  companyIcon.appendChild(icon);

  const typeBadge = createJobElement(
    "span",
    "job-type-badge",
    job.employment_type || "Employment type not specified",
  );

  header.append(companyIcon, typeBadge);

  // Job title
  const title = createJobElement("h3", "", job.title || "Untitled Position");

  // Company
  const company = createJobElement(
    "p",
    "job-company-name",
    job.company_name || "Company not specified",
  );

  // Job metadata
  const metadata = createJobElement("div", "job-meta");

  const location = createJobElement("span");

  const locationIcon = createJobElement("i", "fa-solid fa-location-dot");

  const locationText = document.createTextNode(
    job.location || "Location not specified",
  );

  location.append(locationIcon, locationText);

  const date = createJobElement("span");

  const dateIcon = createJobElement("i", "fa-regular fa-calendar");

  const dateText = document.createTextNode(formatJobDate(job.created_at));

  date.append(dateIcon, dateText);

  metadata.append(location, date);

  // Description
  const description = createJobElement(
    "p",
    "job-description",
    job.description || "No job description provided.",
  );

  // Required skills
  const skillsContainer = createJobElement("div", "job-skills");

  const skills = Array.isArray(job.required_skills) ? job.required_skills : [];

  if (skills.length > 0) {
    skills.slice(0, 8).forEach((skill) => {
      const skillTag = createJobElement("span", "job-skill-tag", skill);

      skillsContainer.appendChild(skillTag);
    });
  } else {
    skillsContainer.appendChild(
      createJobElement("span", "job-skill-tag", "Skills not specified"),
    );
  }

  // Footer
  const footer = createJobElement("div", "job-card-footer");

  const postedDate = createJobElement(
    "span",
    "job-posted-date",
    `Posted: ${formatJobDate(job.created_at)}`,
  );

  const applyButton = createJobElement(
    "button",
    "job-apply-button",
    "Apply (coming next)",
  );

  applyButton.type = "button";
  applyButton.disabled = false;
  applyButton.dataset.jobId = job.id;
  applyButton.textContent = "Apply Now";
  applyButton.title = "Application form will be enabled in the next step.";

  footer.append(postedDate, applyButton);

  card.append(
    header,
    title,
    company,
    metadata,
    description,
    skillsContainer,
    footer,
  );

  return card;
}

// =========================================
// 8. RENDER JOBS
// =========================================

function renderAvailableJobs() {
  const jobsList = document.getElementById("jobsList");
  const resultCount = document.getElementById("jobsResultCount");

  const filteredJobs = getFilteredJobs();

  jobsList.innerHTML = "";

  resultCount.textContent = `${filteredJobs.length} job opportunity(ies) found`;

  if (filteredJobs.length === 0) {
    const emptyState = createJobElement("div", "jobs-empty");

    const emptyIcon = createJobElement("i", "fa-solid fa-briefcase");

    const emptyText = createJobElement(
      "p",
      "",
      availableJobs.length === 0
        ? "No published jobs are available right now."
        : "No jobs match your search or selected filters.",
    );

    emptyState.append(emptyIcon, emptyText);
    jobsList.appendChild(emptyState);

    return;
  }

  filteredJobs.forEach((job) => {
    jobsList.appendChild(createJobCard(job));
  });
}

// =========================================
// 8A. APPLICATION MODAL
// =========================================

async function openApplicationModal(job) {
  const modal = document.getElementById("jobApplicationModal");
  const jobIdInput = document.getElementById("applicationJobId");
  const jobTitle = document.getElementById("applicationJobTitle");
  const resumeSelect = document.getElementById("applicationResume");
  const message = document.getElementById("applicationFormMessage");
  const submitButton = document.getElementById("submitApplicationBtn");

  jobIdInput.value = job.id;
  jobTitle.textContent = `${job.title} at ${job.company_name}`;

  resumeSelect.innerHTML = "";
  message.hidden = true;
  submitButton.disabled = false;

  // Reset resume selection to the default option.
  document.querySelector(
    'input[name="resumeOption"][value="existing"]',
  ).checked = true;

  document.getElementById("existingResumeGroup").hidden = false;
  document.getElementById("uploadResumeGroup").hidden = true;

  document.getElementById("applicationResume").required = true;
  document.getElementById("applicationResumeFile").required = false;
  document.getElementById("applicationResumeFile").value = "";

  const loadingOption = createJobElement(
    "option",
    "",
    "Loading your resumes...",
  );
  loadingOption.value = "";
  resumeSelect.appendChild(loadingOption);

  modal.hidden = false;
  document.body.style.overflow = "hidden";

  try {
    const result = await jobApiRequest("/api/resumes");

    const resumes = Array.isArray(result.resumes) ? result.resumes : [];

    resumeSelect.innerHTML = "";

    const defaultOption = createJobElement("option", "", "Choose a resume");
    defaultOption.value = "";
    resumeSelect.appendChild(defaultOption);

    if (resumes.length === 0) {
      const emptyOption = createJobElement(
        "option",
        "",
        "No uploaded resumes found",
      );
      emptyOption.value = "";
      emptyOption.disabled = true;
      resumeSelect.appendChild(emptyOption);
    }

    resumes.forEach((resume) => {
      const option = createJobElement(
        "option",
        "",
        resume.file_name || "Untitled resume",
      );

      option.value = resume.id;
      resumeSelect.appendChild(option);
    });
  } catch (error) {
    console.error("Resume loading error:", error);

    resumeSelect.innerHTML = "";

    const errorOption = createJobElement(
      "option",
      "",
      "Unable to load resumes",
    );

    errorOption.value = "";
    resumeSelect.appendChild(errorOption);

    showApplicationMessage(error.message, "error");
    submitButton.disabled = true;
  }
}

// =========================================
// APPLICATION MESSAGE
// =========================================

function showApplicationMessage(messageText, messageType) {
  const message = document.getElementById("applicationFormMessage");

  message.textContent = messageText;
  message.className = messageType;
  message.hidden = false;
}

// =========================================
// SUBMIT JOB APPLICATION
// =========================================

async function handleApplicationSubmission(event) {
  event.preventDefault();

  const jobId = document.getElementById("applicationJobId").value;
  const resumeOption =
    document.querySelector('input[name="resumeOption"]:checked')?.value ||
    "existing";

  let resumeId = document.getElementById("applicationResume").value;

  const resumeFile = document.getElementById("applicationResumeFile").files[0];

  const coverLetter = document
    .getElementById("applicationCoverLetter")
    .value.trim();

  const submitButton = document.getElementById("submitApplicationBtn");

  // Validate job selection.
  if (!jobId) {
    showApplicationMessage("Unable to identify this job.", "error");
    return;
  }

  // Validate the selected resume option.
  if (resumeOption === "existing" && !resumeId) {
    showApplicationMessage("Please select an existing resume.", "error");
    return;
  }

  // Validate a newly uploaded resume.
  if (resumeOption === "upload") {
    if (!resumeFile) {
      showApplicationMessage("Please choose a PDF resume to upload.", "error");
      return;
    }

    if (
      resumeFile.type !== "application/pdf" ||
      !resumeFile.name.toLowerCase().endsWith(".pdf")
    ) {
      showApplicationMessage("Only PDF files are allowed.", "error");
      return;
    }

    if (resumeFile.size > 10 * 1024 * 1024) {
      showApplicationMessage("Your resume must not exceed 10 MB.", "error");
      return;
    }
  }

  submitButton.disabled = true;
  submitButton.innerHTML = `
    <i class="fa-solid fa-spinner fa-spin"></i>
    ${resumeOption === "upload" ? "Uploading Resume..." : "Submitting..."}
  `;

  let resumeUploaded = false;

  try {
    // Step 1: Upload a new resume if requested.
    if (resumeOption === "upload") {
      const formData = new FormData();
      formData.append("resume", resumeFile);

      const uploadResult = await jobApiRequest("/api/resumes", {
        method: "POST",
        body: formData,
      });

      if (!uploadResult.resume || !uploadResult.resume.id) {
        throw new Error(
          "Resume uploaded, but its record could not be retrieved.",
        );
      }

      resumeId = uploadResult.resume.id;
      resumeUploaded = true;
    }

    // Step 2: Submit the application using the resume ID.
    submitButton.innerHTML = `
      <i class="fa-solid fa-spinner fa-spin"></i>
      Submitting Application...
    `;

    const result = await jobApiRequest("/api/student/applications", {
      method: "POST",
      body: JSON.stringify({
        jobId,
        resumeId,
        coverLetter,
      }),
    });

    // Step 3: Display success.
    showApplicationMessage(
      result.message || "Your application was submitted successfully.",
      "success",
    );

    submitButton.innerHTML = `
      <i class="fa-solid fa-check"></i>
      Submitted
    `;

    submitButton.disabled = true;
  } catch (error) {
    console.error("Application submission error:", error);

    const errorMessage = resumeUploaded
      ? `Your resume was uploaded and saved, but the application could not be submitted: ${error.message}`
      : error.message;

    showApplicationMessage(errorMessage, "error");

    submitButton.disabled = false;
    submitButton.innerHTML = `
      <i class="fa-solid fa-paper-plane"></i>
      Submit Application
    `;
  }
}

// =========================================
// CLOSE APPLICATION MODAL
// =========================================

function closeApplicationModal() {
  const modal = document.getElementById("jobApplicationModal");
  const form = document.getElementById("jobApplicationForm");

  modal.hidden = true;
  document.body.style.overflow = "";

  form.reset();

  document.getElementById("applicationFormMessage").hidden = true;
  document.getElementById("submitApplicationBtn").disabled = false;
}

// =========================================
// APPLICATION MODAL EVENT LISTENERS
// =========================================

function initializeApplicationModal() {
  const jobsList = document.getElementById("jobsList");

  const applicationForm = document.getElementById("jobApplicationForm");

  applicationForm.addEventListener("submit", handleApplicationSubmission);

  // Resume option switching
  const resumeOptionInputs = document.querySelectorAll(
    'input[name="resumeOption"]',
  );

  const existingResumeGroup = document.getElementById("existingResumeGroup");

  const uploadResumeGroup = document.getElementById("uploadResumeGroup");

  const resumeSelect = document.getElementById("applicationResume");

  const resumeFileInput = document.getElementById("applicationResumeFile");

  resumeOptionInputs.forEach((input) => {
    input.addEventListener("change", () => {
      const uploadMode = input.value === "upload" && input.checked;

      existingResumeGroup.hidden = uploadMode;
      uploadResumeGroup.hidden = !uploadMode;

      resumeSelect.required = !uploadMode;
      resumeFileInput.required = uploadMode;

      document.getElementById("applicationFormMessage").hidden = true;
    });
  });

  const closeButton = document.getElementById("closeApplicationModalBtn");

  const cancelButton = document.getElementById("cancelApplicationBtn");

  const overlay = document.getElementById("applicationModalOverlay");

  jobsList.addEventListener("click", (event) => {
    const applyButton = event.target.closest(".job-apply-button");

    if (!applyButton || applyButton.disabled) {
      return;
    }

    const jobId = applyButton.dataset.jobId;

    const selectedJob = availableJobs.find(
      (job) => String(job.id) === String(jobId),
    );

    if (selectedJob) {
      openApplicationModal(selectedJob);
    }
  });

  closeButton.addEventListener("click", closeApplicationModal);
  cancelButton.addEventListener("click", closeApplicationModal);
  overlay.addEventListener("click", closeApplicationModal);

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      const modal = document.getElementById("jobApplicationModal");

      if (!modal.hidden) {
        closeApplicationModal();
      }
    }
  });
}

// =========================================
// 9. INITIALIZE FILTERS
// =========================================

function initializeJobFilters() {
  const searchInput = document.getElementById("jobSearchInput");

  const employmentFilter = document.getElementById("employmentTypeFilter");

  const locationFilter = document.getElementById("locationFilter");

  const clearFiltersButton = document.getElementById("clearFiltersBtn");

  const refreshButton = document.getElementById("refreshJobsBtn");

  searchInput.addEventListener("input", renderAvailableJobs);

  employmentFilter.addEventListener("change", renderAvailableJobs);

  locationFilter.addEventListener("input", renderAvailableJobs);

  clearFiltersButton.addEventListener("click", () => {
    searchInput.value = "";
    employmentFilter.value = "";
    locationFilter.value = "";

    renderAvailableJobs();
  });

  refreshButton.addEventListener("click", loadAvailableJobs);
}

// =========================================
// 10. INITIALIZE PAGE
// =========================================

document.addEventListener("DOMContentLoaded", () => {
  initializeJobFilters();
  initializeApplicationModal();
  loadAvailableJobs();
});
