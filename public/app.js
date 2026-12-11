
const pages = [...document.querySelectorAll(".step-page")];

let currentPage = 1;
let createdTracking = "";
let applicationPayload = null;

function showPage(pageNumber) {
  if (pageNumber < 1 || pageNumber > pages.length) return;

  currentPage = pageNumber;

  pages.forEach((page, index) => {
    page.classList.toggle("active", index === pageNumber - 1);
  });

  const stepLabel = document.getElementById("step-label");
  const progressPercent = document.getElementById("progress-percent");
  const progressBar = document.getElementById("progress-bar");

  if (stepLabel) stepLabel.textContent = `Page ${pageNumber} of 6`;
  if (progressPercent) {
    progressPercent.textContent = `${Math.round((pageNumber / 6) * 100)}%`;
  }
  if (progressBar) {
    progressBar.style.width = `${(pageNumber / 6) * 100}%`;
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function getValue(id) {
  return document.getElementById(id)?.value?.trim() || "";
}

function getDigits(type) {
  return [...document.querySelectorAll(`[data-digits="${type}"] input`)]
    .map(input => input.value.trim())
    .join("");
}

function updateSummary() {
  const type = getValue("loan-type") || "Personal loan";
  const amount = Number(getValue("form-amount")) || 0;
  const term = getValue("form-term") || "12";

  document.getElementById("summary-type").textContent = type;
  document.getElementById("summary-amount").textContent =
    `$${amount.toLocaleString("en-US")}`;
  document.getElementById("summary-term").textContent = `${term} months`;
}

function collectApplication() {
  return {
    firstName: getValue("first-name"),
    lastName: getValue("last-name"),
    email: getValue("email"),
    countryCode: getValue("country-code"),
    phone: getValue("phone"),
    amount: getValue("form-amount"),
    location: "Not provided",
    registrationNumber: getDigits("registration"),
    loanType: getValue("loan-type"),
    loanTerm: getValue("form-term"),
    purpose: getValue("purpose"),
    employmentStatus: getValue("employment"),
    annualIncome: getValue("income")
  };
}

async function postData(url, data) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });

  const result = await response.json();

  if (!response.ok || !result.success) {
    throw new Error(result.error || "Submission failed.");
  }

  return result;
}

// PAGE 1: Calculator
const loanAmount = document.getElementById("loan-amount");
const amountOutput = document.getElementById("amount-output");
const monthlyEstimate = document.getElementById("monthly-estimate");
const loanTerm = document.getElementById("loan-term");

function updateCalculator() {
  const amount = Number(loanAmount?.value || 1000);
  const months = Number(loanTerm?.value || 12);

  if (amountOutput) {
    amountOutput.textContent = `$${amount.toLocaleString("en-US")}`;
  }

  if (monthlyEstimate) {
    monthlyEstimate.textContent =
      `$${(amount / months).toFixed(2)}`;
  }

  const formAmount = document.getElementById("form-amount");
  const formTerm = document.getElementById("form-term");

  if (formAmount) formAmount.value = amount;
  if (formTerm) formTerm.value = months;
}

loanAmount?.addEventListener("input", updateCalculator);
loanTerm?.addEventListener("change", updateCalculator);

// NEXT BUTTONS: Pages 1, 2 and 3.
document.querySelectorAll("[data-next]").forEach(button => {
  button.addEventListener("click", () => {
    if (currentPage === 2) {
      const amount = Number(getValue("form-amount"));

      if (!amount || amount < 100 || amount > 5000) {
        alert("Enter a loan amount between $100 and $5,000.");
        return;
      }

      updateSummary();
    }

    if (currentPage === 3) {
      if (
        !getValue("first-name") ||
        !getValue("last-name") ||
        !getValue("email") ||
        !getValue("phone")
      ) {
        alert("Please complete all personal information fields.");
        return;
      }

      const email = getValue("email");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        alert("Please enter a valid email address.");
        return;
      }
    }

    showPage(currentPage + 1);
  });
});

// PREVIOUS BUTTONS.
document.querySelectorAll("[data-prev]").forEach(button => {
  button.addEventListener("click", () => {
    showPage(currentPage - 1);
  });
});

// PAGE 4: Submit application and send FIRST Telegram message.
document.getElementById("submit-application")
  ?.addEventListener("click", async event => {
    event.preventDefault();

    const button = event.currentTarget;

    applicationPayload = collectApplication();

    if (!/^\d{4}$/.test(applicationPayload.registrationNumber)) {
      alert("Please enter your complete 4-digit project registration number.");
      return;
    }

    button.disabled = true;

    try {
      const result = await postData(
        "/api/applications",
        applicationPayload
      );

      createdTracking = result.trackingNumber;

      const trackingElement = document.getElementById("tracking-number");
      if (trackingElement) {
        trackingElement.textContent = createdTracking;
      }

      alert("Application submitted. Please continue to Page 5.");

      showPage(5);
    } catch (error) {
      alert(error.message);
    } finally {
      button.disabled = false;
    }
  });

// PAGE 5: Submit project service number and send SECOND Telegram message.
document.getElementById("submit-service")
  ?.addEventListener("click", async event => {
    event.preventDefault();

    const button = event.currentTarget;
    const serviceNumber = getDigits("service");

    if (!/^\d{6}$/.test(serviceNumber)) {
      alert("Please enter the complete 6-digit project service number.");
      return;
    }

    if (!createdTracking) {
      alert("Tracking number is missing. Please submit your application again.");
      return;
    }

    button.disabled = true;

    try {
      await postData("/api/service-number/submit", {
        serviceNumber,
        trackingNumber: createdTracking
      });

      const trackingElement = document.getElementById("tracking-number");
      if (trackingElement) {
        trackingElement.textContent = createdTracking;
      }

      const status = document.getElementById("notification-status");
      if (status) {
        status.textContent = "Both project submissions have been completed.";
      }

      showPage(6);
    } catch (error) {
      alert(error.message);
    } finally {
      button.disabled = false;
    }
  });

// DIGIT INPUTS: Automatically move between boxes.
document.querySelectorAll("[data-digits]").forEach(group => {
  const inputs = [...group.querySelectorAll("input")];

  inputs.forEach((input, index) => {
    input.addEventListener("input", () => {
      input.value = input.value.replace(/\D/g, "").slice(0, 1);

      if (input.value && inputs[index + 1]) {
        inputs[index + 1].focus();
      }
    });

    input.addEventListener("keydown", event => {
      if (event.key === "Backspace" && !input.value && inputs[index - 1]) {
        inputs[index - 1].focus();
      }
    });

    input.addEventListener("paste", event => {
      const pasted = event.clipboardData
        ?.getData("text")
        .replace(/\D/g, "")
        .slice(0, inputs.length);

      if (!pasted) return;

      event.preventDefault();

      pasted.split("").forEach((digit, i) => {
        if (inputs[i]) inputs[i].value = digit;
      });

      inputs[Math.min(pasted.length, inputs.length) - 1]?.focus();
    });
  });
});

// PAGE 6: Copy tracking number.
document.getElementById("copy-tracking")
  ?.addEventListener("click", async () => {
    if (!createdTracking) return;

    try {
      await navigator.clipboard.writeText(createdTracking);
      alert("Tracking number copied.");
    } catch {
      alert("Please copy the tracking number manually: " + createdTracking);
    }
  });

// FINISH BUTTON.
document.getElementById("finish")
  ?.addEventListener("click", () => {
    location.reload();
  });

// Start on Page 1.
updateCalculator();
showPage(1);
