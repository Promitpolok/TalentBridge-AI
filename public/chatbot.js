document.addEventListener("DOMContentLoaded", () => {
  const chatForm = document.getElementById("chatForm");
  const chatInput = document.getElementById("chatInput");
  const chatHistory = document.getElementById("chatHistory");
  const sendChatBtn = document.getElementById("sendChatBtn");
  const clearChatBtn = document.getElementById("clearChatBtn");
  const suggestedQuestions = document.getElementById("suggestedQuestions");

  if (
    !chatForm ||
    !chatInput ||
    !chatHistory ||
    !sendChatBtn ||
    !clearChatBtn
  ) {
    console.error("Chatbot elements could not be found.");
    return;
  }

  let isWaitingForResponse = false;

  // -----------------------------------------
  // 1. CREATE CHAT MESSAGE
  // -----------------------------------------

  // -----------------------------------------
  // 1. SAFE MARKDOWN RENDERER
  // -----------------------------------------

  function appendInlineMarkdown(container, text) {
    const pattern = /(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_|`[^`]+`)/g;

    let lastIndex = 0;
    let match;

    while ((match = pattern.exec(text)) !== null) {
      // Add normal text before the formatted text.
      container.appendChild(
        document.createTextNode(text.slice(lastIndex, match.index)),
      );

      const token = match[0];
      let element;

      if (token.startsWith("**") || token.startsWith("__")) {
        element = document.createElement("strong");
        element.textContent = token.slice(2, -2);
      } else if (token.startsWith("`")) {
        element = document.createElement("code");
        element.textContent = token.slice(1, -1);
      } else {
        element = document.createElement("em");
        element.textContent = token.slice(1, -1);
      }

      container.appendChild(element);
      lastIndex = pattern.lastIndex;
    }

    // Add any remaining normal text.
    container.appendChild(document.createTextNode(text.slice(lastIndex)));
  }

  // -----------------------------------------
  // 2. RENDER MARKDOWN BLOCKS
  // -----------------------------------------

  function renderMarkdown(message) {
    const fragment = document.createDocumentFragment();
    const lines = message.split("\n");

    let currentList = null;
    let currentListType = null;

    function closeList() {
      currentList = null;
      currentListType = null;
    }

    lines.forEach((rawLine) => {
      const line = rawLine.trim();

      if (!line) {
        closeList();
        return;
      }

      // Headings
      const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);

      if (headingMatch) {
        closeList();

        const heading = document.createElement(`h${headingMatch[1].length}`);

        appendInlineMarkdown(heading, headingMatch[2]);
        fragment.appendChild(heading);
        return;
      }

      // Unordered and numbered lists
      const unorderedMatch = line.match(/^[-*]\s+(.+)$/);
      const orderedMatch = line.match(/^\d+[.)]\s+(.+)$/);

      if (unorderedMatch || orderedMatch) {
        const listType = unorderedMatch ? "ul" : "ol";
        const listContent = unorderedMatch
          ? unorderedMatch[1]
          : orderedMatch[1];

        if (currentListType !== listType) {
          closeList();

          currentList = document.createElement(listType);
          currentListType = listType;
          fragment.appendChild(currentList);
        }

        const item = document.createElement("li");
        appendInlineMarkdown(item, listContent);
        currentList.appendChild(item);
        return;
      }

      // Normal paragraph
      closeList();

      const paragraph = document.createElement("p");
      appendInlineMarkdown(paragraph, line);
      fragment.appendChild(paragraph);
    });

    return fragment;
  }

  // -----------------------------------------
  // 3. CREATE CHAT MESSAGE
  // -----------------------------------------

  function createMessage(message, sender) {
    const messageWrapper = document.createElement("div");
    messageWrapper.className = `chat-message ${sender}`;

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";

    const avatarIcon = document.createElement("i");

    avatarIcon.className =
      sender === "ai" ? "fa-solid fa-robot" : "fa-solid fa-user";

    avatar.appendChild(avatarIcon);

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";

    if (sender === "ai") {
      bubble.appendChild(renderMarkdown(message));
    } else {
      bubble.textContent = message;
    }

    messageWrapper.appendChild(avatar);
    messageWrapper.appendChild(bubble);

    chatHistory.appendChild(messageWrapper);

    scrollToLatestMessage();

    return messageWrapper;
  }

  // -----------------------------------------
  // 2. SCROLL TO LATEST MESSAGE
  // -----------------------------------------

  function scrollToLatestMessage() {
    chatHistory.scrollTop = chatHistory.scrollHeight;
  }

  // -----------------------------------------
  // 3. SHOW TYPING INDICATOR
  // -----------------------------------------

  function showTypingIndicator() {
    const typingWrapper = document.createElement("div");

    typingWrapper.className = "chat-message ai";
    typingWrapper.id = "chatTypingIndicator";

    const avatar = document.createElement("div");
    avatar.className = "message-avatar";

    const icon = document.createElement("i");
    icon.className = "fa-solid fa-robot";

    avatar.appendChild(icon);

    const bubble = document.createElement("div");
    bubble.className = "message-bubble";

    const indicator = document.createElement("div");
    indicator.className = "typing-indicator";

    for (let i = 0; i < 3; i++) {
      const dot = document.createElement("span");
      indicator.appendChild(dot);
    }

    bubble.appendChild(indicator);

    typingWrapper.appendChild(avatar);
    typingWrapper.appendChild(bubble);

    chatHistory.appendChild(typingWrapper);

    scrollToLatestMessage();
  }

  // -----------------------------------------
  // 4. REMOVE TYPING INDICATOR
  // -----------------------------------------

  function removeTypingIndicator() {
    const indicator = document.getElementById("chatTypingIndicator");

    if (indicator) {
      indicator.remove();
    }
  }

  // -----------------------------------------
  // 5. UPDATE SEND BUTTON
  // -----------------------------------------

  function setChatLoading(loading) {
    isWaitingForResponse = loading;

    sendChatBtn.disabled = loading;
    chatInput.disabled = loading;

    sendChatBtn.innerHTML = loading
      ? '<i class="fa-solid fa-spinner fa-spin"></i>'
      : '<i class="fa-solid fa-paper-plane"></i>';

    chatInput.placeholder = loading
      ? "AI is preparing your response..."
      : "Ask your career question...";
  }

  // -----------------------------------------
  // 6. SEND MESSAGE TO GEMINI
  // -----------------------------------------

  async function sendChatMessage(message) {
    const userText = (message ?? chatInput.value).trim();

    if (!userText || isWaitingForResponse) {
      return;
    }

    // Remove welcome message after first question.
    const welcomeMessage = chatHistory.querySelector(".chat-welcome-message");

    if (welcomeMessage) {
      welcomeMessage.remove();
    }

    // Hide suggested questions after conversation starts.
    if (suggestedQuestions) {
      suggestedQuestions.style.display = "none";
    }

    createMessage(userText, "user");

    chatInput.value = "";

    setChatLoading(true);
    showTypingIndicator();

    try {
      const response = await fetch("/api/chat", {
        method: "POST",

        headers: {
          "Content-Type": "application/json",
        },

        body: JSON.stringify({
          message: userText,
        }),
      });

      const data = await response.json();

      removeTypingIndicator();

      if (!response.ok) {
        throw new Error(data.error || "Unable to get a response from AI.");
      }

      if (!data.reply || typeof data.reply !== "string") {
        throw new Error("The AI returned an empty response.");
      }

      createMessage(data.reply, "ai");
    } catch (error) {
      console.error("Career Assistant Error:", error);

      removeTypingIndicator();

      createMessage(
        error.message ||
          "Unable to connect to the AI Career Assistant. Please try again.",
        "ai",
      );
    } finally {
      setChatLoading(false);
      chatInput.focus();
    }
  }

  // -----------------------------------------
  // 7. FORM SUBMISSION
  // -----------------------------------------

  chatForm.addEventListener("submit", (event) => {
    event.preventDefault();

    sendChatMessage();
  });

  // -----------------------------------------
  // 8. SUGGESTED QUESTIONS
  // -----------------------------------------

  if (suggestedQuestions) {
    suggestedQuestions.addEventListener("click", (event) => {
      const suggestionButton = event.target.closest(".suggestion-btn");

      if (!suggestionButton || isWaitingForResponse) {
        return;
      }

      const question = suggestionButton.dataset.question;

      if (question) {
        sendChatMessage(question);
      }
    });
  }

  // -----------------------------------------
  // 9. CLEAR CHAT
  // -----------------------------------------

  clearChatBtn.addEventListener("click", () => {
    if (isWaitingForResponse) {
      return;
    }

    const shouldClear = window.confirm(
      "Are you sure you want to clear this conversation?",
    );

    if (!shouldClear) {
      return;
    }

    chatHistory.innerHTML = "";

    const welcomeMessage = document.createElement("div");
    welcomeMessage.className = "chat-welcome-message";

    const iconContainer = document.createElement("div");
    iconContainer.className = "welcome-bot-icon";

    const icon = document.createElement("i");
    icon.className = "fa-solid fa-robot";

    iconContainer.appendChild(icon);

    const heading = document.createElement("h3");
    heading.textContent = "Hello! Welcome to TalentBridge AI.";

    const paragraph = document.createElement("p");

    paragraph.textContent =
      "I'm your personal career mentor. Ask me anything about your career development, technical skills, CV, job opportunities, or interview preparation.";

    welcomeMessage.appendChild(iconContainer);
    welcomeMessage.appendChild(heading);
    welcomeMessage.appendChild(paragraph);

    chatHistory.appendChild(welcomeMessage);

    if (suggestedQuestions) {
      suggestedQuestions.style.display = "";
    }

    chatInput.value = "";
    chatInput.focus();
  });

  // -----------------------------------------
  // 10. INITIALIZE CHATBOT
  // -----------------------------------------

  console.log("AI Career Assistant initialized successfully.");
});
