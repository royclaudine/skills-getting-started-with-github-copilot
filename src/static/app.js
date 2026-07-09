document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  let activitiesData = {};

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/\"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function renderActivities(activities) {
    activitiesData = activities;
    activitiesList.innerHTML = "";
    activitySelect.innerHTML = '<option value="">-- Select an activity --</option>';

    Object.entries(activities).forEach(([name, details]) => {
      const activityCard = document.createElement("div");
      activityCard.className = "activity-card";

      const spotsLeft = details.max_participants - details.participants.length;
      const participantList = document.createElement("ul");
      participantList.className = "participants-list";

      if (details.participants.length) {
        details.participants.forEach((email) => {
          const participantItem = document.createElement("li");
          participantItem.className = "participant-item";

          const participantName = document.createElement("span");
          participantName.className = "participant-name";
          participantName.textContent = email;

          const removeButton = document.createElement("button");
          removeButton.type = "button";
          removeButton.className = "participant-remove-btn";
          removeButton.setAttribute("aria-label", `Remove ${email} from ${name}`);
          removeButton.innerHTML = "✕";
          removeButton.addEventListener("click", async (event) => {
            event.preventDefault();
            removeButton.disabled = true;
            removeButton.textContent = "…";

            try {
              const response = await fetch(
                `/activities/${encodeURIComponent(name)}/participants/${encodeURIComponent(email)}`,
                { method: "DELETE" }
              );
              const result = await response.json();

              if (!response.ok) {
                throw new Error(result.detail || "Unable to remove participant");
              }

              if (activitiesData[name]) {
                activitiesData[name].participants = activitiesData[name].participants.filter(
                  (participant) => participant !== email
                );
                renderActivities(activitiesData);
              }

              messageDiv.textContent = result.message;
              messageDiv.className = "message success";
              messageDiv.classList.remove("hidden");
              await fetchActivities();
            } catch (error) {
              messageDiv.textContent = error.message || "Failed to remove participant.";
              messageDiv.className = "message error";
              messageDiv.classList.remove("hidden");
              console.error("Error removing participant:", error);
            }
          });

          participantItem.append(participantName, removeButton);
          participantList.appendChild(participantItem);
        });
      } else {
        const emptyItem = document.createElement("li");
        emptyItem.className = "participant-item empty";
        emptyItem.textContent = "No participants yet — be the first to sign up!";
        participantList.appendChild(emptyItem);
      }

      activityCard.innerHTML = `
        <div class="activity-card-header">
          <h4>${escapeHtml(name)}</h4>
          <span class="availability-pill">${spotsLeft} spots left</span>
        </div>
        <p class="activity-description">${escapeHtml(details.description)}</p>
        <p class="activity-schedule"><strong>Schedule:</strong> ${escapeHtml(details.schedule)}</p>
        <div class="participants-section">
          <div class="participants-section-header">
            <strong>Participants</strong>
            <span class="participants-count">${details.participants.length}/${details.max_participants}</span>
          </div>
        </div>
      `;
      activityCard.querySelector(".participants-section").appendChild(participantList);

      activitiesList.appendChild(activityCard);

      const option = document.createElement("option");
      option.value = name;
      option.textContent = name;
      activitySelect.appendChild(option);
    });
  }

  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();
      renderActivities(activities);
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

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
        if (activitiesData[activity] && !activitiesData[activity].participants.includes(email)) {
          activitiesData[activity].participants = [...activitiesData[activity].participants, email];
          renderActivities(activitiesData);
        }

        messageDiv.textContent = result.message;
        messageDiv.className = "message success";
        signupForm.reset();
        await fetchActivities();
      } else {
        messageDiv.textContent = result.detail || "An error occurred";
        messageDiv.className = "message error";
      }

      messageDiv.classList.remove("hidden");

      setTimeout(() => {
        messageDiv.classList.add("hidden");
      }, 5000);
    } catch (error) {
      messageDiv.textContent = "Failed to sign up. Please try again.";
      messageDiv.className = "message error";
      messageDiv.classList.remove("hidden");
      console.error("Error signing up:", error);
    }
  });

  fetchActivities();
});
