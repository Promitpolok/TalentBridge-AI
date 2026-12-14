// public/script.js

// --- 1. Global: Profile & Sidebar Management ---

const PROFILE_SESSION_KEY = "talentbridge_session";

// Read the existing authenticated session.
function getProfileSession() {
  const storageTypes = [localStorage, sessionStorage];

  for (const storage of storageTypes) {
    try {
      const storedSession = storage.getItem(PROFILE_SESSION_KEY);

      if (storedSession) {
        const session = JSON.parse(storedSession);

        if (session && session.access_token) {
          return session;
        }
      }
    } catch (error) {
      console.error("Unable to read profile session:", error);
    }
  }

  return null;
}

// Make authenticated requests to the profile API.
async function profileApiRequest(url, options = {}) {
  const session = getProfileSession();

  if (!session) {
    throw new Error("Your login session has expired. Please log in again.");
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const data = await response.json();

  if (!response.ok || !data.success) {
    throw new Error(data.message || "Unable to complete your profile request.");
  }

  return data;
}

// Display the student's name across the page.
function updateProfileName(name) {
  document.querySelectorAll(".user-name-display").forEach((element) => {
    element.textContent = name || "Student";
  });
}

// Update the profile summary card.
function updateProfileSummary(profile) {
  const displayName = document.getElementById("profileDisplayName");
  const displayRole = document.getElementById("profileDisplayRole");
  const displayEmail = document.getElementById("profileDisplayEmail");
  const displayUniversity = document.getElementById("profileDisplayUniversity");

  if (displayName) {
    displayName.textContent = profile.full_name || "Student";
  }

  if (displayRole) {
    displayRole.textContent =
      profile.target_role || "Target role not added yet";
  }

  if (displayEmail) {
    displayEmail.textContent = profile.email || "Email unavailable";
  }

  if (displayUniversity) {
    displayUniversity.textContent =
      profile.university || "University not added yet";
  }
}

// Load the authenticated student's profile.
async function loadProfileData() {
  const profileForm = document.getElementById("profileForm");

  // Only load profile data on the My Profile page.
  if (!profileForm) {
    return;
  }

  const status = document.getElementById("profileStatus");

  try {
    if (status) {
      status.textContent = "Loading your profile...";
      status.className = "profile-status loading";
    }

    const data = await profileApiRequest("/api/profile");

    const profile = data.profile;

    // Populate form fields.
    document.getElementById("inputName").value = profile.full_name || "";

    document.getElementById("inputEmail").value = profile.email || "";

    document.getElementById("inputRole").value = profile.target_role || "";

    document.getElementById("inputUniversity").value = profile.university || "";

    document.getElementById("inputCareerGoal").value =
      profile.career_goal || "";

    updateProfileName(profile.full_name);
    updateProfileSummary(profile);

    if (status) {
      status.textContent = "";
      status.className = "profile-status";
    }
  } catch (error) {
    console.error("Profile loading error:", error);

    if (status) {
      status.textContent = error.message;
      status.className = "profile-status error";
    }
  }
}

// Save profile information to Supabase.
async function saveProfile(event) {
  if (event) {
    event.preventDefault();
  }

  const form = document.getElementById("profileForm");

  if (!form) {
    return;
  }

  const saveButton = document.getElementById("saveProfileBtn");
  const status = document.getElementById("profileStatus");

  const profileData = {
    full_name: document.getElementById("inputName").value.trim(),
    target_role: document.getElementById("inputRole").value.trim(),
    university: document.getElementById("inputUniversity").value.trim(),
    career_goal: document.getElementById("inputCareerGoal").value.trim(),
  };

  if (!profileData.full_name) {
    status.textContent = "Please enter your full name.";
    status.className = "profile-status error";
    document.getElementById("inputName").focus();
    return;
  }

  try {
    saveButton.disabled = true;
    saveButton.innerHTML =
      '<i class="fa-solid fa-spinner fa-spin"></i> Saving...';

    status.textContent = "Saving your profile...";
    status.className = "profile-status loading";

    const data = await profileApiRequest("/api/profile", {
      method: "PUT",
      body: JSON.stringify(profileData),
    });

    const updatedProfile = data.profile;

    // Refresh the form with the saved database values.
    document.getElementById("inputName").value = updatedProfile.full_name || "";

    document.getElementById("inputRole").value =
      updatedProfile.target_role || "";

    document.getElementById("inputUniversity").value =
      updatedProfile.university || "";

    document.getElementById("inputCareerGoal").value =
      updatedProfile.career_goal || "";

    updateProfileName(updatedProfile.full_name);
    updateProfileSummary(updatedProfile);

    status.textContent = "Your profile has been saved successfully!";
    status.className = "profile-status success";
  } catch (error) {
    console.error("Profile saving error:", error);

    status.textContent = error.message;
    status.className = "profile-status error";
  } finally {
    saveButton.disabled = false;
    saveButton.innerHTML =
      '<i class="fa-solid fa-floppy-disk"></i> Save Changes';
  }
}

// Initialize profile and shared navigation.
document.addEventListener("DOMContentLoaded", function () {
  loadProfileData();
  setupNavigation();

  const profileForm = document.getElementById("profileForm");

  if (profileForm) {
    profileForm.addEventListener("submit", saveProfile);
  }
});

// ----------------------------------------------------
// 2. ASSESSMENT PAGE: AI RESUME ANALYSIS
// ----------------------------------------------------

const ASSESSMENT_SESSION_KEY = "talentbridge_session";

// Read the existing Supabase login session.
function getAssessmentSession() {
  const storageTypes = [localStorage, sessionStorage];

  for (const storage of storageTypes) {
    try {
      const storedSession = storage.getItem(ASSESSMENT_SESSION_KEY);

      if (storedSession) {
        const session = JSON.parse(storedSession);

        if (session && session.access_token) {
          return session;
        }
      }
    } catch (error) {
      console.error("Unable to read assessment session:", error);
    }
  }

  return null;
}

// Make authenticated API requests.
async function assessmentApiRequest(url, options = {}) {
  const session = getAssessmentSession();

  if (!session) {
    throw new Error("Your login session has expired. Please log in again.");
  }

  const response = await fetch(url, {
    ...options,
    headers: {
      ...(options.headers || {}),
      Authorization: "Bearer " + session.access_token,
    },
  });

  let data = {};

  try {
    data = await response.json();
  } catch (error) {
    throw new Error("The server returned an invalid response.");
  }

  if (!response.ok || data.success === false) {
    throw new Error(data.error || "The request could not be completed.");
  }

  return data;
}

// Load the student's previously uploaded resumes.
async function loadAssessmentResumes() {
  const resumeSelect = document.getElementById("resumeSelect");
  const statusText = document.getElementById("resumeSelectionStatus");
  const analyzeBtn = document.getElementById("analyzeBtn");

  // Do nothing when this is not the assessment page.
  if (!resumeSelect) return;

  try {
    resumeSelect.disabled = true;
    resumeSelect.innerHTML =
      '<option value="">Loading your resumes...</option>';

    const data = await assessmentApiRequest("/api/resumes");

    const resumes = Array.isArray(data.resumes) ? data.resumes : [];

    resumeSelect.innerHTML = "";

    if (resumes.length === 0) {
      resumeSelect.innerHTML =
        '<option value="">No uploaded resumes found</option>';

      statusText.textContent =
        "You have not uploaded a resume yet. Upload one before starting an assessment.";

      analyzeBtn.disabled = true;
      return;
    }

    const defaultOption = document.createElement("option");
    defaultOption.value = "";
    defaultOption.textContent = "Select a resume";
    resumeSelect.appendChild(defaultOption);

    resumes.forEach((resume) => {
      const option = document.createElement("option");

      option.value = resume.id;
      option.textContent = resume.file_name;

      resumeSelect.appendChild(option);
    });

    resumeSelect.disabled = false;

    statusText.textContent =
      resumes.length + " resume(s) available for assessment.";

    analyzeBtn.disabled = true;
  } catch (error) {
    console.error("Resume loading error:", error);

    resumeSelect.innerHTML = '<option value="">Unable to load resumes</option>';

    statusText.textContent = error.message;
    analyzeBtn.disabled = true;
  }
}

// Enable the assessment button when both selections are made.
function updateAssessmentButton() {
  const resumeSelect = document.getElementById("resumeSelect");
  const specializationSelect = document.getElementById("specializationSelect");
  const analyzeBtn = document.getElementById("analyzeBtn");

  if (!resumeSelect || !specializationSelect || !analyzeBtn) return;

  analyzeBtn.disabled = !(resumeSelect.value && specializationSelect.value);
}

// Run AI assessment using an already uploaded resume.
async function analyzeResume() {
  const resumeSelect = document.getElementById("resumeSelect");
  const specializationSelect = document.getElementById("specializationSelect");
  const statusText = document.getElementById("uploadStatus");
  const analyzeBtn = document.getElementById("analyzeBtn");

  const resumeId = resumeSelect.value;
  const specialization = specializationSelect.value;

  if (!resumeId || !specialization) {
    statusText.textContent =
      "Please select a resume and engineering specialization.";

    return;
  }

  analyzeBtn.disabled = true;
  statusText.textContent =
    "Analyzing your resume with Gemini AI. Please wait...";

  try {
    const data = await assessmentApiRequest(
      "/api/resumes/" + encodeURIComponent(resumeId) + "/analyze",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          specialization: specialization,
        }),
      },
    );

    if (!data.result) {
      throw new Error("The assessment result was not returned by the server.");
    }

    updateAssessmentUI(data.result);

    statusText.textContent =
      "Assessment completed successfully. Your results have been saved.";
  } catch (error) {
    console.error("Resume assessment error:", error);

    statusText.textContent = error.message;
  } finally {
    updateAssessmentButton();
  }
}

// Safely create result list items without inserting raw HTML.
function renderAssessmentList(containerId, items, emptyMessage, iconClass) {
  const container = document.getElementById(containerId);

  if (!container) return;

  container.replaceChildren();

  if (!Array.isArray(items) || items.length === 0) {
    const placeholder = document.createElement("p");
    placeholder.className = "result-placeholder";
    placeholder.textContent = emptyMessage;

    container.appendChild(placeholder);
    return;
  }

  items.forEach((item) => {
    const resultItem = document.createElement("div");
    resultItem.className = "result-item";

    const icon = document.createElement("i");
    icon.className = iconClass;

    const text = document.createElement("span");
    text.textContent = String(item);

    resultItem.appendChild(icon);
    resultItem.appendChild(text);

    container.appendChild(resultItem);
  });
}

// Display the completed assessment results.
function updateAssessmentUI(data) {
  const resultsSection = document.getElementById("assessmentResults");
  const emptyState = document.getElementById("assessmentEmptyState");
  const scoreDisplay = document.getElementById("matchScoreDisplay");

  if (!resultsSection || !scoreDisplay) return;

  // Show the results section.
  resultsSection.hidden = false;

  if (emptyState) {
    emptyState.hidden = true;
  }

  // Match score.
  const matchScore = Number(data.matchScore);

  scoreDisplay.textContent = Number.isFinite(matchScore)
    ? matchScore + "%"
    : "--%";

  // ATS compatibility score and summary.
  const atsData = data.atsCompatibility;

  const atsScoreDisplay = document.getElementById("atsScoreDisplay");
  const atsSummary = document.getElementById("atsSummary");

  if (atsScoreDisplay) {
    const atsScore = Number(atsData?.score);

    atsScoreDisplay.textContent = Number.isFinite(atsScore)
      ? atsScore + "%"
      : "--%";
  }

  if (atsSummary) {
    atsSummary.textContent =
      atsData?.summary || "ATS compatibility information is unavailable.";
  }

  // ATS assessment criteria.
  const atsCriteriaList = document.getElementById("atsCriteriaList");

  if (atsCriteriaList) {
    atsCriteriaList.replaceChildren();

    if (Array.isArray(atsData?.criteria) && atsData.criteria.length > 0) {
      atsData.criteria.forEach((criterion) => {
        const item = document.createElement("div");
        item.className = "ats-criterion-item";

        const heading = document.createElement("h4");
        heading.textContent = criterion.name;

        const score = document.createElement("span");
        score.className = "ats-criterion-score";
        score.textContent = Number(criterion.score) + "%";

        const feedback = document.createElement("p");
        feedback.textContent = criterion.feedback;

        const progress = document.createElement("div");
        progress.className = "ats-progress-track";

        const progressBar = document.createElement("div");
        progressBar.className = "ats-progress-fill";

        const numericScore = Math.max(
          0,
          Math.min(100, Number(criterion.score) || 0),
        );

        progressBar.style.width = numericScore + "%";

        progress.appendChild(progressBar);
        item.append(heading, score, progress, feedback);
        atsCriteriaList.appendChild(item);
      });
    } else {
      const placeholder = document.createElement("p");
      placeholder.className = "result-placeholder";
      placeholder.textContent = "ATS criteria are unavailable.";
      atsCriteriaList.appendChild(placeholder);
    }
  }

  // ATS improvement suggestions.
  renderAssessmentList(
    "atsImprovements",
    atsData?.improvements,
    "No additional ATS improvements are suggested.",
    "fa-solid fa-circle-check",
  );

  // Missing skills.
  renderAssessmentList(
    "missingSkillsList",
    data.missingSkills,
    "No missing skills were identified.",
    "fa-solid fa-circle-exclamation",
  );

  // AI recommendations.
  renderAssessmentList(
    "aiRecommendations",
    data.recommendations,
    "No additional recommendations are available.",
    "fa-regular fa-lightbulb",
  );

  // Soft skills chart.
  const softSkillsCanvas = document.getElementById("softSkillsChart");

  if (softSkillsCanvas && typeof Chart !== "undefined") {
    if (window.softSkillsChartInstance) {
      window.softSkillsChartInstance.destroy();
    }

    const softSkills = data.softSkills || {};

    window.softSkillsChartInstance = new Chart(softSkillsCanvas, {
      type: "doughnut",
      data: {
        labels: ["Match", "Gap"],
        datasets: [
          {
            data: [Number(softSkills.match) || 0, Number(softSkills.gap) || 0],
            backgroundColor: ["#3A0CA3", "#81C784"],
            borderWidth: 0,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: true,
        cutout: "60%",
        plugins: {
          legend: {
            display: true,
            position: "bottom",
          },
        },
      },
    });
  }

  // Technical skills chart.
  const techSkillsCanvas = document.getElementById("techSkillsChart");

  if (techSkillsCanvas && typeof Chart !== "undefined") {
    if (window.techSkillsChartInstance) {
      window.techSkillsChartInstance.destroy();
    }

    const techSkills = Array.isArray(data.techSkills) ? data.techSkills : [];

    window.techSkillsChartInstance = new Chart(techSkillsCanvas, {
      type: "bar",
      data: {
        labels: techSkills.map((skill) => skill.name),
        datasets: [
          {
            label: "Your Skill",
            data: techSkills.map((skill) => Number(skill.current) || 0),
            backgroundColor: "#4361EE",
          },
          {
            label: "AI-Estimated Demand",
            data: techSkills.map((skill) => Number(skill.demand) || 0),
            backgroundColor: "#BDBDBD",
          },
        ],
      },
      options: {
        indexAxis: "y",
        responsive: true,
        maintainAspectRatio: true,
        scales: {
          x: {
            beginAtZero: true,
            max: 100,
          },
        },
      },
    });
  }

  // Bring the results into view.
  resultsSection.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

// Initialize assessment page controls.
function initializeAssessmentPage() {
  const resumeSelect = document.getElementById("resumeSelect");
  const specializationSelect = document.getElementById("specializationSelect");
  const analyzeBtn = document.getElementById("analyzeBtn");

  // Only initialize when the assessment page is open.
  if (!resumeSelect || !specializationSelect || !analyzeBtn) return;

  resumeSelect.addEventListener("change", updateAssessmentButton);

  specializationSelect.addEventListener("change", updateAssessmentButton);

  analyzeBtn.addEventListener("click", analyzeResume);

  loadAssessmentResumes();
}

// Initialize after the page elements have loaded.
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeAssessmentPage);
} else {
  initializeAssessmentPage();
}

// --- 3. Chatbot Page: AI Chat ---
async function sendChatMessage() {
  const input = document.getElementById("chatInput");
  const msgArea = document.getElementById("chatHistory");
  const userText = input.value;

  if (!userText.trim()) return;

  // Add User Message to UI
  msgArea.innerHTML += `
        <div class="msg user">
            ${userText}
        </div>`;
  input.value = "";
  msgArea.scrollTop = msgArea.scrollHeight; // Scroll to bottom

  // Show Typing Indicator
  const typingId = "typing-" + Date.now();
  msgArea.innerHTML += `<div id="${typingId}" class="msg ai">Thinking...</div>`;

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: userText }),
    });

    const data = await response.json();

    // Remove typing indicator and add real response
    document.getElementById(typingId).remove();
    msgArea.innerHTML += `
            <div class="msg ai">
                <i class="fa-solid fa-robot"></i> ${data.reply}
            </div>`;
    msgArea.scrollTop = msgArea.scrollHeight;
  } catch (error) {
    console.error(error);
    document.getElementById(typingId).innerText = "Error connecting to AI.";
  }
}

// Allow Enter key to send
function handleChatKey(event) {
  if (event.key === "Enter") sendChatMessage();
}

function setupNavigation() {
  // Helper to highlight sidebar
  const path = window.location.pathname.split("/").pop();
  const links = document.querySelectorAll(".nav-links a");
  links.forEach((link) => {
    if (link.getAttribute("href") === path) {
      link.parentElement.classList.add("active-page");
    } else {
      link.parentElement.classList.remove("active-page");
    }
  });
}

// ----------------------------------------------------
// 4. STUDENT DASHBOARD: LIVE SUPABASE DATA
// ----------------------------------------------------

function dashboardEscapeHTML(value) {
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

function dashboardFormatDate(value) {
  if (!value) return "Date unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// Update the student's dashboard name.
function updateDashboardName(profile) {
  if (!profile || !profile.full_name) return;

  document.querySelectorAll(".user-name-display").forEach((element) => {
    element.textContent = profile.full_name;
  });
}

// Update dashboard statistics.
function updateDashboardStatistics(resumes, history, applications) {
  const resumeCount = document.getElementById("totalResumesCount");
  const assessmentCount = document.getElementById("totalAssessmentsCount");
  const readinessScore = document.getElementById("careerReadinessScore");

  if (resumeCount) {
    resumeCount.textContent = resumes.length;
  }

  if (assessmentCount) {
    assessmentCount.textContent = history.length;
  }

  if (readinessScore) {
    const score = Number(history[0]?.matchScore);

    readinessScore.textContent = Number.isFinite(score) ? score + "%" : "--";
  }

  const applicationCount = document.getElementById("totalApplicationsCount");

  if (applicationCount) {
    applicationCount.textContent = applications.length;
  }
}

// Display available engineering opportunities on the student dashboard.
function updateDashboardRecommendedJobs(jobs) {
  const container = document.getElementById("dashboardRecommendedJobs");

  if (!container) return;

  if (!Array.isArray(jobs) || jobs.length === 0) {
    container.innerHTML = `
      <div class="empty-state compact-empty">
        <div class="empty-icon">
          <i class="fa-solid fa-magnifying-glass"></i>
        </div>

        <h3>No opportunities available</h3>

        <p>New engineering opportunities will appear here when recruiters publish jobs.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = jobs
    .slice(0, 3)
    .map((job) => {
      const title = dashboardEscapeHTML(job.title || "Untitled Position");
      const company = dashboardEscapeHTML(
        job.company_name || "Company not specified",
      );
      const location = dashboardEscapeHTML(
        job.location || "Location not specified",
      );
      const employmentType = dashboardEscapeHTML(
        job.employment_type || "Not specified",
      );

      return `
      <div class="dashboard-job-item">
        <div class="dashboard-job-info">
          <h3>${title}</h3>
          <p><i class="fa-solid fa-building"></i> ${company}</p>
          <p><i class="fa-solid fa-location-dot"></i> ${location}</p>
          <span class="dashboard-job-type">${employmentType}</span>
        </div>

        <a href="browse-jobs.html" class="text-link">
          View & Apply <i class="fa-solid fa-arrow-right"></i>
        </a>
      </div>
    `;
    })
    .join("");
}

// Display the latest completed AI assessment.
function updateDashboardLatestAssessment(latest) {
  const container = document.getElementById("latestAssessmentContent");

  if (!container || !latest) return;

  const score = Number(latest.matchScore);
  const scoreText = Number.isFinite(score) ? score + "%" : "--%";

  const resumeName = dashboardEscapeHTML(latest.resumeName);
  const specialization = dashboardEscapeHTML(
    latest.specialization || "Not specified",
  );
  const date = dashboardFormatDate(latest.createdAt);

  container.innerHTML = `
    <div class="dashboard-assessment-summary">
      <div class="dashboard-score-row">
        <div>
          <div class="dashboard-meta">Latest Match Score</div>
          <div class="dashboard-score">${scoreText}</div>
        </div>
        <i class="fa-solid fa-chart-line heading-icon"></i>
      </div>

      <div class="dashboard-meta">
        <strong>Resume:</strong> ${resumeName}<br>
        <strong>Career Focus:</strong> ${specialization}<br>
        <strong>Assessment Date:</strong> ${date}
      </div>

      <a href="assessment-history.html" class="text-link">
        View Assessment History
        <i class="fa-solid fa-arrow-right"></i>
      </a>
    </div>
  `;
}

// Display technical skills, soft skills and skill gaps.
function updateDashboardSkills(result) {
  const container = document.getElementById("dashboardSkillsContent");

  if (!container) return;

  const techSkills = Array.isArray(result.techSkills) ? result.techSkills : [];

  const softSkills = result.softSkills || {};

  const missingSkills = Array.isArray(result.missingSkills)
    ? result.missingSkills
    : [];

  const technicalHTML = techSkills.length
    ? techSkills
        .slice(0, 4)
        .map(
          (skill) => `
        <div class="dashboard-skill-item">
          <strong>${dashboardEscapeHTML(skill.name || "Unnamed skill")}</strong>
          <span>
            Your level: ${dashboardEscapeHTML(skill.current ?? "N/A")}
            | Expected: ${dashboardEscapeHTML(skill.demand ?? "N/A")}
          </span>
        </div>
      `,
        )
        .join("")
    : '<div class="dashboard-meta">No technical skills available.</div>';

  const softHTML = `
    <div class="dashboard-skill-item">
      <strong>Soft Skills Assessment</strong>
      <span>
        Match: ${dashboardEscapeHTML(softSkills.match ?? 0)}%
        | Gap: ${dashboardEscapeHTML(softSkills.gap ?? 0)}%
      </span>
    </div>
  `;

  const gapHTML = missingSkills.length
    ? missingSkills
        .slice(0, 4)
        .map(
          (skill) => `
        <div class="dashboard-skill-item">
          <strong>${dashboardEscapeHTML(skill)}</strong>
          <span>Recommended area for improvement</span>
        </div>
      `,
        )
        .join("")
    : '<div class="dashboard-meta">No missing skills identified.</div>';

  container.innerHTML = `
    <div class="skill-empty-state">
      <div class="dashboard-skill-group">
        <div class="dashboard-section-label">Technical Skills</div>
        <div class="dashboard-skill-list">${technicalHTML}</div>
      </div>

      <div class="dashboard-skill-group">
        <div class="dashboard-section-label">Soft Skills</div>
        <div class="dashboard-skill-list">${softHTML}</div>
      </div>

      <div class="dashboard-skill-group">
        <div class="dashboard-section-label">Skill Gap Analysis</div>
        <div class="dashboard-skill-list">${gapHTML}</div>
      </div>
    </div>
  `;
}

// Display AI-generated learning recommendations.
function updateDashboardLearning(result) {
  const container = document.getElementById("dashboardLearningContent");

  if (!container) return;

  const recommendations = Array.isArray(result.recommendations)
    ? result.recommendations
    : [];

  if (!recommendations.length) return;

  container.innerHTML = `
    <div class="dashboard-recommendation-list">
      ${recommendations
        .slice(0, 5)
        .map(
          (item) => `
        <div class="dashboard-recommendation-item">
          <i class="fa-regular fa-lightbulb"></i>
          <span>${dashboardEscapeHTML(item)}</span>
        </div>
      `,
        )
        .join("")}
    </div>
  `;
}

// Display recent resume uploads and assessments.
function updateDashboardActivity(resumes, history) {
  const container = document.getElementById("dashboardActivityContent");

  if (!container) return;

  const activities = [];

  resumes.forEach((resume) => {
    activities.push({
      title: "Resume uploaded",
      description: resume.file_name,
      date: resume.uploaded_at,
      icon: "fa-file-arrow-up",
    });
  });

  history.forEach((assessment) => {
    activities.push({
      title: "Resume assessment completed",
      description: assessment.resumeName,
      date: assessment.createdAt,
      icon: "fa-chart-line",
    });
  });

  activities.sort((a, b) => {
    return new Date(b.date).getTime() - new Date(a.date).getTime();
  });

  if (!activities.length) return;

  container.innerHTML = `
    <div class="dashboard-activity-list">
      ${activities
        .slice(0, 5)
        .map(
          (activity) => `
        <div class="dashboard-activity-item">
          <div class="dashboard-activity-icon">
            <i class="fa-solid ${activity.icon}"></i>
          </div>

          <div>
            <strong>${dashboardEscapeHTML(activity.title)}</strong>
            <span>
              ${dashboardEscapeHTML(activity.description)}
              · ${dashboardFormatDate(activity.date)}
            </span>
          </div>
        </div>
      `,
        )
        .join("")}
    </div>
  `;
}

// Load all dashboard information from existing APIs.
async function initializeDashboard() {
  const dashboardMarker = document.getElementById("totalResumesCount");

  if (!dashboardMarker) return;

  try {
    const results = await Promise.allSettled([
      assessmentApiRequest("/api/profile"),
      assessmentApiRequest("/api/resumes"),
      assessmentApiRequest("/api/analyses"),
      assessmentApiRequest("/api/student/applications"),
      assessmentApiRequest("/api/student/jobs"),
    ]);

    const profileResult = results[0];
    const resumeResult = results[1];
    const analysisResult = results[2];
    const applicationResult = results[3];
    const jobsResult = results[4];

    if (profileResult.status === "fulfilled") {
      updateDashboardName(profileResult.value.profile);
    } else {
      console.error("Dashboard profile loading error:", profileResult.reason);
    }

    const resumes =
      resumeResult.status === "fulfilled" &&
      Array.isArray(resumeResult.value.resumes)
        ? resumeResult.value.resumes
        : [];

    const history =
      analysisResult.status === "fulfilled" &&
      Array.isArray(analysisResult.value.history)
        ? analysisResult.value.history
        : [];

    const applications =
      applicationResult.status === "fulfilled" &&
      Array.isArray(applicationResult.value.applications)
        ? applicationResult.value.applications
        : [];

    const jobs =
      jobsResult.status === "fulfilled" && Array.isArray(jobsResult.value.jobs)
        ? jobsResult.value.jobs
        : [];

    if (resumeResult.status === "rejected") {
      console.error("Dashboard resume loading error:", resumeResult.reason);
    }

    if (analysisResult.status === "rejected") {
      console.error(
        "Dashboard assessment loading error:",
        analysisResult.reason,
      );
    }

    updateDashboardStatistics(resumes, history, applications);
    updateDashboardRecommendedJobs(jobs);
    updateDashboardActivity(resumes, history);

    if (history.length > 0) {
      const latest = history[0];

      updateDashboardLatestAssessment(latest);

      if (latest.result && typeof latest.result === "object") {
        updateDashboardSkills(latest.result);
        updateDashboardLearning(latest.result);
      }
    }
  } catch (error) {
    console.error("Dashboard initialization error:", error);
  }
}

// Initialize dashboard independently of other pages.
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeDashboard);
} else {
  initializeDashboard();
}
