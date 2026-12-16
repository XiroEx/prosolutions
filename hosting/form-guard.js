/* Guard the recovered live forms without changing their deployed bundle. */
(() => {
  "use strict";
  const contactURL = "https://contact-ldgqw3kyla-uc.a.run.app";
  const sendURL = "https://us-central1-georgeanthonycrm.cloudfunctions.net/sendmail";
  const inquiryURL = "https://us-central1-georgeanthonycrm.cloudfunctions.net/proSolutionsInquiry";
  const originalFetch = window.fetch.bind(window);
  const states = new WeakMap();
  let activeForm;
  let pendingReply;
  let turnstileLoading = false;

  function install() {
    document.querySelectorAll("form").forEach((form) => {
      if (!form.querySelector('[name="email"]') ||
          !form.querySelector('[name="message"]') || states.has(form)) return;
      const state = {openedAt: Date.now(), token: "", widget: null};
      states.set(form, state);
      const trap = document.createElement("label");
      trap.textContent = "Leave this field empty";
      trap.setAttribute("aria-hidden", "true");
      trap.style.cssText = "position:absolute;left:-10000px;width:1px;height:1px;overflow:hidden";
      const input = document.createElement("input");
      input.name = "website";
      input.type = "text";
      input.tabIndex = -1;
      input.autocomplete = "off";
      trap.append(input);
      form.append(trap);
      if (window.PSL_TURNSTILE_SITE_KEY) {
        state.widget = document.createElement("div");
        form.append(state.widget);
        loadTurnstile();
      }
    });
    renderWidgets();
  }

  function renderWidgets() {
    if (!window.turnstile) return;
    document.querySelectorAll("form").forEach((form) => {
      const state = states.get(form);
      if (!state?.widget || state.rendered) return;
      state.rendered = true;
      state.widgetId = window.turnstile.render(state.widget, {
        sitekey: window.PSL_TURNSTILE_SITE_KEY,
        action: "inquiry",
        callback: (token) => { state.token = token; },
        "expired-callback": () => { state.token = ""; },
        "error-callback": () => { state.token = ""; }
      });
    });
  }

  function loadTurnstile() {
    if (turnstileLoading || window.turnstile) return;
    turnstileLoading = true;
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.onload = renderWidgets;
    document.head.append(script);
  }

  // Capture runs before React's submit handler starts the existing fetch calls.
  document.addEventListener("submit", (event) => {
    install();
    if (states.has(event.target)) activeForm = event.target;
  }, true);

  window.fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input.url;
    if (url === sendURL) {
      const data = JSON.parse(init?.body || "{}");
      if (!pendingReply || pendingReply !== data.email) {
        return new Response('{"ok":false}', {status: 400});
      }
      pendingReply = undefined;
      return new Response('{"ok":true}', {status: 200});
    }
    if (url !== contactURL) return originalFetch(input, init);
    const form = activeForm;
    const state = states.get(form);
    if (!form || !state) return new Response('{"ok":false}', {status: 400});
    activeForm = undefined;
    pendingReply = undefined;
    const fields = new FormData(form);
    const body = {kind: form.querySelector('[name="company"]') ? "quote" : "contact",
      openedAt: state.openedAt, website: fields.get("website") || "",
      turnstileToken: state.token};
    ["name", "email", "company", "phone", "service", "origin", "destination",
      "timeframe", "message"].forEach((key) => { body[key] = fields.get(key) || ""; });
    try {
      const result = await originalFetch(inquiryURL, {method: "POST",
        headers: {"Content-Type": "application/json"}, body: JSON.stringify(body)});
      if (result.ok) pendingReply = body.email;
      return result;
    } finally {
      state.token = "";
      if (state.rendered && window.turnstile) window.turnstile.reset(state.widgetId);
    }
  };
  new MutationObserver(install).observe(document.documentElement,
    {childList: true, subtree: true});
  install();
})();
