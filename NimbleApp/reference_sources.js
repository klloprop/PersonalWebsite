(() => {
  "use strict";

  const { blue, oak } = window.NimbleHomebrew;
  const buttons = new Map([
    [blue, document.getElementById("my-source-blue")],
    [oak, document.getElementById("my-source-oak")]
  ]);
  const account = window.NimbleProfileStore;
  const key = account ? `nimble-sources:account:${account.scope}` : "nimble-offline-characters-v1:sources";
  const errorNotice = document.getElementById("reference-source-error");
  const active = new Set();
  const visible = (source) => !source || active.has(source);
  window.NimbleSources = { visible };

  function report(message, error) {
    console.warn(message, error);
    errorNotice.textContent = message;
    errorNotice.hidden = false;
  }

  try {
    const saved = (localStorage.getItem(key) || "").split(",");
    for (const source of buttons.keys()) if (saved.includes(source)) active.add(source);
  } catch (error) {
    report("Could not read Nimble source preferences.", error);
  }

  function refresh() {
    for (const [source, button] of buttons) {
      button.setAttribute("aria-pressed", String(visible(source)));
      button.classList.toggle("active", visible(source));
    }
    window.SpellbookCards.setOakEnabled(visible(oak));
    window.SpellbookCards.setBlueEnabled(visible(blue));
    window.dispatchEvent(new Event("nimble-sources-change"));
  }

  for (const [source, button] of buttons) button.addEventListener("click", () => {
    if (active.has(source)) active.delete(source);
    else active.add(source);
    try {
      localStorage.setItem(key, [...active].join(","));
      errorNotice.hidden = true;
    } catch (error) {
      report("Could not save Nimble source preferences.", error);
    }
    refresh();
  });
  refresh();
})();
