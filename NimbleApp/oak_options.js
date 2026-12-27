(function (root) {
  "use strict";

  const martial = "Martial (Oak archetype)";
  const spellcaster = "Spellcaster (Oak archetype)";
  const feature = (subclass, level, name, description, choice = false) =>
    ({ subclass, level, name, description, choice, page: 43, sourceLabel: "Oak's Nimble Expansion" });
  const features = [
    feature(martial, 3, "Frontliner", "Choose STR weapon proficiency and +10 maximum HP, or DEX weapon proficiency and +2 Speed. Increase armor proficiency one step (cloth, leather, mail, plate). If you already have plate proficiency or have no armor proficiency, gain +5 maximum HP instead.", true),
    feature(martial, 3, "Combat Rush", "At Initiative, set your Combat Rush die to 6. Add its current value to each attack or spell, then lower it by 1. The bonus ends at 0."),
    feature(martial, 3, "Attententive", "Gain advantage on checks to identify potential threats."),
    feature(martial, 7, "Combat Rush (2)", "Use a d8. When you crit, reset it to 8. For Berserkers, use the class's That All You Got?! in place of armor where the rules reference it."),
    feature(martial, 11, "Combat Rush (3)", "Use a d10. When you Defend, you may lower the die and add 1 Defense per point spent until your next turn."),
    feature(martial, 15, "Combat Rush (4)", "Use a d12. While it shows its maximum, ignore the target's armor."),
    feature(spellcaster, 3, "Mystic Arts", "Learn cantrips and tier 1 spells from one school. Use WIL + LVL or INT + LVL for your additional Safe Rest mana pool.", true),
    feature(spellcaster, 3, "Mystic Utility", "Choose one Utility Spell from a school you know.", true),
    feature(spellcaster, 7, "Mystic Arts (2)", "Cast or upcast to tier 3."),
    feature(spellcaster, 7, "Favored Spell", "Choose a tier 1 spell you know: casting it costs 1 less mana. A tiered spell cast without spending mana cannot be used to regain HP.", true),
    feature(spellcaster, 11, "Mystic Arts (3)", "Cast or upcast to tier 5."),
    feature(spellcaster, 11, "Favored Spell (2)", "Choose a tier 2 spell you know: casting it costs 1 less mana.", true),
    feature(spellcaster, 15, "Mystic Arts (4)", "Cast or upcast to tier 7."),
    feature(spellcaster, 15, "Favored Spell (3)", "Choose a tier 3 spell you know: casting it costs 1 less mana.", true)
  ];
  const subclasses = [martial, spellcaster];
  const tier = (subclass, level) => subclass === spellcaster && level >= 3
    ? 1 + 2 * [7, 11, 15].filter((at) => level >= at).length : 0;
  const rushDie = (level) => 6 + 2 * [7, 11, 15].filter((at) => level >= at).length;
  const frontliner = ["STR weapons (+10 maximum HP)", "DEX weapons (+2 Speed)"];
  const focusProperties = {
    Concentrated: "A crit breaks your Concentration only if you fail a DC 8 STR save instead of DC 10.",
    Enhancer: "Use the cantrip effect for a character five levels higher, up to 25.",
    Knowledgeful: "Learn one thematic spell with GM approval. If it is a secret spell, record it in the item's notes.",
    Range: "Adjacent enemies do not cause disadvantage on your ranged spells.",
    Reach: "Add 1 to your spells' Reach.",
    Save: "Use spell save DC 12 + KEY instead of 10 + KEY."
  };
  const craftingPage = 44;
  const craftCosts = ["1,000–2,500 gp; up to one day (typically levels 2–6)",
    "5,000–10,000 gp; up to one week (typically levels 6–14)", "50,000 gp; up to one month (typically levels 14–20)"];
  const weaponProperties = ["Damage only", "Handling", "Binding", "Loading", "Reach", "Range", "Thrown", "Vicious", "Whirling"];
  function applyWeaponUpgrade(traits, option) {
    const changed = [...traits];
    if (option === "Damage only") return changed;
    const replace = (from, to) => {
      const index = changed.indexOf(from);
      if (index < 0 || changed.includes(to)) return false;
      changed[index] = to;
      return true;
    };
    const next = {
      Handling: () => replace("Two-handed", "One-handed") || replace("One-handed", "Light"),
      Binding: () => replace("Binding", "Binding 2"),
      Loading: () => replace("Load 3 actions", "Load 2 actions") || replace("Load 2 actions", "Load 1 action") || replace("Load 1 action", "Load free action"),
      Reach: () => replace("Reach 1", "Reach 2"),
      Range: () => replace("Range 12", "Range 16") || replace("Range 8", "Range 12") || replace("Range 4", "Range 8"),
      Thrown: () => replace("Thrown 4", "Thrown 8")
    };
    if (option === "Vicious" || option === "Whirling") return changed.includes(option) ? null : [...changed, option];
    return Object.hasOwn(next, option) && next[option]() ? changed : null;
  }
  function craftedWeapon(traits, upgrades = []) {
    let current = traits;
    let bonus = 0;
    for (const option of upgrades.slice(0, 3)) {
      const next = applyWeaponUpgrade(current, option);
      if (!next) break;
      current = next;
      bonus++;
    }
    return { traits: current, bonus };
  }
  const rulings = [
    ["Double Down", "After you Defend, spend another action to apply half your Defense to every attack this round. Do not combine this with Deflect on the same attack; it can stack with Whirling Defense."],
    ["Extensive Spellcasting", "With GM approval, choose one additional school for a spellcasting character. Avoid duplicating an existing school."],
    ["Scholar", "Suggested from Mage level 1: roll with advantage on checks related to magical artifacts."],
    ["Talented Researcher", "Suggested as a level-2 Mage revision: roll with advantage when you have extensive books and time to research."],
    ["Elemental Surge", "Optional Mage revision from level 5: regain WIL + 1d4 mana; the later upgrades add one d4 each."],
    ["Mana Enhancement", "As an alternative to the Elemental Surge revision, a Mage can use maximum mana 5 × INT + LVL from level 6."]
  ].map(([name, description]) => [name, description, 42]);
  const api = { martial, spellcaster, subclasses, features, tier, rushDie, frontliner, focusProperties, craftCosts, craftingPage,
    weaponProperties, applyWeaponUpgrade, craftedWeapon, rulings };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.NimbleOakOptions = api;
})(globalThis);
