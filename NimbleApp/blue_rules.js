(function (root) {
  "use strict";

  const sourceLabel = "Blue's Codex";
  const books = {
    Elements: ["Fire", "Ice", "Earth", "Lightning", "Water", "Wind"],
    Ether: ["Illusion", "Domination", "Inspiration"],
    Radiance: ["Radiant", "Protection", "Divination", "Nature"],
    Ruin: ["Shadow", "Death", "Blood", "Curse"]
  };
  const schools = Object.values(books).flat();
  const spellRules = [
    ["Casting · PDF pp. 9–12", "Have a free hand or focus and be able to speak. Spend mana equal to the tier; cantrips are free. Check any extra costs and restrictions on the spell."],
    ["Upcasting · PDF p. 9", "For each additional mana, use the spell's upcast effect or increase its Range or Reach by 1, or its save DC by 1. Do not exceed your unlocked tier."],
    ["Concentration · PDF p. 9", "Normally, maintain only one spell at a time. On a crit against you, make a DC 10 STR save to keep it. At 0 HP or while Incapacitated, it ends."],
    ["Spell Magick · PDF pp. 11–12", "Improvise a utility effect outside combat with GM approval. In combat, only established effects are available. Record up to KEY of your own established effects."],
    ["Hero DC and sacrifice · PDF p. 9", "Spell save DC is 10 + KEY. Sacrifice spends actual HP, bypasses temporary HP and cannot take you below 1 HP. An exploited corpse cannot be used again or resurrected."],
    ["Areas and cover · PDF pp. 6–7", "Pick an unobstructed origin. An area stops at solid obstructions, rolls damage once, and normally cannot crit or miss. Partial cover gives attacks disadvantage; full cover generally prevents targeting."],
    ["Area patterns · PDF p. 6", "Arc: a bent, contiguous path one space wide that cannot cross itself. Line: a straight path one space wide. Blast: a centered square. Burst: all spaces within the listed distance of the caster. Cone: widens to its length. Wall: a straight line of panels. Line and Arc are one space high; the other patterns can reach their listed size in height."],
    ["Targets and barriers · PDF pp. 6–7", "Apply an area effect once to each overlapping target, unless it specifies otherwise. On a grid the GM can instead require half a space to overlap. A non-area multi-target spell shares one damage roll and ignores target-specific advantage or disadvantage. Resolve broken objects with a check or skill challenge rather than tracking object HP."],
    ["Timing and senses · PDF p. 7", "A turn counts on the target's turn; a round on the source's turn. A free save normally happens at the end of the target's turn. Untimed effects last one round. Different effects stack; for the same effect keep the strongest, or the longest on a tie. Teleporting skips intervening spaces. Obscured senses impose disadvantage on relevant checks and attacks. Darkvision works in nonmagical darkness; Tremorsense detects things on the ground; Manasense detects creatures with mana."]
  ];
  const castingSubclasses = {
    "Tools of the Wraith": 72,
    "Invoker of Ether": 88, "Invoker of Elements": 90, "Invoker of Knowledge": 92,
    "Oath of Blood": 94, "Oath of the Sea": 96, "Oath of the Verdant": 98,
    "Pact of the Bringer": 100, "Pact of the Mesmer": 102, "Pact of the Briar": 104,
    "Luminary of Fate": 106, "Luminary of Storms": 108, "Luminary of Trickery": 110,
    "Circle of Earth": 118, "Circle of Hunger": 120, "Circle of Spores": 122
  };
  const wraith = "Tools of the Wraith";
  const knowledge = "Invoker of Knowledge";
  const classSpells = { "Vicious Mockery": "Songweaver", "Lifebinding Spirit": "Shepherd", "Shadow Blast": "Shadowmancer", "Summon Shadow": "Shadowmancer" };
  const duskSpell = (spell) => ["Illusion", "Shadow"].includes(spell.school) && !spell.is_utility &&
    !Object.hasOwn(classSpells, spell.name) && !spell.name.endsWith(" Magick");
  function usesBlue({ className, subclass, level, spellRules }) {
    return spellRules === "blue" || className === "Specter" || (level >= 3 && Object.hasOwn(castingSubclasses, subclass));
  }
  const features = (character, maxTier) => {
    const { className, subclass, level } = character;
    if (!usesBlue(character)) return [];
    const rows = [];
    const add = (at, name, blueChoice, page = castingSubclasses[subclass] || 11) => {
      if (at <= level) rows.push({ level: at, name, choice: true, blueChoice, subclass: "", page, sourceLabel });
    };
    const school = (at, name, options, count = 1, page) => add(at, name, { schools: options, count }, page);
    const spell = (at, name, filter, count = 1, page) => add(at, name, { filter, count }, page);
    const utility = (at, count = 1, name = "Blue Utility Spells", page) =>
      spell(at, name, (entry) => entry.is_utility && entry.name !== "Spell Magick", count, page);
    if (className === "Mage" && subclass !== knowledge) {
      if (subclass === "Invoker of Ether" && level >= 3) school(1, "Blue Ether Schools", books.Ether, 3, 88);
      else school(1, "Blue Mage Schools", books.Elements, 3, 10);
      for (const at of [3, 6, 14]) utility(at, 3);
      if (subclass === "Invoker of Elements") school(3, "Additional Elemental School", books.Elements);
      if (subclass === "Invoker of Ether") {
        spell(7, "Elemental Cantrip", (entry) => books.Elements.includes(entry.school) && entry.tier === 0);
        spell(7, "Elemental Tiered Spell", (entry) => books.Elements.includes(entry.school) && entry.tier > 0 && entry.tier <= 3);
      }
    }
    if (className === "Mage" && subclass === knowledge) {
      for (let tier = 0; tier <= maxTier; tier++) {
        spell(Math.max(3, tier * 2), `Grimoire: ${tier ? `Tier ${tier}` : "Cantrips"}`,
          (entry) => !entry.is_utility && !Object.hasOwn(classSpells, entry.name) && entry.tier <= tier, 3);
      }
    }
    if (className === "Specter") {
      school(1, "Dark Knowledge", books.Ruin, 2, 55);
      utility(3, 2, "Pierce the Veil (1)", 55);
      utility(6, 1, "Pierce the Veil (2)", 56);
      utility(9, 1, "Pierce the Veil (3)", 56);
      utility(11, 1, "Undead Master (4)", 56);
    }
    if (subclass === wraith) {
      spell(3, "Dusk Cantrips", (entry) => duskSpell(entry) && entry.tier === 0, 2);
      spell(3, "Dusk Tier 1", (entry) => duskSpell(entry) && entry.tier === 1);
      spell(7, "Dusk Tier 2", (entry) => duskSpell(entry) && entry.tier === 2);
      spell(15, "Dusk Tier 3", (entry) => duskSpell(entry) && entry.tier === 3);
      for (const at of [7, 11, 15]) utility(at);
    }
    if (subclass === "Pact of the Bringer") school(3, "Light in the Shadow School", ["Radiant", "Protection", "Divination"]);
    if (className === "Oathsworn") for (const at of [7, 11]) utility(at);
    if (className === "Shadowmancer") for (const at of [6, 8, 14, ...(subclass === "Pact of the Bringer" ? [7] : [])]) utility(at);
    if (className === "Shepherd") {
      const grant = { "Luminary of Fate": "Divination", "Luminary of Storms": "Lightning", "Luminary of Trickery": "Illusion" }[subclass];
      school(1, "Blue Shepherd Schools", [...books.Radiance, ...books.Ruin].filter((name) => name !== grant && name !== "Radiant"), grant ? 1 : 2, 10);
      for (const at of [3, 6, 11]) utility(at, 2);
    }
    if (className === "Songweaver") {
      school(2, "Additional Songweaver School", schools.filter((name) => name !== "Wind"));
      for (const at of [3, 6, 14]) utility(at, 2);
    }
    if (className === "Stormshifter") {
      const count = ["Circle of Earth", "Circle of Hunger", "Circle of Spores"].includes(subclass) ? 3 : 2;
      for (const at of [4, 7]) utility(at, count);
    }
    if (className === "Stormshifter" && subclass === "Circle of Hunger") school(3, "Hunger's Storm School", ["Lightning", "Wind"]);
    return rows;
  };

  const pickKey = (className, { level, name }) => JSON.stringify([className, "", level, name]);
  function spellChoices(character, maxTier, picks, catalog) {
    const selected = { schools: [], spells: [] };
    for (const feature of features(character, maxTier)) {
      const key = pickKey(character.className, feature);
      for (let slot = 0; slot < feature.blueChoice.count; slot++) {
        const value = picks[slot ? `${key}:${slot}` : key];
        if (feature.blueChoice.schools?.includes(value)) selected.schools.push(value);
        if (feature.blueChoice.filter && catalog.some((spell) => spell.name === value && feature.blueChoice.filter(spell))) selected.spells.push(value);
      }
    }
    return selected;
  }

  function availability(spell, character, tier) {
    if (spell.source !== "blue" || !usesBlue(character) || spell.is_secret) return null;
    const { className, level, blueSchools = [], blueSpells = [] } = character;
    const subclass = level >= 3 ? character.subclass : "";
    if (Object.hasOwn(classSpells, spell.name)) {
      return className === classSpells[spell.name] && spell.tier <= tier &&
        !(spell.name === "Shadow Blast" && subclass === "Reaver (story)") ? "known" : null;
    }
    const selected = new Set(blueSchools);
    const add = (...names) => names.forEach((name) => selected.add(name));
    if (className === "Oathsworn" && level >= 2) {
      add({ "Oath of Blood": "Blood", "Oath of the Sea": "Water", "Oath of the Verdant": "Nature" }[subclass] || "Radiant");
    }
    if (className === "Shadowmancer" && level >= 2) {
      add("Shadow");
      if (subclass === "Pact of the Mesmer") add("Illusion", "Domination");
      if (subclass === "Pact of the Briar") add("Nature");
      if (subclass === "Abyssal Depths") add("Ice");
      if (subclass === "Red Dragon") add("Fire");
    }
    if (className === "Shepherd") {
      add("Radiant");
      const bonus = { "Luminary of Fate": "Divination", "Luminary of Storms": "Lightning", "Luminary of Trickery": "Illusion" }[subclass];
      if (bonus) add(bonus);
    }
    if (className === "Songweaver") add("Wind");
    if (className === "Stormshifter") {
      if (subclass !== "Circle of Hunger") add("Lightning", "Wind");
      if (subclass === "Circle of Earth") add("Earth");
      if (subclass === "Circle of Hunger") add("Shadow", "Illusion");
      if (subclass === "Circle of Spores") add("Nature");
    }
    if (className === "Conduit") add(...(character.conduitSchools || []));
    if (className === "Shaman") add(...(character.shamanSchools || []));
    if (character.spellthiefSchool) add(character.spellthiefSchool);
    if (character.extraSchool) add(character.extraSchool);
    if (character.mysticSchool && spell.school === character.mysticSchool && !spell.is_utility && spell.tier <= character.mysticTier) return "known";
    const choices = features(character, tier);
    const hasSchoolChoice = choices.some(({ blueChoice }) => blueChoice.schools);
    if (spell.name === "Spell Magick" && (selected.size > 0 || hasSchoolChoice || subclass === wraith || subclass === knowledge)) return "known";
    if (blueSpells.includes(spell.name)) return "known";
    if (subclass === wraith && duskSpell(spell)) {
      if (level >= 7 && spell.tier <= 1 || level >= 11 && spell.tier === 2) return "known";
    }
    if (!spell.is_utility && spell.tier <= tier && selected.has(spell.school) && subclass !== knowledge) return "known";
    if (character.blueReference && choices.some(({ blueChoice }) => blueChoice.filter?.(spell) ||
      (!spell.is_utility && spell.tier <= tier && blueChoice.schools?.includes(spell.school)))) return "option";
    return null;
  }

  const toolbelt = (stats) => Math.max(0, 2 * (stats.INT.total + stats.STR.total));
  const soulPower = (level) => `${level >= 20 ? 5 : level >= 15 ? 4 : level >= 10 ? 3 : level >= 5 ? 2 : 1}d8`;
  const api = { sourceLabel, books, schools, spellRules, castingSubclasses, classSpells, wraith, usesBlue, features, spellChoices, availability, toolbelt, soulPower };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.NimbleBlueRules = api;
})(globalThis);
