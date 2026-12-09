/* Join the Waitlist modal.
   Opens the form in a dialog, validates it, and POSTs the lead straight to the leads API.
   Endpoint, API key, source and campaign are read from config.json (same folder as index.html).
   Pure browser code: no server needed (open the page with any static server, e.g. Live Server). */
(function () {
  "use strict";

  var CONFIG_URL = "config.json";
  var REQUEST_TIMEOUT_MS = 15000;

  // ---- config (loaded once, when the page opens) ----
  var config = null;
  var configReady = fetch(CONFIG_URL, { cache: "no-store" })
    .then(function (res) {
      if (!res.ok) throw new Error(CONFIG_URL + " returned " + res.status);
      return res.json();
    })
    .then(function (json) {
      config = json && json.waitlist;
      if (!config || !config.endpoint) throw new Error('config.json needs a "waitlist.endpoint"');
    })
    .catch(function (err) {
      config = null;
      console.error("[waitlist] could not load config:", err.message +
        " (open the page through a web server such as Live Server; file:// cannot read config.json)");
    });

  // ---- modal elements ----
  var dialog = document.getElementById("waitlist-modal");
  if (!dialog) return;
  var form = dialog.querySelector("form");
  var fields = dialog.querySelector("[data-waitlist-fields]");
  var done = dialog.querySelector("[data-waitlist-done]");
  var errorBox = dialog.querySelector("[data-waitlist-error]");
  var submitBtn = form.querySelector('button[type="submit"]');
  var opener = null;

  function showError(message) {
    errorBox.textContent = message;
    errorBox.hidden = false;
  }

  function reset() {
    form.reset();
    fields.hidden = false;
    done.hidden = true;
    errorBox.hidden = true;
    errorBox.textContent = "";
    submitBtn.disabled = false;
  }

  function openModal(trigger) {
    opener = trigger;
    reset();
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    var first = dialog.querySelector("input");
    if (first) first.focus();
  }

  function closeModal() {
    if (typeof dialog.close === "function") dialog.close();
    else dialog.removeAttribute("open");
    if (opener) opener.focus();
  }

  document.querySelectorAll("[data-waitlist-open]").forEach(function (btn) {
    btn.addEventListener("click", function () { openModal(btn); });
  });
  dialog.querySelectorAll("[data-waitlist-close]").forEach(function (btn) {
    btn.addEventListener("click", closeModal);
  });
  // a click on the dark backdrop (outside the card) closes the modal
  dialog.addEventListener("click", function (e) {
    if (e.target === dialog) closeModal();
  });

  // ---- send the lead to the API ----
  function sendLead(lead) {
    var headers = { "Content-Type": "application/json" };
    headers[config.apiKeyHeader || "x-api-key"] = config.apiKey;

    var payload = {
      name: lead.name,
      email: lead.email,
      source: config.source || "Website",
      campaign: config.campaign || "Waitlist"
    };
    if (lead.phone) payload.phone = lead.phone;
    if (lead.website) payload.notes = "Website: " + lead.website;

    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timer = controller ? setTimeout(function () { controller.abort(); }, REQUEST_TIMEOUT_MS) : null;

    return fetch(config.endpoint, {
      method: "POST",
      headers: headers,
      body: JSON.stringify(payload),
      signal: controller ? controller.signal : undefined
    }).then(function (res) {
      if (timer) clearTimeout(timer);
      return res.text().then(function (text) {
        var data = null;
        try { data = JSON.parse(text); } catch (e) { /* not JSON */ }
        // success = HTTP 2xx and the API does not say {"success": false}
        if (!res.ok || (data && data.success === false)) {
          var reason = (data && data.error) || ("HTTP " + res.status);
          throw new Error(reason);
        }
        return data;
      });
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw err;
    });
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();

    var lead = {
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      phone: form.elements.phone.value.trim(),
      website: form.elements.website.value.trim()
    };

    if (!lead.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email)) {
      showError("Please enter your name and a valid work email.");
      (lead.name ? form.elements.email : form.elements.name).focus();
      return;
    }
    if (lead.phone && lead.phone.replace(/\D/g, "").length < 7) {
      showError("Please enter a valid phone number or leave it empty.");
      form.elements.phone.focus();
      return;
    }

    errorBox.hidden = true;
    submitBtn.disabled = true;

    configReady
      .then(function () {
        if (!config) throw new Error("waitlist config is not loaded");
        return sendLead(lead);
      })
      .then(function (data) {
        console.log("[waitlist] lead saved", data || "");
        dialog.querySelector("[data-waitlist-name]").textContent = lead.name.split(" ")[0];
        fields.hidden = true;
        done.hidden = false;
      })
      .catch(function (err) {
        console.error("[waitlist] submit failed:", err.message);
        showError("Something went wrong. Please try again in a moment.");
        submitBtn.disabled = false;
      });
  });
})();
