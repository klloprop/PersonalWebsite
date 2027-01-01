(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const rules = window.CharacterRules;
  const homebrew = window.NimbleHomebrew;
  const classIndex = JSON.parse(byId("offline-features").textContent);
  const sheetFlavors = new Map(Object.entries(classIndex));
  const oakClasses = window.NimbleOakClasses;
  const { Virtuoso: virtuoso, Conduit: conduit } = oakClasses;
  const blueRules = window.NimbleBlueRules;
  const blueSpells = window.NimbleBlueSpells.spells;
  const blueClasses = window.NimbleBlueClasses;
  const blueSubclasses = window.NimbleBlueSubclasses;
  const classSources = { ...Object.fromEntries(Object.keys(oakClasses).map((name) => [name, homebrew.oak])),
    ...Object.fromEntries(Object.keys(blueClasses).map((name) => [name, homebrew.blue])) };
  for (const [name, data] of Object.entries({ ...oakClasses, ...blueClasses })) classIndex[name] = { notes: [], ...data };
  for (const [name, data] of Object.entries(blueSubclasses)) {
    classIndex[name].features.push(...data.features);
    Object.assign(classIndex[name].catalogs, data.catalogs);
  }
  classIndex.Commander.features.push(...homebrew.oakFeatures);
  classIndex["The Cheat"].features.push(...homebrew.spellthiefFeatures);
  for (const [className, { name: subclass, rows, page }] of Object.entries(homebrew.oakStorySubclasses)) {
    classIndex[className].features.push(...rows.map(([level, name, description, choice]) =>
      ({ level, name, description, choice, subclass, page, sourceLabel: homebrew.oak })));
  }
  const origins = JSON.parse(byId("offline-origins").textContent);
  const spells = JSON.parse(byId("offline-spells").textContent);
  const oakSpells = window.NimbleOakSpells;
  const oakOptions = window.NimbleOakOptions;
  const coreSchools = ["Fire", "Ice", "Lightning", "Wind", "Radiant", "Necrotic"];
  const oakSchoolOptions = [...coreSchools, ...oakSpells.selectableSchools].map((name) => ({ name }));
  for (const data of Object.values(classIndex)) data.features = [...data.features, ...oakOptions.features];
  const classSelect = byId("my-class");
  const subclassSelect = byId("my-subclass");
  const levelSelect = byId("my-level");
  const profileList = byId("my-profiles");
  const profilesButton = byId("my-profiles-button");
  const nameInput = byId("my-name");
  const ancestrySelect = byId("my-ancestry");
  const backgroundSelect = byId("my-background");
  const secondBackground = byId("my-second-background");
  const backgroundSpell = byId("my-background-spell");
  const extraForm = byId("my-extra-form");
  const extraKind = byId("my-extra-kind");
  const extraName = byId("my-extra-name");
  const extraRules = byId("my-extra-rules");
  const notesInput = byId("my-notes");
  const notePagesSelect = byId("my-note-pages");
  const noteTitle = byId("my-note-title");
  const setupButtons = [...document.querySelectorAll(".character-setup-controls > button")];
  function showSetupPanel(id) {
    for (const button of setupButtons) {
      const panel = button.getAttribute("aria-controls");
      const active = panel === id;
      button.setAttribute("aria-expanded", String(active));
      button.classList.toggle("active", active);
      byId(panel).hidden = !active;
    }
  }
  for (const button of setupButtons) {
    button.addEventListener("click", () => showSetupPanel(button.getAttribute("aria-expanded") === "true" ? "" : button.getAttribute("aria-controls")));
  }
  const featureChoices = byId("my-feature-choices");
  const manaTracker = byId("my-play-mana");
  const status = byId("my-status");
  const output = byId("my-unlocks");
  const spellOutput = byId("my-spells");
  const spellChoicesOutput = node("div");
  featureChoices.after(spellChoicesOutput);
  const storageKey = "nimble-offline-characters-v1";
  const accountStore = window.NimbleProfileStore;
  const guestMode = document.documentElement.classList.contains("tavern-guest");
  const guestDraftKey = "nimble-tavern-guest-draft-v1";
  const guestStatus = "Your current draft stays in this browser. Sign in to save multiple characters.";
  const draftImport = byId("my-import-draft");
  const draftName = byId("my-import-name");
  const draftClass = byId("my-import-class");
  const draftMessage = byId("my-import-draft-status");
  const draftSave = draftImport.querySelector('[type="submit"]');
  const draftDiscard = byId("my-discard-draft");
  const conflictPanel = byId("my-profile-conflict");
  const conflictFeedback = byId("my-profile-conflict-feedback");
  const conflictName = byId("my-profile-copy-name");
  const lastProfileKey = accountStore ? `nimble-last-character:account:${accountStore.scope}` : `${storageKey}:last`;
  const { visible: sourceVisible } = window.NimbleSources;
  const saveButton = byId("my-save");
  const createButton = byId("my-create");
  const deleteButton = byId("my-delete");
  const editor = byId("my-character-title").closest(".library");
  const mobileLayout = window.matchMedia("(max-width: 720px)");
  const touchInput = window.matchMedia("(pointer: coarse)");
  let inputSource = "";
  editor.addEventListener("pointerdown", (event) => { inputSource = event.pointerType; }, true);
  editor.addEventListener("keydown", () => { inputSource = "keyboard"; }, true);
  function restoreSelectFocus(select) {
    // Refocusing a replacement select while iOS closes its native picker can reopen it.
    if (inputSource === "touch" || (touchInput.matches && inputSource !== "keyboard")) return;
    select?.focus({ preventScroll: true });
  }
  const playDock = editor.querySelector(".play-dock");
  new ResizeObserver(([entry]) => {
    playDock.parentElement.style.setProperty("--play-dock-height", `${entry.borderBoxSize[0].blockSize}px`);
  }).observe(playDock, { box: "border-box" });
  let profiles = {};
  let guestDraft = null;
  let pendingDraft = null;
  let pendingDraftSource = null;
  let activeName = "";
  let savedSnapshot = "";
  let writes = Promise.resolve(true);
  let profileBusy = false;
  let profileConflict = false;
  let picks = {};
  let manaStats = {};
  const sheetRules = window.CharacterSheetRules;
  let sheet = {};
  let portrait = "";
  let sheetTotals;
  let setupClass = "";
  let pendingLevel = 0;
  let levelDraft;
  let notePages = [{ title: "General", text: "" }];
  let activeNotePage = 0;
  let featurePicks = {};
  let extraAbilities = [];
  let editingExtra = -1;
  let openSections = new Set();
  let overrideSheet = false;
  let playMode = "exploration";
  const playName = byId("my-play-name");
  const portraitPicker = byId("my-portrait-picker");
  const portraitActions = byId("my-portrait-actions");
  const portraitFile = byId("my-portrait-file");
  const portraitCrop = byId("my-portrait-crop");
  const portraitStatus = byId("my-portrait-status");
  const portraitPreview = byId("my-portrait-preview");
  const [portraitZoom, portraitRotation] = ["zoom", "rotation"].map((axis) => byId(`my-portrait-${axis}`));
  const defaultCrop = { x: 0, y: 0, zoom: 1, rotation: 0 };
  const portraitLimit = 256 * 1024;
  let cropSource;
  let cropPosition = { ...defaultCrop };
  let cropDrag;
  let cropImage;
  let cropRequest = 0;
  for (const name of Object.keys(rules.classes)) classSelect.add(sourceOption(name, classSources[name]));
  for (let level = 1; level <= 20; level++) levelSelect.add(new Option(String(level)));

  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  }

  async function renderPortrait() {
    const image = byId("my-portrait-image");
    image.hidden = !portrait;
    image.removeAttribute("src");
    byId("my-portrait-label").hidden = Boolean(portrait);
    portraitActions.hidden = !portrait;
    portraitPicker.removeAttribute("aria-expanded");
    if (portrait) {
      portraitPicker.setAttribute("aria-label", "Manage portrait");
      portraitPicker.setAttribute("aria-controls", portraitActions.id);
      portraitPicker.setAttribute("aria-expanded", "false");
    } else {
      portraitPicker.removeAttribute("aria-label");
      portraitPicker.removeAttribute("aria-controls");
    }
    if (!portrait) return;
    const source = portrait;
    const settings = sheet.portraitCrop;
    if (!settings) {
      image.src = source;
      return;
    }
    try {
      const cropped = await croppedPortrait(source, settings, 1024);
      if (source !== portrait || settings !== sheet.portraitCrop) return;
      image.src = cropped;
    } catch (error) {
      if (source !== portrait || settings !== sheet.portraitCrop) return;
      console.warn("Could not display the saved portrait.", error);
      portraitStatus.textContent = "Could not display the saved portrait. Replace it to try again.";
    }
  }

  async function croppedPortrait(source, settings, size) {
    const original = await decodePortrait(source);
    const canvas = node("canvas");
    canvas.width = canvas.height = size;
    paintPortrait(canvas, original, readCrop(settings));
    return canvas.toDataURL();
  }

  async function decodePortrait(source) {
    const image = new Image();
    image.src = source;
    await image.decode();
    return image;
  }

  function readCrop(value) {
    const entries = (value || "").split(",").map(Number);
    if (entries.length !== 4 || entries.some((entry) => !Number.isFinite(entry))) return { ...defaultCrop };
    const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
    const [x, y, zoom, rotation] = entries;
    return { x: clamp(x, -1, 1), y: clamp(y, -1, 1), zoom: clamp(zoom, 1, 5), rotation: clamp(rotation, -180, 180) };
  }

  function closePortraitCrop() {
    cropRequest++;
    cropImage = undefined;
    cropSource = undefined;
    cropDrag = undefined;
    portraitCrop.hidden = true;
    portraitStatus.textContent = "";
  }

  function cropGeometry(image, { zoom, rotation }, side) {
    const angle = rotation * Math.PI / 180;
    const cos = Math.cos(angle), sin = Math.sin(angle);
    const extent = Math.abs(cos) + Math.abs(sin);
    const scale = side * extent * zoom / Math.min(image.naturalWidth, image.naturalHeight);
    const width = image.naturalWidth * scale, height = image.naturalHeight * scale;
    return { angle, cos, sin, width, height, roomX: (width - side * extent) / 2, roomY: (height - side * extent) / 2 };
  }

  function paintPortrait(canvas, image, crop) {
    const side = canvas.width;
    const { angle, width, height, roomX, roomY } = cropGeometry(image, crop, side);
    const context = canvas.getContext("2d");
    context.fillStyle = "#fff";
    context.fillRect(0, 0, side, side);
    context.save();
    context.imageSmoothingQuality = "high";
    context.translate(side / 2, side / 2);
    context.rotate(angle);
    context.drawImage(image, crop.x * roomX - width / 2, crop.y * roomY - height / 2, width, height);
    context.restore();
  }

  function drawPortrait() {
    if (cropImage) paintPortrait(portraitPreview, cropImage, cropPosition);
  }

  async function openPortraitCrop(source, settings, request) {
    const image = await decodePortrait(source);
    if (request !== cropRequest) return;
    cropImage = image;
    cropPosition = readCrop(settings);
    portraitZoom.value = cropPosition.zoom;
    portraitRotation.value = cropPosition.rotation;
    drawPortrait();
    portraitCrop.hidden = false;
    portraitPicker.setAttribute("aria-expanded", "false");
    portraitPreview.focus();
  }

  function preparePortrait(image) {
    const canvas = node("canvas");
    const context = canvas.getContext("2d", { alpha: false });
    for (const size of [1600, 1280, 1024, 768, 512, 384, 256]) {
      const scale = Math.min(1, size / Math.max(image.naturalWidth, image.naturalHeight));
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.imageSmoothingQuality = "high";
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      for (const quality of [0.92, 0.82, 0.72]) {
        const source = canvas.toDataURL("image/jpeg", quality);
        if (source.startsWith("data:image/jpeg;base64,") && source.length <= portraitLimit) return source;
      }
    }
    throw new Error("Could not fit the portrait within the save limit.");
  }

  const warningDialog = byId("my-warning-dialog");
  warningDialog.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    warningDialog.close();
  });
  function showCharacterWarning(title, message) {
    byId("my-warning-title").textContent = title;
    byId("my-warning-message").textContent = message;
    if (!warningDialog.open) warningDialog.showModal();
  }

  portraitPicker.addEventListener("click", () => {
    if (!portrait) portraitFile.click();
    else portraitPicker.setAttribute("aria-expanded", String(portraitPicker.getAttribute("aria-expanded") !== "true"));
  });
  byId("my-portrait-replace").addEventListener("click", () => portraitFile.click());
  byId("my-portrait-edit").addEventListener("click", async () => {
    closePortraitCrop();
    const request = cropRequest;
    try {
      cropSource = portrait;
      await openPortraitCrop(portrait, sheet.portraitCrop, request);
    } catch (error) {
      if (request !== cropRequest) return;
      console.warn("Could not edit the saved portrait.", error);
      showCharacterWarning("Could not open the portrait", "Try replacing the saved image.");
    }
  });
  portraitFile.addEventListener("change", async () => {
    const file = portraitFile.files[0];
    portraitFile.value = "";
    if (!file) return;
    closePortraitCrop();
    const request = cropRequest;
    if (file.size > 10 * 1024 * 1024) {
      showCharacterWarning("Image exceeds the 10 MB limit", "Choose a smaller image to upload.");
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      showCharacterWarning("Unsupported image format", "Choose a PNG, JPEG, or WebP image.");
      return;
    }
    try {
      const source = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      const image = await decodePortrait(source);
      if (request !== cropRequest) return;
      cropSource = preparePortrait(image);
      await openPortraitCrop(cropSource, "", request);
    } catch (error) {
      if (request !== cropRequest) return;
      console.warn("Could not prepare the portrait.", error);
      showCharacterWarning("Could not prepare the portrait", "Try another PNG, JPEG, or WebP image.");
    }
  });
  portraitZoom.addEventListener("input", () => { cropPosition.zoom = portraitZoom.valueAsNumber; drawPortrait(); });
  portraitRotation.addEventListener("input", () => { cropPosition.rotation = portraitRotation.valueAsNumber; drawPortrait(); });
  byId("my-portrait-reset").addEventListener("click", () => {
    cropPosition.zoom = defaultCrop.zoom;
    cropPosition.rotation = defaultCrop.rotation;
    portraitZoom.value = cropPosition.zoom;
    portraitRotation.value = cropPosition.rotation;
    drawPortrait();
  });
  function movePortrait(dx, dy) {
    const { width } = portraitPreview.getBoundingClientRect();
    const { cos, sin, roomX, roomY } = cropGeometry(cropImage, cropPosition, width);
    const clamp = (n) => Math.max(-1, Math.min(1, n));
    if (roomX > 0) cropPosition.x = clamp(cropPosition.x + (dx * cos + dy * sin) / roomX);
    if (roomY > 0) cropPosition.y = clamp(cropPosition.y + (-dx * sin + dy * cos) / roomY);
    drawPortrait();
  }
  portraitPreview.addEventListener("pointerdown", (event) => {
    if (!cropImage || !event.isPrimary || event.button !== 0) return;
    portraitPreview.setPointerCapture(event.pointerId);
    cropDrag = event;
  });
  portraitPreview.addEventListener("pointermove", (event) => {
    if (event.pointerId !== cropDrag?.pointerId) return;
    movePortrait(event.clientX - cropDrag.clientX, event.clientY - cropDrag.clientY);
    cropDrag = event;
  });
  portraitPreview.addEventListener("lostpointercapture", () => { cropDrag = undefined; });
  portraitPreview.addEventListener("keydown", (event) => {
    const delta = { ArrowLeft: [-8, 0], ArrowRight: [8, 0], ArrowUp: [0, -8], ArrowDown: [0, 8] }[event.key];
    if (!cropImage || !delta) return;
    event.preventDefault();
    movePortrait(...delta);
  });
  byId("my-portrait-cancel").addEventListener("click", () => {
    closePortraitCrop();
    portraitPicker.focus();
  });
  byId("my-portrait-remove").addEventListener("click", () => {
    closePortraitCrop();
    portrait = "";
    delete sheet.portraitCrop;
    renderPortrait();
    autosave();
    portraitPicker.focus();
  });
  portraitCrop.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!cropImage) return;
    portrait = cropSource;
    const { x, y, zoom, rotation } = cropPosition;
    sheet.portraitCrop = [x, y, zoom, rotation].join(",");
    closePortraitCrop();
    renderPortrait();
    autosave();
    portraitPicker.focus();
  });

  const classLabelKey = ({ className, subclass }, label) =>
    `display:${JSON.stringify(label === "class" ? [className] : [className, subclass])}`;
  const displayedClassLabel = (current, label, values = sheet) =>
    values?.[classLabelKey(current, label)] || (label === "class" ? current.className : current.subclass);
  const characterSubtitle = (current, values) => [`Level ${current.level}`,
    displayedClassLabel(current, "class", values), displayedClassLabel(current, "subclass", values)].filter(Boolean).join(" · ");

  function refreshProfiles(selected = "") {
    const names = Object.keys(profiles).sort((a, b) => a.localeCompare(b));
    const focused = profileList.contains(document.activeElement) ? document.activeElement.dataset.profileName : undefined;
    profileList.replaceChildren(...names.map((name) => {
      const { portrait, sheet } = profiles[name];
      const item = node("li");
      const button = node("button", "school-button character-profile-card");
      const { accent, darkAccent } = sheetRules.sheetAppearance(sheet?.appearancePreset, sheet?.appearanceAccent);
      if (accent) {
        button.classList.add("character-profile-accent");
        button.style.setProperty("--profile-accent", accent);
        if (darkAccent) button.style.setProperty("--profile-accent-dark", darkAccent);
      }
      button.type = "button";
      button.dataset.profileName = name;
      button.disabled = profileBusy;
      if (name === selected) button.setAttribute("aria-current", "true");
      const avatar = node("span", "character-profile-avatar", name.charAt(0).toUpperCase());
      avatar.setAttribute("aria-hidden", "true");
      if (/^data:image\/(?:jpeg|png|webp);base64,/i.test(portrait || "")) {
        const image = node("img");
        image.alt = "";
        image.loading = "lazy";
        image.addEventListener("error", () => image.remove(), { once: true });
        const showImage = (source) => {
          image.src = source;
          avatar.append(image);
        };
        if (sheet?.portraitCrop) {
          croppedPortrait(portrait, sheet.portraitCrop, 144).then(showImage, (error) => {
            console.warn("Could not display the saved character preview.", error);
          });
        } else showImage(portrait);
      }
      const details = node("span");
      details.append(node("strong", "", name),
        node("small", "", characterSubtitle(profiles[name], sheet ?? {})));
      button.append(avatar, details);
      item.append(button);
      return item;
    }));
    byId("my-profiles-empty").hidden = Boolean(names.length);
    if (focused) [...profileList.querySelectorAll("button")].find((button) => button.dataset.profileName === focused)?.focus();
  }

  function renderNotePages() {
    notePagesSelect.replaceChildren(...notePages.map((page, index) =>
      new Option(page.title.trim() || `Untitled page ${index + 1}`, String(index))));
    notePagesSelect.value = String(activeNotePage);
    noteTitle.value = notePages[activeNotePage].title;
    notesInput.value = notePages[activeNotePage].text;
  }

  notePagesSelect.addEventListener("change", () => {
    activeNotePage = Number(notePagesSelect.value);
    renderNotePages();
  });
  noteTitle.addEventListener("input", () => {
    notePagesSelect.options[activeNotePage].text = noteTitle.value.trim() || `Untitled page ${activeNotePage + 1}`;
  });
  noteTitle.addEventListener("blur", () => {
    notePages[activeNotePage].title = noteTitle.value;
    autosave();
  });
  notesInput.addEventListener("blur", () => {
    notePages[activeNotePage].text = notesInput.value;
    autosave();
  });
  byId("my-note-add").addEventListener("click", () => {
    activeNotePage = notePages.push({ title: "New page", text: "" }) - 1;
    renderNotePages();
    autosave();
    noteTitle.focus();
    noteTitle.select();
  });
  byId("my-note-delete").addEventListener("click", () => {
    const title = notePagesSelect.options[activeNotePage].text;
    if (!window.confirm(`Delete “${title}” and its notes?`)) return;
    notePages.splice(activeNotePage, 1);
    if (!notePages.length) notePages.push({ title: "General", text: "" });
    activeNotePage = Math.min(activeNotePage, notePages.length - 1);
    renderNotePages();
    autosave();
    notePagesSelect.focus();
  });

  if (!accountStore && !guestMode) {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) profiles = JSON.parse(saved);
    } catch {
      status.textContent = "Saved profiles could not be loaded. You can still use the character view.";
    }
  }
  refreshProfiles();

  function character() {
    const level = Number(levelSelect.value);
    return { className: classSelect.value, subclass: level >= 3 ? subclassSelect.value : "", level, ancestry: ancestrySelect.value,
      background: backgroundSelect.value, secondBackground: secondBackground.value, spellRules: sheet.spellRules };
  }

  function subclassOptions(className, selected = "") {
    const core = rules.classes[className] || [];
    const oak = className === "Commander" ? homebrew.oakSubclass : className === "The Cheat" ? homebrew.spellthief
      : homebrew.oakStorySubclasses[className]?.name;
    if (!className) return core;
    const retired = className === "Conduit" && selected === "Secrets of the Phoenix" ? [selected] : [];
    return [...core, ...retired, ...(blueSubclasses[className]?.subclasses || []).filter((name) =>
      sourceVisible(homebrew.blue) || selected === name), ...[oak, ...oakOptions.subclasses].filter((name) =>
      name && (sourceVisible(homebrew.oak) || selected === name))];
  }

  function subclassSource(className, name) {
    if (name && (name === homebrew.oakSubclass || name === homebrew.spellthief ||
      name === homebrew.oakStorySubclasses[className]?.name || oakOptions.subclasses.includes(name))) return homebrew.oak;
    if (blueSubclasses[className]?.subclasses.includes(name)) return homebrew.blue;
    return classSources[className];
  }

  function markOption(option, caption, source) {
    const label = homebrew.sourceLabel(source);
    if (label) option.dataset.expansion = label.toLowerCase();
    option.textContent = label ? `${caption} · ${label}` : caption;
    return option;
  }

  function sourceOption(value, source, caption = value) {
    return markOption(new Option("", value), caption, source);
  }

  function updateSubclass(selected = "") {
    subclassSelect.replaceChildren(new Option("None selected", ""));
    const options = subclassOptions(classSelect.value, selected);
    for (const name of options) subclassSelect.add(sourceOption(name, subclassSource(classSelect.value, name)));
    subclassSelect.value = options.includes(selected) ? selected : "";
    renderSubclassPicker(subclassSelect, classSelect.value);
    updateLevel();
  }

  function updateLevel() {
    subclassSelect.disabled = !classSelect.value || Number(levelSelect.value) < 3;
    byId("my-subclass-flavor").hidden = subclassSelect.disabled;
    byId("my-choice-hint").textContent = !classSelect.value ? "Choose a class to see its options."
      : subclassSelect.disabled ? "Subclasses are available from level 3." : "";
  }

  function updateSubclassPreview(select, className) {
    const preview = byId(`${select.id}-preview`);
    preview.textContent = subclassFlavor(className, select.value);
    preview.hidden = !preview.textContent;
    for (const button of byId(`${select.id}-flavor`).querySelectorAll("button")) {
      button.setAttribute("aria-pressed", String(button.value === select.value));
    }
  }

  function renderSubclassPicker(select, className) {
    const mount = byId(`${select.id}-flavor`);
    const preview = node("p", "character-flavor");
    preview.id = `${select.id}-preview`;
    preview.setAttribute("aria-live", "polite");
    const browse = node("details", "subclass-browser");
    browse.open = mount.querySelector("details")?.open ?? false;
    browse.append(node("summary", "", "Compare subclasses"));
    const list = node("ul", "subclass-flavor-list");
    for (const option of [...select.options].filter(({ value }) => value)) {
      const item = node("li");
      const button = node("button", "subclass-flavor-option");
      button.type = "button";
      button.value = option.value;
      button.append(node("strong", "", option.textContent));
      const text = subclassFlavor(className, option.value);
      if (text) button.append(node("span", "character-flavor", text));
      button.addEventListener("click", () => {
        select.value = option.value;
        select.dispatchEvent(new Event("change", { bubbles: true }));
      });
      item.append(button);
      list.append(item);
    }
    browse.append(list);
    browse.hidden = !list.childElementCount;
    mount.replaceChildren(preview, browse);
    updateSubclassPreview(select, className);
  }

  function renderSpellTier(current, entries) {
    const leveled = entries.filter(({ spell }) => spell.tier > 0);
    const progressionTier = current.subclass === "Reaver (story)" ? 0 : rules.maxTier(current);
    const standardTier = Math.max(progressionTier, ...leveled.filter(({ state }) => state !== "conditional").map(({ spell }) => spell.tier));
    const conditionalTier = Math.max(0, ...leveled.filter(({ state }) => state === "conditional").map(({ spell }) => spell.tier));
    const base = standardTier ? `Tier ${standardTier}` : entries.some(({ spell }) => spell.tier === 0 && spell.school !== "Muscle Mage") ? "Cantrips only" : "No tiered spells";
    byId("my-max-tier").textContent = current.subclass === "Elemental Lord"
      ? "Varies with Wounds (Elemental Avatar)"
      : conditionalTier > standardTier ? `${base}; up to Tier ${conditionalTier} conditionally` : base;
  }

  function heading(text, body) {
    const section = node("section", "character-unlock-group");
    section.append(node("h2", "", text), body);
    return section;
  }

  function optional(key, title, body) {
    const section = node("details", "character-options character-unlock-group");
    section.open = openSections.has(key);
    section.append(node("summary", "", title), body);
    section.addEventListener("toggle", () => {
      if (section.open) openSections.add(key);
      else openSections.delete(key);
    });
    return section;
  }

  const abilityGroups = {
    Ancestry: "Ancestry abilities", Background: "Background abilities",
    Item: "Item abilities", Boon: "Boons", Other: "Other abilities"
  };
  const ancestries = new Map([...origins.ancestries, ...homebrew.blueAncestries].map((entry) => [entry.name, entry]));
  const backgrounds = new Map([...origins.backgrounds, ...homebrew.blueBackgrounds].map((entry) => [entry.name, entry]));
  const skillOptions = [["", "Unallocated"], ...Object.keys(sheetRules.skills).sort().map((name) => [name, name])];
  const starterPointOptions = ["0", "1", "2", "3", "4"].map((count) => [count, count]);
  function languageChoices(intelligence, current, values, features = []) {
    const granted = new Set(sheetRules.knownLanguages(values.languages, current.ancestry, intelligence, {}, features, current)
      .toLowerCase().split(", "));
    const available = sheetRules.languageOptions.filter((language) => !granted.has(language.toLowerCase()));
    const slots = Array.from({ length: Math.min(available.length, sheetRules.languageSlots(intelligence)) }, (_, index) => `language:${index + 1}`);
    return slots.map((key, index) => [
      key, `INT language ${index + 1}`, available.filter((language) =>
        !slots.some((other, position) => other !== key && values[other] === language &&
          (position < index || values[key] !== language)))
    ]);
  }
  const utilities = new Map(spells.filter((spell) => spell.is_utility && !Object.hasOwn(rules.classes, spell.school))
    .map((spell) => [JSON.stringify([spell.school, spell.name]), spell]));
  const alphabetical = (a, b) => a.name.localeCompare(b.name);
  const backgroundUtilities = [...utilities].sort((a, b) => alphabetical(a[1], b[1]))
    .map(([key, spell]) => [key, `${spell.name} (${spell.school})`]);
  const backgroundRequirements = {
    "So Dumb I’m Smart Sometimes": "INT", "Wily Underdog": "STR",
    Bumblewise: "WIL", "Accidental Acrobat": "DEX"
  };
  ancestrySelect.add(new Option("None selected", ""));
  for (const rarity of ["Common", "Uncommon", "Exotic"]) {
    const group = node("optgroup");
    group.label = rarity;
    for (const origin of origins.ancestries.filter((entry) => entry.rarity === rarity).sort(alphabetical)) {
      group.append(new Option(origin.name));
    }
    ancestrySelect.append(group);
  }
  for (const select of [backgroundSelect, secondBackground]) {
    select.add(new Option("None selected", ""));
    for (const origin of [...origins.backgrounds].sort(alphabetical)) select.add(new Option(origin.name));
  }
  [...secondBackground.options].find((option) => option.value === "Made a BAD Choice").disabled = true;
  ancestrySelect.add(new Option("Custom — add below", "__custom"));
  backgroundSelect.add(new Option("Custom — add below", "__custom"));
  for (const [select, entries] of [[ancestrySelect, homebrew.blueAncestries],
    [backgroundSelect, homebrew.blueBackgrounds], [secondBackground, homebrew.blueBackgrounds]]) {
    const group = node("optgroup");
    group.label = homebrew.blue;
    group.dataset.expansion = "blue";
    for (const { name } of [...entries].sort(alphabetical)) group.append(new Option(name));
    select.add(group, select.querySelector('[value="__custom"]'));
  }
  backgroundSpell.add(new Option("None selected", ""));
  for (const [key, label] of backgroundUtilities) backgroundSpell.add(new Option(label, key));

  function updateSourceControls() {
    for (const select of [ancestrySelect, backgroundSelect, secondBackground]) {
      const group = [...select.querySelectorAll("optgroup")].find(({ label }) => label === homebrew.blue);
      for (const option of group.children) option.hidden = !sourceVisible(homebrew.blue) && option.value !== select.value;
      group.hidden = [...group.children].every(({ hidden }) => hidden);
    }
    const status = byId("my-source-status");
    status.hidden = !sourceVisible(homebrew.blue) && !sourceVisible(homebrew.oak);
    status.textContent = [
      sourceVisible(homebrew.blue) && "Blue's Codex: Engineer, Specter, subclasses, Tyrian origins, and alternate spell and condition rules.",
      sourceVisible(homebrew.oak) && "Oak's Nimble Expansion: equipment, player spells, five classes, new subclasses, and GM-approved optional rules and crafting."
    ].filter(Boolean).join(" ");
    const usesBlueConditions = sheet.conditionRules === "blue";
    byId("my-condition-rules-field").hidden = !sourceVisible(homebrew.blue) && !usesBlueConditions;
    byId("my-condition-rules").value = usesBlueConditions ? "blue" : "";
    for (const option of classSelect.options) {
      if (Object.hasOwn(classSources, option.value)) option.hidden = !sourceVisible(classSources[option.value]) && classSelect.value !== option.value;
    }
  }
  function renderBlueSettings(current) {
    const active = blueRules.usesBlue(current);
    const forced = blueRules.usesBlue({ ...current, spellRules: "" });
    const select = byId("my-spell-rules");
    byId("my-spell-rules-field").hidden = !sourceVisible(homebrew.blue) && !active;
    byId("my-blue-reference").hidden = !sourceVisible(homebrew.blue) && !active;
    select.value = active ? "blue" : "";
    select.disabled = forced;
    select.title = forced ? "This class or subclass uses Blue's spell rules." : "";
  }
  function renderOakSettings(current) {
    const active = sourceVisible(homebrew.oak) || [sheet.oakDoubleDown, sheet.oakScholar, sheet.oakResearch,
      sheet.oakExtraSchool, sheet.oakMageMana].some(Boolean) || oakOptions.subclasses.includes(current.subclass);
    byId("my-oak-rulings").hidden = !active;
    const field = (label, key, choices) => {
      const wrapper = node("label", "character-feature-note", label);
      const select = node("select");
      for (const [value, caption] of choices) select.add(new Option(caption, value));
      select.value = sheet[key] || "";
      select.addEventListener("change", () => { writeSheet(key, select.value); render(); });
      wrapper.append(select);
      return wrapper;
    };
    const yesNo = [["", "Off"], ["yes", "On"]];
    const fields = [field("Double Down", "oakDoubleDown", yesNo)];
    if (current.className === "Mage") {
      fields.push(field("Scholar", "oakScholar", yesNo), field("Talented Researcher rework", "oakResearch", yesNo),
        field("Mage mana rework", "oakMageMana", [["", "Core"], ["surge", "Elemental Surge"], ["enhancement", "Mana Enhancement"]]));
    }
    if (current.className && (rules.classTier({ ...current, level: 20 }) > 0 || current.subclass === oakOptions.spellcaster || homebrew.isSpellthief(current))) {
      fields.push(field("Extensive Spellcasting — additional school", "oakExtraSchool",
        [["", "None"], ...oakSchoolOptions.map(({ name }) => [name, name])]));
    }
    if (current.subclass === oakOptions.martial) {
      fields.push(field("Frontliner armor proficiency", "frontlinerArmor",
        [["", "Apply automatically"], ["hp", "Use the +5 maximum HP alternative (GM approval)"]]));
    }
    byId("my-oak-settings").replaceChildren(...fields);
  }
  updateSourceControls();
  for (const [name, text] of blueRules.spellRules) byId("my-blue-rules").append(node("dt", "", name), node("dd", "", text));
  for (const [name, text] of oakOptions.rulings) byId("my-oak-reference").append(node("dt", "", name), node("dd", "", text));
  byId("my-spell-rules").addEventListener("change", (event) => {
    writeSheet("spellRules", event.target.value);
    closeLevelGuide();
    render();
  });
  byId("my-condition-rules").addEventListener("change", (event) => {
    writeSheet("conditionRules", event.target.value);
    updateSourceControls();
    renderConditions();
  });
  window.addEventListener("nimble-sources-change", () => {
    updateSourceControls();
    updateSubclass(subclassSelect.value);
    closeLevelGuide();
    closeItemEditor();
    render();
  });

  function resetExtraForm() {
    editingExtra = -1;
    extraForm.reset();
    extraName.setCustomValidity("");
    extraForm.querySelector('[type="submit"]').textContent = "Add ability";
    byId("my-extra-cancel").hidden = true;
  }

  function renderOrigins(deferPlay = false) {
    const ancestry = ancestries.get(ancestrySelect.value);
    const background = backgrounds.get(backgroundSelect.value);
    const hasSecond = background?.name === "Made a BAD Choice";
    byId("my-second-background-field").hidden = !hasSecond;
    secondBackground.disabled = !hasSecond;
    if (!hasSecond) secondBackground.value = "";
    updateSourceControls();
    const selectedBackgrounds = sheetRules.activeBackgrounds(character()).map((name) => backgrounds.get(name)).filter(Boolean);
    const hasUtility = selectedBackgrounds.some((entry) => entry.utilitySpell);
    byId("my-background-spell-field").hidden = !hasUtility;
    backgroundSpell.disabled = !hasUtility;
    if (!hasUtility) backgroundSpell.value = "";
    const groups = new Map(Object.keys(abilityGroups).map((kind) => [kind, []]));
    if (ancestry) {
      const variant = ancestry.variants && sheet[`blue:variant:${ancestry.name}`];
      const detail = variant && Object.hasOwn(ancestry.variants, variant) ? `${variant}: ${ancestry.variants[variant].text}` : "";
      groups.get("Ancestry").push({ ...ancestry, name: ancestry.trait, sourceLabel: ancestry.source,
        source: [ancestry.name, ancestry.size].filter(Boolean).join(" · "),
        description: [ancestry.description, detail].filter(Boolean).join("\n\n") });
    }
    for (const entry of selectedBackgrounds) groups.get("Background").push({ page: 15, ...entry, sourceLabel: entry.source });
    for (const entry of extraAbilities) groups.get(entry.kind).push(entry);
    const output = byId("my-origin-abilities");
    output.replaceChildren();
    for (const [kind, rows] of groups) {
      if (!rows.length) continue;
      const list = node("ul", "character-feature-list");
      for (const entry of rows) {
        const item = node("li", "arsenal-feature");
        item.append(node("strong", "ability-name", entry.name));
        item.append(node("span", "keyword-badge arsenal-badge", entry.source || kind));
        if (entry.page) item.append(node("small", "", ` · ${entry.sourceLabel || "Core Rules"} · PDF page ${entry.page}`));
        if (entry.description) item.append(node("p", "feature-description", entry.description));
        const key = `ability:origin:${JSON.stringify([kind, entry.name])}`;
        tagPlayAbility(item, [entry], undefined, kind === "Ancestry");
        const rulesText = [["", entry.description]];
        const identity = ["origin", kind, entry.name];
        if (entry.page) addAbilityEdit(item, key, identity, rulesText);
        else addUseTrackers(item, identity, rulesText);
        if (extraAbilities.includes(entry)) {
          addAbilityVisibility(item, entry.name, entry.hidden === true, (hidden) => {
            if (hidden) entry.hidden = true;
            else delete entry.hidden;
            autosave();
          });
        } else {
          addSavedAbilityVisibility(item, entry.name, key);
        }
        list.append(item);
      }
      output.append(heading(abilityGroups[kind], list));
    }
    if (!deferPlay) {
      applyPlayFilter();
      refreshSheetText(output);
    }
  }

  function renderExtraChoices() {
    const list = byId("my-extra-choices");
    list.replaceChildren();
    for (const [index, entry] of extraAbilities.entries()) {
      const item = node("li", "origin-choice-row");
      const controls = node("div");
      const edit = node("button", "school-button", "Edit");
      const remove = node("button", "school-button", "Remove");
      for (const button of [edit, remove]) {
        button.type = "button";
        button.setAttribute("aria-label", `${button.textContent} ${entry.name}`);
      }
      edit.addEventListener("click", () => {
        editingExtra = index;
        extraName.setCustomValidity("");
        extraKind.value = entry.kind;
        extraName.value = entry.name;
        extraRules.value = entry.description;
        extraForm.querySelector('[type="submit"]').textContent = "Update ability";
        byId("my-extra-cancel").hidden = false;
        extraName.focus();
      });
      remove.addEventListener("click", () => {
        if (!window.confirm(`Remove “${entry.name}”?`)) return;
        extraAbilities.splice(index, 1);
        if (editingExtra === index) resetExtraForm();
        else if (editingExtra > index) editingExtra--;
        renderExtraChoices();
        renderOrigins();
        autosave();
        extraKind.focus();
      });
      controls.append(edit, remove);
      item.append(node("span", "", `${entry.kind}: ${entry.name}`), controls);
      list.append(item);
    }
  }

  extraName.addEventListener("input", () => extraName.setCustomValidity(""));
  byId("my-extra-cancel").addEventListener("click", () => { resetExtraForm(); extraKind.focus(); });
  extraForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = extraName.value.trim();
    if (!name) {
      extraName.setCustomValidity("Enter an ability name.");
      extraName.reportValidity();
      return;
    }
    const ability = { kind: extraKind.value, name, description: extraRules.value.trim() };
    if (editingExtra === -1) extraAbilities.push(ability);
    else extraAbilities[editingExtra] = { ...extraAbilities[editingExtra], ...ability };
    resetExtraForm();
    renderExtraChoices();
    renderOrigins();
    autosave();
    extraKind.focus();
  });
  for (const select of [ancestrySelect, backgroundSelect, secondBackground, backgroundSpell]) {
    select.addEventListener("change", () => {
      if (select.value === "__custom" && editingExtra === -1) {
        extraKind.value = select === ancestrySelect ? "Ancestry" : "Background";
        extraName.focus();
      }
      if (!sheetRules.activeBackgrounds(character()).includes("Devoted Protector")) delete sheet.protectedAllyNearby;
      renderOrigins();
      if (select !== ancestrySelect) render();
      autosave();
    });
  }

  function choiceOptions(feature, data, entries, current) {
    const aliases = { "THE PACT IS SEALED": "Lesser Invocations", "Lesser Invocation": "Lesser Invocations",
      "A Gift from the Master": "Invocations" };
    const name = feature.name.replace(/ \(\d+\)$/, "");
    const extra = (blueSubclasses[current.className]?.features || []).filter((row) =>
      row.subclass === current.subclass && row.level <= current.level && row.extendsChoice === (aliases[name] || name))
      .flatMap((row) => data.catalogs[row.catalog]);
    const base = coreChoiceOptions(feature, data, entries, current);
    return extra.length ? [...new Map([...base, ...extra].map((option) => [option.name, option])).values()] : base;
  }

  function coreChoiceOptions(feature, data, entries, current) {
    const name = feature.name.replace(/ \(\d+\)$/, "");
    const text = feature.description || "";
    const direct = (names) => names.map((value) => ({ name: value }));
    if (feature.catalog) return data.catalogs[feature.catalog] || [];
    if (feature.replacement === "Arcane Command") return rules.arcaneCommandOptions(data.catalogs["Commander’s Orders"], spells);
    if (/stat/i.test(name)) return direct([...new Set(text.match(/\b(?:STR|DEX|INT|WIL)\b/g) || [])])
      .map((option) => ({ ...option, repeatable: true }));
    const schools = rules.coreSchoolOptions(current.className, name);
    if (schools.length) return direct(schools);
    if (name === "Weapon Mastery") return [
      { name: "Slashing", description: "Once per turn, a slashing attack can also hit a creature adjacent to both you and the target.", page: 4 },
      { name: "Piercing", description: "Once per turn, a piercing attack can also hit a creature behind the target and within Reach.", page: 4 },
      { name: "Bludgeoning", description: "Once per turn, deal +10 damage with a bludgeoning attack against a creature with Defense.", page: 4 }
    ];
    if (name === "Beastmaster Companion") return rules.companionOptions(current.level);
    if (name === "Epic Boon") return rules.epicBoons;
    if (name === "Hexbinder Subclass") return direct(rules.classes.Hexbinder);
    if (name === "Fireshaper" || name === "Frostshaper") {
      const schools = name === "Fireshaper" ? ["Ice", "Lightning"] : ["Fire", "Lightning"];
      return entries.filter(({ spell, state }) => schools.includes(spell.school) && state === "option" && !spell.is_utility)
        .map(({ spell }) => ({ name: spell.name, spell }));
    }
    if (name === "THE PACT IS SEALED" || name === "Lesser Invocation") return data.catalogs["Lesser Invocations"];
    if (name === "A Gift from the Master") return data.catalogs.Invocations;
    if (name === "Powerful Mind" || name === "Shieldstorm") return data.catalogs["Psionic Abilities"]
      .filter((option) => option.requiredLevel > 0 && option.requiredLevel <= feature.level);
    if (name === "Fit for Any Battlefield") return [
      ...data.catalogs["Commander’s Orders"].filter((option) => option.tactic),
      ...(feature.level > 2 ? [{ name: "+1 max Combat Die", description: "Increase your maximum Combat Dice by 1.", page: feature.page, repeatable: true }] : [])
    ];
    if (name === "Commander’s Orders") return data.catalogs[name].filter((option) => !option.tactic);
    if (name === "Afflictions") return data.catalogs[name].filter(({ name: option }) =>
      !["Withered", "Frenzied"].includes(option) && !(option === "Pestilent" && current.subclass === "The Hex" && feature.level >= 11));
    if (["Hexbinder’s Familiar", "Empowered Familiar", "Mighty Familiar"].includes(name)) return data.catalogs["Familiar Boons"];
    if (feature.subclass === "Elemental Lord" && name === "Elemental Mastery") return data.catalogs["Elemental Prowess"];
    if (!feature.subclass && name === "Elemental Mastery") return direct(["Fire", "Ice", "Lightning"]);
    if (name === "Old Habits…") return data.catalogs["Underhanded Ability"] || [];
    if (name === "Eureka!") return [...rules.artificerCatalog(data, "Eureka!"), ...rules.artificerCatalog(data, "Gadgets")];
    if (name === "Chimeric Boon") return data.catalogs[name].slice(0, data.catalogs[name].findIndex(({ activation }) => activation));
    if (data.catalogs[name]?.length) return data.catalogs[name];
    if (/\butility spell/i.test(text) && !/\b(?:tier|school to learn)\b/i.test(text)) {
      const school = text.match(/\b(Fire|Ice|Lightning|Wind|Radiant|Necrotic) Utility Spell/i)?.[1];
      return (school ? spells.filter((spell) => spell.is_utility && spell.school === school)
        : entries.filter(({ spell, state }) => spell.is_utility && state !== "conditional").map(({ spell }) => spell))
        .map((spell) => ({ name: spell.name, spell }));
    }
    return [];
  }

  function featureCategory(feature) {
    if (feature.category) return feature.category;
    if (feature.formRank) return !feature.activation ? "Utility & support" :
      /reaction/i.test(feature.activation) ? "Reactions" : "Attacks & combat actions";
    if (/^reaction$/i.test(feature.activation || "") || /^\d+[ -]actions?\s+reaction\b/i.test(feature.description || "")) return "Reactions";
    if (/^passive$/i.test(feature.activation || "")) return "Passives & upgrades";
    return rules.featureCategory({
      ...feature, description: [feature.activation, feature.description].filter(Boolean).join(" ")
    });
  }

  function groupFeatures(features, className) {
    const groups = new Map();
    const names = new Set(features.map((f) => JSON.stringify([f.subclass, f.name])));
    for (const feature of features) {
      let name = feature.name;
      const rageRule = className === "Berserker" && (
        !feature.subclass && /^(?:Rage(?: \(\d+\))?|Your Rage Ends|Yes!|Intensifying Fury(?: \(\d+\))?|Enduring Rage|Deep Rage|Boundless Rage)$/i.test(name) ||
        feature.subclass === "Burning Rage" && /^(?:Stoke the Flames|Overflowing Fury|Hot Headed|Pyromania|BOUNDLESS FLAMES.*)$/.test(name) ||
        feature.subclass === "Mountainheart" && name === "Titan’s Fury"
      );
      const base = name.replace(/ \(\d+\)$/, "");
      const chain = !feature.source && Object.entries(rules.featureChains[className] || {}).find(([root, members]) =>
        names.has(JSON.stringify(["", root])) && (members.includes(base) || (!feature.subclass && base === root)));
      if (rageRule) {
        name = "Rage";
      } else if (chain) {
        name = chain[0];
      } else {
        if (names.has(JSON.stringify([feature.subclass, base]))) name = base;
      }
      const key = JSON.stringify([rageRule || chain ? "" : feature.subclass, name]);
      if (!groups.has(key)) groups.set(key, { name, rows: [] });
      groups.get(key).rows.push(feature);
    }
    return [...groups.values()];
  }

  function writeSheet(key, value) {
    if (key === "tempHP" && sheet.beastshift === "Fungal Guardian" && !sheetRules.number(value)) {
      delete sheet.beastshift;
    } else if (key === "beastshift" && sheet.beastshift === "Fungal Guardian" && value !== sheet.beastshift) {
      delete sheet.tempHP;
      delete sheet.direbeastTempHP;
    }
    if (key === "tempHP" && (!sheetRules.number(value) || sheetRules.number(value) > sheetRules.number(sheet.tempHP))) {
      delete sheet.direbeastTempHP;
    }
    if (key === "wounds" && classSelect.value === "Shaman" && Number(levelSelect.value) >= 4 &&
      sheet.encounter === "yes") {
      const gained = sheetRules.number(value) - sheetRules.number(sheet.wounds);
      if (gained > 0) {
        const [,, max] = oakResources(character()).find(([, pool]) => pool === "blessingUses");
        sheet.blessingUses = String(tracked("blessingUses", max) + gained);
        sheet.blessingWounds = String(sheetRules.number(sheet.blessingWounds) + gained);
      }
    }
    if (value === "") delete sheet[key];
    else sheet[key] = value;
    if (key.startsWith("base:")) sheet.baseArray = "Custom";
    if (key.startsWith("blue:variant:")) renderOrigins();
    autosave();
  }

  function sheetInput(label, key, { value = sheet[key] ?? "", type = "number", choices, onChange, multiline, className = "", min = -9999, max = 9999 } = {}) {
    const field = node("label", "sheet-control", label);
    if (className) field.classList.add(className);
    const input = node(choices ? "select" : multiline ? "textarea" : "input");
    input.dataset.sheetField = key;
    if (choices) {
      for (const [option, caption] of choices) input.add(new Option(caption, option));
    } else if (multiline) {
      input.rows = 3;
      input.maxLength = 4000;
    } else {
      input.type = type;
      if (type === "number") {
        input.step = "1";
        input.min = min;
        input.max = max;
      } else input.maxLength = 400;
    }
    input.value = value;
    input.addEventListener("change", () => {
      if (!input.reportValidity()) return;
      if (onChange) onChange(input.value);
      else writeSheet(key, input.value);
      if (key === "preset") input.value = "";
      renderSheet(character(), currentFeatures(), true);
    });
    field.append(input);
    return field;
  }

  function currentFeatures(current = character(), values = featurePicks) {
    const data = classIndex[current.className];
    const companionSize = values[JSON.stringify([current.className, current.subclass, 3, "Beastmaster Companion"])];
    let features = data ? rules.unlockedFeatures(data.features, { ...current, companionSize })
      .filter(({ catalog }) => catalog !== "Hunger Chimeric Boons")
      .map((row) => row.extendsChoice ? { ...row, choice: false } : row) : [];
    if (current.subclass === blueRules.wraith) features = features.filter(({ name }) => !/^Underhanded Abilit/i.test(name));
    if (["Way of Air", "Way of Water"].includes(current.subclass)) {
      features = features.filter(({ name }) => !/^Martial Master\b/i.test(name));
    }
    if (blueRules.usesBlue(current)) {
      const replaces = {
        Mage: /^(?:Elemental Spellcasting|Elemental Mastery|Fireshaper|Frostshaper|Deep Knowledge)/i,
        Oathsworn: /^Master of Radiance/i,
        Shadowmancer: /^Shadowmastery/i,
        Shepherd: /^Master of Twilight/i,
        Songweaver: /^(?:Wind Spellcasting and|I Know Just the Song)/i,
        Stormshifter: /^(?:Stormcaller|Deepening Study)/i
      }[current.className];
      if (replaces) features = features.filter(({ name }) => !replaces.test(name));
      for (const row of blueRules.features(current, rules.classTier(current))) {
        const index = features.findIndex((feature) => feature.level === row.level && feature.name === row.name && feature.subclass === row.subclass);
        if (index >= 0) features[index] = { ...features[index], ...row };
        else features.push(row);
      }
    } else if (current.className === "Stormshifter") {
      features = features.map((row) => row.subclass && ["Wildfire", "Deadly Nature"].includes(row.name)
        ? { ...row, choice: true } : row);
    }
    if (current.className === "Oathsworn" && current.level >= 3 && oakOptions.subclasses.includes(current.subclass)) {
      features.push({ level: 3, name: "Aura", description: "Reach 4. Your Sacred Decrees determine how you can use this aura.",
        subclass: current.subclass, page: 43, sourceLabel: homebrew.oak });
    }
    if (sheet.oakDoubleDown === "yes") features.push({ level: 1, name: "Double Down", category: "Reactions",
      description: oakOptions.rulings[0][1], page: 42, sourceLabel: homebrew.oak });
    if (current.className === "Mage") {
      if (sheet.oakScholar === "yes") features.push({ level: 1, name: "Scholar", description: oakOptions.rulings[2][1], page: 42, sourceLabel: homebrew.oak });
      if (sheet.oakResearch === "yes" && current.level >= 2) {
        features = features.filter(({ name }) => name !== "Talented Researcher");
        features.push({ level: 2, name: "Talented Researcher", description: oakOptions.rulings[3][1], page: 42, sourceLabel: homebrew.oak });
      }
    }
    if (current.subclass === homebrew.scarletSage && current.level >= 3) features = features.filter(({ name }) => name !== "Spellshaper");
    if (current.className === "Homebrewer" && current.subclass === "Alchemical Abomination (story)" && current.level >= 3) {
      return features.filter(({ name }) => !/^(?:Quick )?Quirks\b/.test(name));
    }
    return features;
  }

  const sheetFormulas = new WeakMap();
  const useTrackers = new WeakMap();
  const trackersByCard = new WeakMap();
  const useByCard = new WeakMap();
  function addUseTrackers(item, identity, rulesText, sharedRoundKey, placement) {
    if (!rulesText.some(([, text]) => text && /\b(?:per|times|uses?)\b|\//i.test(text))) return;
    const cost = item.querySelector(":scope > :is(.play-card-heading, .spell-heading) > .play-cost");
    const controls = node("div", "ability-use-controls");
    const container = node("div", "ability-use-trackers");
    useTrackers.set(container, { identity, rulesText, sharedRoundKey });
    trackersByCard.set(item, container);
    if (placement) placement.append(container);
    else {
      cost.parentElement.prepend(controls);
      controls.append(cost, container);
    }
  }

  function abilityLimits(container) {
    const values = Object.fromEntries(sheetRules.stats.map((stat) => [stat, sheetTotals.stats[stat].total]));
    values.KEY = sheetTotals.key;
    values.LVL = character().level;
    const { identity, rulesText, sharedRoundKey } = useTrackers.get(container);
    return rulesText.flatMap(([label, text, actions], index) =>
      sheetRules.abilityUseLimits(text || "", values).map((limit) => {
        const { reset } = limit;
        const key = (reset === "round" && sharedRoundKey) || `use:${reset}:${JSON.stringify([...identity, index])}`;
        return { ...limit, index, label, key, actions, spent: Math.max(0, sheetRules.number(sheet[key])) };
      }));
  }

  const cardTracker = (card) => trackersByCard.get(card);
  const cardLimits = (card) => {
    const tracker = cardTracker(card);
    return tracker && sheetTotals ? abilityLimits(tracker) : [];
  };
  const isDirebeastUse = (identity, { reset }) => reset === "encounter" &&
    identity?.[0] === "class" && identity[1] === "Stormshifter" && identity[3] === "Beastshift";

  function applyUsePayment(cost, charged, identity) {
    spendActions(cost);
    for (const limit of charged) {
      sheet[limit.key] = String(limit.spent + 1);
      if (isDirebeastUse(identity, limit)) {
        sheet.direbeastPrepaid = limit.key;
        if (!sheet.beastshift) sheet.beastshift = "yes";
      }
    }
  }

  function refreshUseTrackers(root = editor) {
    if (!sheetTotals) return;
    for (const container of root.querySelectorAll(".ability-use-trackers")) {
      const { identity } = useTrackers.get(container);
      const card = container.closest("[data-play-mode]");
      const limits = abilityLimits(container);
      const signature = JSON.stringify(limits);
      if (container.dataset.uses === signature) continue;
      container.dataset.uses = signature;
      container.replaceChildren(...limits.map(({ label, max, reset, key, actions, spent, index: ruleIndex }) => {
        const ready = Math.max(0, max - spent);
        const group = node("div", "ability-use-tracker");
        const cadence = reset.replace(/\b(?:safe|field|rest)\b/g, (word) => word[0].toUpperCase() + word.slice(1));
        const count = `${label ? `${label} · ` : ""}${ready}/${max}`;
        const title = `${count} available per ${cadence}${actions ? ` · ${sheetRules.actionCostLabel(actions)}` : ""}`;
        group.setAttribute("role", "group");
        group.setAttribute("aria-label", title);
        group.title = title;
        const dots = node("div", "play-wound-dots");
        const change = (delta, button, event) => {
          const index = [...dots.children].indexOf(button);
          if (delta > 0) {
            useByCard.get(card)(ruleIndex, event);
          } else {
            if (sheet.direbeastPrepaid === key) delete sheet.direbeastPrepaid;
            const next = Math.min(spent, max) - 1;
            writeSheet(key, next > 0 ? String(next) : "");
            refreshUseTrackers();
          }
          const replacement = [...container.children].find((entry) => entry.dataset.useKey === key);
          if (!replacement || replacement === group) return;
          const controls = replacement.querySelectorAll("button");
          (controls[index]?.disabled ? [...controls].find((control) => !control.disabled) : controls[index])?.focus({ preventScroll: true });
        };
        if (max <= 12) {
          for (let index = 0; index < max; index++) {
            const available = index < ready;
            const button = node("button", "play-wound-dot ability-use-dot");
            button.type = "button";
            button.setAttribute("aria-pressed", String(available));
            button.setAttribute("aria-label", `Use ${index + 1}: ${available ? "available; spend one" : "spent; restore one"}`);
            button.addEventListener("click", (event) => change(available ? 1 : -1, button, event));
            dots.append(button);
          }
        } else {
          for (const [label, delta, disabled] of [["Spend one", 1, !ready], ["Restore one", -1, !spent]]) {
            const button = node("button", "school-button", label);
            button.type = "button";
            button.disabled = disabled;
            button.addEventListener("click", (event) => change(delta, button, event));
            dots.append(button);
          }
        }
        group.dataset.useKey = key;
        group.append(node("span", "play-wound-label", `${count} per ${cadence}`));
        if (dots.childElementCount) group.append(dots);
        return group;
      }));
    }
  }

  function resetAbilityUses(...periods) {
    for (const key of Object.keys(sheet)) {
      if (periods.some((period) => key.startsWith(`use:${period}:`))) delete sheet[key];
    }
  }

  function refreshSheetText(root = editor) {
    const { className, subclass, level } = character();
    if (!sheetTotals || !className) return;
    refreshUseTrackers(root);
    const values = { key: sheetTotals.key, level, maxHP: Math.max(0, sheetTotals.metrics["Max HP"].total) };
    for (const description of root.querySelectorAll(".feature-description, .spell-description")) {
      const spellValues = description.closest(".lifebinding-spirit-card")
        ? { ...values, spiritStats: { STR: sheetTotals.stats.STR.total, WIL: sheetTotals.stats.WIL.total } }
        : subclass === blueRules.wraith && description.closest(".blue-spell-card")
        ? { ...values, key: sheetTotals.stats.INT.total } : values;
      const updateFormula = (term, text, formula) => {
        term.textContent = text;
        term.setAttribute("aria-label", `${text} (${formula})`);
      };
      for (const term of description.querySelectorAll(".sheet-formula")) {
        const formula = sheetFormulas.get(term);
        const text = sheetRules.resolveSheetText(formula, spellValues);
        if (text !== term.textContent) updateFormula(term, text, formula);
      }
      const walker = document.createTreeWalker(description, NodeFilter.SHOW_TEXT);
      const changes = [];
      for (let text = walker.nextNode(); text; text = walker.nextNode()) {
        if (text.parentElement.closest("button")) continue;
        const parts = sheetRules.sheetFormulaParts(text.data, spellValues);
        if (parts.some(({ formula }) => formula)) changes.push([text, parts]);
      }
      for (const [original, parts] of changes) {
        original.replaceWith(...parts.map(({ text, formula }) => {
          if (!formula) return text;
          const term = node("button", "glossary-term sheet-formula");
          term.type = "button";
          sheetFormulas.set(term, formula);
          updateFormula(term, text, formula);
          window.SpellbookCards.bindTooltip(term, formula);
          return term;
        }));
      }
    }
  }

  function sheetValue(name, { parts, total }, { suffix = "", caption = "", signed = false } = {}) {
    const card = node("div", "sheet-value");
    const breakdown = parts.filter(([, value], index) => value !== 0 || !index)
      .map(([source, value]) => `${source}: ${typeof value === "number" && value >= 0 ? "+" : ""}${value}`).join(" · ");
    card.append(node("span", "sheet-label", name), node("output", "", `${signed && total >= 0 ? "+" : ""}${total}${suffix}`));
    if (caption) card.append(node("small", "sheet-caption", caption));
    attachSheetHint(card, `sheet-breakdown-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`, breakdown);
    return card;
  }

  function attachSheetHint(card, id, text) {
    const tooltip = node("span", "sheet-breakdown", text);
    tooltip.id = id;
    tooltip.setAttribute("role", "tooltip");
    card.tabIndex = 0;
    card.setAttribute("aria-describedby", id);
    card.append(tooltip);
    return tooltip;
  }

  function appendFormRules(container, rules) {
    for (const [label, text] of rules) {
      const line = node("span", "form-rule");
      if (label) line.append(node("strong", "", label), " ");
      line.append(text);
      container.append(line);
    }
  }

  function formBoxes(base, forms, item) {
    const list = node("ul", "form-boxes beastshift-options");
    const options = [["Harmless Beast", { rules: [["", base]] }], ...Object.entries(forms)];
    for (const [name, { size, creatureType, rules, defenseScale, defenseStat, shellHP }] of options) {
      const usesCharge = size || shellHP;
      const box = node("li", "form-box feature-description");
      const heading = node("h4");
      const button = node("button", "form-choice", name);
      button.type = "button";
      button.dataset.beastshiftForm = name;
      button.setAttribute("aria-pressed", String(sheet.beastshift === name));
      button.addEventListener("click", () => {
        const notice = byId("my-sheet-status");
        if (sheet.beastshift === name) {
          notice.textContent = `${name} is already active.`;
          return;
        }
        const cost = inCombatTab() ? 1 : 0;
        const limit = usesCharge && cardLimits(item).find(({ reset }) => reset === "encounter");
        const prepaid = limit && sheet.direbeastPrepaid === limit.key;
        const shortfall = actionShortfall(prepaid ? 0 : cost);
        if (shortfall) {
          notice.textContent = shortfall;
          return;
        }
        if (usesCharge) {
          if (!limit || (limit.spent >= limit.max && !prepaid)) {
            notice.textContent = `No Direbeast uses available for ${name}.`;
            return;
          }
          if (prepaid) delete sheet.direbeastPrepaid;
          else sheet[limit.key] = String(limit.spent + 1);
        }
        if (!prepaid) spendActions(cost);
        if (sheet.beastshift === "Fungal Guardian") {
          delete sheet.beastshift;
          delete sheet.tempHP;
          delete sheet.direbeastTempHP;
        }
        if (shellHP) {
          sheet.tempHP = String(shellHP);
          sheet.direbeastTempHP = "yes";
        } else if (defenseScale && !defenseStat) {
          const grant = defenseScale * (sheetTotals.stats.WIL.total + character().level);
          if (grant > sheetRules.number(sheet.tempHP)) {
            sheet.tempHP = String(grant);
            sheet.direbeastTempHP = "yes";
          }
        }
        writeSheet("beastshift", name);
        refreshPlay();
        notice.textContent = `${name} is active.`;
      });
      heading.append(button);
      box.append(nestedHeading(heading, "1 action"), node("p", "form-box-meta",
        [size, creatureType, usesCharge ? "1 Direbeast use" : "No Direbeast use"].filter(Boolean).join(" · ")));
      appendFormRules(box, rules);
      const markdown = rules.map(([label, text]) => label ? `**${label}**\n${text}` : text).join("\n\n___\n\n");
      addNestedAbilityEdit(box, button, ["class", "Stormshifter", "", "Beastshift", name], ".form-rule", markdown);
      list.append(box);
    }
    return list;
  }

  let featureTermId = 0;
  function appendFeatureText(line, text, terms) {
    const names = Object.keys(terms);
    if (!names.length) {
      line.append(text);
      return;
    }
    const pattern = new RegExp(`\\b(${names.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})\\b`, "g");
    for (const part of text.split(pattern)) {
      if (!Object.hasOwn(terms, part)) {
        line.append(part);
        continue;
      }
      const term = node("span", "feature-term", part);
      const { size, rules } = terms[part];
      const tip = attachSheetHint(term, `feature-term-${++featureTermId}`, "");
      tip.append(node("strong", "form-tip-title", part), node("span", "form-box-meta", `${size} · 1 action`));
      appendFormRules(tip, rules);
      line.append(term);
    }
  }

  const tracked = (key, max) => Math.max(0, Math.min(max, sheetRules.number(sheet[key], max)));
  const refreshPlay = () => renderSheet(character(), currentFeatures(), true);
  const icon = (name) => {
    const image = node("span", "play-icon");
    image.dataset.icon = name;
    image.style.backgroundImage = `var(--image-${name})`;
    if (name === "MoveIcon" || name === "InitiativeIcon" || name === "QuestionIcon") image.classList.add("play-white-icon");
    image.setAttribute("aria-hidden", "true");
    return image;
  };
  function playField(label, key, fallback, { bonus, min = 0, max = 9999 } = {}) {
    const field = node("label", "play-cell");
    const input = node("input");
    input.type = "number";
    input.min = min;
    input.max = max;
    input.value = fallback;
    input.dataset.playField = key;
    input.addEventListener("change", () => {
      if (input.value !== "" && !input.reportValidity()) return;
      writeSheet(key, input.value === "" ? "" : bonus === undefined ? input.value : String(input.valueAsNumber - fallback + bonus));
      const focused = document.activeElement === input;
      refreshPlay();
      if (focused) [...editor.querySelectorAll("[data-play-field]")].find((item) => item.dataset.playField === key)?.focus({ preventScroll: true });
    });
    field.append(input, node("span", "", label));
    return field;
  }
  function playTotal(key, label, value, options = {}, hint = "") {
    const bonusKey = `bonus:${key}`;
    if (overrideSheet) return playField(label, bonusKey, value.total, { bonus: sheetRules.number(sheet[bonusKey]), ...options });
    const field = sheetValue(label, value, options);
    if (hint) field.querySelector(".sheet-breakdown").append(` · ${hint}`);
    field.classList.add("play-cell");
    return field;
  }
  function manaPool(current) {
    if (homebrew.isSpellthief(current)) {
      const total = Math.max(0, sheetRules.number(sheet.spellthiefMana));
      return { total, label: "Mana", encounter: true, currentKey: "spellthiefMana",
        parts: [["Mana Thief", total]] };
    }
    const resource = rules.castingResource(current);
    const mystic = mysticSelection(current);
    if (!resource.stat && !mystic.stat) return null;
    const multiplier = current.className === "Mage" && current.level >= 6 && sheet.oakMageMana === "enhancement" ? 5 : resource.multiplier;
    const base = resource.stat ? Math.max(0, sheetRules.number(manaStats[resource.stat], sheetTotals.stats[resource.stat].total) *
      multiplier + resource.bonus) : 0;
    const extra = mystic.stat ? Math.max(0, sheetTotals.stats[mystic.stat].total + current.level) : 0;
    const bonus = sheetRules.number(sheet["bonus:Mana"]);
    const manaDice = resource.unit === "Mana Dice";
    const separateDice = manaDice && Boolean(mystic.stat);
    return { parts: [...(resource.stat && !separateDice ? [[resource.unit, base]] : []),
      ...(mystic.stat ? [["Mystic Arts", extra]] : []), ["Manual bonus", bonus]],
      total: Math.max(0, (separateDice ? 0 : base) + extra + bonus),
      separateDice: separateDice ? base : undefined,
      label: manaDice && !separateDice ? "Mana Dice" : "Mana", encounter: resource.unit === "mana at Initiative" };
  }
  function mysticSelection(current, values = featurePicks) {
    if (current.subclass !== oakOptions.spellcaster || current.level < 3) return {};
    const key = JSON.stringify([current.className, current.subclass, 3, "Mystic Arts"]);
    const school = values[key];
    const stat = ["INT", "WIL"].includes(values[`${key}:1`]) ? values[`${key}:1`] : "";
    return { school, stat };
  }
  function oakResources({ className, level, subclass }) {
    const { stats, key } = sheetTotals;
    const pools = [];
    if (className === "Homebrewer" && level >= 2) {
      pools.push(["Menu Potions", "menuPotions", Math.max(0, 5 * stats.INT.total), "Shared stock for all Menu Potions. Safe Rest refills it; an 8-hour Field Rest can brew more from level 6."]);
    }
    if (className === "Shaman" && level >= 4) {
      const extra = sheetRules.number(sheet.blessingWounds);
      pools.push(["Blessings", "blessingUses", Math.max(0, key) + extra, "Shared uses per encounter. A new Wound adds one use. Apply at most one Blessing per round."]);
    }
    if (className === "Sharpshooter") {
      if (level >= 2) pools.push(["Trickshot charges", "trickshotUses", Math.max(0, stats.DEX.total), "Shared charges; replenish when you roll Initiative."]);
      if (level >= 5) pools.push(["Arsenal uses", "arsenalUses", Math.max(0, stats.INT.total), "Shared uses; a Safe Rest replenishes them."]);
    }
    if (subclass === oakOptions.martial) {
      pools.push(["Combat Rush", "combatRush", oakOptions.rushDie(level), "Set the die at Initiative, decrement it after each attack, and reset it on a crit from level 7."]);
    }
    return pools;
  }

  function engineerScraps() {
    const max = blueRules.toolbelt(sheetTotals.stats);
    return { max, remaining: tracked("toolbeltScraps", max) };
  }

  const blessingRoundKey = "use:round:blessing";
  function refreshSharedOptions() {
    const pools = oakResources(character());
    for (const output of editor.querySelectorAll("[data-option-pool]")) {
      const key = output.dataset.optionPool;
      const pool = pools.find(([, pool]) => pool === key);
      if (!pool) continue;
      const [label, , max] = pool;
      const round = key === "blessingUses" ? ` · ${sheet[blessingRoundKey] ? "Used this round" : "Available this round"}` : "";
      output.textContent = `${tracked(key, max)}/${max} ${label} remaining${round}`;
    }
  }

  function usesEncounterControls(current) {
    const { className, subclass, level } = current;
    const form = sheetRules.dashboardForm(current);
    return (form && !form.persistent) || manaPool(current)?.encounter ||
      subclass === "Legends (story)" || subclass === oakOptions.martial ||
      (className === "Engineer" && level >= 13) || (className === "Sharpshooter" && level >= 2) ||
      (subclass === homebrew.scarletSage && level >= 15) || (className === "Shaman" && level >= 4) ||
      [...editor.querySelectorAll(".ability-use-trackers")].some((tracker) =>
        abilityLimits(tracker).some(({ reset }) => reset === "encounter"));
  }

  function updateEncounter(current, start) {
    resetAbilityUses("encounter", "round", "turn");
    delete sheet.summonedLegends;
    delete sheet.scarletHitDice;
    delete sheet.direbeastPrepaid;
    if (!start && sheet.direbeastTempHP === "yes") {
      delete sheet.tempHP;
      delete sheet.direbeastTempHP;
    }
    for (const key of ["quickdraw", "encounter", "blessingUses", "blessingWounds",
      "trickshotUses", "spellthiefMana", "enGarde", "combatRush", "combatRushDefense"]) delete sheet[key];
    const form = sheetRules.dashboardForm(current);
    if (form) {
      if (!start && !form.persistent) delete sheet[form.key];
      else if (form.atInitiative) sheet[form.key] = "yes";
    }
    if (current.subclass === oakOptions.martial) sheet.combatRush = String(start ? oakOptions.rushDie(current.level) : 0);
    if (start) {
      sheet.encounter = "yes";
      if (current.className === "Engineer" && current.level >= 13) {
        const { max, remaining } = engineerScraps();
        sheet.toolbeltScraps = String(Math.min(max, remaining + (current.level >= 17 ? 4 : 2)));
      }
      if (current.className === "Sharpshooter" && current.level >= 2) sheet.quickdraw = "yes";
      if (current.subclass === homebrew.scarletSage && current.level >= 15) {
        sheet.scarletHitDice = String(Math.max(0, sheetTotals.stats.WIL.total + 1 + Math.floor(Math.random() * 4)));
      }
    }
    delete sheet.currentActions;
    autosave();
    refreshPlay();
    byId("my-sheet-status").textContent = start ? "Encounter resources refreshed. Roll Initiative at the table." : "Encounter effects cleared.";
  }

  function renderPlayDashboard(current, ancestry, features) {
    const { metrics, stats, skills, hitDie, key, direbeast, initiativeAdvantage } = sheetTotals;
    const keyAttributes = sheetRules.keyStats(current.className);
    if (document.activeElement !== playName) playName.value = nameInput.value;
    renderClassLabels(current);
    const ancestryName = ancestry?.name ||
      (ancestrySelect.value === "__custom" ? extraAbilities.find(({ kind }) => kind === "Ancestry")?.name || "Custom" : "Not chosen");
    const ancestryField = byId("my-play-ancestry");
    if (ancestryField !== document.activeElement) ancestryField.value = sheet.ancestryLabel || ancestryName;
    ancestryField.placeholder = ancestryName;
    ancestryField.title = `Original ancestry: ${ancestryName}`;
    const hp = Math.max(0, metrics["Max HP"].total);
    const dice = Math.max(0, metrics["Hit Dice"].total);
    const saveMode = (stat) => sheet[`save:${stat}`] ?? (stat === saves[0] ? "Advantage" : stat === saves[1] ? "Disadvantage" : "Normal");
    byId("my-play-hp").replaceChildren(icon("HPIcon"), playField("Current HP", "currentHP", tracked("currentHP", hp), { max: hp }),
      playTotal("Max HP", "Max HP", metrics["Max HP"]));
    const tempHP = playField("Temp HP", "tempHP", sheetRules.number(sheet.tempHP));
    const defense = playTotal("Defense", "Defense", metrics.Defense, { min: -9999 });
    const diceHint = node("strong", "play-dice-hint");
    diceHint.append(icon("HitDiceIcon"), `Hit Dice · d${hitDie}`);
    byId("my-play-defense").replaceChildren(tempHP, defense);
    byId("my-play-dice").replaceChildren(diceHint,
      playField("Current Hit Dice", "currentHitDice", tracked("currentHitDice", dice), { max: dice }), playTotal("Hit Dice", "Max Hit Dice", metrics["Hit Dice"]));
    const equippedArmor = sheetTotals.items.find(({ equipped, kind }) => equipped && kind === "armor");
    const extraMovement = [sheet.movement, sheetRules.ancestryMovement(current.ancestry,
      equippedArmor?.base || (equippedArmor?.defense !== undefined ? "Custom" : "")),
      direbeast?.freeMovement && `${direbeast.speedScale * stats.DEX.total} spaces free on your turn`,
      features.some(({ name }) => name === "Explorer of the Wilds") && "Climbing Speed"].filter(Boolean);
    const speed = playTotal("Speed", "Speed", metrics.Speed, {}, extraMovement.join(" · "));
    const initiative = playTotal("Initiative", initiativeAdvantage ? "Initiative (Adv.)" : "Initiative",
      metrics.Initiative, { min: -9999 }, initiativeAdvantage ? "Lithe: Roll Initiative with advantage." : "");
    initiative.dataset.stat = "DEX";
    for (const [field, image] of [[tempHP, "TempHPIcon"], [defense, "ShieldIcon"], [speed, "MoveIcon"], [initiative, "InitiativeIcon"]]) {
      field.classList.add("play-icon-cell");
      field.append(icon(image));
    }
    byId("my-play-motion").replaceChildren(speed, initiative);
    const mainStats = sheetRules.stats.map((stat) => {
      const card = playTotal(stat, stat, stats[stat], { signed: true, min: -9999 });
      card.dataset.stat = stat;
      card.dataset.save = sheetRules.saveMode(current, sheet, stat, featurePicks);
      card.setAttribute("title", `${stat} save: ${card.dataset.save}`);
      if (keyAttributes.includes(stat)) {
        const isHighest = stats[stat].total === key;
        const label = card.querySelector(".sheet-label") || card.lastElementChild;
        const badge = node("b", "play-key-badge", "KEY");
        badge.title = isHighest ? `Highest KEY stat (${key})` : "Class KEY stat";
        badge.setAttribute("aria-label", badge.title);
        label.append(" ", badge);
        card.title += ` · ${badge.title}`;
      }
      return card;
    });
    byId("my-sheet-attributes").replaceChildren(...mainStats);
    byId("my-sheet-skills").replaceChildren(...Object.keys(skills).sort().map((skill) => {
      const card = overrideSheet
        ? playField(skill, `skill:${skill}`, skills[skill].total, { bonus: sheetRules.number(sheet[`skill:${skill}`]), min: -9999 })
        : playTotal(skill, skill, skills[skill], { signed: true });
      const shortName = { Examination: "Exam", Naturecraft: "Natcrft", Perception: "Percep" }[skill];
      if (shortName) {
        const label = card.querySelector("span");
        label.replaceChildren(node("span", "play-skill-full", skill), node("span", "play-skill-short", shortName));
        label.lastElementChild.setAttribute("aria-hidden", "true");
        card.title = skill;
        card.querySelector("input")?.setAttribute("aria-label", skill);
      }
      card.dataset.stat = sheetRules.skills[skill];
      return card;
    }));
    const pool = manaPool(current);
    const secondary = rules.secondaryResource(current);
    const resources = byId("my-play-resources");
    const form = sheetRules.dashboardForm(current);
    const formButton = byId("my-play-form");
    formButton.hidden = !form;
    formButton.classList.toggle("play-form-spirit", form?.key === "lifebindingSpirit");
    formButton.firstElementChild.textContent = direbeast?.name ?? form?.label ?? "";
    formButton.classList.toggle("play-form-extra-peek",
      form?.key === "lifebindingSpirit" || direbeast?.name === "Beast of Nightmares" || direbeast?.name === "Beast of the Pack");
    formButton.setAttribute("aria-pressed", String(Boolean(direbeast || (form && sheet[form.key] === "yes"))));
    for (const card of editor.querySelectorAll(".lifebinding-spirit-card")) updateSpiritStatus(card);
    for (const card of editor.querySelectorAll(".legends-tale-card")) updateActionControls.get(card)();
    for (const button of editor.querySelectorAll("[data-beastshift-form]")) {
      button.setAttribute("aria-pressed", String(button.dataset.beastshiftForm === direbeast?.name));
    }
    const resourceCards = [];
    refreshSharedOptions();
    for (const [label, key, max, hint] of oakResources(current)) {
      const value = key === "combatRush" ? Math.min(max, sheetRules.number(sheet[key])) : tracked(key, max);
      resourceCards.push(resourceHelp(playField(label, key, value, { max }), label, hint));
    }
    if (current.subclass === oakOptions.martial && current.level >= 11) {
      resourceCards.push(playField("Combat Rush Defense", "combatRushDefense", sheetRules.number(sheet.combatRushDefense),
        { max: oakOptions.rushDie(current.level) }));
    }
    if (current.className === "Conduit" && current.level >= 2) {
      const source = node("select");
      source.add(new Option("Mana", "mana"));
      source.add(new Option("HP", "currentHP"));
      source.value = sheet.conduitPayment === "currentHP" ? "currentHP" : "mana";
      source.addEventListener("change", () => writeSheet("conduitPayment", source.value));
      const field = node("label", "play-cell", "Pay spell cost with");
      field.append(source);
      resourceCards.push(field);
    }
    if (current.subclass === homebrew.scarletSage && current.level >= 15 && sheet.encounter === "yes") {
      resourceCards.push(playField("Encounter Hit Dice", "scarletHitDice", sheetRules.number(sheet.scarletHitDice)));
    }
    if (current.className === "Engineer") {
      const { max, remaining } = engineerScraps();
      resourceCards.push(resourceHelp(playField("Toolbelt scraps", "toolbeltScraps", remaining, { max }), "Toolbelt",
        "Spend scraps on inventions. A Safe Rest restores the pool."));
    }
    if (current.className === "Specter") {
      resourceCards.push(playResourceHint("Soul power", blueRules.soulPower(current.level), "Soul power", "Used for Soul Twist and Soul Rites."));
    }
    if (current.className === "Virtuoso") {
      const bonus = playField("En Garde! bonus", "enGarde", Math.max(0, Math.min(stats.DEX.total, sheetRules.number(sheet.enGarde))),
        { max: Math.max(0, stats.DEX.total) });
      resourceCards.push(resourceHelp(bonus, "En Garde!", "Increase on melee hits, up to DEX. It does not apply to Rushed Attacks. Reset on a crit until level 18, and always at the end of combat."));
    }
    if (current.className === "Sharpshooter") {
      const { die, closeDice } = rules.deadeye(current);
      resourceCards.push(playResourceHint("Deadeye", `d${die}`, "Deadeye",
        `Add 1d${die} to ranged or thrown attacks, or ${closeDice}d${die} at Closequarters.`));
    }
    if (secondary) {
      const caption = {
        "Thrill of the Hunt Charges": "Hunt Charges",
        "Futuresight Dice": "Futuresight",
        "Judgment Dice": "Judgment"
      }[secondary.label] || secondary.label;
      const info = sheetRules.resolveKey(secondary.value, key);
      const die = info.match(/^\d*d\d+\b/)?.[0];
      if (secondary.label !== "Mana Die Size") {
        const starting = secondary.label === "Futuresight Dice" ? Number.parseInt(secondary.value, 10) : 0;
        const fieldKey = `resource:${secondary.label}`;
        const field = playField(caption, fieldKey, sheetRules.number(sheet[fieldKey], starting));
        field.querySelector("input").setAttribute("aria-label", secondary.label);
        resourceCards.push(secondary.combatRule ? field : resourceHelp(field, secondary.label, info));
      }
      if (die) resourceCards.push(playResourceHint(secondary.label === "Mana Die Size" ? "Die size" : "Dice", die, secondary.label, info));
    }
    if (current.className === "Shadowmancer" && current.level >= 2) {
      resourceCards.push(playResourceHint("Resource", "Pilfered Power", "Pilfered Power", rules.castingResource(current).text));
    }
    if (pool?.separateDice !== undefined) {
      const dice = playField("Current mana dice", "currentArtificerDice",
        tracked("currentArtificerDice", pool.separateDice), { max: pool.separateDice });
      dice.classList.add("play-mana-dice");
      resourceCards.push(dice);
    }
    resources.replaceChildren(...resourceCards);
    manaTracker.replaceChildren(...(pool?.currentKey ? [
      resourceHelp(playField("Encounter mana", pool.currentKey, pool.total), "Mana Thief",
        "Enter the sum of your Sneak Attack dice after your first crit. Clear this balance at the end of combat.")
    ] : pool ? [
      playField(`Current ${pool.label.toLowerCase()}`, "currentMana", tracked("currentMana", pool.total), { max: pool.total }),
      playTotal("Mana", `Maximum ${pool.label.toLowerCase()}`, pool)
    ] : []));
    placeManaTracker();
    const selectedBackgrounds = sheetRules.activeBackgrounds(current);
    byId("my-protected-ally-field").hidden = !selectedBackgrounds.includes("Devoted Protector");
    byId("my-protected-ally").checked = sheet.protectedAllyNearby === "yes";
    byId("my-rest-water-field").hidden = !selectedBackgrounds.includes("Home at Sea");
    byId("my-rest-wild-field").hidden = !selectedBackgrounds.includes("Wild One");
    renderConditions();
    const maxWounds = Math.max(1, metrics["Max Wounds"].total);
    const wounds = Math.min(maxWounds, Math.max(0, sheetRules.number(sheet.wounds)));
    const tracker = byId("my-play-wounds");
    const dots = node("div", "play-wound-dots");
    for (let count = 1; count <= maxWounds; count++) {
      const button = node("button", "play-wound-dot");
      button.type = "button";
      button.setAttribute("aria-label", wounds === count ? `Clear ${count} wounds` : `Set ${count} wounds`);
      button.setAttribute("aria-pressed", String(count <= wounds));
      if (count === maxWounds) button.append(icon("DeathIcon"));
      button.addEventListener("click", () => {
        writeSheet("wounds", String(wounds === count ? 0 : count));
        refreshPlay();
        tracker.querySelectorAll("button")[count - 1]?.focus({ preventScroll: true });
      });
      dots.append(button);
    }
    tracker.replaceChildren(icon("WoundIcon"), dots, overrideSheet
      ? playTotal("Max Wounds", "Max Wounds", metrics["Max Wounds"], { min: 1 })
      : node("span", "play-wound-label", `Wounds · ${wounds}/${maxWounds}`));
    byId("my-field-dice").max = tracked("currentHitDice", dice);
    byId("my-field-rest").disabled = Number(byId("my-field-dice").max) === 0;
    renderActionPoints();
  }
  function playResourceHint(label, text, name, info) {
    const field = node("div", "play-cell");
    field.tabIndex = 0;
    field.append(node("strong", "", text), node("span", "", label));
    return resourceHelp(field, name, info);
  }
  function resourceHelp(field, name, info) {
    const target = field.querySelector("input") || field;
    const hint = node("span", "sheet-breakdown", `${name}: ${info}`);
    hint.id = `resource-hint-${name.toLowerCase().replace(/[^a-z]+/g, "-")}-${field.tagName.toLowerCase()}`;
    hint.setAttribute("role", "tooltip");
    field.classList.add("play-resource");
    field.append(hint);
    target.setAttribute("aria-describedby", hint.id);
    return field;
  }

  function renderClassLabels(current) {
    const subtitle = byId("my-sheet-subtitle");
    subtitle.textContent = characterSubtitle(current);
    subtitle.title = [`Original class: ${current.className}`,
      current.subclass && `Original subclass: ${current.subclass}`].filter(Boolean).join(" · ");
    subtitle.hidden = overrideSheet;
    byId("my-play-class-fields").hidden = !overrideSheet;
    byId("my-play-class-level").textContent = `Level ${current.level}`;
    for (const [label, original] of [["class", current.className], ["subclass", current.subclass]]) {
      const input = byId(`my-play-${label}`);
      input.hidden = !original;
      input.placeholder = original || "";
      input.title = original ? `Original ${label}: ${original}` : "";
      if (input !== document.activeElement) input.value = displayedClassLabel(current, label) || "";
    }
  }

  function renderConditions() {
    const blue = sheet.conditionRules === "blue";
    const storage = blue ? "blue:conditions" : "conditions";
    const selected = (sheet[storage] || "").split("|");
    const current = character();
    const oak = sourceVisible(homebrew.oak) || Object.hasOwn(oakClasses, current.className) ||
      selected.includes("Dusted") || selected.includes("Soaked");
    const catalog = [
      ...(blue ? homebrew.blueConditions : window.NimbleCoreConditions),
      ...(oak ? [["Dusted", oakSpells.schoolNotes.Sand], ["Soaked", oakSpells.schoolNotes.Water]] : [])
    ];
    const immune = new Set();
    if (sheetRules.activeBackgrounds(current).includes("Fearless") || (current.className === "Virtuoso" && current.level >= 16)) immune.add("Frightened");
    if (current.className === "Conduit" && current.subclass === conduit.unknown && current.level >= 3) immune.add("Charmed");
    const options = byId("my-condition-options");
    const badges = byId("my-condition-badges");
    const listKey = `${storage}:${oak}`;
    if (options.dataset.catalog !== listKey) {
      options.dataset.catalog = listKey;
      options.replaceChildren();
      if (blue) options.append(node("p", "character-note",
        "Blue's Codex · PDF pages 7–8. Unless stated otherwise, effects last 1 round. Track durations and saves manually."));
      for (const [name, effect] of catalog) {
        const label = node("label", "play-condition-option", name);
        label.title = effect;
        const input = node("input");
        input.type = "checkbox";
        input.value = name;
        input.addEventListener("change", () => {
          writeSheet(storage, [...options.querySelectorAll("input:checked")].map((item) => item.value).join("|"));
          renderConditions();
        });
        label.prepend(input);
        options.append(label);
      }
    }
    badges.replaceChildren(...catalog.map(([name, effect], index) => {
      if (!selected.includes(name) || immune.has(name)) return null;
      const badge = node("button", "play-condition-badge");
      badge.type = "button";
      badge.setAttribute("aria-label", `Remove ${name}`);
      badge.append(node("span", "", name));
      const hint = attachSheetHint(badge, `condition-hint-${index}`, effect);
      badge.setAttribute("aria-describedby", hint.id);
      badge.addEventListener("click", () => {
        const focusTarget = badge.nextElementSibling || badge.previousElementSibling;
        const focusLabel = focusTarget?.getAttribute("aria-label");
        const focused = document.activeElement === badge;
        writeSheet(storage, (sheet[storage] || "").split("|").filter((condition) => condition !== name).join("|"));
        renderConditions();
        if (focused) {
          const next = [...badges.children].find((item) => item.getAttribute("aria-label") === focusLabel);
          (next || byId("my-condition-picker").querySelector("summary")).focus({ preventScroll: true });
        }
      });
      return badge;
    }).filter(Boolean));
    for (const input of options.querySelectorAll("input")) {
      input.disabled = immune.has(input.value);
      input.checked = !input.disabled && selected.includes(input.value);
      input.parentElement.title = input.disabled ? `Immune to ${input.value}` : catalog.find(([name]) => name === input.value)[1];
    }
  }
  const inCombatTab = () => playMode === "actions" || playMode === "reactions";
  const remainingActions = () => tracked("currentActions", Math.max(0, sheetTotals.metrics.Actions.total));
  const actionShortfall = (cost) => cost > remainingActions()
    ? `Not enough actions: ${cost} needed, ${remainingActions()} remaining.` : "";
  function spendActions(cost) {
    if (cost) sheet.currentActions = String(remainingActions() - cost);
  }

  function cardClick(event) {
    return !event.defaultPrevented && !event.target.closest("button, a, summary, label, input, select, textarea, .feature-term, .ability-is-hidden") &&
      window.getSelection()?.isCollapsed;
  }

  function addActionControl(card, badge, name, costLabelForMode, { forms = false, explicit = false, resource } = {}) {
    const status = node("p", "play-cast-popup");
    status.setAttribute("role", "status");
    const shortcut = node("button", "play-cast-control");
    shortcut.type = "button";
    card.append(shortcut, status);
    let options = [];
    let feedbackTimer;
    const report = (error) => {
      clearTimeout(feedbackTimer);
      status.textContent = error;
      if (error) feedbackTimer = setTimeout(() => { status.textContent = ""; }, 3500);
    };
    const use = ({ cost, index }, enhanced = false) => {
      const limits = cardLimits(card).filter((limit) => limit.index === index);
      const tracker = cardTracker(card);
      const identity = tracker && useTrackers.get(tracker).identity;
      const payment = sheetRules.usePayment(limits);
      const charge = resource?.(enhanced);
      const error = actionShortfall(cost) || payment.error || charge?.error ||
        (forms && sheet.direbeastPrepaid ? "Choose a form before spending another Direbeast use." : "");
      report(error);
      if (error || (!cost && !payment.charged.length && !charge?.changes)) return;
      applyUsePayment(cost, payment.charged, identity);
      if (charge?.changes) Object.assign(sheet, charge.changes);
      autosave();
      if (charge?.changes || forms) refreshPlay();
      else {
        renderActionPoints();
        refreshUseTrackers();
      }
    };
    const useOption = (index, _event, enhanced = false) => {
      const matches = index === undefined ? options : options.filter((option) => option.index === index);
      if (matches.length === 1) use(matches[0], enhanced);
      else report("Choose the specific use or action cost on this card.");
    };
    useByCard.set(card, useOption);
    shortcut.addEventListener("click", () => useOption());
    const update = () => {
      const labels = costLabelForMode(playMode).split(" / ");
      const costs = inCombatTab() ? [...new Set(labels.map(sheetRules.actionCount).filter((cost) => cost !== undefined))] : [];
      const rules = cardTracker(card);
      const rulesText = rules ? useTrackers.get(rules).rulesText : [];
      const limited = new Map(cardLimits(card).map(({ index, label }) => [index, label]));
      options = rulesText.flatMap(([label, description], index) => {
        const row = { activation: label, description };
        const rowCost = inCombatTab() ? sheetRules.actionCount(sheetRules.abilityCost(row, playMode)) : undefined;
        if (rowCost !== undefined && !abilityModes(row).includes(playMode)) return [];
        if (!limited.has(index) && (rowCost === undefined || !costs.includes(rowCost))) return [];
        if (rowCost === undefined && costs.length > 1 && rulesText.length === 1) {
          return costs.map((cost) => ({ index, label, cost }));
        }
        const fallback = forms && inCombatTab() ? 1 : rulesText.length === 1 ? costs[0] : undefined;
        return [{ index, label, cost: rowCost ?? fallback ?? 0 }];
      });
      if (!forms) {
        options.push(...costs.filter((cost) => !options.some((option) => option.cost === cost)).map((cost) => ({ cost })));
        if (!options.length && resource && !limited.size) options.push({ cost: 0 });
      }
      const clickable = !forms && !explicit && options.length === 1;
      shortcut.hidden = !clickable;
      if (clickable) shortcut.textContent = `Use ${card.querySelector(".ability-name")?.textContent || name}${options[0].cost ? `: ${sheetRules.actionCostLabel(options[0].cost)}` : ""}`;
        if (!forms && !explicit && options.length > 1) badge.replaceChildren(...options.flatMap((option, index) => {
        const cost = sheetRules.actionCostLabel(option.cost);
        const label = option.label ? `${option.label} · ${cost}` : cost;
        const control = node("button", "play-cost-option", label);
        control.type = "button";
        control.setAttribute("aria-label", `Use ${name}: ${label}`);
        control.addEventListener("click", () => use(option));
        return index ? [" / ", control] : [control];
      }), ...(badge.dataset.resourceCost ? [` · ${badge.dataset.resourceCost}`] : []));
      if (options.length > 1 && !forms && !explicit) badge.hidden = false;
      card.classList.toggle("play-action-clickable", clickable);
      status.textContent = "";
    };
    card.addEventListener("click", (event) => {
      if (!forms && !explicit && options.length === 1 && cardClick(event)) use(options[0]);
    });
    updateActionControls.set(card, update);
    update();
  }
  const updateActionControls = new WeakMap();

  function renderActionPoints() {
    const metric = sheetTotals.metrics.Actions;
    const max = Math.max(0, metric.total);
    const current = remainingActions();
    byId("my-actions-remaining").textContent = `${current} ${current === 1 ? "action" : "actions"} remaining`;
    const bar = byId("my-action-points");
    bar.replaceChildren();
    for (let index = 0; index < max; index++) {
      const ready = index < current;
      const point = node("button", "play-point");
      point.type = "button";
      point.setAttribute("aria-pressed", String(ready));
      point.setAttribute("aria-label", `Action point ${index + 1}: ${ready ? "available; spend one" : "spent; restore one"}`);
      point.addEventListener("click", () => {
        const focused = document.activeElement === point;
        writeSheet("currentActions", String(current + (ready ? -1 : 1)));
        renderActionPoints();
        if (focused) bar.querySelectorAll("button")[index]?.focus({ preventScroll: true });
      });
      bar.append(point);
    }
    if (overrideSheet) bar.append(playTotal("Actions", "Max Actions", metric, { max: 30 }));
  }

  function sheetGrid(...content) {
    const grid = node("div", "sheet-grid");
    grid.append(...content);
    return grid;
  }

  function sheetOptions(values, empty) {
    return Object.keys(values).map((value) => [value, value || empty]);
  }

  function renderSheet(current, features, refreshOnly = false) {
    const { className, subclass, level } = current;
    const panel = byId("my-sheet");
    panel.hidden = !className;
    if (!className) {
      sheetTotals = undefined;
      byId("my-ancestry-choices").replaceChildren();
      byId("my-skill-choices").replaceChildren();
      return;
    }
    const ancestry = ancestries.get(ancestrySelect.value);
    renderSheetFlavor(current);
    byId("my-level-up").disabled = level >= 20;
    sheetTotals = sheetRules.derived(current, sheet, features, featurePicks);
    renderPlayDashboard(current, ancestry, features);

    const statFields = byId("my-sheet-stat-fields");
    const base = sheetRules.baseArray(className, "Standard");
    const preset = sheetInput("Apply a starting array", "preset", {
      value: "", choices: [["", "Choose a preset"], ...sheetOptions(sheetRules.arrays)],
      onChange: (choice) => {
        if (!choice) return;
        sheet.baseArray = choice;
        for (const [stat, value] of Object.entries(sheetRules.baseArray(className, choice))) sheet[`base:${stat}`] = String(value);
        autosave();
      }
    });
    const statCards = sheetRules.stats.map((stat) => {
      const card = node("div", "");
      card.append(
        sheetInput(`${stat} base`, `base:${stat}`, { value: sheet[`base:${stat}`] ?? base[stat] }),
        sheetInput(`${stat} save`, `save:${stat}`, { value: sheetRules.saveMode(current, sheet, stat, featurePicks),
          choices: ["Normal", "Advantage", "Disadvantage"].map((value) => [value, value]) }));
      return card;
    });
    if (refreshOnly) {
      for (const stat of sheetRules.stats) {
        statFields.querySelector(`[data-sheet-field="base:${stat}"]`).value = sheet[`base:${stat}`] ?? base[stat];
      }
    } else {
      statFields.replaceChildren(preset, sheetGrid(...statCards));
    }
    renderSheetChoices(current, ancestry, features);
    renderSheetEquipment(current, features, ancestry, refreshOnly);
    if (refreshOnly) refreshSheetText();
  }

  function renderSheetChoices(current, ancestry, features) {
    const intelligence = sheetTotals.stats.INT.total;
    const ancestryFields = byId("my-ancestry-choices");
    const skillFields = byId("my-skill-choices");
    const focused = document.activeElement?.dataset.sheetField;
    const field = (label, key, choices, value = sheet[key] ?? "") => sheetInput(label, key, { choices, value });
    const options = (values) => [["", "Choose"], ...values.map((value) => [value, value])];
    const ancestryOptions = sheetRules.ancestryChoices(current, ancestry?.size);
    const languages = languageChoices(intelligence, current, sheet, features);
    const inherited = sheetRules.knownLanguages("", current.ancestry, intelligence, {}, features, current);
    ancestryFields.replaceChildren(node("p", "character-note", `Automatic languages: ${inherited}.`),
      sheetGrid(...ancestryOptions.map(([key, label, values]) => field(label, key, options(values))),
        ...languages.map(([key, label, values]) => {
          const saved = sheet[key];
          const inactive = saved && !values.includes(saved);
          return field(label, key, [["", inactive ? `${saved} is already known; choose another` : "Choose"],
            ...values.map((value) => [value, value])], inactive ? "" : saved ?? "");
        })));
    if (ancestry) ancestryFields.prepend(node("p", "character-note", `${ancestry.trait}: ${ancestry.description}`));
    if (current.ancestry === "Ratfolk") ancestryFields.append(field("Scurry: moved on the previous turn", "scurry", [["", "No"], ["yes", "Yes (+2 Defense)"]]));
    const slots = sheetRules.skillSlots(current.level, sheet);
    skillFields.replaceChildren(node("p", "character-note",
      `${slots.filter(([key]) => Object.hasOwn(sheetRules.skills, sheet[key])).length} of ${slots.length} points assigned. Change any selection to reassign that point.`),
      field("Optional starting skill points (GM approval)", "extraSkillPoints", starterPointOptions, String(Math.min(4, Math.max(0, sheetRules.number(sheet.extraSkillPoints))))),
      sheetGrid(...slots.map(([key, label]) => field(label, key, skillOptions))));
    if (focused) restoreSelectFocus([...ancestryFields.querySelectorAll("select"), ...skillFields.querySelectorAll("select")]
      .find((input) => input.dataset.sheetField === focused));
  }

    const heroic = {
      exploration: [],
      actions: [
        ["Ask a Question", "Assess (DC 10): Ask about a weakness, ability, or immediate plans. The GM answers honestly.", "QuestionIcon"],
        ["Move", "Travel up to your Speed in spaces.", "MoveIcon"],
        ["Create an Opening", "Assess (DC 10): Raise the next Primary Die rolled against the target this round by one face.", "BrokenShield"],
        ["Anticipate Danger", "Assess (DC 10): Lower all Primary Dice rolled against you this round by one face.", "ShieldIcon"],
        ["Cast a Spell", "You need a free hand or a held focus, and must be able to speak. See each spell for its action and mana cost.", "SpellsIcon"]
      ],
      reactions: [
        ["Defend", "Reduce damage from an incoming attack by your Defense. Critical hits ignore Defense.", "ShieldIcon"],
        ["Interpose", "When a creature within Reach 2 is hit, enter its space and take the hit instead. It moves to an adjacent space.", "Interpose"],
        ["Opportunity Attack", "Make a melee attack with disadvantage against an adjacent creature that willingly moves away.", "OpportunityAttack"],
        ["Help", "Explain how you can help an ally reroll. The GM may require a check. Only one Help per roll.", "Help"]
      ]
    };
    function abilityModes({ activation = "", description = "", name = "", category, formRank }) {
      if (formRank && activation) return ["exploration", /reaction/i.test(activation) ? "reactions" : "actions"];
      const modes = new Set(formRank ? ["exploration"] : []);
      if (/reaction|when(?:ever)? you defend/i.test(activation) ||
          /(?:^|[.!?]\s+)(?:\([^)]*\)\s*)?(?:free |[0-9]+[ -]actions?:?\s*)?reaction\b|when(?:ever)? you Defend\b/i.test(description)) modes.add("reactions");
      if (/^(?:free |heroic )?(?:\d+ )?actions?\b/i.test(activation) ||
          /(?:^|[.!?]\s+)(?:\([^)]*\)\s*)?(?:free action|action:|\d+ actions?\b)/i.test(description) ||
          (modes.size === 0 && sheetRules.actionCount(sheetRules.abilityCost({ activation, description }, "actions")) !== undefined)) modes.add("actions");
      if (!modes.size) {
        const group = featureCategory({ activation, description, name, category });
        modes.add(group === "Reactions" ? "reactions" : group === "Attacks & combat actions" ? "actions" : "exploration");
      }
      if (sheetRules.isCombatPassive(activation, description, modes)) {
        modes.add("actions");
        modes.add("reactions");
      }
      return [...modes];
    }
    function tagPlayAbility(item, rows, infoModes, ancestry = false, options) {
      const modesByRow = rows.map((row) => {
        const modes = infoModes || abilityModes(row);
        if (ancestry) return [...new Set([...modes, "actions", "reactions"])];
        return options?.additionalMode ? [...new Set([...modes, options.additionalMode])] : modes;
      });
      item.dataset.playMode = [...new Set(modesByRow.flat())].join(" ");
      item.classList.add("play-ability");
      const badge = node("span", "play-cost");
      if (options?.resourceCost) badge.dataset.resourceCost = options.resourceCost;
      for (const mode of ["exploration", "actions", "reactions"]) {
        if (infoModes?.includes(mode)) {
          badge.dataset[mode] = "Combat rule";
          continue;
        }
        const matching = rows.filter((_, index) => modesByRow[index].includes(mode));
        const costs = new Set(matching.map((row) => {
          const cost = sheetRules.abilityCost(row, mode);
          return !cost && mode === "actions" && /^Trickshot(?: \(\d+\))?$/.test(row.source)
            ? sheetRules.abilityCost(row, "reactions") : cost;
        }).filter(Boolean));
        badge.dataset[mode] = [...costs].join(" / ");
      }
      const title = item.firstElementChild;
      const header = node("div", "play-card-heading");
      title.replaceWith(header);
      header.append(title, badge);
      const costLabel = (mode) => badge.dataset[mode] || "";
      if (!infoModes) addActionControl(item, badge, title.textContent, costLabel, options);
    }
    function applyPlayFilter() {
      const matches = (item) => item.dataset.playMode.split(" ").includes(playMode);
      for (const card of editor.querySelectorAll("[data-play-mode]")) {
        card.hidden = !matches(card) || (!overrideSheet && card.classList.contains("ability-is-hidden"));
        const visibilityButton = card.querySelector(":scope > .ability-visibility");
        if (visibilityButton) visibilityButton.hidden = !overrideSheet;
        const cost = card.querySelector(".play-cost");
        if (cost) {
          cost.textContent = [cost.dataset[playMode], cost.dataset.resourceCost].filter(Boolean).join(" · ");
          cost.hidden = !cost.textContent;
        }
        updateActionControls.get(card)?.();
      }
      byId("my-play-spells").hidden = !spellOutput.querySelector("[data-play-mode]:not([hidden])");
      for (const section of editor.querySelectorAll("#my-unlocks .ability-category, #my-origin-abilities > section, #my-spells .school-section")) {
        const cards = [...section.querySelectorAll("[data-play-mode]")];
        section.hidden = cards.length > 0 && cards.every((card) => card.hidden);
      }
      placeManaTracker();
      for (const id of ["my-unlocks", "my-origin-abilities"]) {
        const notes = byId(id).querySelector(":scope > details, :scope > .class-sheet-hints");
        if (notes) notes.hidden = playMode !== "exploration";
      }
    }
    function placeManaTracker() {
      const inventory = playMode === "inventory";
      const resources = byId("my-play-resources");
      resources.querySelector(".play-mana-dice")?.toggleAttribute("hidden", inventory);
      if (inventory) {
        manaTracker.remove();
        return;
      }
      const inSpells = !byId("my-play-spells").hidden;
      const mount = inSpells ? byId("my-spell-limits") : resources;
      if (inSpells || manaTracker.childElementCount) {
        if (manaTracker.parentElement !== mount) mount.prepend(manaTracker);
      } else manaTracker.remove();
    }
    function renderPlayMode() {
      const inventory = playMode === "inventory";
      const combat = playMode === "actions" || playMode === "reactions";
      byId("my-encounter").hidden = !combat || !sheetTotals || !usesEncounterControls(character());
      byId("my-inventory-panel").hidden = !inventory;
      byId("my-play-panel").hidden = inventory;
      updateSheetFlavorVisibility();
      byId("my-turn").hidden = !combat;
      byId("my-free-action-note").hidden = playMode !== "actions";
      if (!inventory) byId("my-play-panel").setAttribute("aria-labelledby", `my-tab-${playMode}`);
      for (const tab of editor.querySelectorAll(".play-tabs button")) {
        const selected = tab.dataset.mode === playMode;
        tab.tabIndex = selected ? 0 : -1;
        tab.setAttribute("aria-selected", String(selected));
        if (selected) byId("my-play-mode-title").textContent = tab.textContent;
      }
      const canCast = Boolean(spellOutput.querySelector(".play-spell-card"));
      byId("my-heroic-actions").replaceChildren(...(heroic[playMode] || [])
        .filter(([name]) => name !== "Cast a Spell" || canCast).map(([name, text, image]) => {
        const card = node("article", "play-action-card");
        const content = node("div", "play-action-content");
        const header = node("div", "play-card-heading");
        const cost = node("span", "play-cost", name === "Cast a Spell" ? "Varies by spell" : "1 action");
        header.append(node("h4", "", name), cost);
        content.append(header, node("p", "", text));
        if (image) card.append(icon(image));
        card.append(content);
        if (name !== "Cast a Spell") addActionControl(card, cost, name, () => cost.textContent);
        return card;
      }));
      renderWeaponActions();
      applyPlayFilter();
    }
    function renderWeaponActions() {
      const cards = byId("my-heroic-actions");
      for (const card of cards.querySelectorAll(".play-weapon")) card.remove();
      if (playMode !== "actions") return;
      const weapons = sheetTotals.items.filter(({ kind, equipped }) => kind === "weapon" && equipped);
      if (!weapons.some(({ base }) => base === "Unarmed Strike")) weapons.push({ name: "Unarmed Strike", base: "Unarmed Strike" });
      const current = character();
      const proficiencies = sheetRules.proficiencies(current.className, sheet, currentFeatures(current), featurePicks);
      for (const weapon of weapons) {
        const card = node("article", "play-action-card play-weapon");
        const attack = weaponAttack(weapon);
        const stats = attack?.damage.map(({ stat }) => stat).join("/");
        const header = node("header", "play-card-heading");
        const cost = node("span", "play-cost", "1 action");
        header.append(node("h4", "", stats ? `${weapon.name} (${stats})` : weapon.name), cost);
        card.append(header);
        appendProficiencyWarning(card, weapon, proficiencies);
        if (attack) {
          const damage = node("div", "play-attack-row play-damage-line");
          damage.append(node("span", "play-attack-label", attack.damageType ? `${attack.damageType} damage` : "Damage"));
          for (const [index, { formula, stat }] of attack.damage.entries()) {
            if (index) damage.append(node("span", "play-attack-label", "or"));
            const value = node("span", "play-damage-value");
            value.append(node("strong", "", formula));
            if (attack.damage.length > 1) value.append(node("small", "", stat));
            damage.append(value);
          }
          const traits = node("ul", "play-attack-row play-attack-traits");
          traits.setAttribute("aria-label", "Weapon traits");
          for (const trait of attack.traits) {
            const badge = node("li", "play-attack-trait", trait);
            if (/^(?:Reach|Range|Thrown)\b/.test(trait)) badge.classList.add("play-attack-reach");
            traits.append(badge);
          }
          card.append(damage, traits);
          if (attack.closequarters) card.append(node("p", "inventory-description", attack.closequarters));
          if (attack.traits.includes("Binding 2")) {
            card.append(node("p", "inventory-description", "Binding 2: Add STR or DEX twice to the DC."));
          }
        }
        appendExpansionEquipmentDetails(card, weapon);
        if (weapon.notes) card.append(node("p", "inventory-notes", weapon.notes));
        else if (!attack) card.append(node("p", "", "Use this weapon’s recorded attack rules."));
        addActionControl(card, cost, weapon.name, () => cost.textContent);
        cards.append(card);
      }
    }
    for (const tab of editor.querySelectorAll(".play-tabs button")) {
      tab.addEventListener("click", () => { playMode = tab.dataset.mode; renderPlayMode(); });
      tab.addEventListener("keydown", (event) => {
        const modes = [...editor.querySelectorAll(".play-tabs button")].map((button) => button.dataset.mode);
        const index = modes.indexOf(tab.dataset.mode);
        const next = { ArrowRight: (index + 1) % modes.length, ArrowLeft: (index + modes.length - 1) % modes.length,
          Home: 0, End: modes.length - 1 }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        byId(`my-tab-${modes[next]}`).click();
        byId(`my-tab-${modes[next]}`).focus();
      });
    }
    byId("my-play-ancestry").addEventListener("change", (event) => {
      const field = event.target;
      const label = field.value.trim();
      writeSheet("ancestryLabel", label === field.placeholder ? "" : label);
      field.value = label || field.placeholder;
    });
    for (const label of ["class", "subclass"]) {
      byId(`my-play-${label}`).addEventListener("change", ({ target }) => {
        const current = character();
        const name = target.value.trim();
        writeSheet(classLabelKey(current, label), name === target.placeholder ? "" : name);
        target.value = displayedClassLabel(current, label);
        renderClassLabels(current);
      });
    }
    playName.addEventListener("change", () => {
      nameInput.value = playName.value.trim();
      playName.value = nameInput.value;
      if (guestMode) autosave();
      else if (activeName && nameInput.value !== activeName && !profileBusy) queueSave(nameInput.value);
    });
    byId("my-play-form").addEventListener("click", () => {
      const { key } = sheetRules.dashboardForm(character());
      const active = sheet[key] === "yes" || (key === "beastshift" && sheetTotals.direbeast);
      if (key === "beastshift" && active) delete sheet.direbeastPrepaid;
      writeSheet(key, active ? "" : "yes");
      refreshPlay();
    });
    const syncEditMode = () => document.documentElement.classList.toggle("nimble-editing",
      overrideSheet && location.hash === "#character");
    window.addEventListener("hashchange", syncEditMode);
    byId("my-sheet-override").addEventListener("click", (event) => {
      overrideSheet = !overrideSheet;
      syncEditMode();
      event.currentTarget.setAttribute("aria-pressed", String(overrideSheet));
      for (const panel of editor.querySelectorAll(".sheet-inline-override")) panel.hidden = !overrideSheet;
      updateSheetFlavorVisibility();
      refreshPlay();
      applyPlayFilter();
    });
    byId("my-flavor-text").addEventListener("change", (event) => {
      const current = character();
      const text = event.target.value.trim();
      writeSheet(flavorKey(current), text === defaultSheetFlavor(current) ? "" : text);
      renderSheetFlavor(current);
    });
    byId("my-flavor-reset").addEventListener("click", () => {
      const current = character();
      writeSheet(flavorKey(current), "");
      renderSheetFlavor(current);
      byId("my-flavor-text").focus();
    });
    byId("my-flavor-toggle").addEventListener("click", () => {
      writeSheet("flavorHidden", sheet.flavorHidden === "yes" ? "" : "yes");
      renderSheetFlavor(character());
    });
    byId("my-end-turn").addEventListener("click", () => {
      resetAbilityUses("turn");
      delete sheet.quickdraw;
      delete sheet.combatRushDefense;
      writeSheet("currentActions", "");
      refreshPlay();
      byId("my-sheet-status").textContent = "Actions refreshed.";
    });
    byId("my-next-round").addEventListener("click", () => {
      resetAbilityUses("round");
      autosave();
      refreshUseTrackers();
      refreshSharedOptions();
      byId("my-sheet-status").textContent = "Round-based uses refreshed.";
    });
    for (const [id, start] of [["my-encounter-start", true], ["my-encounter-end", false]]) {
      byId(id).addEventListener("click", () => updateEncounter(character(), start));
    }
    const fieldOptions = byId("my-field-options");
    const restWater = byId("my-rest-water");
    const restWild = byId("my-rest-wild");
    function restEffects() {
      return sheetRules.backgroundRest(character(), { nearWater: restWater.checked, inWild: restWild.checked });
    }
    byId("my-protected-ally").addEventListener("change", (event) => {
      writeSheet("protectedAllyNearby", event.target.checked ? "yes" : "");
      refreshPlay();
    });
    function setFieldOptions(open) {
      fieldOptions.hidden = !open;
      byId("my-field-rest").setAttribute("aria-expanded", String(open));
      if (open) {
        const method = byId("my-field-method");
        const takesMax = character().ancestry === "Oozeling/Construct";
        if (takesMax) method.value = "max";
        else if (method.disabled) method.selectedIndex = 0;
        method.disabled = takesMax;
      }
    }
    byId("my-field-rest").addEventListener("click", () => setFieldOptions(fieldOptions.hidden));
    byId("my-safe-rest").addEventListener("click", () => {
      resetAbilityUses("safe rest", "field rest", "rest");
      delete sheet.summonedLegends;
      if (blueRules.usesBlue(character())) delete sheet.lifebindingSpirit;
      delete sheet.currentHP;
      delete sheet.currentHitDice;
      delete sheet.scarletHitDice;
      delete sheet.menuPotions;
      delete sheet.arsenalUses;
      delete sheet.toolbeltScraps;
      delete sheet.currentArtificerDice;
      if (!manaPool(character())?.encounter) delete sheet.currentMana;
      for (const key of ["resource:Judgment Dice", "resource:Futuresight Dice"]) delete sheet[key];
      const wounds = restEffects().recoveryMultiplier *
        (currentFeatures().some(({ name, subclass }) => name === "Hemotherapy" && subclass === homebrew.oakSubclass ||
          name === "Mend" && character().className === "Shaman") ? 2 : 1);
      sheet.wounds = String(Math.max(0, sheetRules.number(sheet.wounds) - wounds));
      restWater.checked = restWild.checked = false;
      autosave();
      refreshPlay();
      setFieldOptions(false);
      byId("my-sheet-status").textContent = `Safe Rest applied: restored HP and Hit Dice, refreshed rest-based resources, and healed up to ${wounds} ${wounds === 1 ? "Wound" : "Wounds"}.`;
    });
    fieldOptions.addEventListener("submit", (event) => {
      event.preventDefault();
      const { metrics, stats, hitDie } = sheetTotals;
      const remaining = tracked("currentHitDice", metrics["Hit Dice"].total);
      const spent = byId("my-field-dice").valueAsNumber;
      if (!Number.isInteger(spent) || spent < 1 || spent > remaining) {
        byId("my-sheet-status").textContent = "Choose a number of Hit Dice you have left.";
        return;
      }
      const takeMax = character().ancestry === "Oozeling/Construct" || byId("my-field-method").value === "max";
      const maxHP = metrics["Max HP"].total;
      const before = tracked("currentHP", maxHP);
      const { extraPerDie, recoveryMultiplier } = restEffects();
      const ancestryHealing = ancestries.get(character().ancestry)?.healingPerDie || 0;
      const rolls = [];
      const current = character();
      const minimum = rules.hitDieMinimum(current, hitDie);
      for (let die = 0; die < spent; die++) rolls.push(Math.max(0,
        (takeMax ? hitDie : Math.max(minimum, 1 + Math.floor(Math.random() * hitDie))) +
        stats.STR.total + ancestryHealing + (extraPerDie ? sheetTotals.key : 0)));
      const restored = rolls.reduce((sum, roll) => sum + roll, 0) +
        (current.className === "Sharpshooter" && current.level >= 6 ? Math.max(...rolls) : 0);
      if (current.className === "Homebrewer" && current.level >= 6 && byId("my-field-method").value === "max") {
        const max = Math.max(0, 5 * stats.INT.total);
        const brewed = Math.max(0, stats.DEX.total + 1 + Math.floor(Math.random() * 8));
        sheet.menuPotions = String(Math.min(max, tracked("menuPotions", max) + brewed));
      }
      sheet.currentHP = String(Math.min(maxHP, before + restored * recoveryMultiplier));
      restWater.checked = restWild.checked = false;
      sheet.currentHitDice = String(remaining - spent);
      resetAbilityUses("field rest", "rest");
      autosave();
      refreshPlay();
      setFieldOptions(false);
      byId("my-sheet-status").textContent = `Field Rest applied: spent ${spent} Hit Dice and healed ${sheet.currentHP - before} HP.`;
    });

  function weaponAttack(weapon) {
    if (!Object.hasOwn(sheetRules.weapons, weapon.base)) return null;
    const [dice, statNames, traits] = sheetRules.weapons[weapon.base];
    const crafted = oakOptions.craftedWeapon(traits.split(", "), Array.isArray(weapon.upgrades) ? weapon.upgrades : []);
    const current = character();
    const ranged = crafted.traits.some((trait) => /^(?:Range|Thrown) \d+/.test(trait));
    const deadeye = current.className === "Sharpshooter" ? rules.deadeye(current) : null;
    const profileTraits = current.className === "Sharpshooter" && current.level >= 4 ? crafted.traits.map((trait) =>
      trait.replace(/^Range (\d+)$/, (_, range) => `Range ${Number(range) + 2}`)) : crafted.traits;
    const damage = statNames.split("/").map((stat) => {
      const total = sheetTotals.stats[stat].total;
      return { stat, formula: `${weapon.dice || dice}${total >= 0 ? "+" : ""}${total}${crafted.bonus ? `+${crafted.bonus}` : ""}${deadeye && ranged ? `+1d${deadeye.die}` : ""}` };
    });
    const oak = homebrew.oakEquipment[weapon.base];
    const closequarters = deadeye && (ranged || deadeye.melee)
      ? `${ranged ? `Within less than your Speed: replace the normal Deadeye die with ${deadeye.closeDice}d${deadeye.die}.`
        : `Melee attacks are Closequarters: add ${deadeye.closeDice}d${deadeye.die}.`}` : "";
    return { damage, traits: profileTraits, damageType: oak?.damageType || sheetRules.firearms[weapon.base]?.damageType, closequarters };
  }

  const weaponUpgrades = (item) => Array.isArray(item?.upgrades) ? item.upgrades.slice(0, 3) : [];
  const focusUpgrades = (item) => [...new Set(weaponUpgrades(item))].filter((name) => Object.hasOwn(oakOptions.focusProperties, name));
  const catalogKey = (spell) => JSON.stringify([spell.source || "core", spell.school, spell.name]);
  function equippedFocus() {
    return sheetRules.inventoryItems(sheet).find(({ kind, equipped }) => kind === "focus" && equipped);
  }
  function appendExpansionEquipmentDetails(card, item) {
    const firearm = sheetRules.firearms[item.base];
    if (firearm) {
      card.append(node("p", "inventory-description",
        `Reload for 1 action after ${firearm.ammo} ${firearm.ammo === 1 ? "shot" : "shots"}. ${firearm.priceGp} gp · Blue's Codex · PDF page ${firearm.page}`));
      return;
    }
    const entry = homebrew.oakEquipment[item.base];
    if (entry?.kind !== (item.kind || "weapon") || !entry) return;
    const parts = [entry.price, entry.strength && `Requires ${entry.strength} STR`, entry.speed && `${entry.speed} Speed`];
    card.append(node("p", "inventory-description", parts.filter(Boolean).join(" · ")));
    if (entry.strength && sheetTotals.stats.STR.total < entry.strength) {
      card.append(node("p", "character-note", "Your STR is below this item's requirement."));
    }
    if (entry.text) card.append(node("p", "inventory-description", entry.text));
    if (entry.kind === "weapon") {
      for (const trait of entry.stats[2].split(", ")) {
        const key = trait.split(" ")[0];
        if (Object.hasOwn(homebrew.oakTraits, key)) {
          card.append(node("p", "inventory-description", `${trait}: ${homebrew.oakTraits[key]}`));
        }
      }
    }
    card.append(node("small", "", `${homebrew.oak} · PDF page ${entry.page}`));
  }

  const itemEditor = byId("my-item-editor");
  const itemAdd = byId("my-item-add");
  const { itemKinds } = sheetRules;
  const itemCatalog = { weapon: sheetRules.weapons, armor: sheetRules.armor, shield: sheetRules.shields,
    item: Object.fromEntries(Object.entries(homebrew.oakEquipment).filter(([, { kind }]) => kind === "item")) };
  const proficiencyWarning = "Not proficient with this item.";

  function appendProficiencyWarning(card, item, proficiencies) {
    if (sheetRules.needsProficiencyWarning(item, proficiencies)) {
      card.append(node("p", "inventory-proficiency-warning", proficiencyWarning));
    }
  }

  function inventoryButton(label, action, name) {
    const button = node("button", "school-button", label);
    button.type = "button";
    if (name) button.setAttribute("aria-label", `${label} ${name}`);
    button.addEventListener("click", action);
    return button;
  }

  function closeItemEditor() {
    itemEditor.hidden = true;
    itemEditor.replaceChildren();
    itemAdd.setAttribute("aria-expanded", "false");
  }

  function saveItems(items, index) {
    const focusChanged = JSON.stringify(equippedFocus()) !== JSON.stringify(items.find(({ kind, equipped }) => kind === "focus" && equipped));
    sheetRules.writeInventory(sheet, items);
    closeItemEditor();
    autosave();
    if (focusChanged) render();
    else refreshPlay();
    (byId(`my-item-edit-${index}`) || itemAdd).focus({ preventScroll: true });
  }

  function openItemEditor(index) {
    const item = sheetTotals.items[index];
    const form = node("form", "inventory-editor");
    const field = (label, input) => {
      const wrapper = node("label", "sheet-control", label);
      wrapper.append(input);
      return wrapper;
    };
    const kind = node("select");
    for (const [value, label] of Object.entries(itemKinds)) {
      if (value !== "focus" || sourceVisible(homebrew.oak) || item?.kind === value) kind.add(new Option(label, value));
    }
    kind.value = item?.kind || "item";
    let base = "";
    const catalog = node("section", "inventory-templates");
    const catalogTitle = node("h4", "", "Catalog items");
    catalogTitle.id = "my-item-catalog-title";
    catalog.setAttribute("aria-labelledby", catalogTitle.id);
    const templateList = node("div", "inventory-template-list");
    const catalogHint = node("p", "character-note");
    catalog.append(catalogTitle, catalogHint, templateList);
    const itemDetails = node("section", "inventory-item-details");
    const itemTitle = node("h4");
    itemTitle.id = "my-item-details-title";
    itemDetails.setAttribute("aria-labelledby", itemTitle.id);
    const proficiencyNotice = node("p", "inventory-proficiency-warning");
    proficiencyNotice.hidden = true;
    proficiencyNotice.setAttribute("role", "status");
    const name = node("input");
    name.required = true;
    name.maxLength = 120;
    name.value = item?.name || "";
    const defense = node("input");
    defense.type = "number";
    defense.min = "0";
    defense.max = "9999";
    const dice = node("input");
    dice.pattern = "[1-9][0-9]*d[1-9][0-9]*";
    dice.maxLength = 12;
    const notes = node("textarea");
    notes.rows = 3;
    notes.maxLength = 500;
    notes.value = item?.notes || "";
    const noProficiencyRequired = node("input");
    noProficiencyRequired.type = "checkbox";
    noProficiencyRequired.checked = item?.noProficiencyRequired === true;
    const proficiencyOverride = node("label", "sheet-inline-override");
    proficiencyOverride.hidden = !overrideSheet;
    proficiencyOverride.append(noProficiencyRequired, "Does not require proficiency");
    const current = character();
    const proficiencies = sheetRules.proficiencies(current.className, sheet, currentFeatures(current), featurePicks);
    const exempt = () => overrideSheet ? noProficiencyRequired.checked : item?.noProficiencyRequired === true;
    const notProficient = (base, name) =>
      sheetRules.lacksItemProficiency({ kind: kind.value, base, name, noProficiencyRequired: exempt() }, proficiencies);
    const defenseField = field("Base Defense", defense);
    const diceField = field("Damage dice (e.g. 1d8)", dice);
    const crafting = node("fieldset", "character-options");
    const eligibleFocusSpells = [...spells, ...oakSpells.spells, ...blueSpells.filter((spell) =>
      sourceVisible(homebrew.blue) || item?.focusSpell === catalogKey(spell))]
      .filter(({ school, source, name }) => school !== "Summon" && !Object.hasOwn(rules.classes, school) &&
        !(source === "blue" && Object.hasOwn(blueRules.classSpells, name)));
    let upgrades = weaponUpgrades(item);
    let focusSpell = item?.focusSpell || "";
    function renderCrafting(focusIndex) {
      const weapon = kind.value === "weapon" && Object.hasOwn(sheetRules.weapons, base);
      const focus = kind.value === "focus";
      crafting.hidden = !(weapon || focus) || (!sourceVisible(homebrew.oak) && !upgrades.length);
      crafting.replaceChildren(node("legend", "", "Oak crafting upgrades · PDF page 44"));
      if (crafting.hidden) return;
      const available = weapon ? oakOptions.weaponProperties : ["Damage only", ...Object.keys(oakOptions.focusProperties)];
      const baseTraits = weapon ? sheetRules.weapons[base][2].split(", ") : [];
      for (let index = 0; index < Math.min(3, upgrades.length + 1); index++) {
        const select = node("select");
        const previous = upgrades.slice(0, index);
        const options = available.filter((option) => weapon
          ? oakOptions.applyWeaponUpgrade(oakOptions.craftedWeapon(baseTraits, previous).traits, option) !== null
          : option === "Damage only" || !previous.includes(option));
        select.add(new Option("No upgrade", ""));
        for (const option of options) select.add(new Option(option));
        select.value = upgrades[index] || "";
        select.addEventListener("change", () => {
          upgrades = [...previous, ...(select.value ? [select.value] : [])];
          renderCrafting(index);
        });
        crafting.append(field(`Upgrade ${index + 1} (+1 damage)`, select), node("p", "character-note", oakOptions.craftCosts[index]));
        if (focusIndex === index) queueMicrotask(() => restoreSelectFocus(select));
      }
      if (focus && upgrades.includes("Knowledgeful")) {
        const select = node("select");
        select.add(new Option("Choose a public spell or record a secret spell in notes", ""));
        for (const spell of eligibleFocusSpells) select.add(sourceOption(catalogKey(spell), spell.source, `${spell.name} (${spell.school})`));
        select.value = focusSpell;
        select.addEventListener("change", () => { focusSpell = select.value; });
        crafting.append(field("GM-approved spell", select));
      }
    }
    function updateStats() {
      const catalogValue = itemCatalog[kind.value]?.[base];
      defenseField.hidden = !["armor", "shield"].includes(kind.value);
      defense.disabled = defenseField.hidden;
      defense.placeholder = String((kind.value === "armor" ? catalogValue?.[0] : catalogValue) ?? "");
      diceField.hidden = kind.value !== "weapon" || !catalogValue;
      dice.disabled = diceField.hidden;
      dice.placeholder = diceField.hidden ? "" : catalogValue[0];
    }
    function renderItemPreview() {
      const itemName = name.value.trim();
      itemTitle.textContent = itemName || (kind.value === "armor" ? "Custom armor" : `Custom ${itemKinds[kind.value].toLowerCase()}`);
      const warned = Boolean(base || itemName) && notProficient(base, itemName);
      proficiencyNotice.hidden = !warned;
      proficiencyNotice.textContent = warned ? proficiencyWarning : "";
    }
    function resetTemplateControls() {
      defense.value = dice.value = "";
      upgrades = [];
      focusSpell = "";
    }
    function renderTemplateControls() {
      for (const choice of templateList.querySelectorAll("button")) {
        choice.setAttribute("aria-pressed", String(choice.value === base));
      }
      updateStats();
      renderCrafting();
      renderItemPreview();
    }
    function updateTemplates(selected = "") {
      const options = Object.keys(itemCatalog[kind.value] || {}).filter((key) => key && key !== "Custom" &&
        (key === selected || ((!Object.hasOwn(homebrew.oakEquipment, key) || sourceVisible(homebrew.oak)) &&
          (!Object.hasOwn(sheetRules.firearms, key) || sourceVisible(homebrew.blue) || classSelect.value === "Engineer"))));
      base = options.includes(selected) ? selected : "";
      catalogHint.textContent = options.length
        ? "Choose a template or start with a custom item."
        : "No preset items in this catalog. Enter your own details below.";
      const sourceFor = (key) => Object.hasOwn(sheetRules.firearms, key) ? homebrew.blue
        : Object.hasOwn(homebrew.oakEquipment, key) ? homebrew.oak : "";
      const choices = ["", ...options].map((key) => {
        const option = markOption(node("button", "school-button inventory-template"), key || "Custom", sourceFor(key));
        option.type = "button";
        option.value = key;
        if (key && notProficient(key, key)) {
          option.classList.add("inventory-template-untrained");
          option.setAttribute("aria-description", proficiencyWarning);
          const reason = node("small", "inventory-template-reason", proficiencyWarning);
          reason.setAttribute("aria-hidden", "true");
          option.append(reason);
        }
        option.addEventListener("click", () => {
          if (key === base) return;
          if (key) name.value = key;
          else if (name.value === base) name.value = "";
          name.setCustomValidity("");
          base = key;
          resetTemplateControls();
          renderTemplateControls();
        });
        return option;
      });
      templateList.replaceChildren(...choices);
      renderTemplateControls();
    }
    updateTemplates(item?.base || "");
    defense.value = item?.defense ?? "";
    dice.value = item?.dice || "";
    kind.addEventListener("change", () => {
      if (name.value === base) name.value = "";
      name.setCustomValidity("");
      resetTemplateControls();
      updateTemplates();
      templateList.scrollTop = 0;
    });
    noProficiencyRequired.addEventListener("change", () => updateTemplates(base));
    name.addEventListener("input", () => {
      name.setCustomValidity("");
      renderItemPreview();
    });
    const save = node("button", "school-button active", item ? "Save item" : "Add item");
    save.type = "submit";
    const cancel = inventoryButton("Cancel", () => {
      closeItemEditor();
      (byId(`my-item-edit-${index}`) || itemAdd).focus();
    });
    const actions = node("div", "inventory-editor-actions");
    actions.append(cancel, save);
    itemDetails.append(itemTitle, proficiencyNotice,
      sheetGrid(field("Item name", name), defenseField, diceField), crafting,
      field("Item notes (not calculated)", notes), proficiencyOverride);
    form.append(field("Catalog", kind), catalog, itemDetails, actions);
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!name.value.trim()) {
        name.setCustomValidity("Enter an item name.");
        name.reportValidity();
        return;
      }
      const items = [...sheetTotals.items];
      if (!item && items.length >= 60) {
        showCharacterWarning("Inventory is full", "The inventory can hold up to 60 individual items. Use miscellaneous gear for small items.");
        return;
      }
      const updated = { kind: kind.value, name: name.value.trim(), base,
        equipped: Boolean(item?.equipped && item.kind === kind.value), notes: notes.value.trim() };
      if (exempt()) updated.noProficiencyRequired = true;
      if (!defense.disabled && defense.value !== "") updated.defense = defense.valueAsNumber;
      if (!dice.disabled && dice.value) updated.dice = dice.value;
      if (upgrades.length) updated.upgrades = upgrades;
      if (kind.value === "focus" && upgrades.includes("Knowledgeful") && focusSpell) updated.focusSpell = focusSpell;
      items[index] = updated;
      saveItems(items, index);
    });
    itemEditor.replaceChildren(form);
    itemEditor.hidden = false;
    itemAdd.setAttribute("aria-expanded", "true");
    form.scrollIntoView({ block: "nearest" });
    (item ? name : kind).focus({ preventScroll: true });
  }
  itemAdd.addEventListener("click", () => openItemEditor(sheetTotals.items.length));
  byId("my-starting-gear").addEventListener("click", () => {
    if ((sheetTotals.items.length || sheet.inventory) &&
        !window.confirm("Replace your equipped items, carried items, and miscellaneous gear with your class starting gear?")) return;
    const gear = sheetRules.startingGear(character().className);
    sheet.inventory = gear.inventory;
    saveItems(sheetRules.inventoryItems(gear), -1);
  });

  const proficiencyEdit = byId("my-proficiency-edit");
  proficiencyEdit.addEventListener("click", () => {
    const panel = byId("my-proficiency-editor");
    const opening = panel.hidden;
    panel.hidden = !opening;
    proficiencyEdit.setAttribute("aria-expanded", String(opening));
    proficiencyEdit.setAttribute("aria-label", opening ? "Done editing proficiencies" : "Edit proficiencies");
    proficiencyEdit.textContent = opening ? "Done" : "Edit";
    if (opening) panel.querySelector("input").focus({ preventScroll: true });
  });

  function renderProficiencies(className, features) {
    const proficiencies = sheetRules.proficiencies(className, sheet, features, featurePicks);
    const fields = byId("my-proficiency-fields");
    if (!fields.childElementCount) {
      fields.append(...proficiencies.map(({ key, label }) => sheetInput(label, key, {
        type: "text", onChange: (value) => writeSheet(key, value.trim())
      })));
    }
    byId("my-sheet-proficiencies").replaceChildren(...proficiencies.map(({ key, label, starting, known }) => {
      const input = fields.querySelector(`[data-sheet-field="${key}"]`);
      input.placeholder = starting;
      if (input !== document.activeElement) input.value = sheet[key] ?? "";
      const pair = node("div");
      pair.append(node("dt", "sheet-label", label), node("dd", "", known));
      return pair;
    }));
    return proficiencies;
  }

  function renderSheetEquipment(current, features, ancestry, refreshOnly) {
    const { stats, metrics, items } = sheetTotals;
    const proficiencies = renderProficiencies(current.className, features);
    const equipped = [];
    const carried = [];
    for (const [index, item] of items.entries()) {
      const { name, kind, base, notes } = item;
      const card = node("li", `sheet-item${item.equipped ? "" : " inventory-carried"}`);
      const category = sheetRules.itemCategory(item);
      card.append(node("span", "sheet-label", [itemKinds[kind], category, item.equipped ? "Equipped" : "Carried"]
        .filter((label, index, labels) => label && labels.indexOf(label) === index).join(" · ")),
        node("strong", "", name));
      appendProficiencyWarning(card, item, proficiencies);
      const attack = kind === "weapon" ? weaponAttack(item) : null;
      if (attack) {
        card.append(node("p", "inventory-description",
          `1 action · Damage: ${attack.damage.map(({ formula, stat }) => `${formula} (${stat})`).join(" or ")}${attack.damageType ? ` ${attack.damageType}` : ""} · ${attack.traits.join(", ")}`));
      } else if (kind === "armor" || kind === "shield") {
        const [baseDefense, stat, cap, secondStat] = kind === "armor" && base && Object.hasOwn(sheetRules.armor, base)
          ? sheetRules.armor[base] : kind === "shield" ? homebrew.oakEquipment[base]?.stats || [] : [];
        const shieldDefense = kind === "shield" && base && Object.hasOwn(sheetRules.shields, base)
          ? sheetRules.shields[base] : undefined;
        const defense = item.defense ?? baseDefense ?? shieldDefense;
        if (defense !== undefined) card.append(node("p", "inventory-description",
          `Defense: ${[defense, stat && `${stat}${cap ? ` (max ${cap})` : ""}`, secondStat].filter((part) => part != null).join(" + ")}`));
      }
      appendExpansionEquipmentDetails(card, item);
      if (weaponUpgrades(item).length) {
        card.append(node("p", "inventory-description", `Oak crafting upgrades: ${weaponUpgrades(item).join(", ")} · PDF page 44`));
        if (kind === "focus") {
          card.append(node("p", "inventory-description", `Add +${weaponUpgrades(item).length} damage to each target of your damaging spells.`));
          for (const property of focusUpgrades(item)) card.append(node("p", "inventory-description", `${property}: ${oakOptions.focusProperties[property]}`));
        }
      }
      if (notes) card.append(node("p", "inventory-notes", notes));
      const controls = node("div", "inventory-item-controls");
      const edit = inventoryButton("Edit", () => openItemEditor(index), name);
      edit.id = `my-item-edit-${index}`;
      if (kind !== "item") controls.append(inventoryButton(item.equipped ? "Unequip" : "Equip",
        () => saveItems(sheetRules.equipInventoryItem(items, index), index), name));
      controls.append(edit, inventoryButton("Remove", () => {
        if (window.confirm(`Remove ${name} from your inventory?`)) saveItems(items.filter((_, at) => at !== index), index);
      }, name));
      card.append(controls);
      (item.equipped ? equipped : carried).push(card);
    }
    byId("my-sheet-equipped").replaceChildren(...(equipped.length ? equipped : [node("li", "", "Nothing equipped")]));
    byId("my-sheet-inventory").replaceChildren(...(carried.length ? carried : [node("li", "", "Nothing carried yet")]));
    renderWeaponActions();
    const purse = byId("my-sheet-purse");
    const coins = [["Gold", "gold", "gp"], ["Silver", "silver", "sp"], ["Copper", "copper", "cp"]];
    if (!purse.childElementCount) {
      for (const [label, key, unit] of coins) {
        const field = sheetInput(`${label} (${unit})`, key, { min: 0, max: Number.MAX_SAFE_INTEGER, className: "sheet-coin" });
        field.classList.add(`sheet-coin-${key}`);
        const input = field.querySelector("input");
        input.setAttribute("aria-label", `${label} (${unit})`);
        field.replaceChildren(node("span", "", unit), input);
        purse.append(field);
      }
    }
    for (const [, key] of coins) {
      const input = purse.querySelector(`[data-sheet-field="${key}"]`);
      if (input !== document.activeElement || input.value === "") input.value = sheetRules.number(sheet[key]);
    }
    const slots = byId("my-sheet-slots");
    const slotMetric = metrics["Inventory slots"];
    const capacity = Math.max(0, slotMetric.total);
    if (!slots.childElementCount) {
      slots.append(sheetInput("Inventory slots used", "usedSlots", { min: 0 }),
        node("span", "inventory-slot-max"));
    }
    slots.querySelector('[data-sheet-field="usedSlots"]').value = sheetRules.number(sheet.usedSlots);
    const slotMax = slots.querySelector(".inventory-slot-max");
    slotMax.textContent = `/ ${capacity} max`;
    slotMax.title = slotMetric.parts.map(([label, amount]) => `${label}: ${amount}`).join(" · ");
    const misc = byId("my-sheet-misc");
    if (!misc.childElementCount) misc.append(sheetInput("Inventory and carried gear (miscellaneous)", "inventory", { multiline: true }));
    const miscText = misc.querySelector("textarea");
    if (miscText !== document.activeElement) miscText.value = sheet.inventory || "";

    const adjustments = byId("my-sheet-adjustments");
    const climbs = features.some(({ name }) => name === "Explorer of the Wilds") ? " Class movement: climbing Speed (Explorer of the Wilds)." : "";
    byId("my-sheet-traits-summary").replaceChildren(...[
      ["Known languages", sheetRules.knownLanguages(sheet.languages, ancestry?.name, stats.INT.total, sheet, features, current)],
      ["Size", sheetTotals.direbeast?.size || sheet.size ||
        (ancestry?.size === "Small or Medium" && sheet.ancestrySize) || ancestry?.size || "Medium"]
    ].map(([label, text]) => {
      const pair = node("div", "");
      pair.append(node("dt", "sheet-label", label), node("dd", "", text));
      return pair;
    }));
    const languageHint = `Common and eligible ancestry languages are added automatically. Choose INT languages in Advanced setup; use this field for any additional languages.${climbs}`;
    const capacityFields = byId("my-sheet-capacity");
    if (!refreshOnly) {
      adjustments.replaceChildren(
        sheetGrid(sheetInput("Size", "size", { type: "text", value: sheet.size ?? ancestry?.size ?? "Medium" }),
          sheetInput("Additional languages", "languages", { type: "text", value: sheet.languages ?? "" })),
        node("p", "character-note", languageHint));
      byId("my-sheet-movement").replaceChildren(
        sheetInput("Other movement (climb, swim, fly)", "movement", { type: "text" }));
      capacityFields.replaceChildren(
        sheetInput("Maximum inventory slots", "slotCapacity", { min: 0, onChange: (value) => {
          const base = sheetTotals.metrics["Inventory slots"].total - sheetRules.number(sheet["bonus:Inventory slots"]);
          writeSheet("bonus:Inventory slots", value === "" ? "" : String(Number(value) - base));
        } }));
    }
    capacityFields.querySelector('[data-sheet-field="slotCapacity"]').value = capacity;
  }

  function addAbilityEdit(item, key, identity, rulesText) {
    const heading = item.querySelector(".ability-name");
    const originalRules = [...item.querySelectorAll(":scope > .feature-description, :scope > .ability-rule > .feature-description")];
    const originalText = rulesText.map(([, text]) => text).filter(Boolean).join("\n\n");
    addInlineAbilityEdit(item, key, heading, originalRules, originalText, (plainRules) => {
      const currentRules = plainRules === undefined ? rulesText : [["", plainRules]];
      const tracker = cardTracker(item);
      if (tracker) useTrackers.get(tracker).rulesText = currentRules;
      else addUseTrackers(item, identity, currentRules);
    });
  }

  function addNestedAbilityEdit(box, title, identity, selector, markdown) {
    const rules = [...box.querySelectorAll(`:scope > ${selector}`)];
    const text = markdown ?? rules.map((rule) => rule.textContent.trim()).filter(Boolean).join("\n\n");
    addInlineAbilityEdit(box, `ability:nested:${JSON.stringify(identity)}`, title, rules, text);
  }

  function appendRuleEmphasis(block, text) {
    const marks = /\\([*_\\])|(?<!\*)(\*\*?)(?![\s*])(.+?)(?<![\s*])\2(?!\*)|(?<![\w_])(__?)(?![\s_])(.+?)(?<![\s_])\4(?![\w_])/g;
    let start = 0;
    for (const match of text.matchAll(marks)) {
      const [token, escaped, stars, starText, underscores, underscoreText] = match;
      block.append(text.slice(start, match.index),
        escaped ?? node((stars ?? underscores).length === 2 ? "strong" : "em", "", starText ?? underscoreText));
      start = match.index + token.length;
    }
    block.append(text.slice(start));
  }

  function renderRulesMarkdown(display, markdown) {
    display.replaceChildren();
    let paragraph;
    let list;
    const plainLines = [];
    for (const line of markdown.split(/\r?\n/)) {
      if (!line.trim() || /^ {0,3}(?:(?:_\s*){3,}|(?:-\s*){3,}|(?:\*\s*){3,})$/.test(line)) {
        if (line.trim()) display.append(node("hr"));
        paragraph = list = undefined;
        plainLines.push("");
        continue;
      }
      const item = /^ {0,3}(?:[-+*]|(\d{1,9})[.)])[ \t]+(.+)$/.exec(line);
      let block;
      if (item) {
        const tag = item[1] === undefined ? "ul" : "ol";
        if (list?.localName !== tag) {
          list = node(tag);
          if (tag === "ol") list.start = Number(item[1]);
          display.append(list);
        }
        block = node("li");
        list.append(block);
        paragraph = undefined;
      } else {
        if (!paragraph) {
          paragraph = node("p");
          display.append(paragraph);
        } else paragraph.append("\n");
        block = paragraph;
        list = undefined;
      }
      const inline = document.createDocumentFragment();
      appendRuleEmphasis(inline, item ? item[2] : line);
      plainLines.push(inline.textContent);
      block.append(inline);
    }
    return plainLines.join("\n");
  }

  function addInlineAbilityEdit(item, key, heading, originalRules, originalText, updateRules) {
    const originalTitle = heading.textContent;
    const titleKey = `title:${key}`;
    const title = node("input", "ability-inline-edit ability-inline-title");
    title.type = "text";
    title.maxLength = 120;
    title.setAttribute("aria-label", `Title for ${originalTitle}`);
    heading.classList.add("ability-inline-display");
    heading.after(title);

    const display = node("div", "feature-description ability-inline-display ability-custom-rules");
    const rulesInput = node("textarea", "ability-inline-edit ability-inline-rules");
    const hint = node("small", "ability-markdown-hint",
      "Markdown: **bold**, *italic*, - bullet, 1. numbered, or ___ on its own line for a divider.");
    rulesInput.rows = 3;
    rulesInput.maxLength = 4000;
    rulesInput.setAttribute("aria-label", `Rules for ${originalTitle}`);
    rulesInput.setAttribute("aria-description", hint.textContent);
    if (originalRules.length) originalRules[0].before(display, rulesInput, hint);
    else item.append(display, rulesInput, hint);
    for (const paragraph of originalRules) paragraph.classList.add("ability-inline-display");

    const reset = node("button", "school-button ability-inline-edit", "Restore original");
    reset.type = "button";
    reset.setAttribute("aria-label", `Restore original title and rules for ${originalTitle}`);
    const update = () => {
      const override = sheet[key];
      title.value = heading.textContent = sheet[titleKey] ?? originalTitle;
      rulesInput.value = override ?? originalText;
      const plainRules = renderRulesMarkdown(display, override ?? "");
      display.hidden = override === undefined;
      for (const paragraph of originalRules) paragraph.hidden = override !== undefined;
      reset.disabled = override === undefined && sheet[titleKey] === undefined;
      updateRules?.(override === undefined ? undefined : plainRules);
    };
    const commit = (fieldKey, value) => {
      writeSheet(fieldKey, value);
      update();
      refreshSheetText(item);
      updateActionControls.get(item)?.();
    };
    title.addEventListener("change", () => {
      const name = title.value.trim();
      commit(titleKey, name === originalTitle ? "" : name);
    });
    rulesInput.addEventListener("change", () => {
      const text = rulesInput.value.trim();
      commit(key, text === originalText.trim() ? "" : text);
    });
    reset.addEventListener("click", () => {
      delete sheet[titleKey];
      commit(key, "");
      title.focus();
    });
    item.append(reset);
    update();
  }

  function addSavedAbilityVisibility(item, name, key) {
    const visibilityKey = `hidden:${key}`;
    addAbilityVisibility(item, name, sheet[visibilityKey] === "yes",
      (hidden) => writeSheet(visibilityKey, hidden ? "yes" : ""));
  }

  function addAbilityVisibility(item, name, hidden, save) {
    const button = node("button", "school-button ability-visibility");
    button.type = "button";
    button.hidden = !overrideSheet;
    const update = () => {
      button.textContent = hidden ? "Reveal" : "Hide";
      button.setAttribute("aria-label", `${button.textContent} ${name}`);
      item.classList.toggle("ability-is-hidden", hidden);
      for (const child of item.children) {
        if (child !== button) child.inert = hidden;
      }
    };
    button.addEventListener("click", () => {
      hidden = !hidden;
      save(hidden);
      update();
      applyPlayFilter();
    });
    item.append(button);
    update();
  }

  function closeLevelGuide() {
    pendingLevel = 0;
    levelDraft = undefined;
    byId("my-new-features").replaceChildren();
    byId("my-level-guide").hidden = true;
    byId("my-sheet-status").textContent = "";
  }

  function capstoneChoices(final, values, changed) {
    const fields = ["capstoneFirst", "capstoneSecond"].map((key, index) => {
      const field = node("label", "character-feature-note", `${final.name}: ${index ? "second" : "first"} +1`);
      const select = node("select");
      select.dataset.featurePick = key;
      select.add(new Option("Choose a stat", ""));
      for (const stat of sheetRules.stats) select.add(new Option(stat, stat));
      select.value = values[key] || "";
      select.addEventListener("change", () => {
        values[key] = select.value;
        refreshOptions();
        changed?.();
      });
      field.append(select);
      return field;
    });
    function refreshOptions() {
      const [first, second] = fields.map((field) => field.querySelector("select"));
      for (const [select, other] of [[first, second], [second, first]]) {
        for (const option of select.options) option.disabled = Boolean(option.value && option.value === other.value);
      }
    }
    refreshOptions();
    return sheetGrid(...fields);
  }

  function markPendingChoices(container) {
    let remaining = 0;
    for (const control of container.querySelectorAll("select[data-feature-pick], input[data-feature-pick]")) {
      const field = control.closest("label");
      const isSelect = control.tagName === "SELECT";
      const available = !control.disabled && (!isSelect || [...control.options].some((option) => option.value && !option.disabled));
      const pending = available && (!control.value.trim() || (isSelect && control.selectedOptions[0]?.disabled));
      if (pending) remaining++;
      field.classList.toggle("feature-choice-pending", pending);
      let flag = field.querySelector(".feature-choice-flag");
      if (pending && !flag) {
        flag = node("span", "feature-choice-flag", "! Pick needed");
        field.append(flag);
      } else if (!pending) flag?.remove();
    }
    return remaining;
  }

  function previewLevel(focusKey) {
    const current = character();
    const subclass = pendingLevel === 3 ? byId("my-level-subclass").value : current.subclass;
    const old = new Set(currentFeatures(current).map((row) => JSON.stringify([row.level, row.subclass, row.name])));
    const next = { ...current, level: pendingLevel, subclass };
    const features = currentFeatures(next, levelDraft.featurePicks);
    const fresh = [...features, ...rules.automaticAbilities(classIndex[current.className], next).filter(({ level }) => level === pendingLevel)].filter((row, index, rows) =>
      rows.findIndex((other) => other.name === row.name && other.level === row.level) === index &&
      !old.has(JSON.stringify([row.level, row.subclass, row.name])));
    const container = byId("my-new-features");
    const choices = renderClassFeatures(next, features, classIndex[current.className], levelDraft, (row) =>
      fresh.includes(row));
    const automatic = node("ul", "character-feature-list");
    automatic.append(...fresh.filter((row) => !choices.shown.has(row)).map((row) => {
      const item = node("li", "", row.name);
      if (row.description) item.append(node("p", "character-note", row.description));
      return item;
    }));
    container.replaceChildren(choices.list);
    if (automatic.childElementCount) container.append(automatic);
    if (!fresh.length) container.append(node("p", "character-note", "No additional features listed at this level."));
    const final = sheetRules.capstone(fresh);
    if (final) container.append(capstoneChoices(final, levelDraft, updateLevelChoiceStatus));
    updateLevelChoiceStatus();
    if (focusKey) restoreSelectFocus([...container.querySelectorAll("select")].find((item) => item.dataset.featurePick === focusKey));
  }

  function updateLevelChoiceStatus() {
    const remaining = markPendingChoices(byId("my-new-features"));
    byId("my-level-choice-status").textContent = remaining
      ? `${remaining} feature ${remaining === 1 ? "choice" : "choices"} not chosen. You can finish ${remaining === 1 ? "it" : "them"} later in Feature Choices.` : "";
  }

  byId("my-level-up").addEventListener("click", () => {
    const { className, level } = character();
    if (!className || level >= 20) return;
    pendingLevel = level + 1;
    levelDraft = { featurePicks: { ...featurePicks }, capstoneFirst: sheet.capstoneFirst, capstoneSecond: sheet.capstoneSecond };
    byId("my-level-guide-title").textContent = `Level up to ${pendingLevel}`;
    byId("my-level-hp").value = sheet[`hp:${pendingLevel}`] ?? sheetTotals.advancementDie / 2;
    byId("my-level-roll-result").textContent = "The default is the flat HP increase. Roll or enter your own result.";
    byId("my-level-skill").replaceChildren(...skillOptions.map(([value, label]) =>
      new Option(value ? levelSkillLabel(value) : label, value)));
    byId("my-level-skill").value = sheet[`levelSkill:${pendingLevel}`] || "";
    const movable = Object.entries(sheetTotals.skills).filter(([, { total }]) => total >= 0);
    const move = byId("my-level-move-skill");
    move.replaceChildren(new Option("Keep current skills", ""), ...movable.sort(([a], [b]) => a.localeCompare(b))
      .map(([skill, { total }]) => new Option(`${skill} (${total})`, skill)));
    move.disabled = !movable.length;
    updateLevelSkillMove();
    const subclass = byId("my-level-subclass");
    subclass.replaceChildren(new Option("Choose later", ""));
    for (const option of subclassOptions(className, subclassSelect.value)) subclass.add(sourceOption(option, subclassSource(className, option)));
    subclass.value = subclassSelect.value;
    renderSubclassPicker(subclass, className);
    byId("my-level-subclass-field").hidden = pendingLevel !== 3;
    byId("my-level-guide").hidden = false;
    previewLevel();
    byId("my-level-guide-title").focus();
  });
  function levelSkillLabel(skill) {
    return `${skill} (${sheetTotals.skills[skill].total})`;
  }
  function updateLevelSkillMove() {
    const source = byId("my-level-move-skill").value;
    const target = byId("my-level-move-to");
    target.replaceChildren(new Option("Choose a skill", ""), ...skillOptions.filter(([value]) => value && value !== source)
      .map(([value]) => new Option(levelSkillLabel(value), value)));
    target.disabled = !source;
    target.required = Boolean(source);
  }
  byId("my-level-move-skill").addEventListener("change", updateLevelSkillMove);
  byId("my-level-subclass").addEventListener("change", (event) => {
    updateSubclassPreview(event.target, classSelect.value);
    previewLevel();
  });
  byId("my-level-roll").addEventListener("click", () => {
    const size = sheetTotals.advancementDie;
    const minimum = rules.hitDieMinimum(character(), size);
    const roll = () => Math.max(minimum, Math.floor(Math.random() * size) + 1);
    const first = roll(), second = roll();
    byId("my-level-hp").value = Math.max(first, second);
    byId("my-level-roll-result").textContent = `Rolled ${first} and ${second}; kept ${Math.max(first, second)}.`;
  });
  byId("my-level-cancel").addEventListener("click", () => {
    closeLevelGuide();
    byId("my-level-up").focus();
  });
  byId("my-level-apply").addEventListener("click", () => {
    const current = character();
    if (pendingLevel !== current.level + 1 || pendingLevel > 20 || !byId("my-level-hp").reportValidity()) return;
    const move = byId("my-level-move-skill").value;
    const destination = byId("my-level-move-to");
    if (move && !destination.reportValidity()) return;
    if (move && (!(sheetTotals.skills[move]?.total >= 0) || move === destination.value || !Object.hasOwn(sheetRules.skills, destination.value))) {
      byId("my-level-roll-result").textContent = "Choose a nonnegative skill and a different destination.";
      return;
    }
    const level = pendingLevel;
    const skill = byId("my-level-skill").value;
    sheet[`hp:${level}`] = String(sheetRules.number(byId("my-level-hp").value, sheetTotals.advancementDie / 2));
    if (skill) sheet[`levelSkill:${level}`] = skill;
    else delete sheet[`levelSkill:${level}`];
    if (move) sheet[`skillMove:${level}`] = `${move}|${destination.value}`;
    else delete sheet[`skillMove:${level}`];
    const subclass = level === 3 ? byId("my-level-subclass").value : current.subclass;
    for (const { dataset: { featurePick: key } } of byId("my-new-features").querySelectorAll("[data-feature-pick]")) {
      if (key === "capstoneFirst" || key === "capstoneSecond") {
        if (levelDraft[key]) sheet[key] = levelDraft[key];
        else delete sheet[key];
      } else if (Object.hasOwn(levelDraft.featurePicks, key)) {
        featurePicks[key] = levelDraft.featurePicks[key];
      }
    }
    closeLevelGuide();
    levelSelect.value = String(level);
    updateSubclass(subclass);
    render();
    autosave();
    byId("my-sheet-status").textContent = `Level ${level} applied.`;
    byId(level === 20 ? "my-sheet-title" : "my-level-up").focus();
  });
  function spellList(entries, decorateCard, describeSpell, priority) {
    const list = node("div", "character-spell-list");
    window.SpellbookCards.renderSpellGroups(list, entries.map(({ spell, state }) => ({
      spell, availability: state, description: describeSpell?.(spell)
    })), decorateCard, priority);
    return list;
  }

  function nestedHeading(title, cost) {
    const heading = node("div", "play-card-heading nested-option-heading");
    heading.append(title, node("span", "play-cost", cost));
    return heading;
  }

  function nestedChoice(identity, name, cost, meta, description, use, locked = false) {
    const box = node("li", "form-box feature-description");
    const heading = node("h4");
    const button = node("button", "form-choice", name);
    button.type = "button";
    button.disabled = locked;
    if (locked) button.dataset.locked = "";
    button.addEventListener("click", use);
    box.addEventListener("click", (event) => { if (!locked && !overrideSheet && cardClick(event)) use(event); });
    heading.append(button);
    box.append(nestedHeading(heading, cost));
    if (meta) box.append(node("p", "form-box-meta", meta));
    if (description) box.append(node("span", "form-rule", description));
    addNestedAbilityEdit(box, button, [...identity, name], ".form-rule");
    return box;
  }

  const heraldFor = (spell) => spell.source === "blue" && spell.name === "Natures Herald" ? window.NimbleBlueSpells.herald : undefined;

  function updateSpiritStatus(card) {
    const active = sheet.lifebindingSpirit === "yes";
    const status = card.querySelector(".spirit-summon-status");
    status.textContent = active ? "Summoned" : "Not summoned";
    status.classList.toggle("summoned", active);
    for (const button of card.querySelectorAll(".spirit-commands .form-choice:not([data-locked])")) button.disabled = !active;
  }

  function decorateLegends(card, casting) {
    const { level } = character();
    const capacity = level >= 7 ? 2 : 1;
    card.dataset.playMode = "exploration actions reactions";
    casting.dataset.reactions = "1 action · Exert";
    card.classList.add("legends-tale-card");
    const status = node("p", "spell-text");
    status.setAttribute("role", "status");
    const boxes = node("div", "form-boxes nested-spell-options");
    const details = card.querySelector(".spell-description");
    const activeNames = () => (sheet.summonedLegends || "").split("|").filter(Boolean);
    const legends = [...details.querySelectorAll(".legend-entry")].flatMap((box, index) => {
      if (level < (index < 2 ? 3 : index < 4 ? 7 : 11)) {
        box.remove();
        return [];
      }
      const title = box.querySelector(".legend-name");
      const name = title.textContent.replace(/\.$/, "");
      box.classList.replace("legend-entry", "form-box");
      const heading = nestedHeading(title, "1 action");
      box.prepend(heading);
      const costBadge = heading.lastElementChild;
      const controls = node("div", "legend-controls");
      const summon = node("button", "school-button", "Summon");
      const exert = node("button", "school-button", "Exert");
      const dismiss = node("button", "school-button", "Dismiss");
      const use = (mode) => {
        const active = activeNames();
        const cost = mode !== "dismiss" && inCombatTab() ? 1 : 0;
        const error = actionShortfall(cost);
        if (error) {
          status.textContent = error;
          return;
        }
        spendActions(cost);
        writeSheet("summonedLegends", (mode === "summon" ? [...active, name] : active.filter((entry) => entry !== name)).join("|"));
        renderActionPoints();
        update(` ${name} ${mode === "summon" ? "summoned" : mode === "exert" ? "exerted and dismissed" : "dismissed"}.`);
        (mode === "summon" ? dismiss : playMode === "reactions" ? card.querySelector("[role=status]") : summon).focus();
      };
      for (const [button, mode] of [[summon, "summon"], [exert, "exert"], [dismiss, "dismiss"]]) {
        button.type = "button";
        button.setAttribute("aria-label", `${button.textContent} ${name}`);
        button.addEventListener("click", () => use(mode));
      }
      controls.append(summon, exert, dismiss);
      box.append(controls);
      addNestedAbilityEdit(box, title, ["spell", "Legends Tale", name], "p.spell-text");
      boxes.append(box);
      return [{ name, box, costBadge, summon, exert, dismiss }];
    });
    status.tabIndex = -1;
    details.append(status, boxes);
    const update = (message = "") => {
      const active = activeNames();
      status.textContent = `${active.length}/${capacity} Legends summoned.${message}`;
      for (const { name, box, costBadge, summon, exert, dismiss } of legends) {
        const selected = active.includes(name);
        box.classList.toggle("legend-summoned", selected);
        costBadge.hidden = !inCombatTab();
        summon.disabled = selected || active.length >= capacity || playMode === "reactions";
        exert.disabled = !selected;
        dismiss.hidden = !selected;
      }
    };
    updateActionControls.set(card, update);
    update();
  }

  function decoratePlaySpell(card, spell, description, spirit) {
    const timing = sheetRules.spellTiming(spell);
    const useRules = sheetRules.spellUseTrackers(spell, description);
    card.dataset.playMode = timing.modes.join(" ");
    const casting = card.querySelector(".casting-time") || node("span", "casting-time");
    casting.classList.add("play-cost");
    const actions = (spell.casting_time || "").match(/^(\d+) actions?$/i);
    casting.dataset.exploration = casting.dataset.actions = actions
      ? sheetRules.actionCostLabel(actions[1]) : spell.casting_time || "";
    if (timing.modes.includes("reactions")) {
      const cost = sheetRules.actionCostLabel(sheetRules.spellActionCost(spell, "reactions"), "reaction");
      casting.dataset.reactions = spell.reactionMana !== undefined ? `${cost} (+${spell.reactionMana} mana)` : cost;
      if (!timing.modes.includes("actions")) casting.dataset.exploration = casting.dataset.reactions;
    }
    if (!casting.parentElement) card.querySelector(".spell-heading").append(casting);
    card.classList.add("play-spell-card");
    const spiritSpell = character().className === "Shepherd" && spell.name === "Lifebinding Spirit";
    card.classList.toggle("lifebinding-spirit-card", spiritSpell);
    if (spell.school === "Songweaver" && spell.name === "Legend’s Tale") {
      decorateLegends(card, casting);
      return;
    }
    if (spiritSpell) {
      const state = node("span", "spirit-summon-status");
      state.setAttribute("aria-live", "polite");
      card.querySelector(".spell-description").prepend(state);
    }
    const focus = equippedFocus();
    if (focus && weaponUpgrades(focus).length) {
      const propertyNotes = focusUpgrades(focus).filter((property) => property !== "Knowledgeful" && (property !== "Enhancer" || !spell.tier));
      const values = [`+${weaponUpgrades(focus).length} damage per target if this spell deals damage.`,
        ...propertyNotes.map((property) => `${property}: ${oakOptions.focusProperties[property]}`)];
      const details = node("details", "character-options play-focus-rules");
      details.append(node("summary", "", focus.name), node("p", "character-note", values.join(" ")));
      card.append(details);
    }
    const button = node("button", "play-cast-control", `Cast ${spell.name}`);
    const status = node("p", "play-cast-popup");
    status.setAttribute("role", "status");
    button.type = "button";
    let target;
    if (timing.modes.includes("reactions") &&
        sheetRules.spellActionCost(spell, "reactions", true) !== sheetRules.spellActionCost(spell, "reactions")) {
      const control = node("label", "blue-upcast", "Reaction target ");
      control.dataset.playMode = "reactions exploration";
      target = node("select");
      target.add(new Option("Another creature", "other"));
      target.add(new Option("Yourself (free reaction)", "self"));
      control.append(target);
      card.append(control);
    }
    let upcast;
    let variableActions;
    const variableCost = spell.casting_time?.match(/^(\d+)\+ actions?(?: \(max (\d+)\))?$/i);
    if (variableCost) {
      const control = node("label", "blue-upcast", "Casting actions ");
      control.dataset.playMode = "actions";
      variableActions = node("input");
      variableActions.type = "number";
      variableActions.required = true;
      variableActions.min = variableCost[1];
      variableActions.value = variableCost[1];
      if (variableCost[2]) variableActions.max = variableCost[2];
      variableActions.setAttribute("aria-label", `Casting actions for ${spell.name}`);
      control.append(variableActions);
      card.append(control);
    }
    if (spell.source === "blue" && (spell.tier > 0 || spell.is_utility)) {
      const max = rules.maxTier(character());
      const min = spell.tier;
      if (max > min) {
        const control = node("label", "blue-upcast", "Cast at tier ");
        upcast = node("select");
        upcast.setAttribute("aria-label", `Casting tier for ${spell.name}`);
        for (let tier = min; tier <= max; tier++) upcast.add(new Option(tier ? String(tier) : "Base (free)", String(tier)));
        control.append(upcast);
        card.append(control);
      }
    }
    let highlightTimer;
    let popupTimer;
    const feedback = (message, event, cast = false) => {
      clearTimeout(highlightTimer);
      clearTimeout(popupTimer);
      card.classList.toggle("play-spell-cast", cast);
      status.textContent = message;
      const bounds = card.getBoundingClientRect();
      const top = event.detail ? event.clientY - bounds.top + 10 : 10;
      status.style.top = `${Math.max(6, Math.min(top, card.clientHeight - status.offsetHeight - 6))}px`;
      if (cast) highlightTimer = setTimeout(() => card.classList.remove("play-spell-cast"), 650);
      popupTimer = setTimeout(() => { status.textContent = ""; }, cast ? 1800 : 3500);
    };
    const castSpell = (event) => {
      if (spirit && sheet.lifebindingSpirit === "yes") {
        feedback("Lifebinding Spirit is already summoned.", event);
        return;
      }
      const variable = playMode === "actions" && variableActions;
      if (variable && !variable.reportValidity()) return;
      const actionCost = variable ? variable.valueAsNumber :
        inCombatTab() ? (sheetRules.spellActionCost(spell, playMode, target?.value === "self") ?? 0) : 0;
      const payment = sheetRules.usePayment(cardLimits(card).filter(({ index }) => index === 0));
      const shortfall = actionShortfall(actionCost) || payment.error;
      if (shortfall) {
        feedback(`${spell.name}: ${shortfall}`, event);
        return;
      }
      const commitCast = (key, value) => {
        applyUsePayment(actionCost, payment.charged);
        if (spiritSpell) sheet.lifebindingSpirit = "yes";
        if (key) {
          writeSheet(key, String(value));
          refreshPlay();
        } else if (actionCost || payment.charged.length || spiritSpell) {
          autosave();
          renderActionPoints();
          refreshUseTrackers();
          if (spiritSpell) refreshPlay();
        }
      };
      const current = character();
      const mystic = mysticSelection(current);
      if (spell.hitDieCost) {
        const temporary = current.level >= 15 && sheet.encounter === "yes" ? Math.max(0, sheetRules.number(sheet.scarletHitDice)) : 0;
        const remaining = tracked("currentHitDice", sheetTotals.metrics["Hit Dice"].total);
        if (temporary + remaining < spell.hitDieCost) {
          feedback(`Not enough Hit Dice to cast ${spell.name} (${spell.hitDieCost} needed).`, event);
          return;
        }
        const spentTemporary = Math.min(temporary, spell.hitDieCost);
        sheet.scarletHitDice = String(temporary - spentTemporary);
        commitCast("currentHitDice", remaining - (spell.hitDieCost - spentTemporary));
        feedback(`Cast ${spell.name}: spent ${spell.hitDieCost} Hit Dice.`, event, true);
        return;
      }
      const isMysticSpell = Boolean(mystic.stat && spell.school === mystic.school && spell.tier <= oakOptions.tier(current.subclass, current.level));
      const castTier = upcast ? Number(upcast.value) : spell.tier;
      const baseCost = (playMode === "reactions" ? timing.reactionCost : spell.tier) + castTier - spell.tier;
      const favored = current.subclass === oakOptions.spellcaster && [
        [7, "Favored Spell", 1], [11, "Favored Spell (2)", 2], [15, "Favored Spell (3)", 3]
      ].some(([level, name, tier]) => current.level >= level && spell.tier === tier &&
        featurePicks[JSON.stringify([current.className, current.subclass, level, name])] === spell.name);
      const cost = Math.max(0, baseCost - Number(favored));
      if (current.className === "Conduit" && castTier > 0 && !isMysticSpell && sheet.conduitPayment === "currentHP") {
        const hpCost = rules.conduitCastingCost(current, castTier);
        const remaining = tracked("currentHP", sheetTotals.metrics["Max HP"].total);
        const extraMana = Math.max(0, cost - castTier);
        const mana = tracked("currentMana", manaPool(current)?.total ?? 0);
        if (extraMana > mana) {
          feedback(`Not enough mana to pay the ${extraMana} additional mana for ${spell.name}.`, event);
          return;
        }
        if (hpCost > remaining) {
          feedback(`Not enough HP to cast ${spell.name} (${hpCost} needed).`, event);
          return;
        }
        if (extraMana) sheet.currentMana = String(mana - extraMana);
        commitCast("currentHP", remaining - hpCost);
        feedback(`Cast ${spell.name}: spent ${hpCost} HP${extraMana ? ` and ${extraMana} mana` : ""}.`, event, true);
        return;
      }
      const pool = manaPool(current);
      if (current.className === "Shadowmancer" && !isMysticSpell && cost) {
        commitCast();
        feedback(`${spell.name}: track Pilfered Power separately. No mana was spent.`, event, true);
        return;
      }
      if ((pool?.label !== "Mana" || (pool.separateDice !== undefined && !isMysticSpell)) && cost) {
        commitCast();
        feedback(`${spell.name}: track the class-specific casting cost separately. No mana was spent.`, event, true);
        return;
      }
      const remaining = pool?.currentKey ? pool.total : pool ? tracked("currentMana", pool.total) : 0;
      if (cost && cost > remaining) {
        feedback(`Not enough mana to cast ${spell.name} (${cost} needed).`, event);
        return;
      }
      if (cost) commitCast(pool.currentKey || "currentMana", remaining - cost);
      else commitCast();
      feedback(`Cast Spell: ${spell.name}${castTier > spell.tier ? ` (tier ${castTier})` : ""}`, event, true);
    };
    let mendBox;
    const herald = heraldFor(spell);
    if (herald) {
      const boxes = node("ul", "form-boxes nested-spell-options");
      for (const [name, text] of herald.commands) {
        boxes.append(nestedChoice(["spell", spell.school, spell.name], name, "2 actions", "Shared once per turn", text,
          (event) => useByCard.get(card)(1, event, name)));
      }
      card.querySelector(".spell-description").append(boxes);
    }
    if (spirit) {
      const boxes = node("ul", "form-boxes nested-spell-options spirit-commands");
      for (const { name, actions, locked = false, description } of spirit.commands) {
        const use = (event) => {
          if (locked) return;
          if (sheet.lifebindingSpirit !== "yes") {
            feedback("Summon Lifebinding Spirit first.", event);
            return;
          }
          if (name === "Mend") {
            useByCard.get(card)(1, event);
            return;
          }
          const cost = inCombatTab() ? actions : 0;
          const shortfall = actionShortfall(cost);
          if (shortfall) {
            feedback(shortfall, event);
            return;
          }
          if (cost) {
            spendActions(cost);
            autosave();
            renderActionPoints();
          }
          feedback(actions ? "Harm: spirit attack." : `${name} Add Harm damage to your melee attack.`, event, true);
        };
        const meta = locked ? "Unlocks at level 5" : !actions ? "Part of a melee attack" : name === "Mend" ? "1 Mend use" : "";
        const box = nestedChoice(["spell", spell.school, spell.name], name,
          actions ? sheetRules.actionCostLabel(actions) : "No extra action", meta, description, use, locked);
        if (name === "Mend") mendBox = box;
        boxes.append(box);
      }
      const details = card.querySelector(".spell-description");
      details.append(boxes, ...spirit.options.map((text) => node("p", "spell-text", text)));
      for (const [label, text] of [["Flavor is Free", spirit.flavor], ["Rushed Attacks and My Companion?", spirit.rushed]]) {
        const note = node("p", "spell-text spirit-note");
        note.append(node("strong", "", label), text.slice(label.length));
        details.append(note);
      }
    }
    useByCard.set(card, (index, event, optionName) => {
      if (index === 0) {
        castSpell(event);
        return;
      }
      const [effect, , actions = 0] = useRules[index];
      if (spirit && sheet.lifebindingSpirit !== "yes") {
        feedback("Summon Lifebinding Spirit first.", event);
        return;
      }
      const cost = inCombatTab() ? actions : 0;
      const payment = sheetRules.usePayment(cardLimits(card).filter((limit) => limit.index === index));
      const shortfall = actionShortfall(cost) || payment.error;
      if (shortfall) {
        feedback(shortfall, event);
        return;
      }
      applyUsePayment(cost, payment.charged);
      autosave();
      renderActionPoints();
      refreshUseTrackers();
      feedback(`${optionName ?? effect}: marked one use.`, event, true);
    });
    card.addEventListener("click", (event) => {
      if (event.target === button || (!event.target.closest(".nested-spell-options") && cardClick(event))) castSpell(event);
    });
    card.prepend(button);
    card.append(status);
    addUseTrackers(card, ["spell", spell.school, spell.name], useRules, undefined, mendBox);
    if (spiritSpell) updateSpiritStatus(card);
  }

  function render() {
    const current = character();
    const { className } = current;
    renderOakSettings(current);
    renderBlueSettings(current);
    output.replaceChildren();
    spellOutput.replaceChildren();
    spellChoicesOutput.replaceChildren();
    featureChoices.replaceChildren();
    byId("my-choices-summary").textContent = "Feature Choices";
    byId("my-choices-summary").classList.remove("feature-choice-pending");
    byId("my-prompt").hidden = Boolean(className);
    const data = classIndex[className];
    const features = currentFeatures(current);
    renderSheet(current, features);
    if (data) renderClassFeatures(current, features, data);
    renderPlayMode();
    refreshSheetText();
  }

  function renderClassFeatures(current, features, data, draft, include = () => true) {
      const { className, subclass, level } = current;
      const values = draft ? draft.featurePicks : featurePicks;
      const spellthiefSchool = values[JSON.stringify([className, subclass, 3, "Spellthief School"])];
      const conduitKey = JSON.stringify([className, "", 1, "Innate Spellcasting"]);
      const conduitSchools = className === "Conduit" ? [...new Set([values[conduitKey], values[`${conduitKey}:1`]].filter(Boolean))] : [];
      const shamanKey = JSON.stringify([className, "", 1, "Soulcaster"]);
      const lunarKey = JSON.stringify([className, subclass, 3, "Lunar Knowledge"]);
      const shamanSchools = className === "Shaman" ? [...new Set([
        "Summon", values[shamanKey], ...(level >= 3 ? [values[lunarKey]] : [])
      ].filter(Boolean))] : [];
      const { school: mysticSchool } = mysticSelection(current, values);
      const extraSchool = sheet.oakExtraSchool;
      const blueChoices = blueRules.spellChoices(current, rules.classTier(current), values, blueSpells);
      const coreChoices = rules.coreSchoolPicks(current, values);
      const { songSchool } = coreChoices;
      const droppedSchool = values[JSON.stringify([className, subclass, 3, "Dropout"])];
      const spellCharacter = { ...current, ...coreChoices, spellthiefSchool, conduitSchools, shamanSchools, mysticSchool, extraSchool,
        droppedSchool, mysticTier: oakOptions.tier(subclass, level), blueSchools: blueChoices.schools, blueSpells: blueChoices.spells };
      const oakEnabled = sourceVisible(homebrew.oak);
      const spellthief = homebrew.isSpellthief(current);
      const visibleOak = oakEnabled || Object.hasOwn(oakClasses, className) || mysticSchool || extraSchool ?
        [...oakSpells.spells, ...oakClasses.Shaman.catalogs.Desummon] : spellthief
        ? oakSpells.spells.filter(({ school }) => school === spellthiefSchool) : subclass === homebrew.illusionist
        ? oakSpells.spells.filter(({ school }) => school === "Summon") : [];
      const entries = [...spells, ...visibleOak, ...(blueRules.usesBlue(current) ? blueSpells : [])].flatMap((spell) => {
          const state = rules.availability(spell, spellCharacter);
        return state ? [{ spell, state }] : [];
      });
      if (subclass === homebrew.scarletSage && level >= 3) entries.push({ spell: homebrew.bloodSpells[0], state: "known" });
      const selectedOptions = [];
      const upgradeSlots = [];
      const automatic = rules.automaticAbilities(data, current);
      if (className === "Engineer" && subclass === "Ingenious Alchemist" && level >= 3) {
        const firstKit = values[JSON.stringify([className, "", 1, "Kit Training (1)"])];
        const alchemistKits = ["Med Kit", "Elixir Gun"];
        if (alchemistKits.includes(firstKit)) {
          const kit = data.catalogs["Weapon Kits"].find(({ name }) => name === alchemistKits.find((name) => name !== firstKit));
          automatic.push({ ...kit, level: 3, source: "Elixir Savant" });
        }
      }
      const replacedByAbility = new Set(automatic.filter(({ name }) =>
        ["Psionic Strike", "Thunder Gauntlets"].includes(name)).map(({ name }) => name));
      const knownFeatures = [...features.filter((feature) => !feature.choice).map(({ name }) => name),
        ...automatic.filter(({ source }) => !["Pestilential Reign", "Chimeric Sovereign"].includes(source)).map(({ name }) => name)];
      const optionRows = (beforeLevel = Infinity) => {
        const { duplicates } = rules.resolveFeaturePicks(selectedOptions, values, knownFeatures);
        return selectedOptions.flatMap(({ feature, storedKey, options }) => {
          const pick = options.get(values[storedKey]);
          return pick && feature.level <= beforeLevel && !duplicates.includes(storedKey)
            ? [{ ...pick, level: feature.level, subclass: feature.subclass, source: feature.replacement || feature.name }] : [];
        });
      };
      function updateChoiceStatus() {
        if (draft) {
          updateLevelChoiceStatus();
          return;
        }
        const remaining = markPendingChoices(featureChoices);
        const button = byId("my-choices-summary");
        button.textContent = remaining ? `Feature Choices (${remaining} not chosen)`
          : `Feature Choices · ${count} ${count === 1 ? "option" : "options"}${subclassSelect.disabled ? "" : ` · ${subclassLabel}`}`;
        button.classList.toggle("feature-choice-pending", remaining > 0);
      }
      function refreshFeaturePicks() {
        const { claimed, duplicates } = rules.resolveFeaturePicks(selectedOptions, values, knownFeatures);
        for (const { feature, storedKey, options, select, explanation, custom } of selectedOptions) {
          for (const item of select.options) {
            const option = options.get(item.value);
            if (!option) continue;
            item.disabled = !option.repeatable && claimed.has(option.name) && claimed.get(option.name) !== storedKey;
            const spell = option.spell;
            const label = spell ? `${option.name} (${spell.hitDieCost ? `${spell.hitDieCost} HD` : spell.tier ? `tier ${spell.tier}` : spell.is_utility ? "utility spell" : "cantrip"})` : option.name;
            markOption(item, item.disabled ? `${label} (already learned)` : label,
              spell ? spell.source : subclassSource(className, feature.subclass));
          }
          const value = values[storedKey];
          select.value = !duplicates.includes(storedKey) && (options.has(value) || value === "__custom") ? value : "";
          const pick = options.get(select.value);
          explanation.textContent = pick?.description || pick?.spell?.description || "";
          explanation.hidden = !explanation.textContent;
          if (custom) custom.hidden = select.value !== "__custom";
        }
        if (!draft) updateChoiceStatus();
      }
      const spellChoices = new Map();
      const unlocked = node("div", "ability-categories");
      const unlockedSection = heading("Unlocked class features", unlocked);
      if (!draft) output.append(unlockedSection);
      function renderAbilities() {
        unlocked.replaceChildren();
        const resource = rules.secondaryResource(current);
        if (resource?.combatRule) {
          const section = node("section", "ability-category");
          const list = node("ul", "character-feature-list");
          const item = node("li");
          item.append(node("strong", "ability-name", resource.combatRule), node("p", "feature-description", resource.value));
          tagPlayAbility(item, [resource], ["actions", "reactions"]);
          list.append(item);
          section.append(node("h3", "", "Combat rules"), list);
          unlocked.append(section);
        }
        const selected = optionRows().filter(({ description }) => description)
          .map((row) => ({ ...row, category: /^Savage Arsenal\b/.test(row.source) ? "Attacks & combat actions" : featureCategory(row) }));
        const uniquePicks = selected.filter((item, index) => selected.findIndex((other) =>
          other.name === item.name && other.page === item.page && other.description === item.description) === index);
        const granted = automatic.filter((row) => !uniquePicks.some((pick) => pick.name === row.name));
        const upgrades = upgradeSlots.map(({ select, options }) => options.get(select.value)).filter(Boolean);
        const groups = groupFeatures([...features.filter((f) => (!f.choice && !replacedByAbility.has(f.name)) ||
          rules.hasOngoingChoiceRules(f)), ...uniquePicks, ...granted]
          .sort((a, b) => a.level - b.level), className);
        const featureTerms = rules.direbeastForms(current);
        const appendOptionRules = (parent, options) => {
          for (const { name, description } of options) {
            const line = node("p", "feature-description");
            line.append(node("strong", "", `${name}: `));
            appendFeatureText(line, description, featureTerms);
            parent.append(line);
          }
        };
        const sharedOptions = { "Menu Potions": "menuPotions", Blessings: "blessingUses" };
        const sharedCategory = ({ rows }) => {
          const source = rows[0].source?.replace(/ \(\d+\)$/, "");
          if (className === "Homebrewer" && source === "Menu Potions") return "Menu Potions";
          if (className === "Shaman" && source === "Bless") return "Blessings";
        };
        for (const category of ["Attacks & combat actions", "Menu Potions", "Blessings", "Reactions", "Utility & support", "Passives & upgrades", "Progression"]) {
          const items = groups.filter((group) => (sharedCategory(group) ?? featureCategory(group.rows[0])) === category);
          if (!items.length) continue;
          const section = node("section", "ability-category");
          const grouped = Object.hasOwn(sharedOptions, category);
          const list = node("ul", "character-feature-list");
          for (const { name, rows } of items) {
            const source = rows.find((row) => row.source)?.source;
            const item = node("li", source ? "arsenal-feature" : "");
            item.append(node("strong", "ability-name", name));
            if (source) item.append(node("span", "keyword-badge arsenal-badge", source.replace(/ \(\d+\)$/, "")));
            const surgeRevision = className === "Mage" && name === "Elemental Surge" && sheet.oakMageMana === "surge";
            const summary = (surgeRevision ? [["Oak rework · PDF page 42",
              `At Initiative, regain WIL + ${current.level >= 17 ? 3 : current.level >= 10 ? 2 : 1}d4 mana. Unspent mana from this feature expires at the end of combat.`]]
              : null) || rules.abilityUpgradeSummary(className, name, features) ||
              (rows[0].subclass || source ? null : rules.featureSummary(current, name, rows));
            const consolidated = summary || (rows.length > 1
              ? [...new Set(rows.map((row) => row.description).filter(Boolean))].map((text) => ["", text])
              : null);
            const progression = consolidated ? node("details", "ability-progression") : item;
            const sharedPool = {
              "Menu Potions": "menuPotions", Bless: "blessingUses", Trickshot: "trickshotUses", Arsenal: "arsenalUses"
            }[source?.replace(/ \(\d+\)$/, "")];
            const blessing = sharedPool === "blessingUses";
            const toolbeltCosts = rows.find((row) => row.toolbeltCost > 0);
            const showFormBoxes = className === "Stormshifter" && name === "Beastshift" && !rows[0].subclass;
            const spendsScraps = className === "Engineer" && toolbeltCosts && !["Gadget Rules", "Turret Rules"].includes(name);
            const gadget = spendsScraps && toolbeltCosts.enhancedToolbeltCost;
            const gadgetText = gadget ? toolbeltCosts.description.match(/^(.*?)\s+Enhanced:\s+(.*?)\s+Passive:\s+(.*)$/s) : null;
            const resourceCost = {
              menuPotions: "1 Potion", blessingUses: "1 Blessing use", trickshotUses: "1 Trickshot charge", arsenalUses: "1 Arsenal use"
            }[sharedPool] || (spendsScraps && !gadget
              ? `${toolbeltCosts.toolbeltCost} ${toolbeltCosts.toolbeltCost === 1 ? "scrap" : "scraps"}` : "");
            const resource = sharedPool ? () => {
              const [label, key, max] = oakResources(character()).find(([, key]) => key === sharedPool);
              const remaining = tracked(key, max);
              if (!remaining) return { error: `No ${label.toLowerCase()} remaining.` };
              if (blessing && sheet[blessingRoundKey]) return { error: "A Blessing has already been used this round." };
              return { changes: { [key]: String(remaining - 1), ...(blessing ? { [blessingRoundKey]: "1" } : {}) } };
            } : spendsScraps ? (enhanced) => {
              const cost = enhanced ? toolbeltCosts.enhancedToolbeltCost : toolbeltCosts.toolbeltCost;
              const { remaining } = engineerScraps();
              if (remaining < cost) return { error: `${name} needs ${cost} Toolbelt scraps; ${remaining} left.` };
              return { changes: { toolbeltScraps: String(remaining - cost) } };
            } : undefined;
            if (consolidated) {
              for (const [label, text] of consolidated) {
                if (showFormBoxes && label === "Beastshift") continue;
                const line = node("p", "feature-description");
                if (label) line.append(node("span", "keyword-badge", label), document.createTextNode(" "));
                appendFeatureText(line, text, featureTerms);
                item.append(line);
              }
              if (showFormBoxes) {
                item.append(formBoxes(rows[0].description, featureTerms, item));
              }
              progression.append(node("summary", "", "Original features by level"));
              item.append(progression);
            }
            for (const row of rows) {
              const detail = node("div", "ability-rule");
              detail.append(node("span", "keyword-badge", `Level ${row.level}`));
              if (row.activation) detail.append(node("span", "keyword-badge", row.activation));
              if (row.formRank) detail.append(node("span", "keyword-badge",
                `${row.formRank} · ${row.burstCost} ${row.burstCost === 1 ? "Burst" : "Bursts"} of Speed`));
              if (consolidated || row.name !== name) detail.append(node("strong", "", ` ${row.name}`));
              detail.append(node("small", "", ` · ${row.sourceLabel || row.source || row.subclass || className} · PDF page ${row.page}`));
              if (row.description && (!gadgetText || row !== toolbeltCosts)) {
                const line = node("p", "feature-description");
                appendFeatureText(line, row.description, featureTerms);
                detail.append(line);
              }
              for (const upgrade of upgrades.filter(({ target }) => target === row.name)) {
                const line = node("p", "feature-description");
                line.append(node("strong", "", `Upgrade: ${upgrade.upgrade}. `), document.createTextNode(upgrade.description));
                detail.append(line);
              }
              progression.append(detail);
            }
            for (const row of rows.filter(({ extendsChoice }) => extendsChoice && extendsChoice !== "Chimeric Boon")) {
              const options = node("details", "ability-progression");
              options.append(node("summary", "", `Options for ${row.extendsChoice}`));
              appendOptionRules(options, data.catalogs[row.catalog]);
              item.append(options);
            }
            const key = `ability:class:${JSON.stringify([className, rows[0].subclass, name])}`;
            if (gadget) {
              const boxes = node("ul", "form-boxes nested-spell-options");
              for (const [index, cost] of [[1, toolbeltCosts.toolbeltCost], [2, toolbeltCosts.enhancedToolbeltCost]]) {
                const label = index === 1 ? "Standard" : "Enhanced";
                const box = nestedChoice(["class", className, rows[0].subclass, name], label, toolbeltCosts.activation,
                  `${cost} ${cost === 1 ? "scrap" : "scraps"}`, gadgetText?.[index],
                  (event) => useByCard.get(item)(undefined, event, index === 2));
                box.querySelector("button").setAttribute("aria-label", `${label} ${name}`);
                boxes.append(box);
              }
              item.append(boxes);
              if (gadgetText) {
                const passive = node("p", "feature-description");
                passive.append(node("strong", "", "Passive: "), gadgetText[3]);
                item.append(passive);
              }
            }
            const learnedBoon = rows.some(({ source }) => /\bBoons?(?: \(\d+\))?$/.test(source));
            tagPlayAbility(item, rows, undefined, false, {
              forms: showFormBoxes, explicit: Boolean(gadget), resource, resourceCost,
              additionalMode: blessing || sharedPool === "trickshotUses" ? "actions"
                : learnedBoon || rows.some(({ extendsChoice }) => extendsChoice) ? "exploration" : undefined
            });
            const useRules = consolidated ?? rows.map(({ name: rowName, description, activation }) =>
                [rowName === name ? "" : rowName, [activation, description].filter(Boolean).join(". ")]);
            addAbilityEdit(item, key, ["class", className, rows[0].subclass, name], useRules);
            addSavedAbilityVisibility(item, name, key);
            list.append(item);
          }
          section.append(node("h3", "", category));
          if (grouped) {
            const pool = node("p", "form-box-meta shared-pool-status");
            pool.dataset.optionPool = sharedOptions[category];
            section.append(pool);
          }
          section.append(list);
          unlocked.append(section);
        }
        unlockedSection.hidden = !unlocked.childElementCount;
        applyPlayFilter();
        refreshSharedOptions();
        refreshSheetText();
      }
      function rerenderPick(key) {
        if (draft) {
          previewLevel(key);
          return;
        }
        render();
        restoreSelectFocus([...featureChoices.querySelectorAll("select")].find((item) => item.dataset.featurePick === key));
      }
      const shown = new Set();
      const makeFeatureList = (items) => {
        const list = node("ul", "character-feature-list");
        const applied = new Set();
        for (const f of items) {
          const listed = choiceOptions(f, data, entries, current).some((option) => option.description);
          const item = node("li", listed ? "arsenal-feature" : "");
          item.dataset.unlockLevel = String(f.level);
          item.append(node("span", "keyword-badge", `Level ${f.level}`), node("strong", "", ` ${f.name}`),
            node("small", "", ` · ${f.sourceLabel || f.subclass || className} · PDF page ${f.page}`));
          if (listed) item.append(document.createTextNode(" "), node("span", "keyword-badge arsenal-badge", "Ability choice"));
          if (f.description) item.append(node("p", "feature-description", f.description));
          // Keep existing feature-pick keys when a feature moves or is renamed.
          const pickLevel = f.name === "Honorable Gambits" && f.level === 4 ? 3
            : className === "Conduit" && f.name === "Oddities (2)" ? 6 : f.level;
          const key = className === "Conduit" && f.name === "Sorcerous" ? conduitKey
            : JSON.stringify([className, f.subclass, pickLevel, f.name]);
          if (f.name === "Constant Tinkering" || f.name === "Aetheric Infusions (2)") {
            const pool = rules.upgradeOptions(f, [...automatic, ...optionRows(f.level)], applied);
            const options = new Map(pool.map((option) => [option.name, option]));
            const label = node("label", "character-feature-note");
            label.append(node("span", "", `Choose an upgrade for ${f.name} (level ${f.level})`));
            const select = node("select");
            select.dataset.featurePick = key;
            select.add(new Option(pool.length ? "No upgrade selected" : "No eligible upgrades", ""));
            for (const name of options.keys()) select.add(new Option(name, name));
            select.value = options.has(values[key]) ? values[key] : "";
            select.disabled = !pool.length;
            if (select.value) applied.add(select.value);
            select.addEventListener("change", () => {
              values[key] = select.value;
              if (!draft) autosave();
              rerenderPick(key);
            });
            label.append(select);
            item.append(label);
            if (select.value) item.append(node("p", "feature-description", options.get(select.value).description));
            upgradeSlots.push({ select, options });
          } else if (f.choice || f.name === "Shieldstorm") {
            if (f.name === "Shieldstorm") {
              const grant = rules.shieldstormGrant(data, optionRows(f.level));
              if (grant) {
                automatic.push(grant);
                knownFeatures.push(grant.name);
                if (include(f)) {
                  list.append(item);
                  shown.add(f);
                }
                continue;
              }
            }
            const text = f.description || "";
            const availableOptions = choiceOptions(f, data, entries, current);
            const coreSchoolChoice = rules.coreSchoolOptions(className, f.name).length > 0;
            const two = /(?:^|[.!?]\s+)Choose 2\b/i.test(text);
            const spellOptions = (filter) => spells.filter((spell) => !Object.hasOwn(rules.classes, spell.school) && filter(spell))
              .map((spell) => ({ name: spell.name, spell }));
            const spellPair = (school) => [
              spellOptions((spell) => spell.school === school && !spell.is_utility && spell.tier === 0),
              spellOptions((spell) => spell.school === school && spell.tier > 0 && spell.tier <= rules.maxTier({ ...current, level: f.level }))
            ];
            const avatarOptions = () => spellOptions((spell) => spell.tier > 0 && ["Fire", "Ice", "Lightning", "Wind", "Earth"].includes(spell.school));
            const spec = f.choiceSpec;
            const fromKnownSchools = (spell) => spell.is_utility && (spell.school === mysticSchool ||
              entries.some((entry) => entry.spell.school === spell.school && entry.state === "known"));
            const favored = f.subclass === oakOptions.spellcaster && /^Favored Spell\b/.test(f.name);
            const pools = f.blueChoice ? Array.from({ length: f.blueChoice.count }, () =>
              f.blueChoice.schools?.map((name) => ({ name })) ||
              blueSpells.filter(f.blueChoice.filter).map((spell) => ({ name: spell.name, spell })))
              : f.subclass === oakOptions.martial && f.name === "Frontliner"
              ? [oakOptions.frontliner.map((name) => ({ name }))]
              : f.subclass === oakOptions.spellcaster && f.name === "Mystic Arts"
              ? [oakSchoolOptions, ["INT", "WIL"].map((name) => ({ name }))]
              : f.subclass === oakOptions.spellcaster && f.name === "Mystic Utility"
              ? [[...spells, ...visibleOak].filter(fromKnownSchools).map((spell) => ({ name: spell.name, spell }))]
              : favored ? [entries.filter(({ spell, state }) => spell.tier === ({ 7: 1, 11: 2, 15: 3 })[f.level] && state === "known")
                .map(({ spell }) => ({ name: spell.name, spell }))]
              : spec?.kind === "catalog"
              ? Array.from({ length: spec.count }, () => data.catalogs[spec.catalog])
              : spec?.kind === "weapon" && spec.melee
              ? Array.from({ length: spec.count }, () => sheetRules.meleeProficiencyWeapons().map((name) => ({ name })))
              : spec?.kind === "school"
              ? Array.from({ length: spec.count }, () => (spec.options
                ? spec.options.filter((name) => name !== values[shamanKey]).map((name) => ({ name })) : oakSchoolOptions))
              : spec?.kind === "utility" && spec.anySchool
              ? Array.from({ length: spec.count }, () => [...spells, ...visibleOak,
                ...(sourceVisible(homebrew.blue) ? blueSpells : [])].filter((spell) => spell.is_utility)
                .map((spell) => ({ name: spell.name, spell })))
              : spec?.kind === "utility"
              ? (level < 14 ? shamanSchools.map((school) => [...spells, ...visibleOak].filter((spell) => spell.is_utility && spell.school === school)
                .map((spell) => ({ name: spell.name, spell }))) : [])
              : f.subclass === homebrew.illusionist && f.name === "Dropout"
              ? [[...new Set(["Wind", ...(blueRules.usesBlue(current) ? blueChoices.schools : [songSchool].filter(Boolean))])]
                .map((name) => ({ name, repeatable: true }))]
              : f.subclass === homebrew.scarletSage && /^Blood Magic\b/.test(f.name)
              ? Array.from({ length: 2 }, () => homebrew.bloodSpells.slice(1).map((spell) => ({ name: spell.name, spell })))
              : className === "Conduit" && f.name === "Incomprehensible"
              ? [Object.keys(sheetRules.skills).map((name) => ({ name }))]
              : className === "Virtuoso" && /^Panache\b/.test(f.name)
              ? Array.from({ length: f.level === 4 ? Math.max(1, Math.min(virtuoso.panache.length,
                sheetRules.derived({ ...current, level: 4 }, sheet, features.filter(({ level }) => level <= 4), values).stats.WIL.total)) : 1 },
                () => virtuoso.panache)
              : f.subclass === virtuoso.lightning && /^Static\b/.test(f.name)
              ? [spellOptions((spell) => spell.school === "Lightning" && spell.is_utility)]
              : f.subclass === homebrew.spellthief && f.name === "Spellthief School"
              ? [["Fire", "Ice", "Lightning", "Wind", "Radiant", "Necrotic",
                ...oakSpells.selectableSchools.filter((school) => oakEnabled || school === spellthiefSchool)].map((name) => ({ name }))]
              : f.subclass === homebrew.spellthief && /^Trickster/.test(f.name)
              ? (spellthiefSchool ? [[...spells, ...visibleOak].filter((spell) =>
                spell.school === spellthiefSchool && spell.is_utility).map((spell) => ({ name: spell.name, spell }))] : [])
              : /invention and 1 new gadget/i.test(text)
              ? [rules.artificerCatalog(data, "Eureka!"), rules.artificerCatalog(data, "Gadgets")]
              : /^Master of Twilight/.test(f.name)
                ? [subclass === "The Forge (story)" ? "Fire" : "Necrotic", "Radiant"]
                  .map((school) => spellOptions((spell) => spell.school === school && spell.is_utility))
                : /^Deep Knowledge/.test(f.name) ? [
                    spellOptions((spell) => !spell.is_utility && spell.tier <= Number(text.match(/tier (\d+)/i)[1])),
                    spellOptions((spell) => spell.is_utility)
                  ]
                : f.name === "At Any Cost" ? spellPair("Necrotic")
                : f.name === "Tempest Mage" ? spellPair("Wind")
                : f.name === "Electrical Dedication" ? [spellOptions((spell) => spell.school === "Fire" && !spell.is_utility && spell.tier <= rules.maxTier({ ...current, level: f.level }))]
                : f.name === "Power Surge (2)" ? [spellOptions((spell) => spell.school === "Wind" && !spell.is_utility && spell.tier <= rules.maxTier({ ...current, level: f.level }))]
                : f.name === "Elemental Avatar" ? Array.from({ length: 3 }, avatarOptions)
                : f.name === "Mighty Avatar" ? [avatarOptions()]
                : /^I Know Just the Song/.test(f.name) ? ["Wind", songSchool]
                    .filter((school) => school && (subclass !== homebrew.illusionist || school !== droppedSchool))
                    .map((school) => spellOptions((spell) => spell.school === school && spell.is_utility))
                : f.name === "A “People“ Person" ? [availableOptions, availableOptions]
                : two ? [availableOptions, availableOptions] : [availableOptions];
            for (const [slot, candidates] of pools.entries()) {
              let pool = candidates;
              const storedKey = slot === 0 ? key : `${key}:${slot}`;
              const spellOnly = pool.length && pool.every((option) => option.spell);
              if (spellOnly) {
                if (!favored && !f.blueChoice) pool = pool.filter(({ spell }) => rules.availability(spell, current) !== "known" &&
                  spell !== utilities.get(backgroundSpell.value));
                if (!pool.length) continue;
                if (!draft && !favored) {
                  const choice = { feature: f, storedKey, spells: pool.map(({ spell }) => spell) };
                  for (const spell of choice.spells) {
                    if (!spellChoices.has(spell)) spellChoices.set(spell, []);
                    spellChoices.get(spell).push(choice);
                  }
                }
              }
              const label = node("label", "character-feature-note");
              label.append(node("span", "", `Your pick${pools.length > 1 ? ` ${slot + 1}` : ""} for ${f.name} (level ${f.level})`));
              const select = node("select");
              const options = new Map(pool.map((option) => [option.name, option]));
              if (f.name === "A “People“ Person" && !availableOptions.length) {
                const input = node("input");
                input.maxLength = 120;
                input.dataset.featurePick = storedKey;
                input.value = values[storedKey] ?? "";
                input.addEventListener("input", () => {
                  values[storedKey] = input.value;
                  if (!draft) autosave();
                  updateChoiceStatus();
                });
                label.append(input);
                item.append(label);
                continue;
              }
              select.dataset.featurePick = storedKey;
              select.add(new Option("Not selected", ""));
              for (const name of options.keys()) select.add(new Option(name, name));
              let custom;
              if (!f.replacement && !spec && !f.catalog && !f.blueChoice && !spellOnly && !coreSchoolChoice && !["Spellthief School", "Sorcerous", "Dropout", "Incomprehensible",
                "Frontliner", "Mystic Arts", "Mystic Utility"].includes(f.name)) {
                select.add(new Option("Other", "__custom"));
                custom = node("label", "character-feature-note", "Custom choice notes");
                const text = node("textarea");
                const noteKey = `${storedKey}:note`;
                text.rows = 2;
                text.maxLength = 1000;
                text.dataset.featurePick = noteKey;
                text.value = values[noteKey] ?? "";
                text.addEventListener("input", () => {
                  values[noteKey] = text.value;
                  if (!draft) autosave();
                });
                custom.append(text);
              }
              const explanation = node("p", "feature-description");
              selectedOptions.push({ feature: f, options, storedKey, select, explanation, custom });
              select.addEventListener("change", () => {
                const value = select.value;
                if (select.selectedOptions[0]?.disabled) {
                  refreshFeaturePicks();
                  return;
                }
                const { duplicates } = rules.resolveFeaturePicks(selectedOptions, values, knownFeatures);
                if (!draft) for (const duplicate of duplicates) delete values[duplicate];
                values[storedKey] = value;
                if (draft) {
                  rerenderPick(storedKey);
                  return;
                }
                autosave();
                if (spellOnly || f.replacement || f.blueChoice || coreSchoolChoice || ["school", "weapon"].includes(spec?.kind) || spec?.catalog === "Beast Form" ||
                  (className === "Engineer" && f.level === 1 && f.name === "Kit Training (1)") ||
                  (className === "Virtuoso" && f.level === 4 && f.name === "Key Stat Increase") ||
                  /^(?:Eureka!|Powerful Mind)/.test(f.name) ||
                  ["Beastmaster Companion", "Spellthief School", "Sorcerous", "Dropout", "Frontliner", "Mystic Arts"].includes(f.name)) {
                  rerenderPick(storedKey);
                  return;
                }
                refreshFeaturePicks();
                if (/(?:key|secondary) stat/i.test(f.name)) renderSheet(current, features, true);
                renderAbilities();
              });
              label.append(select);
              item.append(label, explanation);
              if (custom) item.append(custom);
            }
          }
          if (include(f)) {
            list.append(item);
            shown.add(f);
          }
        }
        return list;
      };
      const choices = features.filter((f) => (f.choice && f.name !== "Hexbinder Subclass" &&
        !(subclass === "Fang & Claw" && f.level >= 15 && /^Chimeric Boon/.test(f.name))) ||
        ["Aetheric Infusions (2)", "Shieldstorm"].includes(f.name));
      const subclassLabel = subclass || "Choose subclass";
      const list = makeFeatureList(choices);
      const final = sheetRules.capstone(features);
      const count = choices.length + Number(Boolean(final));
      if (!draft) {
        if (choices.length) featureChoices.append(list);
        if (final) featureChoices.append(capstoneChoices(final, sheet, () => {
          autosave();
          updateChoiceStatus();
          renderSheet(current, features, true);
        }));
      }
      const appliedUpgrades = new Set(upgradeSlots.map(({ select }) => select.value).filter(Boolean));
      for (const { select } of upgradeSlots) {
        for (const option of select.options) {
          if (option.value && option.value !== select.value && appliedUpgrades.has(option.value)) option.disabled = true;
        }
      }
      refreshFeaturePicks();
      if (draft) return { list, shown };
      renderAbilities();
      const notes = node("div", "class-sheet-notes");
      for (const note of data.notes) {
        if (note.level > level) continue;
        const card = node("aside", "class-sheet-note");
        const description = note.name === "Making Your Own People"
          ? "With GM approval, create your own people in place of the defaults: one combat ally with damage that scales by level, one out-of-combat helper, one narrative contact, and one who provides occasional utility."
          : note.description;
        card.append(node("span", "keyword-badge", "Class note"), node("strong", "", ` ${note.name}`),
          node("p", "feature-description", description),
          node("small", "", `PDF page ${note.page}`));
        notes.append(card);
      }
      if (notes.childElementCount) {
        const hints = node("section", "class-sheet-hints");
        hints.append(node("h3", "", "Class sheet notes & hints"), notes);
        output.append(hints);
      }

      const originSpell = utilities.get(backgroundSpell.value);
      const focus = equippedFocus();
      const focusSpell = focusUpgrades(focus).includes("Knowledgeful")
        ? [...spells, ...oakSpells.spells, ...blueSpells].find((spell) => catalogKey(spell) === focus.focusSpell) : null;
      if (entries.length || spellChoices.size || originSpell || focusSpell) {
        const keyFor = (spell) => JSON.stringify([className, subclass, ...(spell.source === "blue" ? ["blue"] : []), spell.school, spell.name]);
        const states = new Map(entries.map(({ spell, state }) => [spell, state]));
        if (originSpell) states.set(originSpell, "known");
        if (focusSpell) states.set(focusSpell, "known");
        const arcaneSpells = new Map(optionRows().filter(({ spell, source }) => spell && source === "Arcane Command")
          .map(({ spell, level }) => [spell, level]));
        for (const spell of arcaneSpells.keys()) states.set(spell, "known");
        for (const spell of spellChoices.keys()) if (!states.has(spell)) states.set(spell, "option");
        const chosenIn = (spell, slot) => featurePicks[slot.storedKey] === spell.name;
        const occupied = (slot) => slot.spells.some((spell) => chosenIn(spell, slot));
        const learned = (spell) => Boolean(picks[keyFor(spell)] && states.get(spell) === "option") ||
          spellChoices.get(spell)?.some((slot) => chosenIn(spell, slot));
        const cards = [...states].map(([spell, state]) => ({
          spell, state: state === "option" && learned(spell) ? "known" : state
        }));
        const isSelectable = ({ spell }) => !learned(spell) &&
          (states.get(spell) === "option" || (states.get(spell) === "conditional" && spellChoices.has(spell)));
        const selectable = cards.filter(isSelectable);
        const characterSpells = cards.filter((entry) => !isSelectable(entry));
        renderSpellTier(current, characterSpells);
        const decorateCard = (card, spell) => {
          if (arcaneSpells.has(spell)) {
            card.append(node("p", "character-note", `Learned via: Arcane Command (Level ${arcaneSpells.get(spell)}). Change this pick in Feature Choices.`));
            return;
          }
          const slots = spellChoices.get(spell) || [];
          const state = states.get(spell);
          if (state === "known" || (state !== "option" && !slots.length)) return;
          if (slots.length) {
            const assigned = slots.filter((slot) => chosenIn(spell, slot));
            const sources = [...new Set((assigned.length ? assigned : slots)
              .map(({ feature }) => `${feature.name} (Level ${feature.level})`))];
            card.append(node("p", "character-note", `${assigned.length ? "Learned via" : "Can learn via"}: ${sources.join("; ")}`));
          }
          const label = node("label", "character-pick");
          const checkbox = node("input");
          checkbox.type = "checkbox";
          checkbox.value = keyFor(spell);
          checkbox.checked = Boolean(learned(spell));
          checkbox.disabled = !checkbox.checked && slots.length > 0 && slots.every(occupied);
          checkbox.addEventListener("change", () => {
            const learning = checkbox.checked;
            const scrollTop = window.scrollY;
            if (checkbox.closest("#my-selectable-spells")?.open) openSections.add("spells");
            if (learning) {
              const next = slots.filter((slot) => !occupied(slot)).sort((a, b) => a.spells.length - b.spells.length)[0];
              if (next) featurePicks[next.storedKey] = spell.name;
              else if (!slots.length) picks[keyFor(spell)] = true;
            } else {
              delete picks[keyFor(spell)];
              for (const slot of slots) if (chosenIn(spell, slot)) delete featurePicks[slot.storedKey];
            }
            render();
            autosave();
            const replacement = [...spellChoicesOutput.querySelectorAll(".character-pick input")].find((input) =>
              input.value === keyFor(spell) && !input.disabled);
            const panel = replacement?.closest("#my-selectable-spells");
            if (learning) {
              const focusTarget = byId("my-selectable-spells")?.querySelector("summary") || replacement;
              focusTarget?.focus({ preventScroll: true });
              window.scrollTo({ top: scrollTop, behavior: "instant" });
            } else if (panel && !panel.open) panel.querySelector("summary").focus();
            else (replacement || (byId("my-play-spells").hidden ? byId(`my-tab-${playMode}`) : byId("my-spells-title"))).focus();
          });
          label.append(checkbox, document.createTextNode(` Learned: ${spell.name}`));
          card.append(label);
          if (checkbox.disabled) card.append(node("p", "character-note", "All matching feature picks are in use."));
        };
        const describeSpell = (spell) => rules.characterSpellDescription(spell, className, features, level);
        const spirit = (spell) => rules.lifebindingSpirit(spell, className, features, level);
        const classSpell = (spell) => rules.spellClass(spell) === className;
        if (characterSpells.length) spellOutput.append(spellList(characterSpells,
          (card, spell) => decoratePlaySpell(card, spell, describeSpell(spell), spirit(spell)),
          (spell) => spirit(spell)?.intro ?? heraldFor(spell)?.description ?? describeSpell(spell), classSpell));
        const learnable = cards.filter(({ spell }) => !arcaneSpells.has(spell) &&
          (states.get(spell) === "option" || spellChoices.has(spell)));
        if (learnable.length) {
          const panel = optional("spells", `Manage spell choices (${selectable.length} available)`, spellList(learnable, decorateCard, describeSpell, classSpell));
          panel.id = "my-selectable-spells";
          spellChoicesOutput.append(panel);
        }
      }
      if (subclass.endsWith(" (story)")) output.append(node("p", "character-note", "Story-based subclasses require GM approval."));
      if (className === "Conduit" && subclass === "Secrets of the Phoenix") {
        output.append(node("p", "character-note", "Secrets of the Phoenix was retired in Oak's December 2026 update. Choose a current subclass to gain its features."));
      }
  }

  classSelect.addEventListener("change", () => {
    closeLevelGuide();
    closeItemEditor();
    const nextClass = classSelect.value;
    if (setupClass && setupClass !== nextClass) sheet[`classSetup:${setupClass}:subclass`] = subclassSelect.value;
    sheetRules.changeSetupClass(sheet, setupClass, nextClass);
    if (nextClass) setupClass = nextClass;
    updateSubclass(sheet[`classSetup:${nextClass}:subclass`]);
    render();
    autosave();
  });
  subclassSelect.addEventListener("change", () => {
   updateSubclassPreview(subclassSelect, classSelect.value);
   closeLevelGuide();
   render();
   autosave();
  });
  levelSelect.addEventListener("change", () => { closeLevelGuide(); closeItemEditor(); updateLevel(); render(); autosave(); });
  ancestrySelect.addEventListener("change", () => {
    writeSheet("ancestryLabel", "");
    renderSheet(character(), currentFeatures());
  });
  function rememberProfile(name) {
    try {
      if (name) localStorage.setItem(lastProfileKey, name);
      else localStorage.removeItem(lastProfileKey);
    } catch (error) {
      console.warn("Could not remember the last Nimble character.", error);
    }
  }

  function restoreLastProfile() {
    let name;
    try {
      name = localStorage.getItem(lastProfileKey);
    } catch (error) {
      console.warn("Could not read the last Nimble character.", error);
    }
    if (!name || !Object.hasOwn(profiles, name)) return false;
    showProfile(name);
    return true;
  }

  function restoreCatalogNames(className) {
    const catalogs = classIndex[className]?.catalogs || {};
    const aliases = new Map(Object.values(catalogs).flat()
      .filter(({ legacyName }) => legacyName).map(({ legacyName, name }) => [legacyName, name]));
    for (const [key, value] of Object.entries(featurePicks)) {
      if (aliases.has(value)) featurePicks[key] = aliases.get(value);
    }
    for (const key of Object.keys(sheet)) {
      if (!/^(?:(?:hidden|title):)?ability:class:/.test(key) && !/^use:[^:]+:\["class",/.test(key)) continue;
      let updated = key;
      for (const [legacy, name] of aliases) updated = updated.replace(JSON.stringify(legacy), JSON.stringify(name));
      if (updated !== key) {
        sheet[updated] ??= sheet[key];
        delete sheet[key];
      }
    }
  }

  const appearanceButton = byId("my-appearance-button");
  const appearancePanel = byId("my-appearance");
  const appearancePreset = byId("my-appearance-preset");
  const appearanceColor = byId("my-appearance-color");
  const appearanceCustom = byId("my-appearance-custom");
  const appearanceChannels = [...appearanceCustom.querySelectorAll("[data-channel]")];
  let appearancePicker;
  const appearanceHint = byId("my-appearance-color-hint");
  const defaultAccent = "#88612c";
  const appearanceSheet = byId("my-sheet");
  const currentAppearance = () => sheetRules.sheetAppearance(sheet.appearancePreset, sheet.appearanceAccent);

  function paintAppearance({ accent, darkAccent }) {
    appearanceSheet.toggleAttribute("data-sheet-accent", Boolean(accent));
    if (accent) appearanceSheet.style.setProperty("--sheet-accent", accent);
    else appearanceSheet.style.removeProperty("--sheet-accent");
    if (darkAccent) appearanceSheet.style.setProperty("--sheet-accent-dark", darkAccent);
    else appearanceSheet.style.removeProperty("--sheet-accent-dark");
  }

  function syncAccentPicker(accent) {
    appearanceColor.value = accent;
    appearanceColor.removeAttribute("aria-invalid");
    appearanceHint.textContent = "Use six hexadecimal digits, such as #88612c.";
    appearanceChannels.forEach((channel, index) => {
      channel.value = String(parseInt(accent.slice(1 + index * 2, 3 + index * 2), 16));
    });
    byId("my-appearance-swatch").style.setProperty("--swatch", accent);
    if (appearancePicker && appearancePicker.color.hexString !== accent) appearancePicker.color.hexString = accent;
  }

  function showAccentPicker() {
    appearanceCustom.hidden = appearancePreset.value !== "custom";
    if (appearanceCustom.hidden || appearancePicker) return;
    const iro = window.iro;
    appearancePicker = new iro.ColorPicker(byId("my-appearance-wheel"), {
      width: 180,
      color: appearanceColor.value,
      wheelLightness: false
    });
    appearancePicker.on("input:change", ({ hexString }) => {
      syncAccentPicker(hexString);
      paintAppearance({ accent: hexString });
    });
    appearancePicker.on("input:end", () => applyAppearance());
  }

  function applyAppearance() {
    const appearance = sheetRules.sheetAppearance(appearancePreset.value, appearanceColor.value);
    const { preset, accent } = appearance;
    if (preset === "tavern") delete sheet.appearancePreset;
    else sheet.appearancePreset = preset;
    if (preset === "custom") sheet.appearanceAccent = accent;
    else delete sheet.appearanceAccent;
    paintAppearance(appearance);
    autosave();
  }

  function closeAppearance(restoreFocus = false) {
    appearancePanel.hidden = true;
    appearanceButton.setAttribute("aria-expanded", "false");
    if (restoreFocus) appearanceButton.focus();
  }

  appearanceButton.addEventListener("click", () => {
    if (!appearancePanel.hidden) return closeAppearance(true);
    const appearance = currentAppearance();
    appearancePreset.value = appearance.preset;
    syncAccentPicker(appearance.accent || defaultAccent);
    appearancePanel.hidden = false;
    showAccentPicker();
    appearanceButton.setAttribute("aria-expanded", "true");
    appearancePreset.focus();
  });
  appearancePreset.addEventListener("change", () => {
    syncAccentPicker(currentAppearance().accent || defaultAccent);
    showAccentPicker();
    applyAppearance();
  });
  const setAccent = (accent) => {
    syncAccentPicker(accent);
    applyAppearance();
  };
  for (const channel of appearanceChannels) channel.addEventListener("input", () => {
    const accent = "#" + appearanceChannels.map(({ valueAsNumber }) => valueAsNumber.toString(16).padStart(2, "0")).join("");
    syncAccentPicker(accent);
    paintAppearance({ accent });
  });
  for (const channel of appearanceChannels) channel.addEventListener("change", applyAppearance);
  appearanceColor.addEventListener("input", () => {
    const accent = appearanceColor.value.trim().replace(/^#?/, "#");
    const normalized = sheetRules.sheetAppearance("custom", accent).accent;
    if (normalized) setAccent(normalized);
    else {
      appearanceColor.setAttribute("aria-invalid", "true");
      appearanceHint.textContent = "Enter a six-digit hex color. The last valid color is still applied.";
    }
  });
  byId("my-appearance-reset").addEventListener("click", () => {
    appearancePreset.value = "tavern";
    syncAccentPicker(defaultAccent);
    showAccentPicker();
    applyAppearance();
  });
  byId("my-appearance-close").addEventListener("click", () => closeAppearance(true));

  function showProfile(name, saved = Object.hasOwn(profiles, name) ? profiles[name] : null) {
    const legacyNotes = Object.entries(saved?.featureNotes || {}).flatMap(([key, text]) => {
      if (!text) return [];
      const [, , level, feature] = JSON.parse(key);
      return [{ key, note: `${feature} (Level ${level}): ${text}` }];
    });
    closeLevelGuide();
    closeItemEditor();
    activeName = guestMode ? "" : name;
    refreshProfiles(activeName);
    updateProfileControls();
    if (saved && !guestMode) rememberProfile(name);
    nameInput.value = name;
    classSelect.value = saved?.className || "";
    setupClass = classSelect.value;
    levelSelect.value = String(saved?.level || 1);
    updateSubclass(saved?.subclass);
    ancestrySelect.value = saved?.ancestry || "";
    backgroundSelect.value = saved?.background || "";
    secondBackground.value = saved?.secondBackground || "";
    backgroundSpell.value = saved?.backgroundSpell || "";
    extraAbilities = saved?.extraAbilities?.map((row) => ({ ...row })) ??
      (saved?.extras || "").split("\n").map((line) => line.trim()).filter(Boolean)
        .map((name) => ({ kind: "Other", name, description: "" }));
    resetExtraForm();
    renderExtraChoices();
    sheet = { ...saved?.sheet };
    closeAppearance();
    paintAppearance(currentAppearance());
    restWater.checked = restWild.checked = false;
    closePortraitCrop();
    portrait = saved?.portrait || "";
    renderPortrait();
    setFieldOptions(false);
    byId("my-condition-picker").open = false;
    picks = { ...saved?.picks };
    featurePicks = { ...saved?.featurePicks };
    restoreCatalogNames(classSelect.value);
    manaStats = { ...saved?.manaStats };
    for (const { key } of legacyNotes) featurePicks[key] ??= "__custom";
    notePages = saved?.notePages?.length
      ? saved.notePages.map((page) => ({ ...page }))
      : [{ title: "General", text: saved?.notes ?? legacyNotes.map(({ note }) => note).join("\n\n") }];
    activeNotePage = 0;
    renderNotePages();
    renderOrigins(true);
    render();
    savedSnapshot = saved ? JSON.stringify(currentProfile()) : "";
    status.textContent = guestMode ? guestStatus : saved ? `Loaded ${name}. Changes save automatically.`
      : "Choose Create Character for guided setup, or fill out the sheet manually.";
  }

  function updateProfileControls() {
    saveButton.disabled = guestMode || profileBusy || profileConflict;
    saveButton.textContent = activeName ? "Save now" : "Save manual sheet";
    createButton.disabled = profileBusy || profileConflict;
    for (const button of profileList.querySelectorAll("button")) button.disabled = profileBusy || profileConflict;
    draftName.disabled = draftClass.disabled = draftDiscard.disabled = profileBusy;
    draftSave.disabled = profileBusy || profileConflict || !pendingDraft;
    deleteButton.hidden = !activeName;
    deleteButton.disabled = profileBusy || profileConflict;
    for (const control of conflictPanel.elements) control.disabled = profileBusy;
    classSelect.options[0].disabled = Boolean(activeName);
  }

  function setProfileBusy(busy) {
    profileBusy = busy;
    updateProfileControls();
  }

  async function loadAccountProfiles() {
    setProfileBusy(true);
    const retry = byId("my-retry-profiles");
    retry.disabled = true;
    status.textContent = "Loading your Tavern characters…";
    try {
      profiles = await accountStore.load();
      if (!restoreLastProfile()) {
        refreshProfiles(activeName);
        status.textContent = "Create or select a character to save changes to your Tavern account.";
      }
      retry.hidden = true;
      offerDraftImport();
      return true;
    } catch (error) {
      status.textContent = error.message;
      retry.hidden = false;
      return false;
    } finally {
      retry.disabled = false;
      setProfileBusy(false);
    }
  }

  function currentProfile() {
    return { ...character(), subclass: subclassSelect.value, notePages: notePages.map((page) => ({ ...page })),
      ancestry: ancestrySelect.value, background: backgroundSelect.value, secondBackground: secondBackground.value,
      backgroundSpell: backgroundSpell.value, extraAbilities: extraAbilities.map((entry) => ({ ...entry })),
      picks: { ...picks }, featurePicks: { ...featurePicks }, manaStats: { ...manaStats }, sheet: { ...sheet },
      ...(portrait ? { portrait } : {}) };
  }

  async function persistProfile(name, profile, previousName = null) {
    const revision = accountStore
      ? await accountStore.save(name, profile, previousName, previousName ? profiles[previousName]?._revision : null)
      : null;
    const remaining = { ...profiles };
    if (previousName) delete remaining[previousName];
    const updated = { ...remaining, [name]: accountStore ? { ...profile, _revision: revision } : profile };
    if (!accountStore) localStorage.setItem(storageKey, JSON.stringify(updated));
    profiles = updated;
  }

  function queueSave(requestedName) {
    if (profileConflict) return Promise.resolve(false);
    const profile = currentProfile();
    const snapshot = JSON.stringify(profile);
    writes = writes.then(async () => {
      if (profileConflict) return false;
      const previousName = activeName;
      const name = requestedName ?? previousName;
      if (!name || !profile.className) {
        status.textContent = "Choose a class and enter a name to save.";
        return false;
      }
      if (name === previousName && snapshot === savedSnapshot) return true;
      if (name !== previousName && Object.hasOwn(profiles, name)) {
        status.textContent = "That name already exists. Choose a different name.";
        return false;
      }

      status.textContent = `Saving ${name}…`;
      try {
        const previous = profiles[previousName];
        await persistProfile(name, profile, previousName || null);
        savedSnapshot = snapshot;
        activeName = name;
        if (name !== previousName) {
          rememberProfile(name);
        }
        if (name !== previousName || !previous || previous.sheet?.portraitCrop !== profile.sheet.portraitCrop ||
          previous.sheet?.appearancePreset !== profile.sheet.appearancePreset ||
          previous.sheet?.appearanceAccent !== profile.sheet.appearanceAccent ||
          previous.portrait !== profile.portrait || characterSubtitle(previous, previous.sheet ?? {}) !== characterSubtitle(profile, profile.sheet)) {
          refreshProfiles(name);
        }
        updateProfileControls();
        status.textContent = `Saved ${name} to ${accountStore ? "your Tavern account" : "this browser"}.`;
        return true;
      } catch (error) {
        if (error.profileConflict) pauseForProfileConflict(error);
        else status.textContent = accountStore ? error.message
          : "This browser does not allow saving profiles. Your changes are still on screen.";
        return false;
      }
    });
    return writes;
  }

  function pauseForProfileConflict(error) {
    profileConflict = true;
    conflictName.value = `${(nameInput.value.trim() || activeName).slice(0, 75)} copy`;
    byId("my-profile-conflict-status").textContent = `${error.message} Your unsaved edits are still on this sheet.`;
    conflictFeedback.textContent = "";
    conflictPanel.hidden = false;
    status.textContent = "Autosave paused. Resolve the version conflict to continue.";
    updateProfileControls();
    conflictPanel.scrollIntoView({ block: "nearest" });
  }

  async function resolveProfileConflict(copyName = "") {
    if (!profileConflict || profileBusy) return;
    setProfileBusy(true);
    editor.inert = true;
    conflictFeedback.textContent = copyName ? "Saving your copy…" : "Loading the latest saved characters…";
    try {
      await writes;
      const original = activeName;
      if (copyName) {
        if (Object.hasOwn(profiles, copyName)) {
          conflictFeedback.textContent = "That name already exists. Choose a different name for the copy.";
          return;
        }
        await persistProfile(copyName, currentProfile());
      } else {
        profiles = await accountStore.load();
      }
      const next = copyName || (Object.hasOwn(profiles, original) ? original : "");
      profileConflict = false;
      conflictPanel.hidden = true;
      showProfile(next);
      if (copyName) status.textContent = `Saved your edits as ${copyName}. The original was not changed.`;
      else if (!next) {
        rememberProfile("");
        status.textContent = "The original is no longer under that name. Open Saved characters to find the latest account copies.";
        showSetupPanel("my-character-profiles");
      }
    } catch (error) {
      conflictFeedback.textContent = error.message;
    } finally {
      editor.inert = false;
      setProfileBusy(false);
      if (!profileConflict) (activeName ? byId("my-sheet-title") : profilesButton).focus();
      else (copyName ? conflictName : byId("my-profile-reload")).focus();
    }
  }

  conflictPanel.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = conflictName.value.trim();
    if (name) resolveProfileConflict(name);
    else conflictFeedback.textContent = "Enter a name for the copy.";
  });
  byId("my-profile-reload").addEventListener("click", () => {
    if (profileConflict && !profileBusy && window.confirm("Discard the unsaved edits on this device and reload the account version?")) {
      resolveProfileConflict();
    }
  });

  function autosave() {
    if (guestMode) saveGuestDraft(nameInput.value.trim(), currentProfile());
    else if (activeName) queueSave();
  }

  function saveGuestDraft(name, profile) {
    guestDraft = { name, profile };
    try {
      localStorage.setItem(guestDraftKey, JSON.stringify(guestDraft));
      if (status.textContent !== guestStatus) status.textContent = guestStatus;
    } catch (error) {
      console.warn("Could not save the Nimble draft.", error);
      status.textContent = "This browser could not store your draft. Your changes are still on screen.";
    }
  }

  function offerDraftImport() {
    try {
      pendingDraftSource = localStorage.getItem(guestDraftKey);
      if (pendingDraftSource === null) return;
      draftImport.hidden = false;
      const draft = JSON.parse(pendingDraftSource);
      if (typeof draft?.name !== "string" || !Array.isArray(draft.profile?.notePages)) {
        throw new Error("Invalid guest draft.");
      }
      pendingDraft = draft;
      draftName.value = draft.name;
      const needsClass = !Object.hasOwn(classIndex, draft.profile.className);
      byId("my-import-class-field").hidden = !needsClass;
      draftClass.replaceChildren(...Array.from(classSelect.options, ({ value, text }) => new Option(text, value)));
    } catch (error) {
      console.warn("Could not read the Nimble draft for import.", error);
      (draftImport.hidden ? status : draftMessage).textContent = "The browser draft could not be read.";
    }
  }

  function clearImportedDraft() {
    if (localStorage.getItem(guestDraftKey) !== pendingDraftSource) {
      throw new Error("The browser draft changed in another tab. Reload to review the latest draft.");
    }
    localStorage.removeItem(guestDraftKey);
    pendingDraft = pendingDraftSource = null;
    draftImport.hidden = true;
  }

  draftImport.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!accountStore || !pendingDraft || profileBusy || profileConflict) return;
    const name = draftName.value.trim();
    const profile = pendingDraft.profile;
    const className = byId("my-import-class-field").hidden ? profile.className : draftClass.value;
    if (!name || !className) {
      draftMessage.textContent = !name ? "Enter a name for the new character." : "Choose a class for the draft.";
      (!name ? draftName : draftClass).focus();
      return;
    }
    setProfileBusy(true);
    draftMessage.textContent = "Saving your draft…";
    try {
      await writes;
      if (profileConflict) return;
      if (Object.hasOwn(profiles, name)) {
        draftMessage.textContent = "That name already exists. Choose a different name for the draft.";
        return;
      }
      await persistProfile(name, { ...profile, className });
    } catch (error) {
      draftMessage.textContent = error.message;
      return;
    } finally {
      setProfileBusy(false);
    }
    showProfile(name);
    status.textContent = `Saved ${name} as a new character on your Tavern account.`;
    try {
      clearImportedDraft();
    } catch (error) {
      console.warn("Could not clear the imported Nimble draft.", error);
      draftImport.hidden = true;
      status.textContent += " The browser draft was not removed.";
    }
    byId("my-sheet-title").focus();
  });

  draftDiscard.addEventListener("click", () => {
    if (!accountStore || profileBusy || pendingDraftSource === null) return;
    try {
      clearImportedDraft();
      status.textContent = "Browser draft discarded. Your saved characters were not changed.";
      profilesButton.focus();
    } catch (error) {
      console.warn("Could not discard the Nimble draft.", error);
      draftMessage.textContent = `Could not discard the browser draft. ${error.message}`;
    }
  });

  const createDialog = byId("my-create-dialog");
  const createForm = byId("my-create-form");
  const createFields = byId("my-create-fields");
  const createTitle = byId("my-create-title");
  const createError = byId("my-create-error");
  const createBack = byId("my-create-back");
  const createNext = byId("my-create-next");
  const createCancel = byId("my-create-cancel");
  const createSteps = ["Choose a class", "Choose an ancestry", "Choose a background", "Set base stats",
    "Choose origin options, languages and skills", "Choose starting equipment", "Name and review"];
  const defaultClassFlavor = (name) => sheetFlavors.get(name)?.flavor || "";
  const subclassFlavor = (name, subclass) => sheetFlavors.get(name)?.subclassFlavor?.[subclass] || "";
  const flavorKey = ({ className, subclass }) => `flavor:${JSON.stringify([className, subclass])}`;
  const defaultSheetFlavor = ({ className, subclass }) =>
    subclass ? subclassFlavor(className, subclass) : defaultClassFlavor(className);

  const classEmblemKey = (name) => ({
    "Manawright (Artificer)": "manawright",
    "The Cheat": "cheat"
  }[name] ?? name.toLowerCase());

  function renderSheetFlavor(current) {
    const { className, subclass } = current;
    const custom = sheet[flavorKey(current)];
    const text = custom || defaultSheetFlavor(current);
    const hidden = sheet.flavorHidden === "yes";
    const field = byId("my-flavor-text");
    field.setAttribute("aria-label", `Flavour text for ${subclass || className}`);
    field.value = text;
    field.disabled = hidden;
    byId("my-flavor-reset").disabled = hidden || !custom;
    const toggle = byId("my-flavor-toggle");
    toggle.textContent = hidden ? "Reveal" : "Hide";
    toggle.setAttribute("aria-label", `${toggle.textContent} flavour`);
    const emblem = byId("my-flavor-emblem");
    emblem.dataset.classEmblem = classEmblemKey(className);
    emblem.hidden = !className;
    byId("my-flavor-copy").textContent = text;
    byId("my-sheet-flavor").classList.toggle("sheet-flavor-hidden", hidden);
    updateSheetFlavorVisibility();
  }

  function updateSheetFlavorVisibility() {
    byId("my-sheet-flavor").hidden = playMode !== "exploration" ||
      (!overrideSheet && (sheet.flavorHidden === "yes" || !byId("my-flavor-copy").textContent));
  }
  let draft;
  let createStep = 0;
  let creating = false;

  function createCards(label, key, choices, { required = false, change } = {}) {
    const group = node("fieldset", "create-card-group");
    group.dataset.choice = key;
    const grid = node("div", "create-card-grid");
    group.append(node("legend", "", label), grid);
    for (const { value, name, flavor, summary, source, rules = [] } of choices) {
      const compact = key === "className";
      const card = node(compact ? "div" : "label", "create-card");
      const label = compact ? node("label", "create-class-choice") : card;
      const input = node("input");
      input.type = "radio";
      input.name = `create-${key}`;
      input.value = value;
      input.required = required;
      input.checked = value === draft[key];
      input.addEventListener("change", () => {
        draft[key] = input.value;
        change?.(input.value);
      });
      const content = node("span", "create-card-content");
      const title = node("strong", "", name);
      title.id = `${input.name}-${grid.childElementCount}`;
      input.setAttribute("aria-labelledby", title.id);
      if (compact) {
        const emblem = node("span", "class-emblem");
        emblem.dataset.classEmblem = classEmblemKey(name);
        emblem.setAttribute("aria-hidden", "true");
        content.append(emblem);
      }
      content.append(title);
      if (compact && flavor) {
        const intro = node("span", "create-card-flavor character-flavor");
        intro.append(node("span", "create-class-flavor", flavor));
        intro.id = `${title.id}-flavor`;
        input.setAttribute("aria-describedby", intro.id);
        content.append(intro);
      }
      const description = node("span", "create-card-description");
      const expansion = homebrew.sourceLabel(source);
      if (expansion) {
        const badge = node("span", "expansion-badge", expansion);
        badge.dataset.expansion = expansion.toLowerCase();
        badge.id = `${title.id}-source`;
        input.setAttribute("aria-labelledby", `${title.id} ${badge.id}`);
        title.after(badge);
      }
      if (!compact && flavor) description.append(node("span", "create-card-flavor character-flavor", flavor));
      if (summary) description.append(node("span", "create-card-summary", summary));
      for (const [heading, text] of rules) {
        const paragraph = node("span", "create-card-rule");
        if (heading) paragraph.append(node("strong", "", `${heading}: `));
        if (text) paragraph.append(document.createTextNode(text));
        description.append(paragraph);
      }
      label.append(input, content);
      if (compact) {
        card.append(label);
        description.id = `${title.id}-description`;
        description.hidden = true;
        const toggle = node("button", "school-button create-class-more", "More");
        toggle.type = "button";
        toggle.setAttribute("aria-controls", description.id);
        toggle.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-label", `More about ${name}`);
        toggle.addEventListener("click", () => {
          const expanded = description.hidden;
          description.hidden = !expanded;
          toggle.textContent = expanded ? "Less" : "More";
          toggle.setAttribute("aria-expanded", String(expanded));
          toggle.setAttribute("aria-label", `${toggle.textContent} about ${name}`);
        });
        card.append(description, toggle);
      } else if (description.childElementCount) {
        description.id = `${title.id}-description`;
        input.setAttribute("aria-describedby", description.id);
        content.append(description);
      }
      grid.append(card);
    }
    return group;
  }

  function createField(label, key, { choices, type = "text", required = false, change } = {}) {
    const field = node("label", "sheet-control", label);
    const input = node(choices ? "select" : "input");
    if (choices) {
      input.dataset.createChoice = key;
      for (const [value, caption] of choices) input.add(new Option(caption, value));
    } else if (type === "number") {
      input.type = type;
      input.min = "-9999";
      input.max = "9999";
    } else {
      input.maxLength = 80;
    }
    input.required = required;
    input.value = draft[key] ?? "";
    input.addEventListener("input", () => { draft[key] = input.value; });
    if (change) input.addEventListener("change", () => change(input.value));
    field.append(input);
    return field;
  }

  function renderCreateStep(focusedChoice) {
    const scrollTop = focusedChoice ? createFields.scrollTop : 0;
    createError.textContent = "";
    byId("my-create-progress").textContent = `Step ${createStep + 1} of ${createSteps.length}`;
    createTitle.textContent = createSteps[createStep];
    createBack.disabled = createStep === 0;
    createNext.textContent = createStep === createSteps.length - 1 ? "Create Character" : "Next";
    const hint = (text) => node("p", "character-note", text);
    const originsFor = (entries) => [{ value: "", name: "Choose later" },
      ...[...entries.values()].filter(({ source }) => sourceVisible(source)).sort(alphabetical).map(({ name, size, trait, description, source, page }) => ({
        value: name, name, source, summary: [size && `Size: ${size}`, source && `PDF page ${page}`].filter(Boolean).join(" · "),
        rules: [[trait, description]]
      }))];
    if (createStep === 0) {
      createFields.replaceChildren(hint("Start at level 1 and use the sheet’s Level up button to advance."),
        createCards("Class", "className", Object.entries(sheetRules.classes).filter(([name]) =>
          !Object.hasOwn(classSources, name) || sourceVisible(classSources[name])).map(([name, [key, die, hp]]) => ({
          value: name, name, source: classSources[name], flavor: defaultClassFlavor(name),
          summary: `Key stats: ${key.replace(" ", " / ")} · Hit Die: d${die} · ${hp} starting HP`,
          rules: currentFeatures({ className: name, subclass: "", level: 1 }, {}).map(({ name, description }) => [name, description])
        })), { required: true, change: () => { draft.base = null; } }));
    } else if (createStep === 1) {
      createFields.replaceChildren(createCards("Ancestry", "ancestry", originsFor(ancestries)));
    } else if (createStep === 2) {
      createFields.replaceChildren(createCards("Background", "background", originsFor(backgrounds), {
        change: () => { draft.secondBackground = draft.backgroundSpell = draft.backgroundGold = ""; }
      }));
    } else if (createStep === 3) {
      const setArray = (name) => {
        draft.base = sheetRules.baseArray(draft.className, name);
        for (const stat of sheetRules.stats) draft[stat] = String(draft.base[stat]);
      };
      if (!draft.base) setArray(draft.array = "Standard");
      const preset = createCards("Starting array", "array", [
        ...Object.keys(sheetRules.arrays).map((name) => ({
          value: name, name,
          summary: Object.entries(sheetRules.baseArray(draft.className, name)).map(([stat, value]) => `${stat} ${value}`).join(" · ")
        })),
        { value: "Custom", name: "Custom", summary: "Enter your own scores below." }
      ], {
        change: (name) => {
          if (name === "Custom") return;
          setArray(name);
          for (const [stat, input] of scores) input.value = draft[stat];
        }
      });
      const custom = preset.querySelector('[value="Custom"]');
      const scores = sheetRules.stats.map((stat) => {
        const field = createField(stat, stat, { type: "number", required: true });
        const input = field.querySelector("input");
        input.addEventListener("input", () => {
          draft.array = "Custom";
          custom.checked = true;
        });
        return [stat, input, field];
      });
      createFields.replaceChildren(hint(`Key stats: ${sheetRules.classes[draft.className][0].replace(" ", " and ")}. Choose an array or edit the scores.`),
        preset, sheetGrid(...scores.map(([, , field]) => field)));
    } else if (createStep === 4) {
      const int = Number(draft.INT);
      const ancestry = ancestries.get(draft.ancestry);
      const secondOptions = [...backgrounds.values()].sort(alphabetical)
        .filter(({ name, source }) => sourceVisible(source) && name !== "Made a BAD Choice" &&
          (!Object.hasOwn(backgroundRequirements, name) || Number(draft[backgroundRequirements[name]]) <= 0))
        .map(({ name }) => [name, name]);
      if (!secondOptions.some(([name]) => name === draft.secondBackground)) draft.secondBackground = "";
      const hasSecond = draft.background === "Made a BAD Choice";
      const hasUtility = sheetRules.activeBackgrounds(draft).some((name) => backgrounds.get(name)?.utilitySpell);
      if (!hasUtility) draft.backgroundSpell = "";
      const secondField = hasSecond ? createField("Second background (GM approval)", "secondBackground", {
        choices: [["", "None"], ...secondOptions], change: () => renderCreateStep("secondBackground")
      }) : null;
      const languages = languageChoices(int, draft, draft);
      const ancestryOptions = sheetRules.ancestryChoices(draft, ancestry?.size);
      const selection = ([key, label, values]) => {
        if (!values.includes(draft[key])) delete draft[key];
        return createField(label, key, { choices: [["", "Choose"], ...values.map((value) =>
          [value, key === "shiftingSkill" ? `${value} (${sheetRules.skills[value]})` : value])],
          required: true, change: key.startsWith("language:") ? () => renderCreateStep(key) : undefined });
      };
      createFields.replaceChildren(
        ...[secondField, hasUtility ? createField("Background Utility Spell", "backgroundSpell", {
          choices: [["", "Choose a Utility Spell"], ...backgroundUtilities], required: true
        }) : null].filter(Boolean),
        hint(`Automatic languages: ${sheetRules.knownLanguages("", draft.ancestry, int, {}, [], draft)}.`),
        sheetGrid(...ancestryOptions.map(selection), ...languages.map(selection)),
        createField("Optional starting skill points (GM approval)", "extraSkillPoints", {
          choices: starterPointOptions, change: () => renderCreateStep("extraSkillPoints")
        }),
        sheetGrid(...sheetRules.skillSlots(1, draft).map(([key, label]) => createField(label, key, {
          choices: skillOptions.map(([value, name]) => [value, value ? `${name} (${sheetRules.skills[value]})` : name]), required: true
        }))));
    } else if (createStep === 5) {
      const gear = Object.values(sheetRules.startingGear(draft.className)).filter(Boolean).join(", ");
      createFields.replaceChildren(createCards("Starting equipment", "equipment", [
        { value: "class", name: "Class starting gear", rules: [["", gear]] },
        { value: "gold", name: "25 gp", rules: [["", "Start with 25 gp and buy your own equipment."]] },
        { value: "custom", name: "Add my own later", rules: [["", "Start without gear or gold and add your equipment on the finished sheet."]] }
      ]), ...(draft.background === "Made a BAD Choice" ? [createField("Extra starting reward (GM approval)", "backgroundGold", {
        choices: [["", "Handle with the GM (for example, an item)"], ["500", "500 gp"], ["1000", "1,000 gp"]]
      })] : []));
    } else {
      const review = node("ul", "sheet-list");
      for (const text of [
        `Level 1 ${draft.className}`, `Ancestry: ${draft.ancestry || "Choose later"}`, `Background: ${draft.background || "Choose later"}`,
        ...(draft.secondBackground ? [`Second background: ${draft.secondBackground}`] : []),
        ...(utilities.has(draft.backgroundSpell) ? [`Background Utility Spell: ${utilities.get(draft.backgroundSpell).name}`] : []),
        sheetRules.stats.map((stat) => `${stat} ${draft[stat]}`).join(" · "),
        `Languages: ${sheetRules.knownLanguages("", draft.ancestry, Number(draft.INT), draft, [], draft)}`,
        ...sheetRules.ancestryChoices(draft, ancestries.get(draft.ancestry)?.size).map(([key, label]) => `${label}: ${draft[key]}`),
        ...sheetRules.skillSlots(1, draft).map(([key, label]) => `${label}: ${draft[key]}`),
        { class: "Class starting gear", gold: "25 gp", custom: "Equipment to be added later" }[draft.equipment],
        ...(draft.backgroundGold ? [`Extra starting gold: ${draft.backgroundGold} gp`] : [])
      ]) review.append(node("li", "", text));
      createFields.replaceChildren(createField("Character name", "name", { required: true }), review);
    }
    createFields.scrollTop = scrollTop;
    if (focusedChoice) {
      restoreSelectFocus([...createFields.querySelectorAll("select")].find((select) => select.dataset.createChoice === focusedChoice));
    } else {
      createTitle.focus({ preventScroll: true });
    }
  }

  function sizeCreateDialog() {
    if (!createDialog.open) return;
    // A top-layer dialog is out of flow; reserve its height for page and iframe resizing.
    const dialog = createDialog.getBoundingClientRect();
    const height = Math.ceil(Math.max(dialog.height, dialog.bottom - editor.getBoundingClientRect().top)) + 16;
    editor.style.setProperty("--create-page-height", `${height}px`);
  }
  const createSizeObserver = new ResizeObserver(sizeCreateDialog);

  createButton.addEventListener("click", () => {
    draft = { className: "", ancestry: "", background: "", equipment: "class", name: "", extraSkillPoints: "0" };
    createStep = 0;
    const frame = window.frameElement;
    if (frame && (!mobileLayout.matches || frame.getBoundingClientRect().top > 0)) {
      frame.scrollIntoView({ block: "start", behavior: "instant" });
    }
    createDialog.showModal();
    renderCreateStep();
    sizeCreateDialog();
    createSizeObserver.observe(createDialog, { box: "border-box" });
    window.addEventListener("resize", sizeCreateDialog);
  });
  createDialog.addEventListener("close", () => {
    if (createDialog.open) return;
    createSizeObserver.disconnect();
    window.removeEventListener("resize", sizeCreateDialog);
    editor.style.removeProperty("--create-page-height");
    draft = null;
  });
  createDialog.addEventListener("cancel", (event) => {
    if (creating) event.preventDefault();
  });
  createCancel.addEventListener("click", () => createDialog.close());
  createBack.addEventListener("click", () => {
    createStep -= 1;
    renderCreateStep();
  });
  createForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (creating) return;
    if (createStep < createSteps.length - 1) {
      if (createStep === 3 && Object.hasOwn(backgroundRequirements, draft.background)) {
        const stat = backgroundRequirements[draft.background];
        if (Number(draft[stat]) > 0) {
          createError.textContent = `${draft.background} requires starting ${stat} of 0 or lower. Adjust the score or go back to choose another background.`;
          return;
        }
      }
      createStep += 1;
      renderCreateStep();
      return;
    }
    const name = draft.name.trim();
    if (!name) {
      createError.textContent = "Enter a character name.";
      createFields.querySelector("input").focus();
      return;
    }
    const newSheet = Object.fromEntries(sheetRules.stats.map((stat) => [`base:${stat}`, draft[stat]]));
    newSheet.baseArray = draft.array;
    newSheet.extraSkillPoints = draft.extraSkillPoints;
    for (const [key] of [...sheetRules.ancestryChoices(draft, ancestries.get(draft.ancestry)?.size),
      ...languageChoices(Number(draft.INT), draft, draft), ...sheetRules.skillSlots(1, draft)]) {
      if (draft[key]) newSheet[key] = draft[key];
    }
    if (draft.equipment === "class") Object.assign(newSheet, sheetRules.startingGear(draft.className));
    else if (draft.equipment === "gold") newSheet.gold = "25";
    if (draft.background === "Made a BAD Choice" && draft.backgroundGold) {
      newSheet.gold = String(Number(newSheet.gold || 0) + Number(draft.backgroundGold));
    }
    if (sheetRules.activeBackgrounds(draft).includes("Black Lion Trader")) {
      newSheet.gold = String(Number(newSheet.gold || 0) + 200);
    }
    const profile = {
      className: draft.className, level: 1, subclass: "", ancestry: draft.ancestry, background: draft.background,
      secondBackground: draft.secondBackground || "", backgroundSpell: draft.backgroundSpell || "",
      notePages: [{ title: "General", text: "" }],
      extraAbilities: [], picks: {}, featurePicks: {}, manaStats: {}, sheet: newSheet
    };
    if (guestMode) {
      if (guestDraft && !window.confirm("Replace the current draft? This browser can keep only one guest draft.")) return;
      showProfile(name, profile);
      saveGuestDraft(name, profile);
      createDialog.close();
      byId("my-sheet-title").focus();
      return;
    }
    creating = true;
    setProfileBusy(true);
    createCancel.disabled = createBack.disabled = createNext.disabled = true;
    createError.textContent = "Saving your character…";
    try {
      await writes;
      if (profileConflict) {
        createError.textContent = "Close this dialog and resolve the version conflict before creating a character.";
        return;
      }
      if (Object.hasOwn(profiles, name)) {
        createError.textContent = "That name already exists. Choose a different name.";
        createFields.querySelector("input").focus();
        return;
      }
      await persistProfile(name, profile);
      showProfile(name);
      createDialog.close();
      status.textContent = `Saved ${name} to ${accountStore ? "your Tavern account" : "this browser"}.`;
      byId("my-sheet-title").focus();
    } catch (error) {
      createError.textContent = accountStore ? error.message : "This browser does not allow saving profiles. Your choices are still here.";
    } finally {
      creating = false;
      setProfileBusy(false);
      createCancel.disabled = createBack.disabled = createNext.disabled = false;
    }
  });

  nameInput.addEventListener("blur", () => {
    const name = nameInput.value.trim();
    nameInput.value = name;
    if (character().className) renderSheet(character(), currentFeatures(), true);
    if (activeName && name !== activeName && !profileBusy) queueSave(name);
  });
  saveButton.addEventListener("click", async () => {
    if (activeName) {
      queueSave(nameInput.value.trim());
      return;
    }
    setProfileBusy(true);
    try {
      const name = nameInput.value.trim();
      nameInput.value = name;
      if (await queueSave(name)) autosave();
    } finally {
      setProfileBusy(false);
    }
  });

  profileList.addEventListener("click", async (event) => {
    const nextName = event.target.closest("button[data-profile-name]")?.dataset.profileName;
    if (!nextName || nextName === activeName || profileBusy || profileConflict) return;
    let loaded = false;
    setProfileBusy(true);
    try {
      if (activeName) {
        let pending = queueSave(nameInput.value.trim());
        let saved = await pending;
        while (pending !== writes) {
          pending = writes;
          saved = await pending;
        }
        if (!saved) return;
      }
      showProfile(nextName);
      showSetupPanel("");
      loaded = true;
    } catch (error) {
      console.error("Could not switch Nimble characters.", error);
      status.textContent = `Could not load ${nextName}. Select another character or try again.`;
    } finally {
      setProfileBusy(false);
      (loaded ? profilesButton : [...profileList.querySelectorAll("button")]
        .find((button) => button.dataset.profileName === nextName) ?? profilesButton).focus();
    }
  });

  deleteButton.addEventListener("click", async () => {
    if (profileConflict || !activeName || !window.confirm(`Delete “${activeName}” and all its notes? This cannot be undone.`)) return;
    setProfileBusy(true);
    editor.inert = true;
    try {
      await writes;
      if (profileConflict) return;
      const name = activeName;
      const next = { ...profiles };
      delete next[name];
      if (accountStore) await accountStore.remove(name, profiles[name]?._revision);
      else localStorage.setItem(storageKey, JSON.stringify(next));
      profiles = next;
      rememberProfile("");
      showProfile("");
      status.textContent = `Deleted ${name}.`;
    } catch (error) {
      if (error.profileConflict) pauseForProfileConflict(error);
      else status.textContent = accountStore ? error.message : "This browser does not allow deleting profiles.";
    } finally {
      editor.inert = false;
      setProfileBusy(false);
      profilesButton.focus();
    }
  });
  updateProfileControls();
  if (guestMode) {
    byId("my-profile-manager").hidden = true;
    byId("my-guest-profiles").hidden = false;
    byId("my-notes-save-hint").textContent = "Notes are saved with your draft in this browser.";
    status.textContent = guestStatus;
    try {
      const saved = localStorage.getItem(guestDraftKey);
      if (saved) guestDraft = JSON.parse(saved);
      if (guestDraft) showProfile(guestDraft.name, guestDraft.profile);
    } catch (error) {
      guestDraft = null;
      console.warn("Could not restore the Nimble draft.", error);
      status.textContent = "Your browser draft could not be loaded. You can still use the sheet.";
    }
    playName.addEventListener("input", () => {
      nameInput.value = playName.value;
      autosave();
    });
    noteTitle.addEventListener("input", () => {
      notePages[activeNotePage].title = noteTitle.value;
      autosave();
    });
    notesInput.addEventListener("input", () => {
      notePages[activeNotePage].text = notesInput.value;
      autosave();
    });
  }
  if (!guestDraft && (accountStore || guestMode || !restoreLastProfile())) {
    refreshProfiles();
    updateSubclass();
    renderNotePages();
    renderOrigins();
    render();
  }
  if (accountStore) {
    let loading = false;
    let accountLoaded = false;
    let checking = false;
    let editedField;
    editor.addEventListener("input", (event) => { editedField = event.target; });
    editor.addEventListener("focusout", (event) => {
      if (editedField === event.target) editedField = undefined;
    });
    async function checkForProfileUpdates() {
      if (!accountLoaded || checking || profileBusy || profileConflict || !activeName ||
        location.hash !== "#character" || document.hidden || window.frameElement?.closest("[hidden]")) return;
      checking = true;
      try {
        const pending = writes;
        await pending;
        if (profileBusy || profileConflict || writes !== pending || !activeName) return;
        const name = activeName;
        const revision = profiles[name]?._revision;
        const latest = await accountStore.load();
        if (profileBusy || profileConflict || writes !== pending || activeName !== name ||
          location.hash !== "#character" || document.hidden || window.frameElement?.closest("[hidden]")) return;
        const remote = Object.hasOwn(latest, name) ? latest[name] : null;
        if (remote?._revision === revision && remote) return;
        if (JSON.stringify(currentProfile()) !== savedSnapshot || nameInput.value.trim() !== name ||
          editedField?.isConnected || createDialog.open || pendingLevel || !itemEditor.hidden ||
          !portraitCrop.hidden || extraName.value || extraRules.value) {
          pauseForProfileConflict(new Error(remote ? "This character was updated elsewhere." : "This character was renamed or deleted elsewhere."));
          return;
        }
        profiles = latest;
        showProfile(remote ? name : "");
        if (remote) status.textContent = `Loaded the latest account version of ${name}.`;
        else {
          rememberProfile("");
          showSetupPanel("my-character-profiles");
          status.textContent = "This character was renamed or deleted elsewhere. Saved characters has been refreshed.";
        }
      } catch (error) {
        console.warn("Could not check for Nimble character updates.", error);
        if (!profileConflict && !profileBusy) status.textContent = "Could not check for character updates. Your sheet is still open.";
      } finally {
        checking = false;
      }
    }
    async function loadWhenOpened() {
      if (loading || location.hash !== "#character") return;
      loading = true;
      if (await loadAccountProfiles()) {
        accountLoaded = true;
        window.removeEventListener("hashchange", loadWhenOpened);
      }
      loading = false;
    }
    byId("my-retry-profiles").addEventListener("click", loadWhenOpened);
    window.addEventListener("hashchange", loadWhenOpened);
    window.addEventListener("hashchange", checkForProfileUpdates);
    window.addEventListener("focus", checkForProfileUpdates);
    window.addEventListener("pageshow", checkForProfileUpdates);
    window.addEventListener("nimble-sheet-return", checkForProfileUpdates);
    document.addEventListener("visibilitychange", checkForProfileUpdates);
    loadWhenOpened();
  }
})();
