/**
 * UTSAV 2025 — Cultural Fest Registration
 * Client-side validation + AJAX submission to Google Apps Script
 */

// ── CONFIGURATION ────────────────────────────────────────────────────────────
// Replace this with your deployed Google Apps Script Web App URL
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbz4rpYMkHO7RRZAZ93MFF5NIg9TILIUd0Ga0IpUNPHzBQ2tOzoYMUDZ2nzAlc6v11-G/exec";
// ─────────────────────────────────────────────────────────────────────────────

const form        = document.getElementById("registrationForm");
const submitBtn   = document.getElementById("submitBtn");
const btnText     = submitBtn.querySelector(".btn-text");
const btnLoader   = submitBtn.querySelector(".btn-loader");
const toast       = document.getElementById("toast");

// ── VALIDATORS ───────────────────────────────────────────────────────────────

const rules = {
  fullName(val) {
    if (!val.trim())            return "Full name is required.";
    if (val.trim().length < 3)  return "Please enter at least 3 characters.";
    if (!/^[a-zA-Z\s'.]+$/.test(val.trim())) return "Name should contain only letters.";
    return null;
  },
  classSelect(val) {
    if (!val) return "Please select your class.";
    return null;
  },
  section(val) {
    if (!val.trim())            return "Section is required.";
    if (!/^[A-Za-z]{1,3}$/.test(val.trim())) return "Enter a valid section (e.g. A, B).";
    return null;
  },
  phone(val) {
    const digits = val.replace(/\s/g, "");
    if (!digits)                   return "Phone number is required.";
    if (!/^\d{10}$/.test(digits))  return "Enter a valid 10-digit mobile number.";
    return null;
  },
  email(val) {
    if (!val.trim()) return null; // optional
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim()))
      return "Enter a valid email address.";
    return null;
  },
  events(selected) {
    if (selected.length === 0) return "Please select at least one event.";
    if (selected.length > 3)   return "You can register for up to 3 events only.";
    return null;
  },
};

// ── SHOW / CLEAR ERRORS ──────────────────────────────────────────────────────

function showError(fieldGroupId, errorId, message) {
  const fg  = document.getElementById(fieldGroupId);
  const err = document.getElementById(errorId);
  if (message) {
    fg.classList.add("has-error");
    err.textContent = message;
  } else {
    fg.classList.remove("has-error");
    err.textContent = "";
  }
}

function clearError(fieldGroupId, errorId) {
  showError(fieldGroupId, errorId, null);
}

// ── INLINE VALIDATION (on blur / change) ─────────────────────────────────────

document.getElementById("fullName").addEventListener("blur", function() {
  showError("fg-name", "err-name", rules.fullName(this.value));
});
document.getElementById("classSelect").addEventListener("change", function() {
  showError("fg-class", "err-class", rules.classSelect(this.value));
});
document.getElementById("section").addEventListener("blur", function() {
  showError("fg-section", "err-section", rules.section(this.value));
});
document.getElementById("phone").addEventListener("blur", function() {
  showError("fg-phone", "err-phone", rules.phone(this.value));
});
document.getElementById("email").addEventListener("blur", function() {
  showError("fg-email", "err-email", rules.email(this.value));
});

// Event checkboxes — validate on change (enforce max 3)
document.querySelectorAll('input[name="events"]').forEach(cb => {
  cb.addEventListener("change", () => {
    const checked = getSelectedEvents();
    // Uncheck if over limit
    if (checked.length > 3) {
      cb.checked = false;
    }
    showError("fg-events", "err-events", rules.events(getSelectedEvents()));
  });
});

// ── HELPERS ──────────────────────────────────────────────────────────────────

function getSelectedEvents() {
  return Array.from(document.querySelectorAll('input[name="events"]:checked'))
              .map(el => el.value);
}

function setLoading(loading) {
  submitBtn.disabled = loading;
  btnText.hidden     = loading;
  btnLoader.hidden   = !loading;
}

// ── FORM SUBMIT ──────────────────────────────────────────────────────────────

form.addEventListener("submit", async function(e) {
  e.preventDefault();

  // Gather values
  const fullName    = document.getElementById("fullName").value;
  const classSelect = document.getElementById("classSelect").value;
  const section     = document.getElementById("section").value;
  const phone       = document.getElementById("phone").value;
  const email       = document.getElementById("email").value;
  const events      = getSelectedEvents();

  // Run all validations
  const nameErr    = rules.fullName(fullName);
  const classErr   = rules.classSelect(classSelect);
  const sectionErr = rules.section(section);
  const phoneErr   = rules.phone(phone);
  const emailErr   = rules.email(email);
  const eventsErr  = rules.events(events);

  showError("fg-name",    "err-name",    nameErr);
  showError("fg-class",   "err-class",   classErr);
  showError("fg-section", "err-section", sectionErr);
  showError("fg-phone",   "err-phone",   phoneErr);
  showError("fg-email",   "err-email",   emailErr);
  showError("fg-events",  "err-events",  eventsErr);

  // If any error, stop
  if (nameErr || classErr || sectionErr || phoneErr || emailErr || eventsErr) {
    // Scroll to first error
    const firstError = document.querySelector(".has-error");
    if (firstError) firstError.scrollIntoView({ behavior: "smooth", block: "center" });
    return;
  }

  // Build payload
  const payload = {
    timestamp:   new Date().toISOString(),
    fullName:    fullName.trim(),
    classGrade:  classSelect,
    section:     section.trim().toUpperCase(),
    phone:       phone.replace(/\s/g, ""),
    email:       email.trim(),
    events:      events.join(", "),
    eventCount:  events.length,
  };

  // Submit
  setLoading(true);

  try {
    const response = await fetch(APPS_SCRIPT_URL, {
      method:  "POST",
      headers: { "Content-Type": "text/plain" }, // GAS CORS workaround
      body:    JSON.stringify(payload),
    });

    const result = await response.json();

    if (result.status === "success") {
      form.reset();
      // Remove all has-error classes
      document.querySelectorAll(".field-group").forEach(fg => fg.classList.remove("has-error"));
      // Remove checked state styling
      document.querySelectorAll('input[name="events"]').forEach(cb => cb.checked = false);

      toast.hidden = false;
      toast.scrollIntoView({ behavior: "smooth", block: "nearest" });
    } else {
      throw new Error(result.message || "Submission failed.");
    }

  } catch (err) {
    console.error("Submission error:", err);
    alert("⚠️ Something went wrong. Please try again or contact the school office.\n\n" + err.message);
  } finally {
    setLoading(false);
  }
});
