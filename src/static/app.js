document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");

  function updateActivityCard(activityCard) {
    const participantsList = activityCard.querySelector(".participants-list");
    const participants = participantsList.querySelectorAll(".participant-item");
    const emptyMessage = participantsList.querySelector(".no-participants");

    if (participants.length === 0 && !emptyMessage) {
      const message = document.createElement("li");
      message.className = "no-participants";
      message.textContent = "No participants yet";
      participantsList.appendChild(message);
    } else if (participants.length > 0 && emptyMessage) {
      emptyMessage.remove();
    }

    const maxParticipants = Number(activityCard.dataset.maxParticipants);
    activityCard.querySelector(".spots-left").textContent =
      `${maxParticipants - participants.length} spots left`;
  }

  function createParticipantItem(activityName, email, activityCard) {
    const participant = document.createElement("li");
    participant.className = "participant-item";
    participant.dataset.email = email;

    const participantEmail = document.createElement("span");
    participantEmail.textContent = email;

    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "delete-participant-button";
    removeButton.setAttribute("aria-label", `Unregister ${email} from ${activityName}`);
    removeButton.title = `Unregister ${email}`;
    removeButton.innerHTML = `
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
        <path d="M4 7h16M10 11v6m4-6v6M5 7l1 13h12l1-13M9 7V4h6v3"
          stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
          stroke-linejoin="round" />
      </svg>
    `;

    removeButton.addEventListener("click", async () => {
      const participantFeedback = activityCard.querySelector(".participant-feedback");
      removeButton.disabled = true;
      participantFeedback.classList.add("hidden");

      try {
        const response = await fetch(
          `/activities/${encodeURIComponent(activityName)}/signup?email=${encodeURIComponent(email)}`,
          { method: "DELETE" }
        );
        const result = await response.json();

        if (!response.ok) {
          participantFeedback.textContent = result.detail || "Unable to unregister participant.";
          participantFeedback.classList.remove("hidden");
          removeButton.disabled = false;
          return;
        }

        activityCard.querySelectorAll(".participant-item").forEach((item) => {
          if (item.dataset.email === email) {
            item.remove();
          }
        });
        updateActivityCard(activityCard);
      } catch (error) {
        console.error("Error unregistering participant:", error);
        participantFeedback.textContent = "Failed to unregister participant. Please try again.";
        participantFeedback.classList.remove("hidden");
        removeButton.disabled = false;
      }
    });

    participant.append(participantEmail, removeButton);
    return participant;
  }

  function addParticipantToActivityCard(activityName, email) {
    const activityCard = [...activitiesList.querySelectorAll(".activity-card")]
      .find((card) => card.dataset.activityName === activityName);
    if (!activityCard) {
      return false;
    }

    const participantsList = activityCard.querySelector(".participants-list");
    const alreadyDisplayed = [...participantsList.querySelectorAll(".participant-item")]
      .some((participant) => participant.dataset.email === email);
    if (!alreadyDisplayed) {
      participantsList.appendChild(createParticipantItem(activityName, email, activityCard));
      updateActivityCard(activityCard);
    }
    return true;
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";
      while (activitySelect.options.length > 1) {
        activitySelect.remove(1);
      }

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";

        const spotsLeft = details.max_participants - details.participants.length;

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> <span class="spots-left">${spotsLeft} spots left</span></p>
          <div class="participants-section">
            <h5>Participants</h5>
            <ul class="participants-list"></ul>
            <p class="participant-feedback hidden" role="alert"></p>
          </div>
        `;

        activityCard.dataset.activityName = name;
        activityCard.dataset.maxParticipants = details.max_participants;
        details.participants.forEach((email) => {
          activityCard.querySelector(".participants-list").appendChild(
            createParticipantItem(name, email, activityCard)
          );
        });
        updateActivityCard(activityCard);

        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        messageDiv.textContent = result.message;
        messageDiv.className = "success";
        signupForm.reset();
        if (!addParticipantToActivityCard(activity, email)) {
          await fetchActivities();
        }
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "error";
      }

      messageDiv.classList.remove("hidden");

      // Hide message after 5 seconds
      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
