/* =========================================
   TALENTBRIDGE AI - ASSESSMENT HISTORY
========================================= */

const HISTORY_SESSION_KEY = "talentbridge_session";

let assessmentHistory = [];

/* =========================================
   AUTHENTICATION
========================================= */

function getHistorySession() {
  const storedSession =
    localStorage.getItem(HISTORY_SESSION_KEY) ||
    sessionStorage.getItem(HISTORY_SESSION_KEY);

  if (!storedSession) {
    window.location.href = "login.html";
    return null;
  }

  try {
    const session = JSON.parse(storedSession);

    if (!session.access_token) {
      window.location.href = "login.html";
      return null;
    }

    return session;
  } catch (error) {
    window.location.href = "login.html";
    return null;
  }
}

/* =========================================
   API REQUEST
========================================= */

async function historyApiRequest(url) {
  const session = getHistorySession();

  if (!session) {
    throw new Error("Please log in to continue.");
  }

  const response = await fetch(url, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${session.access_token}`,
      "Content-Type": "application/json",
    },
  });

  const data = await response.json();

  if (!response.ok || data.success === false) {
    throw new Error(data.error || "Unable to retrieve assessment history.");
  }

  return data;
}

/* =========================================
   HELPER FUNCTIONS
========================================= */

function formatHistoryDate(dateValue) {
  if (!dateValue) return "Date unavailable";

  const date = new Date(dateValue);

  if (Number.isNaN(date.getTime())) {
    return "Date unavailable";
  }

  return date.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function createElement(tag, className, textContent) {
  const element = document.createElement(tag);

  if (className) {
    element.className = className;
  }

  if (textContent !== undefined) {
    element.textContent = textContent;
  }

  return element;
}

/* =========================================
   STATUS MESSAGE
========================================= */

function showHistoryStatus(message) {
  const status = document.getElementById("historyStatus");

  status.textContent = message;
  status.hidden = false;
}

function hideHistoryStatus() {
  const status = document.getElementById("historyStatus");

  status.textContent = "";
  status.hidden = true;
}

/* =========================================
   LOAD ASSESSMENT HISTORY
========================================= */

async function loadAssessmentHistory() {
  const historyList = document.getElementById("historyList");
  const emptyState = document.getElementById("historyEmptyState");

  historyList.replaceChildren();
  emptyState.hidden = true;

  showHistoryStatus("Loading your assessment history...");

  try {
    const data = await historyApiRequest("/api/analyses");

    assessmentHistory = Array.isArray(data.history) ? data.history : [];

    hideHistoryStatus();

    updateHistoryOverview();

    if (assessmentHistory.length === 0) {
      emptyState.hidden = false;
      return;
    }

    renderAssessmentHistory();
  } catch (error) {
    console.error("Assessment history loading error:", error);

    showHistoryStatus(
      error.message || "Unable to load your assessment history.",
    );
  }
}

/* =========================================
   UPDATE OVERVIEW STATISTICS
========================================= */

function updateHistoryOverview() {
  const totalElement = document.getElementById("totalAssessments");
  const scoreElement = document.getElementById("latestMatchScore");
  const dateElement = document.getElementById("latestAssessmentDate");

  totalElement.textContent = assessmentHistory.length;

  if (assessmentHistory.length === 0) {
    scoreElement.textContent = "--";
    dateElement.textContent = "--";
    return;
  }

  const latestAssessment = assessmentHistory[0];

  const score = Number(latestAssessment.matchScore);

  scoreElement.textContent = Number.isFinite(score)
    ? `${Math.round(score)}%`
    : "--";

  const latestDate = new Date(latestAssessment.createdAt);

  dateElement.textContent = Number.isNaN(latestDate.getTime())
    ? "--"
    : latestDate.toLocaleDateString(undefined, {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
}

/* =========================================
   RENDER ASSESSMENT HISTORY
========================================= */

function renderAssessmentHistory() {
  const historyList = document.getElementById("historyList");

  historyList.replaceChildren();

  assessmentHistory.forEach((assessment) => {
    const item = createElement("article", "history-item");

    const info = createElement("div", "history-item-info");

    const icon = createElement("div", "history-file-icon");

    const fileIcon = createElement("i");
    fileIcon.className = "fa-solid fa-file-pdf";

    icon.appendChild(fileIcon);

    const textContainer = createElement("div");

    const resumeName = createElement(
      "h3",
      "",
      assessment.resumeName || "Unknown Resume",
    );

    const specialization = createElement(
      "p",
      "",
      assessment.specialization || "Not specified",
    );

    const date = createElement(
      "p",
      "",
      formatHistoryDate(assessment.createdAt),
    );

    textContainer.append(resumeName, specialization, date);

    info.append(icon, textContainer);

    const meta = createElement("div", "history-item-meta");

    const scoreContainer = createElement("div", "history-score");

    const scoreLabel = createElement("span", "", "Match Score");

    const scoreValue = Number(assessment.matchScore);

    const score = createElement(
      "strong",
      "",
      Number.isFinite(scoreValue) ? `${Math.round(scoreValue)}%` : "--",
    );

    scoreContainer.append(scoreLabel, score);

    const viewButton = createElement(
      "button",
      "view-details-button",
      "View Details",
    );

    viewButton.type = "button";

    viewButton.addEventListener("click", () => {
      showAssessmentDetails(assessment.id);
    });

    meta.append(scoreContainer, viewButton);

    item.append(info, meta);

    historyList.appendChild(item);
  });
}

/* =========================================
   SHOW ASSESSMENT DETAILS
========================================= */

function showAssessmentDetails(assessmentId) {
  const assessment = assessmentHistory.find((item) => item.id === assessmentId);

  if (!assessment) {
    showHistoryStatus("Assessment details could not be found.");
    return;
  }

  const result = assessment.result || {};

  const softSkills = result.softSkills || {};

  const matchScore = Number(assessment.matchScore);

  document.getElementById("detailResumeName").textContent =
    assessment.resumeName || "Unknown Resume";

  document.getElementById("detailAssessmentMeta").textContent =
    `Assessed on ${formatHistoryDate(assessment.createdAt)}`;

  document.getElementById("detailMatchScore").textContent = Number.isFinite(
    matchScore,
  )
    ? `${Math.round(matchScore)}%`
    : "--";

  document.getElementById("detailSpecialization").textContent =
    assessment.specialization || "Not specified";

  document.getElementById("detailSoftMatch").textContent =
    `${Number(softSkills.match) || 0}%`;

  document.getElementById("detailSoftGap").textContent =
    `${Number(softSkills.gap) || 0}%`;

  const softMatch = Math.min(100, Math.max(0, Number(softSkills.match) || 0));

  document.getElementById("detailSoftProgress").style.width = `${softMatch}%`;

  renderTechnicalSkills(result.techSkills || []);

  renderDetailList(
    "detailMissingSkills",
    result.missingSkills || [],
    "No missing skills were identified.",
  );

  renderDetailList(
    "detailRecommendations",
    result.recommendations || [],
    "No recommendations are available.",
  );

  // ATS compatibility assessment.
  const atsData = result.atsCompatibility;

  const atsScore = Number(atsData?.score);

  document.getElementById("detailAtsScore").textContent =
    Number.isFinite(atsScore) && atsScore >= 0 && atsScore <= 100
      ? `${Math.round(atsScore)}%`
      : "--";

  document.getElementById("detailAtsSummary").textContent =
    atsData?.summary ||
    "ATS assessment is not available for this older assessment.";

  // ATS assessment criteria.
  const atsCriteriaContainer = document.getElementById("detailAtsCriteria");

  atsCriteriaContainer.replaceChildren();

  if (Array.isArray(atsData?.criteria) && atsData.criteria.length > 0) {
    atsData.criteria.forEach((criterion) => {
      const item = createElement("div", "ats-history-criterion");

      const heading = createElement(
        "h4",
        "",
        criterion.name || "ATS Criterion",
      );

      const scoreValue = Number(criterion.score);

      const score = createElement(
        "strong",
        "",
        Number.isFinite(scoreValue) && scoreValue >= 0 && scoreValue <= 100
          ? `${Math.round(scoreValue)}%`
          : "--",
      );

      const feedback = createElement(
        "p",
        "",
        criterion.feedback || "No additional feedback available.",
      );

      item.append(heading, score, feedback);
      atsCriteriaContainer.appendChild(item);
    });
  } else {
    const placeholder = createElement(
      "p",
      "",
      "ATS criteria are not available for this assessment.",
    );

    atsCriteriaContainer.appendChild(placeholder);
  }

  // ATS improvement suggestions.
  renderDetailList(
    "detailAtsImprovements",
    atsData?.improvements || [],
    "No ATS improvements are available for this assessment.",
  );

  const detailSection = document.getElementById("assessmentDetail");

  detailSection.hidden = false;

  detailSection.scrollIntoView({
    behavior: "smooth",
    block: "start",
  });
}

/* =========================================
   RENDER TECHNICAL SKILLS
========================================= */

function renderTechnicalSkills(skills) {
  const container = document.getElementById("detailTechnicalSkills");

  container.replaceChildren();

  if (!Array.isArray(skills) || skills.length === 0) {
    container.appendChild(
      createElement("p", "", "No technical skills are available."),
    );
    return;
  }

  skills.forEach((skill) => {
    const current = Math.min(100, Math.max(0, Number(skill.current) || 0));

    const demand = Math.min(100, Math.max(0, Number(skill.demand) || 0));

    const item = createElement("div", "technical-skill-item");

    const heading = createElement("div", "technical-skill-heading");

    const name = createElement("span", "", skill.name || "Unnamed Skill");

    const value = createElement("strong", "", `Current: ${current}%`);

    heading.append(name, value);

    const bars = createElement("div", "technical-skill-bars");

    const currentBar = createSkillBar(current, "skill-current");

    const demandBar = createSkillBar(demand, "skill-demand");

    bars.append(currentBar, demandBar);

    item.append(heading, bars);

    container.appendChild(item);
  });

  const legend = createElement("div", "skill-legend");

  const currentLegend = createElement("span");
  const currentDot = createElement("i", "current-dot");

  currentLegend.append(
    currentDot,
    document.createTextNode(" Current proficiency"),
  );

  const demandLegend = createElement("span");
  const demandDot = createElement("i", "demand-dot");

  demandLegend.append(
    demandDot,
    document.createTextNode(" AI-estimated demand"),
  );

  legend.append(currentLegend, demandLegend);

  container.appendChild(legend);
}

function createSkillBar(value, className) {
  const track = createElement("div", "technical-skill-bar");

  const fill = createElement("span", className);

  fill.style.width = `${value}%`;

  track.appendChild(fill);

  return track;
}

/* =========================================
   RENDER MISSING SKILLS AND RECOMMENDATIONS
========================================= */

function renderDetailList(elementId, items, emptyMessage) {
  const list = document.getElementById(elementId);

  list.replaceChildren();

  if (!Array.isArray(items) || items.length === 0) {
    list.appendChild(createElement("li", "", emptyMessage));
    return;
  }

  items.forEach((item) => {
    if (typeof item !== "string" || !item.trim()) {
      return;
    }

    list.appendChild(createElement("li", "", item));
  });

  if (list.children.length === 0) {
    list.appendChild(createElement("li", "", emptyMessage));
  }
}

/* =========================================
   CLOSE ASSESSMENT DETAILS
========================================= */

function initializeHistoryControls() {
  const closeButton = document.getElementById("closeDetailBtn");

  closeButton.addEventListener("click", () => {
    const detailSection = document.getElementById("assessmentDetail");

    detailSection.hidden = true;

    document.querySelector(".history-section").scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  });

  const logoutButton = document.getElementById("logoutBtn");

  logoutButton.addEventListener("click", () => {
    localStorage.removeItem(HISTORY_SESSION_KEY);
    sessionStorage.removeItem(HISTORY_SESSION_KEY);

    window.location.href = "login.html";
  });
}

/* =========================================
   INITIALIZE PAGE
========================================= */

document.addEventListener("DOMContentLoaded", () => {
  initializeHistoryControls();
  loadAssessmentHistory();
});
