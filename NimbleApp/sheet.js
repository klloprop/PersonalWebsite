(function (root) {
  "use strict";

  const stats = ["STR", "DEX", "INT", "WIL"];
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
    Zephyr: ["DEX STR", 8, 13, "DEX INT", "", "", "Staff", "Traveling robes and sandals"]
  };
  const armor = {
    "": [0, "DEX"], "Armor Prototype": [0, "DEX", undefined, "INT"],
    "Adventurer’s Garb": [2, "DEX"], "Minor Cloth Enchantment": [3, "DEX"], "Major Cloth Enchantment": [4, "DEX"], "Epic Cloth Enchantment": [5, "DEX"],
    "Cheap Hides": [3, "DEX"], "Ox Hide": [4, "DEX"], "Hard Leather": [5, "DEX"], Wyrmhide: [6, "DEX"],
    "Rusty Mail": [6, "DEX", 2], "Chain Shirt": [9, "DEX", 2], "Scale Mail": [12, "DEX", 2], Dragonscale: [15, "DEX", 2],
    "Rusty Plate": [10], "Half Plate": [14], "Full Plate": [18], "Adamantine Plate": [22], Custom: [0]
  };
  const shields = { "": 0, "Wooden Buckler": 2, "Iron Shield": 4, "Tower Shield": 6, "Dragon Shield": 8 };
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

  function number(value, fallback = 0) {
    return value !== undefined && value !== "" && Number.isInteger(Number(value)) ? Number(value) : fallback;
  }

  function baseArray(className, array) {
    const key = keyStats(className);
    const order = [...key, ...stats.filter((stat) => !key.includes(stat))];
    return Object.fromEntries(order.map((stat, index) => [stat, arrays[array][index]]));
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

  function resolveSheetText(text, { key, level, maxHP }) {
    return resolveKey(text, key, level)
      .replace(/\bLVL\b/g, String(level))
      .replace(/(\byour\s+|\+\s*)max(?:imum)?\s+HP\b/gi, (term) => `${term} (${maxHP})`);
  }

  function saveMode(character, sheet, stat) {
    const [advantage, disadvantage] = classes[character.className][3].split(" ");
    return sheet[`save:${stat}`] ?? (stat === advantage ? "Advantage"
      : stat === disadvantage && character.ancestry !== "Celestial" ? "Disadvantage"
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
    const granted = intelligence >= 0 && Object.hasOwn(ancestryLanguages, ancestry) ? ancestryLanguages[ancestry] : "";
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
    return choices;
  }

  function ancestryMovement(ancestry, armorName) {
    if (ancestry !== "Birdfolk") return "";
    if (armorName === "Custom") return "Hollow Bones: Can fly if the GM confirms this armor is Leather or lighter.";
    return ["Rusty Mail", "Chain Shirt", "Scale Mail", "Dragonscale", "Rusty Plate", "Half Plate", "Full Plate", "Adamantine Plate"].includes(armorName)
      ? "Hollow Bones: Flight unavailable in armor heavier than Leather."
      : "Flying Speed (Hollow Bones)";
  }

  function startingGear(className) {
    const [, , , , armor, shield, weapons, inventory] = classes[className];
    return { armor, shield, weapons, inventory };
  }

  function inventoryItems(sheet) {
    if (sheet.inventoryVersion === "1") {
      return Object.entries(sheet).filter(([key]) => /^item:\d+$/.test(key)).flatMap(([key, value]) => {
        try {
          const item = JSON.parse(value);
          if (item && typeof item.name === "string" && ["armor", "shield", "weapon", "item"].includes(item.kind)) return [item];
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
    return items.map((other, at) => at === index ? { ...other, equipped: !item.equipped }
      : !item.equipped && item.kind !== "weapon" && item.kind === other.kind && other.equipped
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

  function derived(character, sheet, features, picks) {
    const { className, level, ancestry } = character;
    const origin = Object.hasOwn(ancestryBonuses, ancestry) ? ancestryBonuses[ancestry] : {};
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
      const bonus = Object.hasOwn(backgroundBonuses, name) ? backgroundBonuses[name][stat] : 0;
      return bonus ? [[name, bonus]] : [];
    });
    const [, classDie, startingHP] = classes[className];
    const hitDie = ancestry === "Oozeling/Construct" ? ({ 4: 6, 6: 8, 8: 10, 10: 12, 12: 20 })[classDie] ?? classDie : classDie;
    const totals = statTotals(character, sheet, features, picks);
    const value = (stat) => totals[stat].total;
    const key = Math.max(...keyStats(className).map(value));
    const has = (name) => features.some((feature) => feature.name === name);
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
    if (equippedShield) defense.push([equippedShield.name, number(equippedShield.defense,
      Object.hasOwn(shields, equippedShield.base) ? shields[equippedShield.base] : 0)]);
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
      [`Level ${index + 2} HP`, number(sheet[`hp:${index + 2}`], hitDie / 2)]);
    const grants = skillGrants(level, sheet);
    const transfers = skillTransfers(level, sheet);
    return {
      stats: totals, hitDie, key, armorDefense, items, initiativeAdvantage: Boolean(origin.initiativeAdvantage),
      metrics: {
        "Max HP": measure("Max HP", [["Starting HP", startingHP], ...hpSteps]),
        "Hit Dice": measure("Hit Dice", [["Level", level], ...(has("Potent Bloom") ? [["Potent Bloom (KEY)", key]] : [])]),
        "Max Wounds": measure("Max Wounds", [["Base", 6]]),
        Defense: measure("Defense", defense),
        Initiative: measure("Initiative", [["DEX", value("DEX")], ...(swift ? [["Swift Feet", swift]] : [])]),
        Speed: measure("Speed", [["Base", 6], ...(swift ? [["Swift Feet", swift]] : []), ...(has("Explorer of the Wilds") ? [["Explorer of the Wilds", 2]] : [])]),
        Actions: measure("Actions", [[className === "Revenant" ? "Between Two Worlds" : "Base", className === "Revenant" ? 2 : 3],
          ...(has("Windborne") ? [["Windborne", 1]] : [])]),
        "Inventory slots": measure("Inventory slots", [["Base", 10], ["STR", value("STR")]])
      },
      skills: Object.fromEntries(Object.entries(skills).map(([skill, stat]) => [skill, breakdown([
        [stat, value(stat)], ["Skilled Hero", skilled[skill] || 0], ["Allocated points", grants[skill]],
        ["Level-up transfers", transfers[skill]],
        ...ancestryPart(origin.allSkills ?? origin[skill]),
        ...backgroundParts(skill),
        ...(ancestry === "Changeling" && sheet.shiftingSkill === skill ? [["New Place, New Face", 2]] : []),
        ["Manual points / override", number(sheet[`skill:${skill}`])]
      ])]))
    };
  }

  function spellTiming(spell) {
    const text = spell.description || "";
    const reactionOnly = /\bReaction:|^Castable only while Defending\b/i.test(text);
    const reactionAlso = /\bcast (?:as a Reaction|while Defending)\b/i.test(text);
    const modes = ["exploration"];
    if (!reactionOnly && /\bactions?\b/i.test(spell.casting_time || "")) modes.push("actions");
    if (reactionOnly || reactionAlso) modes.push("reactions");
    const reactionCost = text.match(/cast as a Reaction for (\d+) mana/i)?.[1];
    return { modes, reactionCost: reactionCost === undefined ? spell.tier : Number(reactionCost) };
  }

  function abilityCost({ activation = "", description = "" }, mode) {
    const text = `${activation}. ${description}`;
    if (mode === "reactions") {
      if (/\bfree reaction\b/i.test(text)) return "Free reaction";
      const paid = text.match(/\b(\d+) actions?\s*[:,–—-]?\s*reaction\b/i);
      if (paid) return actionCostLabel(paid[1], "reaction");
      if (/\b(?:when(?:ever)? you defend|while defending)\b/i.test(text) && !/\bReaction\b/i.test(activation)) return "When Defending";
      if (/\breaction\b/i.test(activation) || /(?:^|[.!?]\s+)(?:\([^)]*\)\s*)?reaction[.:]|\bas a reaction\b/i.test(text)) return "1 action";
    }
    if (/\bfree action\b/i.test(activation) || /\bas a free action\b|(?:^|[.!?]\s+)(?:\([^)]*\)\s*)?free action:/i.test(description)) return "Free action";
    const paid = activation.match(/^\s*(\d+)\s+actions?\b/i) ||
      description.match(/(?:^|[.!?]\s+)(?:\([^)]*\)\s*)?(\d+)\s+actions?\b(?!\s*[:,–—-]?\s*reaction\b)|\bas an action\b/i);
    if (paid) return actionCostLabel(paid[1] ?? "1");
    if (/^action\b/i.test(activation) || /(?:^|[.!?]\s+)(?:\([^)]*\)\s*)?action:/i.test(description)) return "1 action";
    if (/^passive\b/i.test(activation)) return "Passive";
    return "";
  }

  function actionCostLabel(count, free = "action") {
    const n = Number(count);
    return n === 0 ? `Free ${free}` : `${n} ${n === 1 ? "action" : "actions"}`;
  }

  function abilityUseLimits(text, values) {
    const period = "safe rest|field rest|long rest|short rest|rest|encounter|combat|turn|round|day|session|location";
    const words = { one: 1, two: 2, three: 3, four: 4, five: 5 };
    const term = `(?:\\d+|STR|DEX|INT|WIL|KEY|LVL|${Object.keys(words).join("|")})`;
    const amount = `${term}(?:\\s*[×*+]\\s*${term}){0,2}`;
    const limits = new Map();
    const add = (count, cadence) => {
      const value = (token) => /^\d+$/.test(token) ? Number(token) : words[token.toLowerCase()] ?? values[token.toUpperCase()];
      const max = count.split("+").reduce((total, part) => total + part.trim().split(/[×*]/)
        .reduce((product, token) => product * value(token.trim()), 1), 0);
      if (!Number.isSafeInteger(max)) return;
      const reset = { "long rest": "safe rest", "short rest": "field rest", combat: "encounter" }[cadence.toLowerCase()] ?? cadence.toLowerCase();
      limits.set(reset, { max: Math.max(0, max), reset });
    };
    for (const match of text.matchAll(new RegExp(`\\b(once|twice|thrice)\\s+per\\s+(${period})\\b`, "gi"))) {
      if (/\bat most\s*$/i.test(text.slice(0, match.index))) continue;
      add(String({ once: 1, twice: 2, thrice: 3 }[match[1].toLowerCase()]), match[2]);
    }
    for (const match of text.matchAll(new RegExp(`\\b(${amount})\\s+(?:(?:extra|additional)\\s+)?(?:times|uses?)\\s*(?:per\\s+|/\\s*|a\\s+)(${period})\\b`, "gi"))) {
      if (/[+-]\s*$/.test(text.slice(0, match.index))) continue;
      add(match[1], match[2]);
    }
    for (const match of text.matchAll(new RegExp(`(?:^|[(,:;•.!?]|\\b(?:used?|free))\\s*(${amount})\\s*×?\\s*/\\s*(${period})\\b`, "gi"))) {
      add(match[1], match[2]);
    }
    return [...limits.values()];
  }

  function isCombatPassive(activation, description, modes) {
    if (!modes.has("exploration") || /\b(?:action|reaction)\b/i.test(activation)) return false;
    return /\b(?:combat|attacks?|damage|crits?|critical hits?|defense|initiative|temporar(?:y|ily) HP|temp HP|resistan(?:t|ce)|vulnerab(?:le|ility)|saving throws?)\b/i.test(description);
  }

  const api = { stats, arrays, skills, classes, armor, shields, weapons, number, baseArray, startingGear, inventoryItems, equipInventoryItem, writeInventory, derived, keyStats, resolveKey, resolveSheetText, saveMode, knownLanguages, languageOptions, languageSlots, activeBackgrounds, backgroundRest, ancestryChoices, ancestryMovement, capstone, skillSlots, skillGrants, spellTiming, abilityCost, actionCostLabel, abilityUseLimits, isCombatPassive };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CharacterSheetRules = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
