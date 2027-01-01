const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const sheetRules = require("./sheet.js");
const homebrew = require("./homebrew.js");
const oakSpells = require("./oak_spells.js");
const oakClasses = require("./oak_classes.js");
const oakOptions = require("./oak_options.js");
const blueRules = require("./blue_rules.js");
const blueClasses = require("./blue_classes.js");
const blueSubclasses = require("./blue_subclasses.js");
const blueSpellbook = require("./blue_spells.js");
const virtuoso = require("./oak_virtuoso.js");
const { availability, spellClass, castingResource, featureCategory, maxTier, featureSummary, rageSummary,
  unlockedFeatures, resolveFeaturePicks, companionOptions, epicBoons,
  artificerCatalog, automaticAbilities, upgradeOptions, shieldstormGrant, secondaryResource, hasOngoingChoiceRules,
  abilityUpgradeSummary, characterSpellDescription, arcaneCommandOptions } = require("./character.js");

const offlineHtml = readFileSync(join(__dirname, "Nimble-Spellbook-Offline.html"), "utf8");
const classSheets = JSON.parse(offlineHtml.match(/<script id="offline-features" type="application\/json">(.*?)<\/script>/s)[1]);

test("sheet appearance restores valid accents and falls back for legacy or invalid settings", () => {
  const { sheetAppearance } = sheetRules;
  assert.deepEqual(sheetAppearance(), { preset: "tavern", accent: "" });
  for (const preset of ["forest", "arcane", "lilac", "crimson-red"]) {
    const { accent, darkAccent } = sheetAppearance(preset, "ignored");
    assert.match(accent, /^#[\da-f]{6}$/);
    assert.match(darkAccent, /^#[\da-f]{6}$/);
    assert.notEqual(accent, darkAccent);
  }
  assert.deepEqual(sheetAppearance("crimson"), sheetAppearance("lilac"));
  assert.notEqual(sheetAppearance("crimson-red").accent, sheetAppearance("lilac").accent);
  assert.deepEqual(sheetAppearance("custom", "#Ab12Cd"), { preset: "custom", accent: "#ab12cd" });
  assert.deepEqual(sheetAppearance("custom", "red"), { preset: "tavern", accent: "" });
  assert.deepEqual(sheetAppearance("constructor", "#123456"), { preset: "tavern", accent: "" });
});

test("Core flavour stays associated with its sourced class and subclass", () => {
  for (const [name, data] of Object.entries(classSheets)) {
    if (!data.file) continue;
    assert.ok(data.flavor.trim(), name);
    assert.ok(Object.keys(data.subclassFlavor).every((subclass) =>
      data.features.some((row) => row.subclass === subclass) || blueSubclasses[name]?.subclasses.includes(subclass)));
  }
  assert.notEqual(classSheets.Mage.subclassFlavor.Flame, classSheets.Zephyr.subclassFlavor.Flame);
  assert.equal(classSheets.Psion.subclassFlavor.Illusions, undefined);
});

test("Core class introductions preserve drop caps and their original spacing", () => {
  for (const [name, opening] of Object.entries({
    "Manawright (Artificer)": "They call me",
    Hexbinder: "They come",
    Hunter: "Long before",
    Mage: "Comprehending",
    Oathsworn: "I will protect",
    Psion: "Each creature",
    Revenant: "A Revenant",
    Shadowmancer: "Great power",
    Shepherd: "Thou shalt",
    Songweaver: "Each Songweaver",
    Stormshifter: "The trees whisper",
    Zephyr: "A Zephyr"
  })) {
    assert.ok(classSheets[name].flavor.startsWith(opening), name);
  }
});

test("Core flavour keeps the last sentence when a complexity label shares its PDF line", () => {
  assert.match(classSheets.Stormshifter.subclassFlavor["Cinder & Ash"], /clear it out for the new\.$/);
  for (const { flavor, subclassFlavor } of Object.values(classSheets)) {
    for (const text of [flavor, ...Object.values(subclassFlavor || {})]) {
      assert.doesNotMatch(text, /(?:Subclass|Class)\s+Complexity\s*:/);
    }
  }
});

test("expansion flavour uses the complete Blue introductions and the Oak class intros", () => {
  for (const [name, { subclasses }] of Object.entries(blueSubclasses)) {
    for (const subclass of subclasses) assert.ok(classSheets[name].subclassFlavor[subclass]?.trim(), subclass);
  }
  for (const name of [...Object.keys(blueClasses), ...Object.keys(oakClasses)]) {
    assert.ok(classSheets[name].flavor.trim(), name);
  }
  const hunger = classSheets.Stormshifter.subclassFlavor["Circle of Hunger"];
  assert.equal(hunger, "“The forest has teeth. And it is always hungry.” You are a terrifying predator who uses illusion and shadow to stalk your prey, shifting into a gaunt, monstrous form to deliver debilitating strikes before feasting upon the fallen.");
});

test("class spell priority distinguishes exclusive spells from shared schools", () => {
  const core = JSON.parse(offlineHtml.match(/<script id="offline-spells" type="application\/json">(.*?)<\/script>/s)[1]);
  assert.equal(spellClass(core.find(({ name }) => name === "Lifebinding Spirit")), "Shepherd");
  assert.equal(spellClass(core.find(({ school }) => school === "Muscle Mage")), "Berserker");
  assert.equal(spellClass(blueSpellbook.spells.find(({ name }) => name === "Lifebinding Spirit")), "Shepherd");
  assert.equal(spellClass(blueSpellbook.spells.find(({ name }) => name === "Summon Shadow")), "Shadowmancer");
  assert.equal(spellClass(oakClasses.Shaman.catalogs.Desummon[0]), "Shaman");
  assert.equal(spellClass(core.find(({ name }) => name === "Enchant Weapon")), undefined);
});

test("Blue ancestry variants contribute only the bonuses for the selected lineage", () => {
  const core = { className: "Commander", level: 1 };
  const base = sheetRules.derived(core, {}, [], {});
  const sylvari = { ...core, ancestry: "Sylvari", background: "Priory Scholar" };
  const choices = { "blue:variant:Sylvari": "Noon", "blue:variant:Charr": "Blood Legion" };
  const totals = sheetRules.derived(sylvari, choices, [], {});
  assert.equal(totals.metrics.Defense.total, base.metrics.Defense.total + 2);
  assert.equal(totals.metrics.Initiative.total, base.metrics.Initiative.total + 2);
  assert.equal(totals.metrics["Max Wounds"].total, base.metrics["Max Wounds"].total);
  assert.equal(totals.skills.Lore.total, base.skills.Lore.total + 1);
  assert.equal(sheetRules.knownLanguages("", "Sylvari", -1), "Common");
  assert.equal(sheetRules.knownLanguages("", "Charr", -1), "Common, Charr");
  const asura = sheetRules.derived({ ...core, ancestry: "Asura" }, { "blue:asuraStat": "INT" }, [], {});
  assert.equal(asura.stats.INT.total, base.stats.INT.total + 1);
});

test("Blue schools replace Core spells only for characters using the alternate spell rules", () => {
  const fire = { source: "blue", school: "Fire", name: "Blue fireball", tier: 3 };
  const mage = { className: "Mage", level: 6, blueSchools: ["Fire"] };
  assert.equal(availability(fire, mage), null);
  assert.equal(availability({ ...fire, source: "core" }, mage), "known");
  assert.equal(availability({ ...fire, source: "core" }, { ...mage, spellRules: "blue" }), null);
  assert.equal(availability(fire, { ...mage, spellRules: "blue" }), "known");
  assert.equal(availability(fire, { ...mage, spellRules: "blue", level: 5 }), null);
  assert.equal(availability(fire, { ...mage, spellRules: "blue", blueSchools: [] }), null);
  assert.equal(availability(fire, { ...mage, spellRules: "blue", blueSchools: [], blueReference: true }), "option");
  assert.equal(availability({ ...fire, source: "core" }, {
    className: "Conduit", conduitSchools: ["Fire"], level: 6, spellRules: "blue"
  }), null);
});

test("Specter school and utility choices reject incompatible saved selections", () => {
  const utility = { source: "blue", school: "Utility", name: "Blue utility", is_utility: true, tier: 0 };
  const spell = { source: "blue", school: "Shadow", name: "Blue shadow cantrip", tier: 0 };
  const specter = { className: "Specter", subclass: "", level: 3 };
  const dark = JSON.stringify(["Specter", "", 1, "Dark Knowledge"]);
  const pierce = JSON.stringify(["Specter", "", 3, "Pierce the Veil (1)"]);
  const { schools, spells } = blueRules.spellChoices(specter, maxTier(specter), {
    [dark]: "Shadow", [`${dark}:1`]: "Fire", [pierce]: utility.name, [`${pierce}:1`]: spell.name
  }, [utility, spell]);
  assert.deepEqual(schools, ["Shadow"]);
  assert.deepEqual(spells, [utility.name]);
  assert.equal(availability(spell, { ...specter, blueSchools: schools }), "known");
  assert.equal(availability(utility, { ...specter, blueSpells: spells }), "known");
  assert.equal(availability({ ...spell, tier: 2 }, { ...specter, blueSchools: schools }), null);
  assert.deepEqual(castingResource(specter), { stat: "INT", multiplier: 3, bonus: 3, unit: "max mana" });
  assert.equal(blueRules.soulPower(15), "4d8");
  assert.ok(automaticAbilities(blueClasses.Specter, specter).some(({ name }) => name === "Protect"));
});

test("Engineer gets a Rifle Turret at level 3 and uses INT and STR for its Toolbelt", () => {
  const engineer = { className: "Engineer", level: 3 };
  assert.equal(blueRules.toolbelt({ INT: { total: 3 }, STR: { total: 1 } }), 8);
  assert.equal(blueRules.toolbelt({ INT: { total: -1 }, STR: { total: 0 } }), 0);
  assert.ok(!automaticAbilities(blueClasses.Engineer, { ...engineer, level: 2 }).length);
  const [turret] = automaticAbilities(blueClasses.Engineer, engineer);
  assert.deepEqual([turret.name, turret.toolbeltCost], ["Rifle Turret", 1]);
  const gear = sheetRules.inventoryItems(sheetRules.startingGear("Engineer"));
  assert.ok(gear.some(({ base, equipped }) => base === "Pistol" && equipped));
  assert.deepEqual(sheetRules.weapons.Pistol, ["2d6", "DEX", "Reach 6, Light, Ammo 6"]);
});

test("Blue casting subclasses grant only their documented schools and progression", () => {
  const blood = { source: "blue", school: "Blood", name: "Blood spell", tier: 1 };
  const radiant = { ...blood, school: "Radiant" };
  const oath = { className: "Oathsworn", subclass: "Oath of Blood", level: 3 };
  assert.equal(availability(blood, oath), "known");
  assert.equal(availability(radiant, oath), null);
  assert.equal(availability(blood, { ...oath, level: 2, spellRules: "blue" }), null);
  const wraith = { className: "The Cheat", subclass: blueRules.wraith, level: 11 };
  assert.equal(maxTier(wraith), 2);
  assert.equal(maxTier({ ...wraith, level: 15 }), 3);
  assert.deepEqual(castingResource(wraith), { stat: "INT", multiplier: 1, bonus: 5, unit: "max mana" });
  const mockery = blueSpellbook.spells.find(({ name }) => name === "Vicious Mockery");
  assert.equal(availability(mockery, { className: "Mage", level: 1, spellRules: "blue", blueSchools: ["Wind"] }), null);
  assert.equal(availability(mockery, { className: "Songweaver", level: 1, spellRules: "blue" }), "known");
});

test("the Blue catalog covers the public books and attaches all subclass options to a source", () => {
  const { spells, schools } = blueSpellbook;
  assert.equal(spells.length, 197);
  assert.deepEqual(new Set(schools), new Set(blueRules.schools));
  assert.equal(spells.filter(({ is_utility }) => is_utility).length, 20);
  assert.equal(new Set(spells.map(({ school, name }) => `${school}:${name}`)).size, spells.length);
  assert.ok(spells.every((spell) => spell.source === "blue" && !spell.is_secret && spell.pdf_page >= 11 && spell.pdf_page <= 38));
  assert.equal(blueSpellbook.secretSpells.length, 19);
  assert.ok(oakSpells.secretSpells.some(({ name, school }) => name === "Smoke Stretch" && school === "Smoke"));
  assert.ok([...blueSpellbook.secretSpells, ...oakSpells.secretSpells].every((spell) => spell.is_secret));
  assert.equal(Object.values(blueSubclasses).flatMap(({ subclasses }) => subclasses).length, 32);
  for (const { features, catalogs } of Object.values(blueSubclasses)) {
    for (const { catalog, page } of features) {
      assert.ok(page >= 63 && page <= 130);
      if (catalog) assert.ok(catalogs[catalog].length > 0);
    }
  }
});

test("Hunger adds its Chimeric Boon options at level 6", () => {
  const { features, catalogs } = blueSubclasses.Stormshifter;
  const extensions = (level) => unlockedFeatures(features, { level, subclass: "Circle of Hunger" })
    .filter(({ extendsChoice }) => extendsChoice === "Chimeric Boon");
  assert.deepEqual(extensions(5), []);
  assert.deepEqual(extensions(6).flatMap(({ catalog }) => catalogs[catalog].map(({ name }) => name)),
    ["Fearsome Presence", "Amorphous Hide"]);
});

test("Blue Zephyr forms unlock four at a time with the appropriate action and Burst costs", () => {
  const features = blueSubclasses.Zephyr.features;
  for (const [subclass, reaction, advanced] of [
    ["Way of Air", "Leaf on the Wind", "Advanced"], ["Way of Water", "Redirect Flow", "De"]
  ]) {
    const forms = (level) => unlockedFeatures(features, { subclass, level }).filter(({ formRank }) => formRank);
    assert.equal(forms(2).length, 0);
    for (const [i, level] of [3, 7, 11, 15].entries()) {
      assert.equal(forms(level - 1).length, 4 * i);
      const unlocked = forms(level);
      assert.equal(unlocked.length, 4 * (i + 1));
      for (const form of unlocked.slice(-4)) {
        assert.equal(form.formRank, ["Sho", "Ga", advanced, "Yoi"][i]);
        assert.equal(form.burstCost, i);
      }
    }
    const response = forms(3).find(({ name }) => name === reaction);
    assert.equal(response.activation, "1 Action Reaction");
    assert.equal(sheetRules.abilityCost(response, "reactions"), "1 action");
    const action = forms(7).find(({ formRank }) => formRank === "Ga");
    assert.equal(sheetRules.abilityCost(action, "actions"), "2 actions");
  }
  const swarm = blueSubclasses.Hunter.features.find(({ name }) => name === "Swarm Dispersal");
  assert.equal(sheetRules.abilityCost(swarm, "reactions"), "1 action");
});

test("Champion of Crimson gets extra Wounds only after unlocking Hemotherapy", () => {
  const features = [...classSheets.Commander.features, ...homebrew.oakFeatures];
  const wounds = (subclass, level) => {
    const character = { className: "Commander", subclass, level };
    return sheetRules.derived(character, {}, unlockedFeatures(features, character), {}).metrics["Max Wounds"].total;
  };
  assert.equal(wounds(homebrew.oakSubclass, 6), 6);
  assert.equal(wounds(homebrew.oakSubclass, 7), 8);
  assert.equal(wounds("", 7), 6);
});

test("Oak armor and shields affect Defense and Speed only while equipped", () => {
  const character = { className: "Commander", level: 1 };
  const sheet = { "base:DEX": "4", "base:STR": "5" };
  const totals = () => sheetRules.derived(character, sheet, [], {}).metrics;
  const armor = { base: "Impenetrable Plate", name: "Plate", kind: "armor", equipped: true };
  const shield = { base: "Fencing Buckler", name: "Buckler", kind: "shield", equipped: true };
  sheetRules.writeInventory(sheet, [armor, shield]);
  assert.equal(totals().Defense.total, 29);
  assert.equal(totals().Speed.total, 5);
  sheetRules.writeInventory(sheet, [{ ...armor, equipped: false }, shield]);
  assert.equal(totals().Defense.total, 7);
  assert.equal(totals().Speed.total, 6);
  assert.match(sheetRules.ancestryMovement("Birdfolk", "Iron Mail"), /unavailable/);
});

test("Spellthief learns combat spells only from its selected school and unlocked tiers", () => {
  const character = { className: "The Cheat", subclass: homebrew.spellthief, spellthiefSchool: "Ice", level: 11 };
  assert.equal(maxTier(character), 3);
  assert.equal(availability({ school: "Ice", tier: 3 }, character), "known");
  assert.equal(availability({ school: "Ice", tier: 4 }, character), null);
  assert.equal(availability({ school: "Fire", tier: 1 }, character), null);
  assert.equal(availability({ school: "Ice", tier: 0, is_utility: true }, character), null);
  assert.equal(availability({ school: "Ice", tier: 1 }, { ...character, level: 2 }), null);
});

test("Oak spell choices respect the Summon restriction and defensive reaction costs", () => {
  const spell = (name) => oakSpells.spells.find((entry) => entry.name === name);
  const current = { className: "The Cheat", subclass: homebrew.spellthief, spellthiefSchool: "Crystal", level: 7 };
  assert.equal(availability(spell("Force Fragments"), current), "known");
  assert.equal(availability(spell("Crystalline Armor"), current), "known");
  assert.equal(availability(spell("Force Crash"), current), null);
  assert.equal(availability(spell("Flyby"), { ...current, spellthiefSchool: "Summon" }), null);
  assert.deepEqual(sheetRules.spellTiming(spell("Crystalline Armor")),
    { modes: ["exploration", "actions", "reactions"], reactionCost: 3 });
  assert.deepEqual(sheetRules.spellTiming(spell("Astral Guard")), { modes: ["exploration", "reactions"], reactionCost: 1 });
});

test("Virtuoso gets its own gear, advancement and situational Stylish bonuses", () => {
  const { lightning, features } = virtuoso;
  const character = { className: "Virtuoso", subclass: lightning, level: 3 };
  const baseline = sheetRules.derived(character, {}, unlockedFeatures(features, character), {});
  const stylish = sheetRules.derived(character, { stylish: "yes" }, unlockedFeatures(features, character), {});
  assert.deepEqual(sheetRules.startingGear("Virtuoso"),
    { armor: "Cheap Hides", shield: "", weapons: "Rapier, Whip, Dagger", inventory: "Quill & Paper" });
  assert.equal(baseline.hitDie, 10);
  assert.equal(stylish.metrics.Defense.total - baseline.metrics.Defense.total, stylish.key);
  assert.equal(stylish.metrics.Speed.total - baseline.metrics.Speed.total, stylish.key);
  assert.equal(availability({ school: "Lightning", tier: 0 }, character), "known");
  assert.equal(availability({ school: "Lightning", tier: 1 }, character), null);
  assert.ok(unlockedFeatures(features, { ...character, level: 7 }).some(({ name }) => name === "Static (2)"));
});

test("Dashboard forms unlock only for eligible characters and distinguish initiative from manual forms", () => {
  for (const [className, subclass, level, key, atInitiative] of [
    ["Virtuoso", "", 2, "stylish", true],
    ["Homebrewer", "Alchemical Abomination (story)", 3, "beastForm", true],
    ["Conduit", "Secrets of the Specter", 3, "conduitSpectral", true],
    ["Stormshifter", "", 1, "beastshift", false],
    ["Berserker", "Path of the Lycan", 3, "lycanBeastForm", false]
  ]) {
    const form = sheetRules.dashboardForm({ className, subclass, level });
    assert.equal(form?.key, key);
    assert.equal(Boolean(form?.atInitiative), atInitiative);
    if (level > 1) assert.equal(sheetRules.dashboardForm({ className, subclass, level: level - 1 }), undefined);
    if (subclass) assert.equal(sheetRules.dashboardForm({ className, subclass: "", level: 20 }), undefined);
  }
});

test("Direbeast explanations follow form unlocks and Fang & Claw bonuses", () => {
  const forms = (level, subclass = "") => require("./character.js").direbeastForms({ className: "Stormshifter", level, subclass });
  assert.deepEqual(Object.keys(forms(1)), ["Fearsome Beast"]);
  assert.deepEqual(Object.keys(forms(2)), ["Fearsome Beast", "Beast of the Pack"]);
  const formText = (form) => form.rules.flat().join(" ");
  assert.match(formText(forms(5)["Beast of Nightmares"]), /Reach 0.*3 × LVL acid damage.*ignores Defense/);
  assert.match(formText(forms(2)["Beast of the Pack"]), /Frenzy.*1d6 \+ LVL/);
  const fang = forms(7, "Fang & Claw");
  assert.match(formText(fang["Fearsome Beast"]), /twice WIL Defense.*twice \(WIL \+ LVL\).*Taunt/);
  assert.match(formText(fang["Beast of the Pack"]), /twice DEX Speed.*teleport instead of moving.*Frenzy.*1d8 \+ LVL/);
});

test("A named Direbeast form replaces only its applicable stats and stops applying when cleared", () => {
  const current = { className: "Stormshifter", subclass: "Fang & Claw", level: 7 };
  const base = { "base:WIL": "3", "base:DEX": "2", "bonus:Speed": "1" };
  const totals = (beastshift, character = current) => sheetRules.derived(character, { ...base, beastshift }, [], {});
  const normal = totals("");
  const fearsome = totals("Fearsome Beast");
  assert.equal(fearsome.metrics.Defense.total, normal.metrics.Defense.total + 6);
  assert.equal(fearsome.direbeast.size, "Large");
  assert.equal(sheetRules.saveMode(current, { beastshift: "Fearsome Beast" }, "STR", {}), "Advantage");
  assert.equal(sheetRules.saveMode(current, {}, "STR", {}), "Disadvantage");
  const pack = totals("Beast of the Pack");
  assert.equal(pack.metrics.Speed.total, normal.metrics.Speed.total + 4);
  assert.equal(pack.metrics.Defense.total, normal.metrics.Defense.total);
  assert.equal(sheetRules.saveMode(current, { beastshift: "Beast of the Pack" }, "DEX", {}), "Advantage");
  assert.equal(totals("Beast of Nightmares").metrics.Speed.total, 2);
  assert.equal(totals("Harmless Beast").metrics.Speed.total, normal.metrics.Speed.total);
  const low = { ...current, level: 1 };
  assert.equal(totals("Beast of Nightmares", low).metrics.Speed.total, totals("", low).metrics.Speed.total);
});

test("Blue circles unlock the correct Beastshift forms and apply only their own bonuses", () => {
  const { direbeastForms } = require("./character.js");
  for (const [circle, name, level] of [
    ["Hunger", "The Hunger", 3], ["Earth", "Stone Golem", 7], ["Spores", "Fungal Guardian", 3]
  ]) {
    const current = { className: "Stormshifter", subclass: `Circle of ${circle}`, level };
    assert.ok(direbeastForms(current)[name]);
    assert.equal(direbeastForms({ ...current, level: level - 1 })[name], undefined);
    assert.equal(direbeastForms({ ...current, subclass: "Fang & Claw" })[name], undefined);
  }
  const totals = (circle, beastshift, tempHP = "0") => sheetRules.derived(
    { className: "Stormshifter", subclass: `Circle of ${circle}`, level: 7 },
    { "base:DEX": "2", "base:WIL": "3", beastshift, tempHP }, [], {}
  );
  const hunger = totals("Hunger", "The Hunger");
  assert.equal(hunger.metrics.Speed.total, totals("Hunger", "").metrics.Speed.total + 2);
  assert.equal(hunger.direbeast.creatureType, "Demon");
  assert.ok(!hunger.direbeast.freeMovement);
  assert.equal(totals("Hunger", "Beast of the Pack").direbeast.creatureType, "Demon");
  const earth = totals("Earth", "Stone Golem");
  assert.equal(earth.metrics.Defense.total, totals("Earth", "").metrics.Defense.total + 2);
  assert.equal(earth.metrics.Speed.total, totals("Earth", "").metrics.Speed.total);
  assert.equal(totals("Spores", "Fungal Guardian", "24").direbeast.shellHP, 24);
  assert.equal(totals("Spores", "Fungal Guardian").direbeast, undefined);
  const spores = (level) => direbeastForms({ className: "Stormshifter", subclass: "Circle of Spores", level });
  assert.ok(!spores(14)["Fearsome Beast"].rules.some(([label]) => label === "Halo of Spores"));
  assert.match(spores(15)["Fearsome Beast"].rules.find(([label]) => label === "Halo of Spores")[1], /2 × KEY/);
});

test("Virtuoso explains Show and tell without treating it as a Panache pick", () => {
  const { features, panache, notes } = virtuoso;
  const note = notes.find(({ name }) => name === "Show and tell");
  assert.match(note.description, /swap Virtuoso choices.*Safe Rest/);
  assert.ok(features.find(({ name }) => name === "Panache").description.includes(note.description));
  assert.ok(!panache.some(({ name }) => name === "Show and tell"));
});

test("Conduit and Shaman explain their Safe Rest swaps without offering them as abilities", () => {
  for (const [data, feature, catalog, note, ability] of [
    [oakClasses.Conduit, "Truths", "Truths", "Shhhhh", "Arcanist"],
    [oakClasses.Shaman, "Bless", "Blessings", "Manifest", "Restore"]
  ]) {
    const rule = data.notes.find(({ name }) => name === note);
    assert.match(rule.description, /Safe Rest/);
    assert.ok(data.features.find(({ name }) => name === feature).description.includes(rule.description));
    const options = data.catalogs[catalog].map(({ name }) => name);
    assert.ok(!options.includes(note));
    assert.ok(options.includes(ability));
  }
});

test("Conduit gates its two schools, tier access, utility grants, and HP cost", () => {
  const { unknown, features } = oakClasses.Conduit;
  const character = { className: "Conduit", subclass: unknown, level: 7, conduitSchools: ["Fire", "Crystal"] };
  const find = (name) => oakSpells.spells.find((entry) => entry.name === name);
  assert.equal(availability(find("Force Crash"), character), "known");
  assert.equal(availability(find("Rain"), character), null);
  assert.equal(availability(find("Spyglass"), character), null);
  assert.equal(availability(find("Spyglass"), { ...character, level: 11 }), null);
  assert.deepEqual(features.filter(({ name }) => name.startsWith("Oddities")).map(({ level, choiceSpec }) =>
    [level, choiceSpec.count, choiceSpec.anySchool]), [[3, 2, true], [7, 2, true], [11, 2, true]]);
  const { conduitCastingCost, hitDieMinimum } = require("./character.js");
  assert.deepEqual(castingResource(character), { stat: "WIL", multiplier: 1, bonus: 7, unit: "max mana" });
  assert.equal(conduitCastingCost(character, 3), 9);
  assert.equal(conduitCastingCost({ ...character, level: 20 }, 9), 18);
  assert.equal(hitDieMinimum({ ...character, level: 5 }, 12), 1);
  assert.equal(hitDieMinimum({ ...character, level: 6 }, 12), 3);
  assert.equal(hitDieMinimum({ ...character, level: 13 }, 12), 6);
  assert.equal(hitDieMinimum({ ...character, className: "Mage" }, 6), 1);
  const hp = (level) => sheetRules.derived({ ...character, level }, {}, unlockedFeatures(features, { ...character, level }), {}).metrics["Max HP"].total;
  assert.equal(hp(20) - hp(19), 26);
});

test("Oak's new subclass spell rules gate Summon and scale Blood spells separately", () => {
  const { illusionist, bloodSpells } = require("./homebrew.js");
  const { characterSpellDescription } = require("./character.js");
  const herald = { className: "Songweaver", subclass: illusionist, level: 3, droppedSchool: "Wind" };
  const summon = oakSpells.spells.find(({ name }) => name === "Summon Warrior");
  assert.equal(availability(summon, herald), "known");
  assert.equal(availability(summon, { ...herald, level: 2 }), null);
  assert.equal(availability({ name: "Wind cantrip", school: "Wind", tier: 0 }, herald), null);
  const gore = bloodSpells.find(({ name }) => name === "Gore");
  assert.equal(gore.hitDieCost, 1);
  assert.match(characterSpellDescription(gore, "Mage", [], 7), /Range: 6.*ignores armor/);
  assert.match(characterSpellDescription(gore, "Mage", [], 11), /Range: 12.*ignores armor/);
});

test("Shaman is granted Summon; Desummon, mana, and extra Wounds use their own progression", () => {
  const shaman = { className: "Shaman", subclass: "Spirit of Culture", level: 7, shamanSchools: ["Water"] };
  const { features, catalogs } = oakClasses.Shaman;
  const spells = oakSpells.spells;
  assert.equal(availability(spells.find(({ name }) => name === "Flyby"), { ...shaman, level: 1 }), "known");
  assert.equal(availability(catalogs.Desummon[0], { ...shaman, level: 5 }), null);
  assert.equal(availability(catalogs.Desummon[0], shaman), "known");
  assert.equal(availability(catalogs.Desummon[0], { ...shaman, className: "Mage" }), null);
  assert.deepEqual(castingResource(shaman), { stat: "WIL", multiplier: 3, bonus: 7, unit: "max mana" });
  const result = sheetRules.derived(shaman, {}, unlockedFeatures(features, shaman), {});
  assert.equal(result.metrics["Max Wounds"].total, 9);
  assert.equal(result.metrics["Hit Dice"].total, 9);
});

test("Homebrewer potion dice and Abomination forms differ from permanent advancement dice", () => {
  const { features } = oakClasses.Homebrewer;
  const current = { className: "Homebrewer", subclass: "Alchemical Abomination (story)", level: 7 };
  const unlocked = unlockedFeatures(features, current);
  const picks = { '[\"Homebrewer\",\"Alchemical Abomination (story)\",3,\"Beast Form\"]': "Hulking Beast" };
  const normal = sheetRules.derived(current, {}, unlocked, picks);
  const transformed = sheetRules.derived(current, { beastForm: "yes" }, unlocked, picks);
  assert.equal(transformed.hitDie, 8);
  assert.equal(transformed.advancementDie, 6);
  assert.equal(transformed.metrics["Max HP"].total - normal.metrics["Max HP"].total, 5);
  assert.equal(sheetRules.saveMode(current, { beastForm: "yes" }, "STR", picks), "Advantage");
  const potion = (level) => automaticAbilities(oakClasses.Homebrewer, { ...current, level })
    .find(({ name }) => name === "Healing Tincture")?.description;
  assert.equal(potion(1), undefined);
  assert.match(potion(5), /2d8 HP/);
  assert.match(potion(13), /2d20 HP/);
});

test("Sharpshooter only gets Quickdraw on its opening turn and scales Closequarters separately", () => {
  const { deadeye } = require("./character.js");
  const current = { className: "Sharpshooter", subclass: "Slinger of Punches", level: 15 };
  const features = unlockedFeatures(oakClasses.Sharpshooter.features, current);
  assert.deepEqual(deadeye(current), { die: 12, closeDice: 4, melee: true });
  assert.deepEqual(deadeye({ ...current, level: 10 }), { die: 8, closeDice: 2, melee: false });
  const actions = (sheet) => sheetRules.derived(current, sheet, features, {}).metrics.Actions.total;
  assert.equal(actions({}), 3);
  assert.equal(actions({ quickdraw: "yes" }), 5);
});

test("Oak archetype casting does not raise base-school availability and crafted upgrades follow their ladders", () => {
  const mage = { className: "Mage", subclass: oakOptions.spellcaster, level: 15, mysticSchool: "Water" };
  assert.equal(maxTier(mage), 7);
  const low = { ...mage, level: 7 };
  assert.equal(availability({ school: "Water", tier: 3 }, low), "known");
  assert.equal(availability({ school: "Water", tier: 4 }, low), null);
  const martial = { className: "Hunter", subclass: oakOptions.martial, level: 11 };
  const frontliner = JSON.stringify([martial.className, martial.subclass, 3, "Frontliner"]);
  const baseline = sheetRules.derived(martial, {}, [], {});
  const adjusted = sheetRules.derived(martial, { frontlinerArmor: "hp", combatRushDefense: "3" }, [], { [frontliner]: oakOptions.frontliner[0] });
  assert.equal(adjusted.metrics["Max HP"].total - baseline.metrics["Max HP"].total, 15);
  assert.equal(adjusted.metrics.Defense.total - baseline.metrics.Defense.total, 3);
  assert.deepEqual(oakOptions.craftedWeapon(["Range 4", "Load 2 actions"], ["Range", "Range", "Loading", "Range"]),
    { traits: ["Range 12", "Load 1 action"], bonus: 3 });
  assert.equal(oakOptions.applyWeaponUpgrade(["Reach 1"], "Range"), null);
});

test("Zephyr gets all three Burst of Speed maneuvers at level two without a pick", () => {
  const grants = (level) => automaticAbilities(classSheets.Zephyr, { className: "Zephyr", level });
  assert.deepEqual(grants(1), []);
  const [slipstream, galeforce, windstep] = grants(2);
  assert.deepEqual(grants(2).map(({ name }) => name), ["Slipstream", "Galeforce Strike", "Windstep"]);
  assert.equal(slipstream.category, "Reactions");
  assert.match(slipstream.description, /first move 1 space/);
  assert.equal(galeforce.category, "Attacks & combat actions");
  assert.match(galeforce.description, /1d12 instead of 1d4/);
  assert.equal(windstep.activation, "Free action");
  assert.ok(grants(2).every(({ description }) => description.startsWith("Spend 1 Burst of Speed.")));
});

test("indented feature rules survive across classes, including wrapped bullets", () => {
  const feature = (className, name) => classSheets[className].features.find((entry) => entry.name === name).description;
  assert.equal(feature("The Cheat", "Cheat").split("\n• ").length - 1, 4);
  assert.match(feature("The Cheat", "Cheat"), /competitions, or placing wagers/);
  assert.match(feature("Mage", "Elemental Wards"), /Flame Ward[^\n]+\n• Frost Ward[^\n]+\n• Lightning Ward/);
  assert.match(feature("Shadowmancer", "Greedy Pact"), /Suffer no damage and cast the spell as if it were 1 tier higher/);
});

test("play spell timing separates defense reactions, dual-mode casting and rituals", () => {
  const timing = (description, casting_time, tier) => sheetRules.spellTiming({ description, casting_time, tier });
  assert.deepEqual(timing("Castable only while Defending.", "0 Actions", 3),
    { modes: ["exploration", "reactions"], reactionCost: 3 });
  assert.deepEqual(timing("Cast as a Reaction for 1 mana.", "1 Action", 0),
    { modes: ["exploration", "actions", "reactions"], reactionCost: 1 });
  assert.deepEqual(timing("Spend one hour preparing.", "1 hour", 2).modes, ["exploration"]);
});

test("spell action costs are independent of mana and include free self reactions", () => {
  const defense = { tier: 3, casting_time: "0 Actions", description: "Castable only while Defending." };
  assert.equal(sheetRules.spellActionCost(defense, "reactions"), 0);
  const dual = { tier: 0, casting_time: "2 Actions", description: "Cast as a Reaction for 3 mana." };
  assert.equal(sheetRules.spellActionCost(dual, "actions"), 2);
  assert.equal(sheetRules.spellActionCost(dual, "reactions"), 1);
  const shield = { tier: 1, casting_time: "2 Actions", description: "Reaction when the target Defends (0 actions on yourself)." };
  assert.deepEqual(sheetRules.spellTiming(shield).modes, ["exploration", "reactions"]);
  assert.equal(sheetRules.spellActionCost(shield, "reactions"), 2);
  assert.equal(sheetRules.spellActionCost(shield, "reactions", true), 0);
  assert.equal(sheetRules.spellActionCost({ casting_time: "1 hour" }, "actions"), undefined);
});

test("combat passives can appear in both combat tabs without promoting exploration or active abilities", () => {
  const exploration = new Set(["exploration"]);
  assert.equal(sheetRules.isCombatPassive("", "Gain advantage on ranged attacks.", exploration), true);
  assert.equal(sheetRules.isCombatPassive("", "Advantage on checks to find food and water.", exploration), false);
  assert.equal(sheetRules.isCombatPassive("", "Discern the events of a past encounter by studying tracks.", exploration), false);
  assert.equal(sheetRules.isCombatPassive("", "Once per turn, consume a potion without spending an action.", exploration), true);
  assert.equal(sheetRules.isCombatPassive("", "The effect lasts until the end of the round.", exploration), true);
  assert.equal(sheetRules.isCombatPassive("", "Once per encounter, replenish your supplies.", exploration), true);
  assert.equal(sheetRules.isCombatPassive("", "Turn into a bird with round eyes.", exploration), false);
  assert.equal(sheetRules.isCombatPassive("Reaction", "Reduce damage from an attack.", new Set(["reactions"])), false);
});

test("ability cost labels distinguish explicit costs, triggered effects, and missing rules", () => {
  assert.equal(sheetRules.abilityCost({ activation: "2 Actions" }, "actions"), "2 actions");
  assert.equal(sheetRules.abilityCost({ activation: "0 Actions" }, "actions"), "Free action");
  assert.equal(sheetRules.abilityCost({ description: "Free Reaction. Help an ally." }, "reactions"), "Free reaction");
  assert.equal(sheetRules.abilityCost({ description: "Reaction. Push your ally." }, "reactions"), "1 action");
  assert.equal(sheetRules.abilityCost({ description: "Reaction when an ally is hit." }, "reactions"), "1 action");
  assert.equal(sheetRules.abilityCost({ description: "2 actions: Reaction." }, "reactions"), "2 actions");
  assert.equal(sheetRules.abilityCost({ description: "Castable only while Defending." }, "reactions"), "When Defending");
  assert.equal(sheetRules.abilityCost({ activation: "Passive" }, "actions"), "Passive");
  assert.equal(sheetRules.abilityCost({ description: "An ally gains 1 action." }, "actions"), "");
  assert.equal(sheetRules.abilityCost({ description: "Once per round, spend 1 action to move a creature." }, "actions"), "1 action");
});

test("usage limits recognize ancestry prose and stat-based class rules without treating durations as uses", () => {
  const limits = (text) => sheetRules.abilityUseLimits(text, { INT: 3, WIL: 2, STR: -1 });
  assert.deepEqual(limits("Once per Safe Rest, turn a failed save into a success."), [{ max: 1, reset: "safe rest" }]);
  assert.deepEqual(limits("(2×WIL times/Safe Rest) Free Reaction."), [{ max: 4, reset: "safe rest" }]);
  assert.deepEqual(limits("(Reach 8, 2/encounter) After an attack."), [{ max: 2, reset: "encounter" }]);
  assert.deepEqual(limits("Once per encounter, plus INT + 2 extra uses per Safe Rest (at most once per round)."),
    [{ max: 1, reset: "encounter" }, { max: 1, reset: "round" }, { max: 5, reset: "safe rest", extra: true }]);
  assert.deepEqual(limits("Twice per rest. Pay +1 Strain/round while active for 1 round."),
    [{ max: 2, reset: "rest" }]);
  assert.deepEqual(limits("(STR/Field Rest)"), [{ max: 0, reset: "field rest" }]);
});

test("overlapping limits are paid together, with extra uses held in reserve", () => {
  const limits = sheetRules.abilityUseLimits(
    "Once per encounter, plus two extra uses per Safe Rest (at most once per round).", {});
  const payment = (spent) => sheetRules.usePayment(limits.map((limit, index) => ({ ...limit, spent: spent[index] })));
  assert.deepEqual(payment([0, 0, 0]).charged.map(({ reset }) => reset), ["encounter", "round"]);
  assert.match(payment([1, 1, 0]).error, /round/);
  assert.deepEqual(payment([1, 0, 0]).charged.map(({ reset }) => reset), ["round", "safe rest"]);
  assert.match(payment([1, 0, 2]).error, /safe rest/);
});

test("spell cooldowns track casts, not later uses of the spell's effects", () => {
  const limits = (text) => sheetRules.abilityUseLimits(sheetRules.spellUseRules(text), {});
  assert.deepEqual(limits("Range: 4. (1/round) Give an ally 1 action. Cast as a Reaction for 1 mana."),
    [{ max: 1, reset: "round" }]);
  assert.deepEqual(limits("(1/turn) Teleport up to your Speed."), [{ max: 1, reset: "turn" }]);
  assert.deepEqual(limits("Range: 8. Damage: 1d12+DEX (1/round)."), [{ max: 1, reset: "round" }]);
  assert.deepEqual(limits("You may move for free once per round."), []);
  assert.deepEqual(limits("Concentration: 1 min. Reach: 4. Make an ally your ward. (1/ round) When they are attacked, you may take the damage."), []);
  assert.deepEqual(limits("(1/turn) Any friendly creature may use 1 of 3 charges."), []);
  assert.deepEqual(limits("Once per week: After casting, this spell is unavailable until your next week of Safe Rest."),
    [{ max: 1, reset: "week" }]);
  assert.deepEqual(limits("After casting, complete one week of Safe Rest before casting again."),
    [{ max: 1, reset: "week" }]);
  assert.deepEqual(limits("You can fly and move for free 1/round. Once you cast this spell, you must Safe Rest for 1 week before using it again."),
    [{ max: 1, reset: "week" }]);
});

test("spell-effect uses stay separate from casting limits and from alternate spell versions", () => {
  const core = JSON.parse(offlineHtml.match(/<script id="offline-spells" type="application\/json">(.*?)<\/script>/s)[1]);
  const find = (spells, name) => spells.find((spell) => spell.name === name);
  const trackers = (spell) => sheetRules.spellUseTrackers(spell).flatMap(([label, text, actions], index) =>
    sheetRules.abilityUseLimits(text, {}).map(({ reset }) => ({ index, label, reset, actions })));
  const enchantWeapon = find(core, "Enchant Weapon");
  const description = characterSpellDescription(enchantWeapon, "Mage", []);
  assert.match(description, /Its wielder can apply \+KEY bonus damage once per turn\. Upcast:/);
  assert.deepEqual(sheetRules.spellUseTrackers(enchantWeapon, description)
    .flatMap(([, text]) => sheetRules.abilityUseLimits(text, {})), []);
  assert.deepEqual(trackers(find(blueSpellbook.spells, "Enchant Weapon")), []);
  assert.deepEqual(trackers(find(core, "Seething Storm")), [
    { index: 0, label: "", reset: "week", actions: undefined },
    { index: 1, label: "Free move", reset: "round", actions: undefined }
  ]);
  assert.deepEqual(trackers(find(blueSpellbook.spells, "Natures Herald"))[1],
    { index: 1, label: "Wraithvine or Serene Grace", reset: "turn", actions: 2 });
  assert.deepEqual(trackers(find(blueSpellbook.spells, "Hypnotic Pattern")), []);
});

test("KEY uses the highest current class KEY stat and ignores higher secondary stats", () => {
  const character = { className: "Hexbinder", subclass: "", level: 7 };
  const features = unlockedFeatures(classSheets.Hexbinder.features, character);
  const extras = [{ name: "Potent Bloom" }];
  const sheet = { "base:INT": "2", "base:WIL": "3", "base:DEX": "8", "bonus:INT": "2" };
  const totals = sheetRules.derived(character, sheet, [...features.filter((f) => f.name !== "Potent Bloom"), ...extras], {});
  assert.equal(totals.key, 4);
  assert.equal(totals.metrics["Hit Dice"].total, 11);
  assert.equal(sheetRules.derived(character, { ...sheet, "bonus:WIL": "2" }, [], {}).key, 5);
});

test("KEY resolves fixed arithmetic but preserves dice and key stat choice wording", () => {
  assert.equal(sheetRules.resolveKey("10+KEY damage; 2×KEY temp HP; 1d8+KEY HP; choose a KEY stat.", 3),
    "13 damage; 6 temp HP; 1d8+3 HP; choose a KEY stat.");
  assert.equal(sheetRules.resolveKey("1d8 + KEY HP; gain +KEY damage.", -1), "1d8 -1 HP; gain -1 damage.");
  assert.equal(sheetRules.resolveKey("LVL + KEY damage or KEY + LVL healing.", 3, 5), "8 damage or 8 healing.");
});

test("sheet rules show numeric levels and annotate only the character's max HP", () => {
  const values = { key: 3, level: 5, maxHP: 13 };
  assert.equal(sheetRules.resolveSheetText("1d6 + LVL damage, or heal KEY + LVL HP.", values),
    "1d6 + 5 damage, or heal 8 HP.");
  assert.equal(sheetRules.resolveSheetText("While living, add your max HP to a melee attack.", values),
    "While living, add your max HP (13) to a melee attack.");
  assert.equal(sheetRules.resolveSheetText("+ max HP; half your maximum HP; their max HP; +5 max HP.", values),
    "+ max HP (13); half your maximum HP (13); their max HP; +5 max HP.");
});

test("calculated rule text preserves resolved values and exposes the original formulas", () => {
  const values = { key: 3, level: 5, maxHP: 13 };
  assert.deepEqual(sheetRules.sheetFormulaParts("10+KEY damage or heal 1d6 + LVL HP.", values), [
    { text: "13", formula: "10+KEY" },
    { text: " damage or heal " },
    { text: "1d6 + 5", formula: "1d6 + LVL" },
    { text: " HP." }
  ]);
  const rules = "Gain +KEY damage, add LVL × KEY temp HP, or heal to your max HP. Choose a KEY stat.";
  const negative = { ...values, key: -2 };
  const parts = sheetRules.sheetFormulaParts(rules, negative);
  assert.equal(parts.map(({ text }) => text).join(""), sheetRules.resolveSheetText(rules, negative));
  assert.deepEqual(parts.flatMap(({ formula }) => formula ? [formula] : []), ["+KEY", "LVL × KEY", "your max HP"]);
});

test("the Core Shepherd spirit scales its dice and commands without changing the Blue spell", () => {
  const core = JSON.parse(offlineHtml.match(/<script id="offline-spells" type="application\/json">(.*?)<\/script>/s)[1]);
  const spirit = core.find(({ name }) => name === "Lifebinding Spirit");
  const { lifebindingSpirit } = require("./character.js");
  const commands = (level) => lifebindingSpirit(spirit, "Shepherd",
    unlockedFeatures(classSheets.Shepherd.features, { level, subclass: "" }), level).commands;
  assert.deepEqual(commands(4).map(({ name, actions, locked }) => [name, actions, Boolean(locked)]),
    [["Harm", 1, false], ["Mend", 1, false], ["Assist me my friend!", 0, true]]);
  assert.equal(commands(5).find(({ name }) => name === "Assist me my friend!").locked, false);
  const current = (level, subclass) => characterSpellDescription(spirit, "Shepherd",
    unlockedFeatures(classSheets.Shepherd.features, { level, subclass }), level);
  const resolve = (text) => sheetRules.resolveSheetText(text, { key: 3, level: 20, maxHP: 30, spiritStats: { STR: 2, WIL: 3 } });
  assert.match(resolve(current(4, "")), /Harm: 1 action\. Deal 1d8\+2 .*Mend: 1 action\. Restore 3 d20 HP to a Dying creature/);
  assert.match(resolve(current(5, "Mercy")), /1d8\+4 .*3 d20 HP to a creature, even if it is not Dying.*Assist me my friend!/);
  assert.match(resolve(current(20, "Malice")), /2d8\+10 radiant or necrotic.*crits on a 1.*6 d20 HP/);
  const [, mend] = sheetRules.spellUseTrackers(spirit);
  assert.equal(mend[2], 1);
  assert.deepEqual(sheetRules.abilityUseLimits(mend[1], { WIL: 3 }), [{ max: 3, reset: "safe rest" }]);
  const blue = blueSpellbook.spells.find(({ name }) => name === spirit.name);
  assert.equal(characterSpellDescription(blue, "Shepherd", [], 20), blue.description);
  assert.equal(sheetRules.spellUseTrackers(blue).length, 1);
});

test("Construct increases the Hit Die without replacing recorded HP gains", () => {
  const mage = { className: "Mage", level: 2 };
  const normal = sheetRules.derived(mage, {}, [], {});
  const construct = { ...mage, ancestry: "Oozeling/Construct" };
  const updated = sheetRules.derived(construct, {}, [], {});
  assert.equal(updated.hitDie, 8);
  assert.equal(updated.metrics["Max HP"].total, normal.metrics["Max HP"].total + 1);
  assert.equal(sheetRules.derived(construct, { "hp:2": "2" }, [], {}).metrics["Max HP"].total,
    sheetRules.derived(mage, { "hp:2": "2" }, [], {}).metrics["Max HP"].total);
});

test("Celestial neutralizes the default disadvantaged save without changing other saves or overrides", () => {
  const celestial = { className: "Hunter", ancestry: "Celestial" };
  assert.equal(sheetRules.saveMode({ className: "Hunter" }, {}, "INT"), "Disadvantage");
  assert.equal(sheetRules.saveMode(celestial, {}, "INT"), "Normal");
  assert.equal(sheetRules.saveMode(celestial, {}, "DEX"), "Advantage");
  assert.equal(sheetRules.saveMode(celestial, { "save:INT": "Advantage" }, "INT"), "Advantage");
});

test("Dwarf applies Stout to Hit Dice, wounds, and Speed alongside manual bonuses", () => {
  const character = { className: "Hunter", level: 2 };
  const sheet = { "bonus:Hit Dice": "1" };
  const normal = sheetRules.derived(character, sheet, [], {});
  const dwarf = sheetRules.derived({ ...character, ancestry: "Dwarf" }, sheet, [], {});
  for (const [name, bonus] of [["Hit Dice", 2], ["Max Wounds", 1], ["Speed", -1]]) {
    assert.equal(dwarf.metrics[name].total, normal.metrics[name].total + bonus, name);
    assert.deepEqual(dwarf.metrics[name].parts.find(([source]) => source === "Stout"), ["Stout", bonus]);
  }
});

test("background bonuses apply to sheet totals, including a permitted second background", () => {
  const character = { className: "Hunter", level: 1, ancestry: "Dwarf" };
  const sheet = { "bonus:Max Wounds": "2" };
  const totals = (background, secondBackground, fields = {}) =>
    sheetRules.derived({ ...character, background, secondBackground }, { ...sheet, ...fields }, [], {});
  const base = totals("");
  const metric = (name, background, second, fields) => totals(background, second, fields).metrics[name].total;
  assert.equal(base.metrics["Max Wounds"].total, 9);
  assert.equal(metric("Max Wounds", "Back Out of Retirement"), 8);
  assert.equal(metric("Max Wounds", "Made a BAD Choice", "Back Out of Retirement"), 8);
  assert.equal(metric("Max Wounds", "Survivalist", "Back Out of Retirement"), 9);
  assert.equal(metric("Max Wounds", "Devoted Protector"), 9);
  assert.equal(metric("Max Wounds", "Devoted Protector", "", { protectedAllyNearby: "yes" }), 12);
  assert.equal(metric("Hit Dice", "Survivalist"), base.metrics["Hit Dice"].total + 1);
  assert.equal(metric("Initiative", "Fearless"), base.metrics.Initiative.total + 1);
  assert.equal(metric("Defense", "Fearless"), base.metrics.Defense.total - 1);
  assert.equal(totals("Wild One").skills.Naturecraft.total, base.skills.Naturecraft.total + 1);
});

test("background language and recovery rules respect their conditions", () => {
  const goblin = { background: "Made a BAD Choice", secondBackground: "Raised by Goblins" };
  assert.equal(sheetRules.knownLanguages("", "", -1, {}, [], goblin), "Common, Goblin");
  assert.equal(sheetRules.knownLanguages("Goblin", "Gnome", 0, {}, [], goblin), "Common, Goblin, Dwarvish");
  assert.deepEqual(sheetRules.backgroundRest({ background: "Wild One" }),
    { extraPerDie: false, recoveryMultiplier: 1 });
  assert.deepEqual(sheetRules.backgroundRest({ background: "Wild One" }, { inWild: true, nearWater: true }),
    { extraPerDie: true, recoveryMultiplier: 1 });
  assert.deepEqual(sheetRules.backgroundRest({ background: "Home at Sea" }, { nearWater: true }),
    { extraPerDie: false, recoveryMultiplier: 2 });
});

test("other fixed ancestry modifiers update the relevant sheet totals", () => {
  const character = { className: "Hunter", level: 1 };
  const totals = (ancestry) => sheetRules.derived({ ...character, ancestry }, {}, [], {});
  const base = totals("");
  const elf = totals("Elf");
  assert.equal(elf.initiativeAdvantage, true);
  assert.equal(elf.metrics.Initiative.total, base.metrics.Initiative.total);
  for (const [ancestry, name, delta] of [["Elf", "Speed", 1], ["Gnome", "Speed", -1],
    ["Dragonborn", "Defense", 1], ["Planarbeing", "Max Wounds", -2], ["Ratfolk", "Speed", 1],
    ["Turtle/Stonefolk", "Defense", 4], ["Turtle/Stonefolk", "Speed", -2]]) {
    assert.equal(totals(ancestry).metrics[name].total, base.metrics[name].total + delta, `${ancestry}: ${name}`);
  }
  assert.equal(totals("Ratfolk").metrics.Defense.total, base.metrics.Defense.total);
  for (const [ancestry, skill, delta] of [["Halfling", "Stealth", 1], ["Orc", "Might", 1], ["Half-Giant", "Might", 2],
    ...Object.keys(base.skills).map((skill) => ["Human", skill, 1])]) {
    assert.equal(totals(ancestry).skills[skill].total, base.skills[skill].total + delta, `${ancestry}: ${skill}`);
  }
});

test("ancestry languages are derived at INT zero or higher without duplicating manual languages", () => {
  assert.equal(sheetRules.knownLanguages("Elvish", "Celestial", 0), "Common, Elvish, Celestial");
  assert.equal(sheetRules.knownLanguages("Elvish", "Celestial", -1), "Common, Elvish");
  assert.equal(sheetRules.knownLanguages("common, Dwarvish", "Gnome", 2), "Common, Dwarvish");
  assert.equal(sheetRules.knownLanguages("", "Elf", 1, { "language:1": "Goblin", "language:2": "Dwarvish" }), "Common, Elvish, Goblin");
  assert.equal(sheetRules.knownLanguages("", "Elf", 0, { "language:1": "Goblin" }), "Common, Elvish");
  assert.equal(sheetRules.knownLanguages("", "Elf", -1, {}, [{ name: "Thieves’ Cant" }]), "Common, Thieves’ Cant");
});

test("selected ancestry abilities apply only while eligible", () => {
  const fiendkin = { className: "Hunter", level: 1, ancestry: "Fiendkin" };
  assert.equal(sheetRules.saveMode(fiendkin, { flamebornSave: "WIL" }, "WIL"), "Advantage");
  assert.equal(sheetRules.saveMode(fiendkin, { flamebornSave: "INT" }, "INT"), "Disadvantage");
  assert.equal(sheetRules.saveMode({ ...fiendkin, className: "Mage" }, { flamebornSave: "STR" }, "STR"), "Disadvantage");
  const result = (ancestry, shiftingSkill) => sheetRules.derived({ ...fiendkin, ancestry }, { shiftingSkill }, [], {}).skills;
  assert.equal(result("Changeling", "Might").Might.total, result("Human", "Might").Might.total + 1);
  assert.equal(result("Changeling", "Arcana").Might.total, result("", "Might").Might.total);
  assert.match(sheetRules.ancestryMovement("Birdfolk", "Cheap Hides"), /Flying Speed/);
  assert.match(sheetRules.ancestryMovement("Birdfolk", "Rusty Mail"), /unavailable/);
});

test("optional starting and level skill points can be reassigned without adding extra points", () => {
  const sheet = { extraSkillPoints: "2", "startSkill:1": "Might", "startSkill:2": "Might", "levelSkill:2": "Lore" };
  assert.equal(sheetRules.skillGrants(1, sheet).Might, 2);
  assert.equal(sheetRules.skillGrants(1, sheet).Lore, 0);
  const moved = sheetRules.skillGrants(2, { ...sheet, "startSkill:1": "Finesse" });
  assert.deepEqual([moved.Might, moved.Lore, moved.Finesse], [1, 1, 1]);
  assert.equal(Object.values(moved).reduce((sum, value) => sum + value, 0), 3);
});

test("level-up skill transfers adjust total skills independently of new allocations", () => {
  const sheet = {
    "base:STR": "0", "levelSkill:2": "Lore", "skillMove:2": "Might|Finesse",
    "skillMove:3": "Finesse|Lore"
  };
  const totals = (level, model) => sheetRules.derived({ className: "Hunter", level }, model, [], {}).skills;
  for (const [level, changes] of [[1, [0, 0, 0]], [2, [-1, 1, 0]], [3, [-1, 0, 1]]]) {
    const before = totals(level, { ...sheet, "skillMove:2": "", "skillMove:3": "" });
    const after = totals(level, sheet);
    assert.deepEqual(["Might", "Finesse", "Lore"].map((skill) => after[skill].total - before[skill].total), changes);
  }
  assert.equal(totals(1, sheet).Might.total, 0);
  assert.equal(sheetRules.skillGrants(2, sheet).Lore, 1);
});

test("Hunter charge rules remain available with later levels and Beastmaster picks", () => {
  const resource = (level, subclass = "") => secondaryResource({ className: "Hunter", level, subclass });
  assert.equal(resource(1), null);
  for (const info of [resource(2), resource(18), resource(18, "Beastmaster (story)")]) {
    assert.match(info.value, /hit your Quarry in melee, crit it at range, or it dies/);
    assert.match(info.value, /expire at the end of combat/);
  }
  assert.match(resource(18, "Beastmaster (story)").value, /companion's attacks count/);
  assert.match(resource(18).value, /start of each of your turns/);
});

test("mixed class features keep their ongoing rule as well as their pick", () => {
  for (const [className, name] of [
    ["Mage", "Power Surge (2)"], ["Mage", "Spellshaper"], ["Stormshifter", "Chimeric Boon"],
    ["Revenant", "Elemental Mastery"], ["Hexbinder", "Hexbinder’s Familiar"]
  ]) {
    const feature = classSheets[className].features.find((entry) => entry.name === name);
    assert.ok(feature && hasOngoingChoiceRules(feature), `${className}: ${name}`);
  }
  const pickOnly = classSheets.Hunter.features.find(({ name }) => name === "Thrill of the Hunt (2)");
  assert.equal(hasOngoingChoiceRules(pickOnly), false);
});

test("equipped armor contribution excludes shield and manual Defense bonuses", () => {
  const result = sheetRules.derived({ className: "Hunter", level: 1 },
    { armor: "Custom", customArmor: "5", shield: "Wooden Buckler", "bonus:Defense": "2" }, [], {});
  assert.equal(result.armorDefense.total, 5);
  assert.equal(result.metrics.Defense.total, 7 + sheetRules.shields["Wooden Buckler"]);
});

test("legacy gear round-trips and unequipped armor stops contributing to Defense", () => {
  const sheet = { ...sheetRules.startingGear("Oathsworn"), inventory: "Manacles\nNotes" };
  const totals = () => sheetRules.derived({ className: "Oathsworn", level: 1 }, sheet, [], {});
  const initial = totals();
  const items = initial.items;
  assert.deepEqual(items.map(({ name }) => name), ["Rusty Mail", "Wooden Buckler", "Mace"]);
  items.push({ name: "Runed Coat", kind: "armor", base: "Cheap Hides", defense: 9, equipped: false, notes: "+900 Defense (flavor)" });
  sheetRules.writeInventory(sheet, sheetRules.equipInventoryItem(items, 3));
  assert.equal(totals().armorDefense.total, 9 + initial.stats.DEX.total);
  assert.equal(totals().items[0].equipped, false);
  assert.equal(totals().items[3].notes, "+900 Defense (flavor)");
  assert.equal(sheet.inventory, "Manacles\nNotes");
  sheetRules.writeInventory(sheet, []);
  assert.deepEqual(totals().items, []);
  assert.equal(totals().metrics.Defense.total, initial.stats.DEX.total);
});

test("starting proficiencies are based on class, not on starting or equipped gear", () => {
  const known = (className, sheet) => sheetRules.proficiencies(className, sheet).map(({ known }) => known);
  for (const className of Object.keys(sheetRules.classes)) {
    assert.ok(known(className, {}).every(Boolean), className);
  }
  assert.deepEqual(known("Commander", { armor: "Cheap Hides" }), ["Mail, shields", "All weapons"]);
  assert.deepEqual(known("Engineer", { armorProficiencies: "  ", weaponProficiencies: " None " }),
    ["Leather, shields", "None"]);
  assert.deepEqual(known("Virtuoso", { armorProficiencies: "Leather, shields" }), ["Leather, shields", "DEX weapons"]);
});

test("changing class updates a starting array and its INT languages, but keeps custom sheet data", () => {
  const sheet = Object.fromEntries(Object.entries(sheetRules.baseArray("Mage", "Standard"))
    .map(([stat, value]) => [`base:${stat}`, String(value)]));
  Object.assign(sheet, { "save:INT": "Normal", armorProficiencies: "Plate", "language:1": "Goblin",
    languages: "Dwarvish", weapons: "Staff", "hp:2": "7", "levelSkill:2": "Lore" });
  const totals = (className, level) => sheetRules.derived({ className, level, ancestry: "Elf" }, sheet, [], {});
  const languages = (className) => sheetRules.knownLanguages(sheet.languages, "Elf", totals(className, 1).stats.INT.total, sheet);
  assert.equal(languages("Mage"), "Common, Dwarvish, Elvish, Goblin");
  sheetRules.changeSetupClass(sheet, "Mage", "Berserker");
  assert.equal(Number(sheet["base:STR"]), sheetRules.baseArray("Berserker", "Standard").STR);
  assert.equal(languages("Berserker"), "Common, Dwarvish, Elvish");
  assert.equal(sheetRules.proficiencies("Berserker", sheet)[0].known, "None");
  assert.equal(sheet["save:INT"], undefined);
  assert.equal(sheet.weapons, "Staff");
  assert.equal(totals("Berserker", 2).metrics["Max HP"].total - totals("Berserker", 1).metrics["Max HP"].total, 7);
  assert.equal(totals("Berserker", 2).skills.Lore.total - totals("Berserker", 1).skills.Lore.total, 1);
  sheetRules.changeSetupClass(sheet, "Berserker", "Mage");
  assert.equal(sheetRules.proficiencies("Mage", sheet)[0].known, "Plate");
  assert.equal(sheet["save:INT"], "Normal");
  assert.match(languages("Mage"), /Goblin/);
  sheet.baseArray = "Custom";
  sheetRules.changeSetupClass(sheet, "Mage", "Berserker");
  assert.equal(Number(sheet["base:INT"]), sheetRules.baseArray("Mage", "Standard").INT);
});

test("active subclass proficiency grants and selected weapons drive item warnings", () => {
  const ironArmory = { level: 3, subclass: "Eidolon of Iron", name: "Iron Armory" };
  const key = JSON.stringify(["Specter", ironArmory.subclass, ironArmory.level, ironArmory.name]);
  const picks = { [key]: "Mace", [`${key}:1`]: "Crossbow" };
  const warn = (className, kind, base, features = [], sheet = {}) =>
    sheetRules.needsProficiencyWarning({ kind, base, name: base, equipped: true },
      sheetRules.proficiencies(className, sheet, features, picks));
  assert.equal(warn("Specter", "weapon", "Mace", [ironArmory]), false);
  assert.equal(warn("Specter", "weapon", "Crossbow", [ironArmory]), true);
  assert.equal(warn("Specter", "weapon", "Mace"), true);
  assert.equal(warn("Specter", "shield", "Wooden Buckler", [ironArmory]), false);
  assert.equal(warn("Engineer", "armor", "Rusty Mail", [{ name: "Scrapper's Armory" }]), false);
  assert.equal(warn("Hunter", "weapon", "Handheld Ballista", [{ name: "Crossbow Specialist" }]), false);
  assert.equal(warn("Shepherd", "weapon", "Mace", [{ name: "Divine Scholar" }]), true);
  assert.equal(warn("Shepherd", "wand", "Wand", [{ name: "Divine Scholar" }]), false);
  assert.equal(warn("Virtuoso", "shield", "Wooden Buckler", [{ name: "Guardian" }]), false);
  assert.equal(warn("Sharpshooter", "weapon", "Mace", [{ name: "Skirmisher" }]), false);
  assert.equal(warn("Hunter", "armor", "Rusty Mail", [{ name: "Frontliner" }]), false);
  assert.equal(warn("Hunter", "armor", "Rusty Mail", [{ name: "Frontliner" }], { frontlinerArmor: "hp" }), true);
  const berserker = { className: "Berserker", level: 3, ancestry: "" };
  const maxHP = (subclass) => sheetRules.derived({ ...berserker, subclass }, {}, [], {}).metrics["Max HP"].total;
  assert.equal(maxHP(oakOptions.martial) - maxHP(""), 5);
});

test("inventory categories come from the template rather than the displayed name or Defense", () => {
  const category = (kind, base) => sheetRules.itemCategory({ kind, base, name: "Renamed", defense: 99 });
  assert.equal(category("armor", "Major Cloth Enchantment"), "Cloth");
  assert.equal(category("armor", "Rusty Mail"), "Mail");
  assert.equal(category("armor", "Steel Plate"), "Plate");
  assert.equal(category("armor", "Custom"), "");
  assert.equal(category("weapon", "Dagger"), "Melee");
  assert.equal(category("weapon", "Shortbow"), "Ranged");
  assert.equal(category("weapon", "Pistol"), "Firearm");
});

test("proficiency warnings follow the equipped template, character overrides, and item exemptions", () => {
  const plate = { kind: "armor", base: "Steel Plate", name: "Ceremonial Armor", equipped: true };
  const warn = (item, className = "Hunter", overrides = {}) =>
    sheetRules.needsProficiencyWarning(item, sheetRules.proficiencies(className, overrides));
  assert.equal(warn(plate), true);
  assert.equal(warn({ ...plate, equipped: false }), false);
  assert.equal(warn({ ...plate, noProficiencyRequired: true }), false);
  assert.equal(warn(plate, "Hunter", { armorProficiencies: "Leather; plate armour" }), false);
  assert.equal(warn(plate, "Oathsworn"), false);

  const shield = { kind: "shield", base: "Wooden Buckler", name: "Wooden Buckler", equipped: true };
  assert.equal(warn(shield), true);
  assert.equal(warn(shield, "Commander"), false);

  const dagger = { kind: "weapon", base: "Dagger", name: "Ceremonial Knife", equipped: true };
  assert.equal(warn(dagger), false);
  assert.equal(warn(dagger, "Mage"), false);
  assert.equal(warn(dagger, "Psion"), true);
  assert.equal(warn(dagger, "Psion", { weaponProficiencies: "Daggers" }), false);
  assert.equal(warn({ ...dagger, base: "Longsword" }, "Revenant"), false);
});

test("wands, weapon kits and gadgets can be equipped and use implement proficiencies", () => {
  const sheet = {};
  const items = [
    { kind: "wand", name: "Ember Rod", equipped: true },
    { kind: "wand", name: "Frost Rod", equipped: false },
    { kind: "kit", name: "Elixir Gun", equipped: true },
    { kind: "gadget", name: "Smoke Capsule", equipped: true },
    { kind: "focus", name: "Arcane Crystal", equipped: true }
  ];
  sheetRules.writeInventory(sheet, sheetRules.equipInventoryItem(items, 1));
  const restored = sheetRules.inventoryItems(sheet);
  assert.equal(restored.length, 5);
  const warnings = (className, overrides = {}) => restored.filter((item) =>
    sheetRules.needsProficiencyWarning(item, sheetRules.proficiencies(className, overrides))).map(({ name }) => name);
  assert.deepEqual(warnings("Engineer"), ["Ember Rod", "Frost Rod"]);
  assert.deepEqual(warnings("Mage"), ["Elixir Gun", "Smoke Capsule"]);
  assert.deepEqual(warnings("Engineer", { weaponProficiencies: "Weapon kits, gadgets, Ember Rod" }), ["Frost Rod"]);
});

test("catalog previews check proficiency before equipping but leave ordinary items unmarked", () => {
  const known = sheetRules.proficiencies("Hunter", {});
  const armor = { kind: "armor", base: "Rusty Plate", name: "Rusty Plate", equipped: false };
  assert.equal(sheetRules.lacksItemProficiency(armor, known), true);
  assert.equal(sheetRules.needsProficiencyWarning(armor, known), false);
  assert.equal(sheetRules.lacksItemProficiency({ ...armor, noProficiencyRequired: true }, known), false);
  assert.equal(sheetRules.lacksItemProficiency({ kind: "item", base: "", name: "Rations" }, known), false);
});

test("custom wearables preserve legacy fixed Defense and flavor-only wearables stay unarmored", () => {
  const sheet = { armor: "Custom", customArmor: "7" };
  const totals = () => sheetRules.derived({ className: "Zephyr", level: 1 }, sheet, [], {});
  const items = totals().items;
  assert.equal(totals().metrics.Defense.total, 7);
  sheetRules.writeInventory(sheet, [{ ...items[0], base: "", name: "Runed Robe" }]);
  assert.equal(totals().metrics.Defense.total, 7);
  sheetRules.writeInventory(sheet, [{ kind: "armor", name: "Silk Robe", equipped: true, notes: "+7 Defense" }]);
  const unarmored = totals();
  assert.equal(unarmored.metrics.Defense.total, unarmored.stats.DEX.total + unarmored.stats.STR.total);
});

test("sheet totals separate starting stats, feature picks, and manual bonuses", () => {
  const character = { className: "Commander", subclass: "", level: 4 };
  const features = unlockedFeatures(classSheets.Commander.features, character);
  const increase = features.find(({ name }) => name === "Key Stat Increase");
  assert.ok(increase);
  const picks = { [JSON.stringify([character.className, "", increase.level, increase.name])]: "STR" };
  const result = sheetRules.derived(character, { "base:STR": "3", "bonus:STR": "1", "base:DEX": "4",
    armor: "Rusty Mail", shield: "Wooden Buckler" }, features, picks);
  assert.deepEqual(result.stats.STR.parts, [["Base", 3], ["Manual bonus", 1], [`Key Stat Increase (level ${increase.level})`, 1]]);
  assert.equal(result.metrics.Defense.total, 10);
  assert.equal(result.metrics.Initiative.total, 4);
  assert.equal(result.metrics["Inventory slots"].total, 15);
  assert.equal(result.skills.Examination.total, 3);
});

test("sheet respects recorded advancement and does not apply it before its level", () => {
  const model = { "hp:2": "7", "levelSkill:2": "Might", "hp:4": "8", "levelSkill:4": "Might",
    capstoneFirst: "STR", capstoneSecond: "INT" };
  const at = (level) => {
    const character = { className: "Commander", level };
    return sheetRules.derived(character, model, unlockedFeatures(classSheets.Commander.features, character), {});
  };
  assert.equal(at(1).metrics["Max HP"].total, 17);
  assert.equal(at(2).metrics["Max HP"].total, 24);
  assert.equal(at(3).metrics["Max HP"].total, 29);
  assert.equal(at(3).skills.Might.total, 3);
  assert.equal(at(4).skills.Might.total, 4);
  assert.equal(at(19).stats.STR.total, 2);
  assert.equal(at(20).stats.STR.total, 3);
});

test("Spellblade replaces tactic and mastery choices without granting a pick for automatic mastery", () => {
  const { features } = classSheets.Commander;
  const at = (level, subclass = "Spellblade (story)") => unlockedFeatures(features, { level, subclass });
  const replacements = (level) => at(level).filter(({ replacement }) => replacement === "Arcane Command");
  assert.ok(at(2).some(({ name }) => name === "Fit for Any Battlefield"));
  assert.equal(replacements(3).length, 1);
  assert.equal(replacements(3)[0].level, 3);
  assert.equal(replacements(6).filter(({ level }) => level === 6).length, 2);
  assert.deepEqual(replacements(20).map(({ level }) => level), [3, 6, 6, 8, 10, 10, 12, 16]);
  assert.ok(!at(20).some(({ name }) => /^(?:Fit for Any Battlefield|Weapon Mastery)/.test(name)));
  assert.ok(at(20).some(({ name }) => name === "Commander’s Orders"));
  assert.ok(at(6, "Bulwark").some(({ name }) => name === "Weapon Mastery"));
});

test("Arcane Command offers orders and public tier 1 or lower spells, not tactics", () => {
  const orders = classSheets.Commander.catalogs["Commander’s Orders"];
  const spells = [{ name: "Cantrip", school: "Wind", tier: 0 }, { name: "Tier one", school: "Fire", tier: 1 },
    { name: "Tier two", school: "Ice", tier: 2 }, { name: "Secret", school: "Radiant", tier: 1, is_secret: 1 },
    { name: "Class exclusive", school: "Hexbinder", tier: 1 }];
  const options = arcaneCommandOptions(orders, spells);
  assert.ok(options.some((row) => row === orders.find(({ tactic }) => !tactic)));
  assert.ok(!options.some(({ tactic }) => tactic));
  assert.deepEqual(options.flatMap(({ spell }) => spell ? [spell.name] : []), ["Cantrip", "Tier one"]);
});

test("Hex and Misery cards show only the upgrades the Hexbinder has unlocked", () => {
  const features = (level, subclass) => unlockedFeatures(classSheets.Hexbinder.features, { level, subclass });
  const hex = (level, subclass) => abilityUpgradeSummary("Hexbinder", "Hex", features(level, subclass));
  assert.equal(hex(4), null);
  assert.match(Object.fromEntries(hex(5))["Blightwielder’s Touch"], /advantage.*Reach 1/);
  assert.equal(Object.fromEntries(hex(7))["Cursed Fate"], undefined);
  assert.match(Object.fromEntries(hex(7, "The Sight"))["Cursed Fate"], /Double.*Futuresight Die/);
  assert.match(Object.fromEntries(hex(19))["On hit"], /LVL damage or apply 1 Affliction\./);
  assert.match(Object.fromEntries(hex(20))["On hit"], /LVL damage or apply 2 Afflictions\./);
  assert.match(Object.fromEntries(hex(20))["On crit"], /Afflictions and add LVL damage/);

  const spells = JSON.parse(offlineHtml.match(/<script id="offline-spells" type="application\/json">(.*?)<\/script>/s)[1]);
  const misery = spells.find(({ name, school }) => name === "Misery" && school === "Hexbinder");
  const base = misery.description;
  assert.equal(characterSpellDescription(misery, "Hexbinder", features(19)), base);
  assert.match(characterSpellDescription(misery, "Hexbinder", features(20)), /On hit: apply 2 Afflictions\. On crit: apply 3 Afflictions instead\./);
  assert.equal(characterSpellDescription(misery, "Mage", features(20)), base);
  assert.equal(misery.description, base);
});

test("Singularity updates all three affected Gravity abilities at level 15", () => {
  const summary = (name, level, subclass = "Gravity") => abilityUpgradeSummary("Psion", name,
    unlockedFeatures(classSheets.Psion.features, { level, subclass }));
  assert.equal(summary("Gravity Well", 14), null);
  assert.equal(summary("Gravity Well", 15, "Bladestorm"), null);
  assert.match(Object.fromEntries(summary("Gravity Well", 15)).Movement, /2 spaces per Strain Die.*2 Strain instead.*Large/);
  assert.match(Object.fromEntries(summary("Catastrophic Release", 15))["When Concentration ends"], /2 spaces per Strain Die.*at least 2 spaces.*Prone/);
  assert.match(Object.fromEntries(summary("Crushing Mass", 15))["Free reaction, once per round"], /1 Strain.*Weakened 10 or gain 2 Strain.*Weakened 20/);
});

test("Constant Tinkering offers unused upgrades only for items learned by that level", () => {
  const data = classSheets["Manawright (Artificer)"];
  const gauntlets = artificerCatalog(data, "Eureka!").find(({ name }) => name === "Thunder Gauntlets");
  const stim = artificerCatalog(data, "Gadgets").find(({ name }) => name === "Stim Bot");
  assert.match(gauntlets.description, /1d6 \+ INT.*Mishap/);
  const learned = [{ ...gauntlets, level: 2 }, { ...stim, level: 4 }];
  const used = new Set(["Thunder Gauntlets — Extended Arc Coils"]);
  const names = (level) => upgradeOptions({ name: "Constant Tinkering", level }, learned, used).map(({ name }) => name);
  assert.deepEqual(names(3), ["Thunder Gauntlets — Kinetic Redirect", "Thunder Gauntlets — Paired Resonators"]);
  assert.ok(names(4).includes("Stim Bot — Improved Dosing"));
});

test("subclass items and automatic catalog abilities unlock at their printed levels", () => {
  const grants = (className, level, subclass) => automaticAbilities(classSheets[className], { className, level, subclass });
  const artificer = "Manawright (Artificer)";
  assert.deepEqual(grants(artificer, 2).map(({ name }) => name), ["Thunder Gauntlets"]);
  const alchemy = (level) => grants(artificer, level, "Alchemist").filter(({ subclass }) => subclass === "Alchemist");
  assert.deepEqual(alchemy(3).map(({ name }) => name), ["Aetheric Infuser", "Alchemist’s Fire", "Propulsion Potion"]);
  assert.equal(alchemy(15).length, 8);
  assert.ok(alchemy(7).some(({ name }) => name === "Cryowall"));
  const upgrades = upgradeOptions({ name: "Aetheric Infusions (2)", level: 7 }, alchemy(7), new Set());
  assert.equal(upgrades.length, 3);
  assert.ok(upgrades.every(({ target }) => target === "Aetheric Infuser"));
  assert.ok(grants(artificer, 3, "Gadgeteer").some(({ name }) => name === "Cheer Bot"));
  assert.ok(grants(artificer, 3, "Inventor").some(({ name }) => name === "Tethercoil"));
  assert.ok(grants(artificer, 3, "Chronurgist").some(({ name }) => name === "Chronal Device"));
  assert.deepEqual(grants("Hexbinder", 1).map(({ name }) => name), ["Frenzied", "Withered"]);
  assert.ok(grants("Hexbinder", 11, "The Hex").some(({ name }) => name === "Pestilent"));
  assert.equal(grants("Psion", 1)[0].name, "Psionic Strike");
  const bastion = shieldstormGrant(classSheets.Psion, []);
  assert.match(bastion.description, /Shield/);
  assert.equal(shieldstormGrant(classSheets.Psion, [bastion]), null);
  assert.equal(grants("Stormshifter", 14, "Fang & Claw").length, 0);
  assert.equal(grants("Stormshifter", 15, "Fang & Claw").length, 9);
});

test("resource summaries reflect dice upgrades and subclass exceptions", () => {
  const resource = (className, level, subclass) => secondaryResource({ className, level, subclass });
  assert.equal(resource("Manawright (Artificer)", 13).value, "d8");
  assert.equal(resource("Manawright (Artificer)", 20).value, "d10");
  assert.equal(resource("Manawright (Artificer)", 20, "Inventor").value, "d12");
  assert.match(resource("Commander", 17).value, /^d20\b/);
  assert.equal(resource("Commander", 17, "Spellblade (story)"), null);
  assert.match(resource("Berserker", 17, "Burning Rage").value, /^d4\b/);
  assert.match(resource("Berserker", 17).value, /^d12\b/);
  assert.equal(resource("Oathsworn", 14).value, "3d20");
  assert.equal(resource("Hexbinder", 17, "The Sight").value, "3d8");
  assert.equal(resource("Psion", 13).value, "d10");
});

test("Beastmaster automatically replaces the first two Hunt picks at level 3", () => {
  const { features } = classSheets.Hunter;
  const atLevel = (level, subclass = "Beastmaster (story)") => unlockedFeatures(features, { level, subclass });
  assert.ok(atLevel(2).some(({ name, choice }) => name === "Thrill of the Hunt" && choice));
  assert.ok(!atLevel(2).some(({ name }) => name === "Protect Me!"));
  const unlocked = atLevel(4);
  assert.ok(!unlocked.some(({ name }) => name === "Thrill of the Hunt"));
  assert.ok(unlocked.some(({ name, choice }) => name === "Thrill of the Hunt (2)" && choice));
  assert.ok(unlocked.some(({ name, choice }) => name === "Beastmaster Companion" && choice));
  for (const ability of ["Go for the Throat!", "Protect Me!"]) {
    const feature = unlocked.find(({ name }) => name === ability);
    assert.equal(feature?.level, 3);
    assert.equal(feature.choice, false);
    assert.equal(feature.source, "Beastmaster Companion");
    assert.equal(feature.sourceLabel, "Hunter 3.0");
    assert.ok(!atLevel(4, "Pack").some(({ name }) => name === ability));
  }
});

test("Beastmaster shows each size's playable rules and level upgrades", () => {
  const companion = (level, companionSize) => Object.fromEntries(
    unlockedFeatures(classSheets.Hunter.features, { subclass: "Beastmaster (story)", level, companionSize })
      .map(({ name, description }) => [name, description]));
  const attack = "Go for the Throat!";
  const defense = "Protect Me!";
  assert.match(companion(3, "Small companion")[defense], /misses\. Move half your Speed/);
  assert.match(companion(7, "Small companion")[defense], /2 use/);
  assert.match(companion(11, "Small companion")[attack], /1d4.*2 uses per encounter\.$/);
  assert.match(companion(15, "Small companion")[attack], /1d4.*3 uses per encounter\.$/);
  assert.match(companion(11, "Medium companion")[attack], /1 action.*1d8.*2 use/);
  assert.match(companion(3, "Medium companion")[defense], /Defend, first attack.*1d8 \+ LVL.*Once per encounter/);
  assert.match(companion(3, "Large companion")[defense], /after you take a Wound/);
  assert.match(companion(15, "Large companion")[defense], /before you take a Wound.*2 use/);
  assert.match(companion(11, "Large companion")[attack], /2 actions and 1 Thrill of the Hunt charge\..*1d12.*Reach 4.*2 use/);
  assert.match(companion(3)[attack], /Small companion:.*Medium companion:.*Large companion:/s);
  assert.match(companionOptions(15)[1].description, /move up to 6 spaces/);
  assert.deepEqual(companionOptions(3).map(({ sourceLabel, page }) => [sourceLabel, page]),
    Array(3).fill(["Hunter 3.0", 7]));
});

test("Epic Boon opens a playable picker for every class instead of referring to the GM guide", () => {
  for (const { features } of Object.values(classSheets).filter(({ file }) => file)) {
    const boon = unlockedFeatures(features, { level: 20 }).find(({ name }) => name === "Epic Boon");
    assert.ok(boon?.choice);
    assert.doesNotMatch(boon.description, /see|consult|refer to/i);
  }
  assert.match(epicBoons.find(({ name }) => name === "Epic Resistance").description, /once per encounter.*failed save/i);
  const boons = Object.fromEntries(epicBoons.map(({ name, description }) => [name, description]));
  assert.match(boons["Epic Defense"], /3 extra Defense/);
  assert.match(boons["Epic Knowledge"], /Once per Safe Rest/);
  assert.match(boons["Epic Mind"], /maximum mana by 8/);
  assert.equal(boons["Epic Senses"], "Gain Blindsight 6.");
});

test("feature choices reserve learned abilities but allow repeatable bonuses", () => {
  const options = new Map([
    ["Fleet Feet", { name: "Fleet Feet" }],
    ["Go for the Throat!", { name: "Go for the Throat!" }],
    ["DEX", { name: "DEX", repeatable: true }],
  ]);
  const slots = ["first", "second", "automatic", "stat1", "stat2"].map((storedKey) => ({ storedKey, options }));
  const picks = { first: "Fleet Feet", second: "Fleet Feet", automatic: "Go for the Throat!", stat1: "DEX", stat2: "DEX" };
  const known = ["Go for the Throat!"];
  const result = resolveFeaturePicks(slots, picks, known);
  assert.deepEqual(result.duplicates, ["second", "automatic"]);
  assert.equal(result.claimed.get("Fleet Feet"), "first");
  assert.equal(result.claimed.get("Go for the Throat!"), null);
  assert.equal(resolveFeaturePicks(slots, { ...picks, first: "" }, known).claimed.get("Fleet Feet"), "second");
});

test("Legends and Honorseeker replace their normal choices without granting extra picks", () => {
  const legends = unlockedFeatures(classSheets.Songweaver.features, { subclass: "Legends (story)", level: 17 });
  assert.ok(legends.some(({ name }) => name === "Legend’s Tale"));
  assert.ok(!legends.some(({ name }) => name.startsWith("Lyrical Weaponry")));
  const cheat = classSheets["The Cheat"].features;
  const honorseeker = (level) => unlockedFeatures(cheat, { subclass: "The Honorseeker (story)", level });
  assert.ok(!honorseeker(3).some(({ name }) => name === "Honorable Gambits"));
  const veteran = honorseeker(18);
  assert.deepEqual(veteran.filter(({ name }) => name === "Honorable Gambits").map(({ level }) => level),
    cheat.filter(({ name }) => name.startsWith("Underhanded Ability")).map(({ level }) => level));
  assert.ok(veteran.some(({ name }) => name === "Old Habits…"));
  assert.ok(!veteran.some(({ name }) => name.startsWith("Underhanded Ability")));
});

test("fixed replacements take effect only when the replacement unlocks", () => {
  const names = (className, subclass, level) =>
    unlockedFeatures(classSheets[className].features, { subclass, level }).map(({ name }) => name);
  assert.ok(names("The Cheat", "Silent Blade", 10).includes("Leave No Trace"));
  const skulker = names("The Cheat", "Silent Blade", 11);
  assert.ok(skulker.includes("Professional Skulker"));
  assert.ok(!skulker.includes("Leave No Trace"));
  assert.ok(names("Commander", "", 19).includes("Unparalleled Tactics"));
  const commander = names("Commander", "", 20);
  assert.ok(commander.includes("Captain of Legions"));
  assert.ok(!commander.includes("Unparalleled Tactics"));
  const summary = Object.fromEntries(featureSummary({ className: "Commander", level: 20 },
    "Coordinated Strike!", [{ name: "Coordinated Strike!" }]));
  assert.match(summary.Strike, /INT allies/);
});

test("The Forge exchanges Necrotic for Fire, including utility spell choices", () => {
  const forge = { className: "Shepherd", subclass: "The Forge (story)", level: 6 };
  const utility = (school) => ({ school, tier: 0, is_utility: 1 });
  assert.equal(availability(utility("Fire"), forge), "option");
  assert.equal(availability(utility("Necrotic"), forge), null);
  assert.equal(availability(utility("Fire"), { ...forge, level: 11 }), "known");
  assert.equal(availability(utility("Necrotic"), { ...forge, subclass: "Mercy" }), "option");
  const choices = unlockedFeatures(classSheets.Shepherd.features, forge)
    .filter(({ name }) => name.startsWith("Master of Twilight"));
  assert.equal(choices.length, 2);
  for (const { description } of choices) {
    assert.match(description, /Fire/);
    assert.doesNotMatch(description, /Necrotic/);
  }
});

test("summarized features reflect current rules rather than older dice and limits", () => {
  const summary = (className, level, name) => Object.fromEntries(featureSummary({ className, level }, name, [{ description: "" }]));
  assert.match(summary("Oathsworn", 14, "Radiant Judgment")["Judgment Dice"], /3d20/);
  assert.match(summary("The Cheat", 17, "Sneak Attack")["On crit"], /\+3d20/);
  assert.match(summary("Commander", 13, "Coordinated Strike!").Strike, /INT \+ 2 extra uses/);
  assert.equal(summary("Zephyr", 5, "Iron Defense")["Unarmored Defense"], "(3×STR) + DEX");
});

test("linked upgrades consolidate current ability rules", () => {
  const summary = (className, level, name, titles) => Object.fromEntries(
    featureSummary({ className, level }, name, titles.map((title) => ({ name: title }))));
  assert.match(summary("Revenant", 1, "Spectral Blast", ["Spectral Blast"]).Attack, /while Dying/);
  const blast = summary("Revenant", 20, "Spectral Blast", ["Spectral Blast", "Empowered Blast"]).Attack;
  assert.match(blast, /twice your Wounds/);
  assert.doesNotMatch(blast, /while Dying/);
  assert.match(summary("The Cheat", 13, "Sneak Attack", ["Sneak Attack", "Twist the Blade", "Twist the Blade (2)"])["Twist the Blade"], /free once per turn/);
  assert.match(summary("Zephyr", 12, "Momentum", ["Momentum", "Kinetic Marvel"]).Movement, /2 damage per point/);
});

test("Rage summarizes current dice and end conditions without superseded rules", () => {
  const at = (level, subclass = "") => Object.fromEntries(rageSummary({ level, subclass }));
  assert.match(at(1).Rage, /1d4 Fury Die/);
  assert.match(at(17).Rage, /2d12 Fury Dice/);
  assert.match(at(17)["Ends when"], /drop to 0 HP/);
  assert.doesNotMatch(at(18)["Ends when"], /drop to 0 HP,/);
  assert.match(at(20)["While Raging"], /below 5 as 5/);
  const burning = at(20, "Burning Rage");
  assert.match(burning.Rage, /6d4 Fury Dice \(each counts as 5/);
  assert.match(burning["Overflowing Fury"], /Reach 4/);
  assert.match(burning["Level 20"], /when attacked/);
  assert.match(at(11, "Mountainheart")["Titan’s Fury"], /miss an attack/);
});

test("casting summary separates mana pools and special resources", () => {
  const mage = { className: "Mage", subclass: "Flame", level: 3 };
  assert.equal(maxTier(mage), 2);
  assert.deepEqual(castingResource(mage), { stat: "INT", multiplier: 3, bonus: 3, unit: "max mana" });
  assert.equal(castingResource({ className: "Hexbinder", level: 1 }).text, "No mana pool");
  assert.equal(castingResource({ className: "Shadowmancer", level: 7 }).text, "No mana pool; uses Pilfered Power.");
  assert.equal(castingResource({ className: "Commander", subclass: "Spellblade (story)", level: 7 }).unit, "mana at Initiative");
  assert.equal(castingResource({ className: "Manawright (Artificer)", subclass: "Inventor", level: 18 }).bonus, 3);
});

test("feature groups distinguish activation and purpose", () => {
  const category = (description) => featureCategory({ name: "Feature", description });
  assert.equal(featureCategory({ name: "Coordinated Strike!", description: "You and an ally each make a strike or cast a cantrip for free." }), "Attacks & combat actions");
  assert.equal(category("Action: Attack and deal 5 damage."), "Attacks & combat actions");
  assert.equal(category("Free Reaction: Allow an ally to reroll."), "Reactions");
  assert.equal(category("Whenever you Field Rest, friendly creatures heal."), "Utility & support");
  assert.equal(category("Your attacks deal +2 damage."), "Passives & upgrades");
});

function spell(school, tier, options = {}) {
  return { school, tier, name: "Example", is_utility: 0, is_secret: 0, ...options };
}
function character(className, level, subclass = "") {
  return { className, level, subclass };
}

test("mage progression and earlier dedicated-school unlocks", () => {
  assert.equal(availability(spell("Fire", 0), character("Mage", 1)), "known");
  assert.equal(availability(spell("Fire", 1), character("Mage", 1)), null);
  assert.equal(availability(spell("Fire", 2), character("Mage", 3, "Flame")), "known");
  assert.equal(availability(spell("Ice", 0), character("Mage", 3, "Flame")), null);
  assert.equal(availability(spell("Fire", 0, {is_utility: 1}), character("Mage", 3)), "option");
  assert.equal(availability(spell("Ice", 2), character("Mage", 7, "Flame")), "option");
});

test("chosen extra schools and utility spells are options", () => {
  assert.equal(availability(spell("Ice", 1), character("Songweaver", 2)), "option");
  assert.equal(availability(spell("Wind", 0, {is_utility: 1}), character("Songweaver", 2)), null);
  assert.equal(availability(spell("Wind", 0, {is_utility: 1}), character("Songweaver", 3)), "option");
  assert.equal(availability(spell("Ice", 1), character("Stormshifter", 3, "Sky & Storm")), "option");
  assert.equal(availability(spell("Fire", 0, {is_utility: 1}), character("Stormshifter", 4, "Cinder & Ash")), "option");
  assert.equal(availability(spell("Wind", 1), character("Stormshifter", 3, "Cinder & Ash")), "option");
});

test("saved Songweaver school grants tiered spells alongside Wind and respects the level cap", () => {
  const { coreSchoolPicks } = require("./character.js");
  const picks = { [JSON.stringify(["Songweaver", "", 2, "Wind Spellcasting and…"])]: "Ice" };
  const at = (level, subclass = "", extra = {}) => {
    const current = character("Songweaver", level, subclass);
    return { ...current, ...coreSchoolPicks(current, picks), ...extra };
  };
  assert.equal(availability(spell("Ice", 0), at(1)), null);
  for (const school of ["Wind", "Ice"]) {
    assert.equal(availability(spell(school, 1), at(2)), "known");
    assert.equal(availability(spell(school, 2), at(2)), null);
    assert.equal(availability(spell(school, 0, { is_utility: 1 }), at(3)), "option");
    assert.equal(availability(spell(school, 0, { is_utility: 1 }), at(14)), "known");
  }
  assert.equal(availability(spell("Fire", 1), at(2)), null);
  const { illusionist } = require("./homebrew.js");
  assert.equal(availability(spell("Ice", 1), at(3, illusionist, { droppedSchool: "Ice" })), null);
  assert.equal(availability(spell("Wind", 1), at(3, illusionist, { droppedSchool: "Ice" })), "known");
  assert.deepEqual(coreSchoolPicks({ ...at(2), spellRules: "blue" }, picks), {});
});

test("saved Stormshifter school additions and replacements grant only the intended schools", () => {
  const { coreSchoolPicks } = require("./character.js");
  const picks = {
    [JSON.stringify(["Stormshifter", "Sky & Storm", 3, "Deepening Study"])]: "Radiant",
    [JSON.stringify(["Stormshifter", "Cinder & Ash", 3, "Wildfire"])]: "Wind",
    [JSON.stringify(["Stormshifter", "Venom & Web", 3, "Deadly Nature"])]: "Lightning"
  };
  const known = (subclass, level = 3) => {
    const current = character("Stormshifter", level, subclass);
    return ["Fire", "Ice", "Lightning", "Wind", "Radiant", "Necrotic"].filter((school) =>
      availability(spell(school, 1), { ...current, ...coreSchoolPicks(current, picks) }) === "known");
  };
  assert.deepEqual(known("Sky & Storm", 2), ["Lightning", "Wind"]);
  assert.deepEqual(known("Sky & Storm"), ["Lightning", "Wind", "Radiant"]);
  assert.deepEqual(known("Cinder & Ash"), ["Fire", "Lightning"]);
  assert.deepEqual(known("Venom & Web"), ["Wind", "Necrotic"]);
});

test("class-exclusive spells, replacements and conditional castings", () => {
  assert.equal(availability(spell("Hexbinder", 1), character("Hexbinder", 1)), null);
  assert.equal(availability(spell("Hexbinder", 1), character("Hexbinder", 2)), "known");
  assert.equal(availability(spell("Fire", 2), character("Hexbinder", 4)), "option");
  assert.equal(availability(spell("Radiant", 1, {name: "Heal"}), character("Oathsworn", 3, "Oathbreaker (story)")), null);
  assert.equal(availability(spell("Necrotic", 1, {name: "Shadow Trap"}), character("Oathsworn", 3, "Oathbreaker (story)")), "known");
  assert.equal(availability(spell("Necrotic", 0, {is_utility: 1}), character("Oathsworn", 7, "Oathbreaker (story)")), "option");
  assert.equal(availability(spell("Ice", 4, {name: "Rimeblades"}), character("Shadowmancer", 7, "Abyssal Depths")), "conditional");
  assert.equal(availability(spell("Ice", 4, {name: "Rimeblades"}), character("Shadowmancer", 10, "Abyssal Depths")), "known");
  assert.equal(availability(spell("Muscle Mage", 0), character("Berserker", 3, "Muscle Mage (story)")), "conditional");
  assert.equal(availability(spell("Fire", 1, {is_secret: 1}), character("Mage", 2)), "conditional");
  assert.equal(availability(spell("Radiant", 1), character("Berserker", 3)), null);
  assert.equal(availability(spell("Songweaver", 0, {name: "Legend’s Tale"}), character("Songweaver", 2)), null);
  assert.equal(availability(spell("Songweaver", 0, {name: "Legend’s Tale"}), character("Songweaver", 3, "Legends (story)")), "known");
});
