(function (root) {
  "use strict";

  const stats = ["STR", "DEX", "INT", "WIL"];
  const homebrew = typeof module !== "undefined" && module.exports ? require("./homebrew.js") : root.NimbleHomebrew;
  const oakClasses = typeof module !== "undefined" && module.exports ? require("./oak_classes.js") : root.NimbleOakClasses;
  const blueClasses = typeof module !== "undefined" && module.exports ? require("./blue_classes.js") : root.NimbleBlueClasses;
  const oakOptions = typeof module !== "undefined" && module.exports ? require("./oak_options.js") : root.NimbleOakOptions;
  const characterRules = typeof module !== "undefined" && module.exports ? require("./character.js") : root.CharacterRules;
  const blueAncestries = new Map(homebrew.blueAncestries.map((entry) => [entry.name, entry]));
  const blueBackgrounds = new Map(homebrew.blueBackgrounds.map((entry) => [entry.name, entry]));
  const blueVariant = (name, sheet) => {
    const variants = blueAncestries.get(name)?.variants;
    const choice = sheet[`blue:variant:${name}`];
    return variants && Object.hasOwn(variants, choice) ? variants[choice] : undefined;
  };
  const arrays = { Standard: [2, 2, 0, -1], Balanced: [2, 1, 1, 0], "Min-Max": [3, 1, -1, -1] };
  const skills = { Might: "STR", Finesse: "DEX", Stealth: "DEX", Arcana: "INT", Examination: "INT", Lore: "INT",
    Influence: "WIL", Insight: "WIL", Naturecraft: "WIL", Perception: "WIL" };
  const ancestryBonuses = {
    Human: { trait: "Tenacious", allSkills: 1 },
    Dwarf: { trait: "Stout", "Hit Dice": 2, "Max Wounds": 1, Speed: -1 },
    Elf: { trait: "Lithe", Speed: 1, initiativeAdvantage: true },
    Halfling: { trait: "Elusive", Stealth: 1 },
    Gnome: { trait: "Optimistic", Speed: -1 },
    Dragonborn: { trait: "Draconic Heritage", Defense: 1 },
    Orc: { trait: "Relentless", Might: 1 },
    "Half-Giant": { trait: "Strength of Stone", Might: 2 },
    Planarbeing: { trait: "Planeshift", "Max Wounds": -2 },
    Ratfolk: { trait: "Scurry", Speed: 1 },
    "Turtle/Stonefolk": { trait: "Slow & Steady", Defense: 4, Speed: -2 },
  };
  // Class-sheet starting values, independent of the character's later progression.
  const classes = {
    "Manawright (Artificer)": ["INT STR", 8, 13, "INT WIL", "Armor Prototype", "", "", "Weapon Prototype, Wrench, Notebook"],
    Berserker: ["STR DEX", 12, 20, "STR INT", "", "", "Battleaxe", "Rations (meat), Rope (50 ft.)"],
    Commander: ["STR INT", 10, 17, "STR DEX", "Rusty Mail", "", "Short Sword, Javelins", ""],
    Hexbinder: ["INT WIL", 8, 13, "WIL DEX", "Adventurer’s Garb", "", "Dagger", "Portable Cauldron"],
    Hunter: ["DEX WIL", 8, 13, "DEX INT", "Cheap Hides", "", "Shortbow, Dagger", "Hunting Trap"],
    Mage: ["INT WIL", 6, 10, "INT STR", "Adventurer’s Garb", "", "Staff", "Soap"],
    Oathsworn: ["STR WIL", 10, 17, "STR DEX", "Rusty Mail", "Wooden Buckler", "Mace", "Manacles"],
    Psion: ["WIL INT", 8, 13, "WIL DEX", "Adventurer’s Garb", "", "Dagger", "Vial of Pitch"],
    Revenant: ["WIL STR", 4, 7, "WIL DEX", "Rusty Mail", "", "Longsword", "Cherished Memento"],
    Shadowmancer: ["INT DEX", 8, 13, "INT WIL", "Adventurer’s Garb", "", "Sickle", "Shovel"],
    Shepherd: ["WIL STR", 10, 17, "WIL DEX", "Rusty Mail", "Wooden Buckler", "Mace", "Bell"],
    Songweaver: ["WIL INT", 8, 13, "WIL STR", "Adventurer’s Garb", "", "Dagger", "Instrument, Mirror"],
    Stormshifter: ["WIL DEX", 8, 13, "WIL STR", "Cheap Hides", "", "Staff", "Strange Plant"],
    "The Cheat": ["DEX INT", 6, 10, "DEX WIL", "Cheap Hides", "", "Dagger, Dagger, Sling", "Chalk"],
    Zephyr: ["DEX STR", 8, 13, "DEX INT", "", "", "Staff", "Traveling robes and sandals"],
    ...Object.fromEntries(Object.entries({ ...oakClasses, ...blueClasses }).map(([name, data]) => [name, data.starting]))
  };
  const armor = {
    "": [0, "DEX"], "Armor Prototype": [0, "DEX", undefined, "INT"],
    "Adventurer’s Garb": [2, "DEX"], "Minor Cloth Enchantment": [3, "DEX"], "Major Cloth Enchantment": [4, "DEX"], "Epic Cloth Enchantment": [5, "DEX"],
    "Cheap Hides": [3, "DEX"], "Ox Hide": [4, "DEX"], "Hard Leather": [5, "DEX"], Wyrmhide: [6, "DEX"],
    "Rusty Mail": [6, "DEX", 2], "Chain Shirt": [9, "DEX", 2], "Scale Mail": [12, "DEX", 2], Dragonscale: [15, "DEX", 2],
    "Rusty Plate": [10], "Half Plate": [14], "Full Plate": [18], "Adamantine Plate": [22], Custom: [0]
  };
  const armorCategories = {
    "Armor Prototype": "Invention",
    "Adventurer’s Garb": "Cloth", "Minor Cloth Enchantment": "Cloth", "Major Cloth Enchantment": "Cloth", "Epic Cloth Enchantment": "Cloth",
    "Cheap Hides": "Leather", "Ox Hide": "Leather", "Hard Leather": "Leather", Wyrmhide: "Leather",
    "Rusty Mail": "Mail", "Chain Shirt": "Mail", "Scale Mail": "Mail", Dragonscale: "Mail",
    "Rusty Plate": "Plate", "Half Plate": "Plate", "Full Plate": "Plate", "Adamantine Plate": "Plate"
  };
  const classProficiencies = {
    "Manawright (Artificer)": ["Inventions", "Inventions"],
    Berserker: ["None", "STR weapons"],
    Commander: ["Mail, shields", "All weapons"],
    Hexbinder: ["Cloth", "Blades, wands"],
    Hunter: ["Leather", "DEX weapons"],
    Mage: ["Cloth", "Blades, staves, wands"],
    Oathsworn: ["All armor", "Melee STR weapons"],
    Psion: ["Cloth", "None"],
    Revenant: ["All armor", "Two-handed melee weapons"],
    Shadowmancer: ["Cloth", "Blades, wands"],
    Shepherd: ["Mail, shields", "STR weapons, wands"],
    Songweaver: ["Cloth, leather", "DEX weapons, wands"],
    Stormshifter: ["Cloth or leather", "Staves, wands"],
    "The Cheat": ["Leather", "DEX weapons"],
    Zephyr: ["None", "Melee weapons, unarmed strikes"],
    Engineer: ["Leather, shields", "Firearms, kits, gadgets"],
    Specter: ["Cloth", "Blades, wands, staves"],
    Conduit: ["Cloth", "One-handed weapons"],
    Homebrewer: ["Mail", "Daggers"],
    Shaman: ["Leather", "Maces, staves, wands"],
    Sharpshooter: ["Leather", "DEX weapons"],
    Virtuoso: ["Leather", "DEX weapons"]
  };
  const shields = { "": 0, "Wooden Buckler": 2, "Iron Shield": 4, "Tower Shield": 6, "Dragon Shield": 8 };
  const proficiencyImplements = { wand: "Wand", kit: "Weapon kit", gadget: "Gadget" };
  const itemKinds = { item: "Item", weapon: "Weapon", armor: "Wearable / armor", shield: "Shield", focus: "Spellcasting focus",
    ...proficiencyImplements };
  const firearms = Object.fromEntries(blueClasses.Engineer.catalogs.Firearms.map((entry) => [entry.name, entry]));
  const weapons = {
    "Unarmed Strike": ["1d4", "STR", "Reach 1"], Dagger: ["1d4", "DEX", "Reach 1, Thrown 4, Light"],
    Sickle: ["1d4", "DEX", "Reach 1, Vicious"], Mace: ["1d6", "STR", "Reach 1"], Club: ["1d6", "STR", "Reach 1"],
    "Hand Axe": ["1d6", "STR", "Reach 1, Thrown 4"], Spear: ["1d6", "STR", "Reach 2"],
    "Short Sword": ["1d6", "STR/DEX", "Reach 1, Light"], Rapier: ["2d4", "DEX", "Reach 1"],
    Staff: ["1d8", "STR", "Reach 1, Two-handed"], Longsword: ["1d8", "STR", "Reach 1"],
    Battleaxe: ["1d10", "STR", "Reach 1, Two-handed"], "Pole Hammer": ["1d10", "STR", "Reach 2, Two-handed"],
    Glaive: ["1d10", "STR", "Reach 2, Two-handed"], "Great Spear": ["1d10", "STR", "Reach 2, Two-handed"],
    Greatmaul: ["3d4", "STR", "Reach 1, Two-handed"], Greataxe: ["2d6", "STR", "Reach 1, Two-handed"],
    Greatsword: ["1d12", "STR", "Reach 1, Two-handed"], Sling: ["1d4", "DEX", "Range 12, Vicious, Two-handed"],
    Javelins: ["1d6", "STR", "Range 8, Stack of 4"], "Throwing Hammers": ["1d8", "STR", "Range 4, Stack of 3"],
    Shortbow: ["1d6", "DEX", "Range 12, Two-handed"], Longbow: ["1d8", "DEX", "Range 16, Two-handed"],
    Crossbow: ["4d4", "DEX", "Range 8, Load 1 action, Two-handed"],
    "Handheld Ballista": ["1d20", "DEX", "Range 8, Load 2 actions, Two-handed"]
  };
  for (const [name, { kind, stats: gearStats }] of Object.entries(homebrew.oakEquipment)) {
    if (kind === "weapon") weapons[name] = gearStats;
    if (kind === "armor") armor[name] = gearStats;
    if (kind === "shield") shields[name] = gearStats[0];
  }
  for (const [name, { damage, properties }] of Object.entries(firearms)) weapons[name] = [damage, "DEX", properties];

  function number(value, fallback = 0) {
    return value !== undefined && value !== "" && Number.isInteger(Number(value)) ? Number(value) : fallback;
  }

  function baseArray(className, array) {
    const key = keyStats(className);
    const order = [...key, ...stats.filter((stat) => !key.includes(stat))];
    return Object.fromEntries(order.map((stat, index) => [stat, arrays[array][index]]));
  }

  function changeSetupClass(sheet, previous, next) {
    if (!previous || !next || previous === next) return;
    const preset = sheet.baseArray ?? Object.keys(arrays).find((name) => Object.entries(baseArray(previous, name))
      .every(([stat, value]) => number(sheet[`base:${stat}`], NaN) === value));
    if (Object.hasOwn(arrays, preset)) {
      sheet.baseArray = preset;
      for (const [stat, value] of Object.entries(baseArray(next, preset))) sheet[`base:${stat}`] = String(value);
    }
    for (const key of ["armorProficiencies", "weaponProficiencies", "capstoneFirst", "capstoneSecond", "frontlinerArmor", "currentMana",
      ...stats.map((stat) => `save:${stat}`)]) {
      const priorKey = `classSetup:${previous}:${key}`;
      const nextKey = `classSetup:${next}:${key}`;
      if (Object.hasOwn(sheet, key)) sheet[priorKey] = sheet[key];
      else delete sheet[priorKey];
      if (Object.hasOwn(sheet, nextKey)) sheet[key] = sheet[nextKey];
      else delete sheet[key];
      delete sheet[nextKey];
    }
  }

  function keyStats(className) {
    return classes[className][0].split(" ");
  }

  function resolveKey(text, key, level) {
    const formula = level === undefined ? text : text
      .replace(/\bLVL(?=\s*[+×]\s*KEY\b)/g, String(level))
      .replace(/\bKEY(\s*[+×]\s*)LVL\b/g, (_, operator) => `${level}${operator}KEY`);
    return formula.replace(/(?:\b(\d+)\s*([+×])\s*)?(\+\s*)?\bKEY\b(?![-\s]+(?:[Ss]tats?|STATS?)\b)/g,
      (_match, operand, operator, plus) => {
        if (operator) return String(operator === "×" ? Number(operand) * key : Number(operand) + key);
        return plus && key >= 0 ? `+${key}` : String(key);
      });
  }

  function resolveSheetText(text, { key, level, maxHP, spiritStats }) {
    const resolved = resolveKey(text, key, level)
      .replace(/\bLVL\b/g, String(level))
      .replace(/(\byour\s+|\+\s*)max(?:imum)?\s+HP\b/gi, (term) => `${term} (${maxHP})`);
    return spiritStats ? resolved.replace(/(\+\s*)?(?:(\d+)\s*×\s*)?\b(STR|WIL)\b/g, (_, plus, multiplier, stat) => {
      const total = Number(multiplier ?? 1) * spiritStats[stat];
      return plus && total >= 0 ? `+${total}` : String(total);
    }) : resolved;
  }

  function formulaPattern(spirit = false) {
    const variable = String.raw`\b(?:LVL\b|KEY\b(?![-\s]+(?:[Ss]tats?|STATS?)\b)${spirit ? "|STR\\b|WIL\\b" : ""})`;
    const term = String.raw`(?:${variable}|\b(?:\d*d\d+|\d+)\b)`;
    return new RegExp(String.raw`(?:${term}\s*[+×]\s*)*(?:\+\s*)?${variable}(?:\s*[+×]\s*${term})*`, "g");
  }
  const sheetFormulaPattern = formulaPattern();
  const spiritFormulaPattern = formulaPattern(true);
  function sheetFormulaParts(text, values) {
    const matches = [...text.matchAll(values.spiritStats ? spiritFormulaPattern : sheetFormulaPattern),
      ...text.matchAll(/(?:\byour\s+|\+\s*)max(?:imum)?\s+HP\b/gi)].sort((a, b) => a.index - b.index);
    const parts = [];
    let offset = 0;
    for (const { 0: formula, index } of matches) {
      if (index < offset) continue;
      if (index > offset) parts.push({ text: text.slice(offset, index) });
      parts.push({ text: resolveSheetText(formula, values), formula });
      offset = index + formula.length;
    }
    if (offset < text.length) parts.push({ text: text.slice(offset) });
    return parts;
  }

  function saveMode(character, sheet, stat, picks) {
    const [advantage, disadvantage] = classes[character.className][3].split(" ");
    const beast = activeBeastForms(character, sheet, picks);
    return sheet[`save:${stat}`] ?? (stat === advantage || (stat === "STR" && beast.hulking) ||
      (stat === "DEX" && beast.hasty) || stat === activeDirebeast(character, sheet)?.advantage ? "Advantage"
      : stat === disadvantage && character.ancestry !== "Celestial" && !blueVariant(character.ancestry, sheet)?.neutralSave ? "Disadvantage"
      : character.ancestry === "Fiendkin" && stat === sheet.flamebornSave && stat !== disadvantage ? "Advantage" : "Normal");
  }

  const languageOptions = ["Celestial", "Deep Speak", "Draconic", "Dwarvish", "Elvish", "Goblin", "Infernal", "Primordial", "Thieves’ Cant"];
  const languageSlots = (intelligence) => Math.min(languageOptions.length, Math.max(0, intelligence));
  function activeBackgrounds({ background, secondBackground } = {}) {
    return [background, background === "Made a BAD Choice" && secondBackground !== background ? secondBackground : ""].filter(Boolean);
  }

  function backgroundRest(character, { inWild = false, nearWater = false } = {}) {
    const backgrounds = activeBackgrounds(character);
    const homeAtSea = nearWater && backgrounds.includes("Home at Sea");
    return {
      extraPerDie: inWild && backgrounds.includes("Wild One"),
      recoveryMultiplier: homeAtSea ? 2 : 1
    };
  }

  function knownLanguages(manual, ancestry, intelligence, sheet = {}, features = [], character = {}) {
    const ancestryLanguages = {
      Dwarf: "Dwarvish", Elf: "Elvish", Gnome: "Dwarvish", Dragonborn: "Draconic", Goblin: "Goblin",
      Orc: "Goblin", Kobold: "Draconic", Fiendkin: "Infernal", Celestial: "Celestial",
      "Dryad/Shroomling": "Elvish", "Half-Giant": "Dwarvish",
    };
    const languages = new Map([["common", "Common"]]);
    const blue = blueAncestries.get(ancestry);
    const granted = blue ? (!blue.languageNeedsInt || intelligence >= 0 ? blue.language : "")
      : intelligence >= 0 && Object.hasOwn(ancestryLanguages, ancestry) ? ancestryLanguages[ancestry] : "";
    const choices = Array.from({ length: languageSlots(intelligence) }, (_, index) => sheet[`language:${index + 1}`])
      .filter((language) => languageOptions.includes(language));
    const thievesCant = features.some(({ name }) => /^thieves[’'] cant$/i.test(name)) ? "Thieves’ Cant" : "";
    const backgroundLanguage = activeBackgrounds(character).includes("Raised by Goblins") ? "Goblin" : "";
    for (const language of [...(manual || "").split(/[,;\n]/), granted, thievesCant, backgroundLanguage, ...choices]) {
      const name = language?.trim();
      if (name && !languages.has(name.toLowerCase())) languages.set(name.toLowerCase(), name);
    }
    return [...languages.values()].join(", ");
  }

  function ancestryChoices(character, size) {
    const choices = [];
    if (size === "Small or Medium") choices.push(["ancestrySize", "Character size", ["Small", "Medium"]]);
    if (character.ancestry === "Fiendkin") {
      const saves = classes[character.className][3].split(" ");
      choices.push(["flamebornSave", "Flameborn: give a neutral save advantage", stats.filter((stat) => !saves.includes(stat))]);
    }
    if (character.ancestry === "Changeling") {
      choices.push(["shiftingSkill", "Shifting skill (+2)", Object.keys(skills).sort()]);
    }
    const blue = blueAncestries.get(character.ancestry);
    if (blue?.variants) choices.push([`blue:variant:${blue.name}`, blue.choice, Object.keys(blue.variants)]);
    if (blue?.chooseStat) choices.push(["blue:asuraStat", "Academic Prowess: stat to increase", stats]);
    return choices;
  }

  function ancestryMovement(ancestry, armorName) {
    if (blueAncestries.get(ancestry)?.swimming) return "Swimming Speed equals walking Speed.";
    if (ancestry !== "Birdfolk") return "";
    if (armorName === "Custom") return "Hollow Bones: Can fly if the GM confirms this armor is Leather or lighter.";
    return ["Rusty Mail", "Chain Shirt", "Scale Mail", "Dragonscale", "Rusty Plate", "Half Plate", "Full Plate", "Adamantine Plate"].includes(armorName) ||
      ["Mail", "Plate"].includes(homebrew.oakEquipment[armorName]?.type)
      ? "Hollow Bones: Flight unavailable in armor heavier than Leather."
      : "Flying Speed (Hollow Bones)";
  }

  function startingGear(className) {
    const [, , , , armor, shield, weapons, inventory] = classes[className];
    return { armor, shield, weapons, inventory };
  }

  function armorTraining(className, features) {
    let [armor] = classProficiencies[className];
    const has = (name) => features.some((feature) => feature.name === name);
    if (has("Divine Scholar")) armor = "Cloth";
    if (has("Scrapper's Armory")) armor += ", Mail";
    if (has("Iron Armory")) armor += ", Plate, shields";
    if (className === "Virtuoso" && has("Guardian")) armor += ", shields";
    return armor;
  }

  const armorTiers = ["Cloth", "Leather", "Mail", "Plate"];
  const armorTier = (armor) => armorTiers.findLastIndex((tier) => new RegExp(`\\b${tier}\\b`, "i").test(armor));
  const frontlinerArmorHP = (armor, sheet) => sheet.frontlinerArmor === "hp" || /^(None|All armor)$/.test(armor) ||
    armorTier(armor) === armorTiers.length - 1;

  function proficiencies(className, sheet, features = [], picks = {}) {
    let armor = armorTraining(className, features);
    let [, weapon] = classProficiencies[className];
    const has = (name) => features.some((feature) => feature.name === name);
    const add = (current, extra) => current === "None" ? extra : `${current}, ${extra}`;
    const frontliner = picks[JSON.stringify([className, oakOptions.martial, 3, "Frontliner"])];
    if (has("Divine Scholar")) weapon = "Wands";
    if (has("Scrapper's Armory")) weapon = add(weapon, "Hammers, maces");
    const ironArmory = features.find(({ name }) => name === "Iron Armory");
    if (ironArmory) {
      const key = JSON.stringify([className, ironArmory.subclass, ironArmory.level, ironArmory.name]);
      for (const name of new Set([picks[key], picks[`${key}:1`]])) {
        if (meleeProficiencyWeapons().includes(name)) weapon = add(weapon, name);
      }
    }
    if (has("Skirmisher") && className === "Sharpshooter") weapon = add(weapon, "Melee weapons");
    if (has("Crossbow Specialist")) weapon = add(weapon, "Crossbow, Handheld Ballista");
    if (has("Frontliner")) {
      if (frontliner === oakOptions.frontliner[0]) weapon = add(weapon, "STR weapons");
      if (frontliner === oakOptions.frontliner[1]) weapon = add(weapon, "DEX weapons");
      const tier = armorTier(armor);
      if (tier >= 0 && !frontlinerArmorHP(armor, sheet)) armor = add(armor, armorTiers[tier + 1]);
    }
    return [armor, weapon].map((starting, index) => {
      const key = index === 0 ? "armorProficiencies" : "weaponProficiencies";
      const label = index === 0 ? "Armor & shields" : "Weapons & implements";
      return { key, label, starting, known: sheet[key]?.trim() || starting };
    });
  }

  function itemCategory({ kind, base }) {
    const oak = Object.hasOwn(homebrew.oakEquipment, base) && homebrew.oakEquipment[base];
    if (oak && oak.kind === kind && oak.type) return oak.type;
    if (kind === "armor" && Object.hasOwn(armorCategories, base)) return armorCategories[base];
    if (kind !== "weapon" || !Object.hasOwn(weapons, base)) return "";
    if (base === "Unarmed Strike") return "Unarmed";
    if (Object.hasOwn(firearms, base) || /\bMisfire\b/.test(weapons[base][2])) return "Firearm";
    return /(?:^|, )Range \d/.test(weapons[base][2]) ? "Ranged" : "Melee";
  }

  function meleeProficiencyWeapons() {
    return Object.keys(weapons).filter((base) => itemCategory({ kind: "weapon", base }) === "Melee").sort();
  }

  const proficiencyToken = (text) => text.trim().toLowerCase()
    .replace(/\b(?:two|2)[ -]handed\b/g, "two-handed")
    .replace(/\b(?:one|1)[ -]handed\b/g, "one-handed")
    .replace(/\barmour\b/g, "armor").replace(/\bstaves\b/g, "staff")
    .replace(/\bswords\b/g, "sword").replace(/s$/, "");

  function needsProficiencyWarning(item, proficiencies) {
    return Boolean(item.equipped) && lacksItemProficiency(item, proficiencies);
  }

  function lacksItemProficiency({ noProficiencyRequired, kind, base, name }, proficiencies) {
    const implement = Object.hasOwn(proficiencyImplements, kind);
    if (noProficiencyRequired === true || (!implement && !["armor", "shield", "weapon"].includes(kind))) return false;
    const category = itemCategory({ kind, base });
    const weapon = implement || kind === "weapon" || category === "Dagger";
    const known = proficiencies.find(({ key }) => key === (weapon ? "weaponProficiencies" : "armorProficiencies")).known;
    const groups = [base, name];
    if (implement) {
      groups.push(kind, proficiencyImplements[kind]);
    } else if (!weapon) {
      if (kind === "shield") groups.push("Shield");
      else groups.push("All armor", category, category && `${category} armor`);
    } else if (category === "Unarmed") groups.push("Unarmed", "Unarmed strike");
    else {
      const template = category === "Dagger" ? "Dagger" : base;
      const [, stat, traits] = Object.hasOwn(weapons, template) ? weapons[template] : [];
      const melee = category === "Melee" || category === "Dagger";
      groups.push("All weapons", melee ? "Melee weapons" : category && `${category} weapons`, category, template);
      for (const ability of stat?.split("/") || []) {
        groups.push(`${ability} weapons`);
        if (melee) groups.push(`Melee ${ability} weapons`);
      }
      if (traits) {
        const twoHanded = /\bTwo-handed\b/i.test(traits) || template === "Longsword";
        if (twoHanded && melee) groups.push("Two-handed melee weapons", "Two-handed melee");
        if (!twoHanded) groups.push("One-handed weapons");
      }
      const catalogName = template || name;
      if (/dagger|sword|rapier|sickle|glaive/i.test(catalogName)) groups.push("Blade");
      const namedGroups = catalogName.match(/\b(?:mace|staff|wand|kit|gadget|hammer)s?\b/gi);
      if (namedGroups) groups.push(...namedGroups);
      if (catalogName === "Greatmaul") groups.push("Hammer");
      if (catalogName === "Weapon Prototype") groups.push("Invention");
    }
    const allowed = new Set(groups.filter(Boolean).map(proficiencyToken));
    return !known.split(/[,;\n]|\s+(?:or|and)\s+/i).map(proficiencyToken).some((token) => token !== "none" && allowed.has(token));
  }

  function inventoryItems(sheet) {
    if (sheet.inventoryVersion === "1") {
      return Object.entries(sheet).filter(([key]) => /^item:\d+$/.test(key)).flatMap(([key, value]) => {
        try {
          const item = JSON.parse(value);
          if (item && typeof item.name === "string" && Object.hasOwn(itemKinds, item.kind)) return [item];
        } catch (error) {
          console.warn(`Could not read inventory ${key}.`, error);
          return [];
        }
        console.warn(`Invalid inventory ${key}.`);
        return [];
      });
    }
    return [
      ...(sheet.armor ? [{ name: sheet.armor, kind: "armor", base: sheet.armor, equipped: true,
        ...(sheet.armor === "Custom" ? { defense: number(sheet.customArmor) } : {}) }] : []),
      ...(sheet.shield ? [{ name: sheet.shield, kind: "shield", base: sheet.shield, equipped: true }] : []),
      ...(sheet.weapons || "").split(/\r?\n|,\s*(?![^()]*\))/).map((name) => name.trim()).filter(Boolean)
        .map((name) => ({ name, kind: "weapon", base: Object.hasOwn(weapons, name) ? name : "", equipped: true }))
    ];
  }

  function equipInventoryItem(items, index) {
    const item = items[index];
    if (!item || item.kind === "item") return items;
    const exclusive = ["armor", "shield", "focus"].includes(item.kind);
    return items.map((other, at) => at === index ? { ...other, equipped: !item.equipped }
      : !item.equipped && exclusive && item.kind === other.kind && other.equipped
        ? { ...other, equipped: false } : other);
  }

  function writeInventory(sheet, items) {
    for (const key of Object.keys(sheet)) {
      if (/^item:\d+$/.test(key) || ["armor", "customArmor", "shield", "weapons"].includes(key)) delete sheet[key];
    }
    sheet.inventoryVersion = "1";
    items.forEach((item, index) => { sheet[`item:${index}`] = JSON.stringify(item); });
  }

  function breakdown(parts) {
    return { parts, total: parts.reduce((sum, [, value]) => sum + value, 0) };
  }

  function capstone(features) {
    return features.find(({ level, description }) => level === 20 &&
      /(?:increase any 2 stats by 1|\+1 to any 2 of your stats)/i.test(description));
  }

  function skillSlots(level, sheet) {
    const starting = Math.max(0, Math.min(4, number(sheet.extraSkillPoints)));
    return [
      ...Array.from({ length: starting }, (_, index) => [`startSkill:${index + 1}`, `Starting skill point ${index + 1}`]),
      ...Array.from({ length: level - 1 }, (_, index) => [`levelSkill:${index + 2}`, `Level ${index + 2} skill point`])
    ];
  }

  function skillGrants(level, sheet) {
    const chosen = skillSlots(level, sheet).map(([key]) => sheet[key]);
    return Object.fromEntries(Object.keys(skills).map((skill) => [skill,
      chosen.filter((picked) => picked === skill).length]));
  }

  function skillTransfers(level, sheet) {
    const changes = Object.fromEntries(Object.keys(skills).map((skill) => [skill, 0]));
    for (let at = 2; at <= level; at++) {
      const [from, to] = (sheet[`skillMove:${at}`] || "").split("|");
      if (from !== to && Object.hasOwn(skills, from) && Object.hasOwn(skills, to)) {
        changes[from]--;
        changes[to]++;
      }
    }
    return changes;
  }

  function statTotals(character, sheet, features, picks) {
    const { className } = character;
    const defaults = baseArray(className, "Standard");
    const parts = Object.fromEntries(stats.map((stat) => [stat, [
      ["Base", number(sheet[`base:${stat}`], defaults[stat])], ["Manual bonus", number(sheet[`bonus:${stat}`])]
    ]]));
    const blue = blueAncestries.get(character.ancestry);
    for (const stat of stats) {
      const bonus = (blue?.bonuses?.[stat] || 0) + Number(Boolean(blue?.chooseStat && sheet["blue:asuraStat"] === stat));
      if (bonus) parts[stat].push([blue.trait, bonus]);
    }
    for (const feature of features) {
      if (!feature.choice || !/(?:key|secondary) stat/i.test(feature.name)) continue;
      const selected = picks[JSON.stringify([className, feature.subclass, feature.level, feature.name])];
      if (stats.includes(selected) && feature.description.includes(selected)) {
        parts[selected].push([`${feature.name} (level ${feature.level})`, 1]);
      }
    }
    const final = capstone(features);
    if (final) {
      for (const stat of new Set([sheet.capstoneFirst, sheet.capstoneSecond])) {
        if (stats.includes(stat)) parts[stat].push([`${final.name} (level 20)`, 1]);
      }
    }
    return Object.fromEntries(stats.map((stat) => [stat, breakdown(parts[stat])]));
  }

  function dashboardForm({ className, subclass, level }) {
    if (className === "Shepherd") return { key: "lifebindingSpirit", label: "Lifebinding Spirit", persistent: true };
    if (className === "Virtuoso" && level >= 2) {
      return { key: "stylish", label: "Stylish", atInitiative: true };
    }
    if (className === "Homebrewer" && subclass === "Alchemical Abomination (story)" && level >= 3) {
      return { key: "beastForm", label: "Beast Form", atInitiative: true };
    }
    if (className === "Conduit" && subclass === "Secrets of the Specter" && level >= 3) {
      return { key: "conduitSpectral", label: "Spectral", atInitiative: true };
    }
    if (className === "Stormshifter") return { key: "beastshift", label: "Beastshift" };
    if (className === "Berserker" && subclass === "Path of the Lycan" && level >= 3) {
      return { key: "lycanBeastForm", label: "Beast Form" };
    }
  }

  function activeBeastForms(character, sheet, picks = {}) {
    if (sheet.beastForm !== "yes" || dashboardForm(character)?.key !== "beastForm") return {};
    const { className, subclass, level } = character;
    const form = picks[JSON.stringify([className, subclass, 3, "Beast Form"])];
    return { hulking: level >= 15 || form === "Hulking Beast", hasty: level >= 15 || form === "Hasty Monster" };
  }

  function activeDirebeast(character, sheet) {
    if (character.className !== "Stormshifter" || !sheet.beastshift || sheet.beastshift === "yes") return;
    const name = sheet.beastshift;
    if (name === "Harmless Beast") return { name };
    const forms = characterRules.direbeastForms(character);
    if (Object.hasOwn(forms, name) && (!forms[name].shellHP || number(sheet.tempHP) > 0)) return { name, ...forms[name] };
  }

  function derived(character, sheet, features, picks) {
    const { className, level, ancestry } = character;
    const blue = blueAncestries.get(ancestry);
    const origin = blue ? { trait: blue.trait, ...blue.bonuses, ...blueVariant(ancestry, sheet)?.bonuses }
      : Object.hasOwn(ancestryBonuses, ancestry) ? ancestryBonuses[ancestry] : {};
    const ancestryPart = (bonus) => bonus ? [[origin.trait, bonus]] : [];
    const backgrounds = activeBackgrounds(character);
    const backgroundBonuses = {
      "Back Out of Retirement": { "Max Wounds": -1 },
      "Devoted Protector": { "Max Wounds": sheet.protectedAllyNearby === "yes" ? 3 : 0 },
      Fearless: { Initiative: 1, Defense: -1 },
      Survivalist: { "Hit Dice": 1 },
      "Wild One": { Naturecraft: 1 }
    };
    const backgroundParts = (stat) => backgrounds.flatMap((name) => {
      const bonus = Object.hasOwn(backgroundBonuses, name) ? backgroundBonuses[name][stat] : blueBackgrounds.get(name)?.bonuses?.[stat];
      return bonus ? [[name, bonus]] : [];
    });
    const beast = activeBeastForms(character, sheet, picks);
    const direbeast = activeDirebeast(character, sheet);
    const [, baseDie, startingHP] = classes[className];
    const classDie = beast.hulking ? 8 : baseDie;
    const ancestryDie = (die) => ancestry === "Oozeling/Construct" ? ({ 4: 6, 6: 8, 8: 10, 10: 12, 12: 20 })[die] ?? die : die;
    const hitDie = ancestryDie(classDie);
    const advancementDie = ancestryDie(baseDie);
    const totals = statTotals(character, sheet, features, picks);
    const value = (stat) => totals[stat].total;
    const key = Math.max(...keyStats(className).map(value));
    const has = (name) => features.some((feature) => feature.name === name);
    const frontliner = character.subclass === oakOptions.martial && level >= 3;
    const frontlinerChoice = frontliner && picks[JSON.stringify([className, oakOptions.martial, 3, "Frontliner"])];
    const stylish = sheet.stylish === "yes" && dashboardForm(character)?.key === "stylish" ? [["Stylish (KEY)", key]] : [];
    const items = inventoryItems(sheet);
    const equippedArmor = items.find(({ kind, equipped }) => kind === "armor" && equipped);
    const equippedShield = items.find(({ kind, equipped }) => kind === "shield" && equipped);
    const gear = (equippedArmor && Object.hasOwn(armor, equippedArmor.base) && equippedArmor.base) ||
      (equippedArmor?.defense !== undefined ? "Custom" : "");
    const [armorValue, armorStat, cap, secondStat] = armor[gear];
    const armorDefense = breakdown(gear ? [[equippedArmor.name, number(equippedArmor.defense, armorValue)],
      ...(armorStat ? [[cap ? `${armorStat} (max ${cap})` : armorStat, Math.min(value(armorStat), cap ?? Infinity)]] : []),
      ...(secondStat ? [[secondStat, value(secondStat)]] : [])]
      : [["DEX (unarmored)", value("DEX")], ...(className === "Zephyr" ? [["Iron Defense", value("STR") * (level >= 5 ? 3 : 1)]] : [])]);
    const defense = [...armorDefense.parts];
    if (direbeast?.defenseScale) defense.push([direbeast.name, direbeast.defenseScale * value(direbeast.defenseStat || "WIL")]);
    if (frontliner && level >= 11 && number(sheet.combatRushDefense) > 0) defense.push(["Combat Rush", number(sheet.combatRushDefense)]);
    if (beast.hasty && !gear) defense.push(["Hasty Monster (LVL)", level]);
    if (equippedShield) defense.push([equippedShield.name, number(equippedShield.defense,
      Object.hasOwn(shields, equippedShield.base) ? shields[equippedShield.base] : 0)]);
    const shieldStats = equippedShield && homebrew.oakEquipment[equippedShield.base]?.stats;
    if (shieldStats?.[1]) {
      const [, stat, limit] = shieldStats;
      defense.push([`${equippedShield.name}: ${stat} (max ${limit})`, Math.min(value(stat), limit)]);
    }
    const gearSpeed = [equippedArmor, equippedShield].flatMap((item) => {
      const speed = item && homebrew.oakEquipment[item.base]?.speed;
      return speed ? [[item.name, speed]] : [];
    });
    if (ancestry === "Ratfolk" && sheet.scurry === "yes") defense.push(["Scurry (moved last turn)", 2]);
    const swift = !gear && has("Swift Feet") ? (has("Swift Feet (2)") ? 4 : 2) : 0;
    const measure = (key, parts) => breakdown([...parts, ...ancestryPart(origin[key]), ...backgroundParts(key),
      ["Manual bonus", number(sheet[`bonus:${key}`])]]);
    const skilled = {};
    for (const feature of features.filter(({ name }) => name === "Skilled Hero")) {
      for (const match of feature.description.matchAll(/([+–-]\d+)\s+(?:to\s+)?([^+–-]+)/g)) {
        for (const skill of Object.keys(skills)) {
          if (new RegExp(`\\b${skill}\\b`).test(match[2])) skilled[skill] = Number(match[1].replace("–", "-"));
        }
      }
    }
    const hpSteps = Array.from({ length: level - 1 }, (_, index) =>
      [`Level ${index + 2} HP`, number(sheet[`hp:${index + 2}`], advancementDie / 2)]);
    const grants = skillGrants(level, sheet);
    const transfers = skillTransfers(level, sheet);
    return {
      stats: totals, hitDie, advancementDie, key, armorDefense, items, direbeast, initiativeAdvantage: Boolean(origin.initiativeAdvantage),
      metrics: {
        "Max HP": measure("Max HP", [["Starting HP", startingHP], ...hpSteps,
          ...(has("Conduit Supreme") ? [["Conduit Supreme", 20]] : []), ...(beast.hulking ? [["Hulking Beast", 5]] : []),
          ...(frontlinerChoice === oakOptions.frontliner[0] ? [["Frontliner", 10]] : []),
          ...(frontliner && frontlinerArmorHP(armorTraining(className, features), sheet) ? [["Frontliner armor alternative", 5]] : [])]),
        "Hit Dice": measure("Hit Dice", [["Level", level], ...(has("Potent Bloom") ? [["Potent Bloom (KEY)", key]] : []),
          ...(className === "Shaman" && has("Compassion") ? [["Compassion", 2]] : [])]),
        "Max Wounds": measure("Max Wounds", [["Base", 6],
          ...(className === "Shaman" ? [["Indomitable", 2 + Number(level >= 7) + Number(level >= 14)]] : []),
          ...(features.some(({ name, subclass }) => name === "Hemotherapy" && subclass === homebrew.oakSubclass) ? [["Hemotherapy", 2]] : [])]),
        Defense: measure("Defense", [...defense, ...stylish]),
        Initiative: measure("Initiative", [["DEX", value("DEX")], ...(swift ? [["Swift Feet", swift]] : []),
          ...(className === "Homebrewer" && has("Pregame") ? [["Pregame (INT)", value("INT")]] : [])]),
        Speed: direbeast?.fixedSpeed !== undefined ? breakdown([[direbeast.name, direbeast.fixedSpeed]]) : measure("Speed", [["Base", 6], ...gearSpeed, ...stylish,
          ...(direbeast?.speedScale ? [[direbeast.name, direbeast.speedScale * value("DEX")]] : []),
          ...(frontlinerChoice === oakOptions.frontliner[1] ? [["Frontliner", 2]] : []),
          ...(swift ? [["Swift Feet", swift]] : []), ...(has("Explorer of the Wilds") ? [["Explorer of the Wilds", 2]] : [])]),
        Actions: measure("Actions", [[className === "Revenant" ? "Between Two Worlds" : "Base", className === "Revenant" ? 2 : 3],
          ...(has("Windborne") ? [["Windborne", 1]] : []),
          ...(className === "Sharpshooter" && level >= 2 && sheet.quickdraw === "yes"
            ? [["Quickdraw", 1 + Number(level >= 9) + Number(level >= 17)]] : [])]),
        "Inventory slots": measure("Inventory slots", [["Base", 10], ["STR", value("STR")]])
      },
      skills: Object.fromEntries(Object.entries(skills).map(([skill, stat]) => [skill, breakdown([
        [stat, value(stat)], ["Skilled Hero", skilled[skill] || 0], ["Allocated points", grants[skill]],
        ["Level-up transfers", transfers[skill]],
        ...ancestryPart(origin.allSkills ?? origin[skill]),
        ...backgroundParts(skill),
        ...(skill === "Insight" && has("Paranormal Perception") ? [["Paranormal Perception", 4]] : []),
        ...(className === "Sharpshooter" && skill === "Insight" && has("Looking at the Mirror") ? [["Looking at the Mirror", 4]] : []),
        ...(className === "Sharpshooter" && skill === "Examination" && has("Detective") ? [["Detective", 4]] : []),
        ...(skill === "Might" && beast.hulking ? [["Hulking Beast", 4]] : []),
        ...(beast.hasty && ["Finesse", "Stealth"].includes(skill) ? [["Hasty Monster", 2]] : []),
        ...(ancestry === "Changeling" && sheet.shiftingSkill === skill ? [["New Place, New Face", 2]] : []),
        ["Manual points / override", number(sheet[`skill:${skill}`])]
      ])]))
    };
  }

  function spellTiming(spell) {
    const text = spell.description || "";
    const reactionOnly = /\bReaction(?=:|\s+(?:when|to|on)\b)|^Castable only while Defending\b/i.test(text);
    const reactionAlso = spell.reactionMana !== undefined || /\bcast (?:as a Reaction|while Defending)\b/i.test(text);
    const modes = ["exploration"];
    if (!reactionOnly && /\bactions?\b/i.test(spell.casting_time || "")) modes.push("actions");
    if (reactionOnly || reactionAlso) modes.push("reactions");
    const reactionCost = text.match(/cast as a Reaction for (\d+) mana/i)?.[1];
    return { modes, reactionCost: spell.reactionMana !== undefined ? spell.tier + spell.reactionMana
      : reactionCost === undefined ? spell.tier : Number(reactionCost) };
  }

  function abilityCost({ activation = "", description = "" }, mode) {
    const text = `${activation}. ${description}`;
    if (mode === "reactions") {
      if (/\bfree reaction\b/i.test(text)) return "Free reaction";
      const paid = text.match(/\b(\d+)[ -]actions?\s*[:,–—-]?\s*reaction\b/i);
      if (paid) return actionCostLabel(paid[1], "reaction");
      if (/\b(?:when(?:ever)? you defend|while defending)\b/i.test(text) && !/\bReaction\b/i.test(activation)) return "When Defending";
      if (/\breaction\b/i.test(activation) ||
          /(?:^|[.!?]\s+)(?:\([^)]*\)\s*)?reaction(?:[.:]|\s+(?:when|to|on)\b)|\bas a reaction\b/i.test(text)) return "1 action";
    }
    if (/\bfree action\b/i.test(activation) || /\bas a free action\b|(?:^|[.!?]\s+)(?:\([^)]*\)\s*)?free action:/i.test(description)) return "Free action";
    const paid = activation.match(/^\s*(\d+)\s+actions?\b/i) ||
      description.match(/(?:^|[.!?,;]\s+)(?:\([^)]*\)\s*)?(?:(?:take|spend)\s+)?(\d+)\s+actions?\b(?!\s*[:,–—-]?\s*reaction\b)|\bas an action\b/i);
    if (paid) return actionCostLabel(paid[1] ?? "1");
    if (/^action\b/i.test(activation) || /(?:^|[.!?]\s+)(?:\([^)]*\)\s*)?action:/i.test(description)) return "1 action";
    if (/^passive\b/i.test(activation)) return "Passive";
    return "";
  }

  function actionCostLabel(count, free = "action") {
    const n = Number(count);
    return n === 0 ? `Free ${free}` : `${n} ${n === 1 ? "action" : "actions"}`;
  }

  function actionCount(label) {
    const paid = label.match(/^(\d+) actions?$/i);
    return paid ? Number(paid[1]) : /^free (?:action|reaction)$/i.test(label) ? 0 : undefined;
  }

  function spellActionCost(spell, mode, self = false) {
    const listed = (spell.casting_time || "").match(/^(\d+) actions?$/i);
    const base = listed ? Number(listed[1]) : undefined;
    if (mode !== "reactions") return base;
    if (self && /\b0 actions on yourself\b/i.test(spell.description)) return 0;
    if (spellTiming(spell).modes.includes("actions")) return actionCount(abilityCost(spell, mode)) ?? 1;
    return base ?? actionCount(abilityCost(spell, mode)) ?? 1;
  }

  function abilityUseLimits(text, values) {
    const period = "safe rest|field rest|long rest|short rest|rest|encounter|combat|turn|round|day|week|year|session|location";
    const words = { one: 1, two: 2, three: 3, four: 4, five: 5 };
    const term = `(?:\\d+|STR|DEX|INT|WIL|KEY|LVL|${Object.keys(words).join("|")})`;
    const amount = `${term}(?:\\s*[×*+]\\s*${term}){0,2}`;
    const limits = new Map();
    const add = (count, cadence, extra = false) => {
      const value = (token) => /^\d+$/.test(token) ? Number(token) : words[token.toLowerCase()] ?? values[token.toUpperCase()];
      const max = count.split("+").reduce((total, part) => total + part.trim().split(/[×*]/)
        .reduce((product, token) => product * value(token.trim()), 1), 0);
      if (!Number.isSafeInteger(max)) return;
      const reset = { "long rest": "safe rest", "short rest": "field rest", combat: "encounter" }[cadence.toLowerCase()] ?? cadence.toLowerCase();
      limits.set(reset, { max: Math.max(0, max), reset, ...(extra ? { extra } : {}) });
    };
    for (const match of text.matchAll(new RegExp(`\\b(once|twice|thrice)\\s+per\\s+(${period})\\b`, "gi"))) {
      add(String({ once: 1, twice: 2, thrice: 3 }[match[1].toLowerCase()]), match[2]);
    }
    for (const match of text.matchAll(new RegExp(`\\b(${amount})\\s+(?:(extra|additional)\\s+)?(?:times|uses?(?:\\(s\\))?)\\s*(?:per\\s+|/\\s*|a\\s+)(${period})\\b`, "gi"))) {
      if (/[+-]\s*$/.test(text.slice(0, match.index))) continue;
      add(match[1], match[3], Boolean(match[2]) && /\bplus\s*$/i.test(text.slice(0, match.index)));
    }
    for (const match of text.matchAll(new RegExp(`(?:^|[(,:;•.!?]|\\b(?:used?|free))\\s*(${amount})\\s*×?\\s*/\\s*(${period})\\b`, "gi"))) {
      add(match[1], match[2]);
    }
    return [...limits.values()];
  }

  function spellUseRules(text = "") {
    const body = text.replace(/^\s*(?:(?:range|reach):[^.]+\.\s*)*/i, "");
    const compact = body.match(/^\(\d+\s*\/\s*(?:turn|round|encounter)\s*\)(?!\s*Any friendly creature may use\b)/i) ??
      body.match(/^(?:Damage:|ALL your Shadows\b)[^.!?]*?(\(\d+\s*\/\s*(?:turn|round|encounter)\s*\))/i);
    if (compact) return compact[1] ?? compact[0];
    if (/\beach reaction is limited to 1\/round\b/i.test(text)) return "Once per round";
    return text.match(/\b(?:once|twice|thrice|\d+ (?:times|uses)) per [\w ]+(?=:\s*after casting\b)/i)?.[0]
      ?? text.match(/\b(?:once|twice|thrice|\d+ times) per (?:turn|round|encounter)(?=\s*,?\s+(?:you (?:can|may) )?cast (?:this spell|it)\b)/i)?.[0]
      ?? (/\bone week of Safe Rest before casting again\b|\bSafe Rest for 1 week before (?:using it again|you can use it again)\b/i.test(text) ? "Once per week" :
        /\bwait a year before casting again\b/i.test(text) ? "Once per year" : "");
  }

  // These limits are on using an ongoing effect, not on casting or on each target.
  const spellEffectUses = {
    core: {
      "Lifebinding Spirit": ["Mend", "WIL uses per Safe Rest", 1],
      "Warding Bond": ["Take the ward's damage", "Once per round"],
      "Celestial Legion": ["Call on the Legion", "Once per turn"],
      "Seething Storm": ["Free move", "Once per round"]
    },
    blue: {
      "Abyssal Drift": ["Free move", "Once per round"],
      "Natures Herald": ["Wraithvine or Serene Grace", "Once per turn", 2]
    }
  };

  function spellUseTrackers(spell, description = spell.description) {
    const effect = spellEffectUses[spell.source ?? "core"]?.[spell.name];
    return [["", spellUseRules(description)], ...(effect ? [effect] : [])];
  }

  function usePayment(limits) {
    const reserve = limits.find(({ extra }) => extra);
    const base = reserve && limits.find(({ reset }) => reset === "encounter");
    const charged = limits.filter((limit) => !base || limit !== (base.spent < base.max ? reserve : base));
    const empty = charged.find(({ spent, max }) => spent >= max);
    return empty ? { error: `No ${empty.reset} uses remaining${empty.label ? ` for ${empty.label}` : ""}.` }
      : { charged };
  }

  function isCombatPassive(activation, description, modes) {
    if (!modes.has("exploration") || /\b(?:action|reaction)\b/i.test(activation)) return false;
    const text = `${activation} ${description}`;
    return /\b(?:combat|attacks?|damage|crits?|critical hits?|defense|initiative|temporar(?:y|ily) HP|temp HP|resistan(?:t|ce)|vulnerab(?:le|ility)|saving throws?)\b/i.test(text) ||
      /\b(?:per|each|every|next|last|previous|first|following|this|same|your|their|its|\d+)\s+(?:turns?|rounds?)\b/i.test(text) ||
      /\b(?:start|beginning|end|rest) of (?:(?:the|an?|this|your|their|its|next|each)\s+){0,2}(?:turn|round|encounter)\b/i.test(text) ||
      /\b(?:per|each|every|this|same)\s+encounter\b|\b(?:for|during)\s+(?:an?|the)\s+(?:turn|round)\b/i.test(text);
  }

  const appearancePresets = {
    forest: { accent: "#397454", darkAccent: "#79c599" },
    arcane: { accent: "#327bb3", darkAccent: "#8dcfff" },
    lilac: { accent: "#865197", darkAccent: "#d0a1e0" },
    "crimson-red": { accent: "#ad2119", darkAccent: "#f34d3d" }
  };

  function sheetAppearance(preset, accent) {
    if (preset === "crimson") preset = "lilac";
    if (Object.hasOwn(appearancePresets, preset)) return { preset, ...appearancePresets[preset] };
    if (preset === "custom" && typeof accent === "string" && /^#[0-9a-f]{6}$/i.test(accent)) {
      return { preset, accent: accent.toLowerCase() };
    }
    return { preset: "tavern", accent: "" };
  }

  const api = { stats, arrays, skills, classes, armor, shields, weapons, firearms, itemKinds, number, baseArray, changeSetupClass, startingGear, proficiencies, itemCategory, meleeProficiencyWeapons, lacksItemProficiency, needsProficiencyWarning, inventoryItems, equipInventoryItem, writeInventory, derived, dashboardForm, keyStats, resolveKey, resolveSheetText, sheetFormulaParts, saveMode, knownLanguages, languageOptions, languageSlots, activeBackgrounds, backgroundRest, ancestryChoices, ancestryMovement, capstone, skillSlots, skillGrants, spellTiming, spellActionCost, abilityCost, actionCostLabel, actionCount, abilityUseLimits, spellUseRules, spellUseTrackers, usePayment, isCombatPassive, sheetAppearance };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CharacterSheetRules = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
