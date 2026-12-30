(function (root) {
  "use strict";
  const homebrew = typeof module !== "undefined" && module.exports ? require("./homebrew.js") : root.NimbleHomebrew;
  const oakSpells = typeof module !== "undefined" && module.exports ? require("./oak_spells.js") : root.NimbleOakSpells;
  const oakClasses = typeof module !== "undefined" && module.exports ? require("./oak_classes.js") : root.NimbleOakClasses;
  const oakOptions = typeof module !== "undefined" && module.exports ? require("./oak_options.js") : root.NimbleOakOptions;
  const blueRules = typeof module !== "undefined" && module.exports ? require("./blue_rules.js") : root.NimbleBlueRules;
  const blueClasses = typeof module !== "undefined" && module.exports ? require("./blue_classes.js") : root.NimbleBlueClasses;

  const classes = {
    "Manawright (Artificer)": ["Gadgeteer", "Inventor", "Alchemist", "Chronurgist"],
    Berserker: ["Red Mist", "Mountainheart", "Burning Rage", "Titan’s Grip", "Muscle Mage (story)"],
    Commander: ["Bulwark", "Phalanx", "Vanguard", "Arena", "Siege-Breaker", "Spellblade (story)"],
    Hexbinder: ["The Hex", "The Sight", "Blooms", "The Hunt"],
    Hunter: ["Wild Heart", "Shadowpath", "Traps", "Pack", "Beastmaster (story)"],
    Mage: ["Control", "Chaos", "Wards", "Flame", "Surges", "Frost"],
    Oathsworn: ["Refuge", "Vengeance", "Roaring", "Valor", "Oathbreaker (story)"],
    Psion: ["Bladestorm", "Illusions", "Collapse", "Thralls", "Gravity"],
    Revenant: ["Wraith", "Elemental Lord", "Celestial", "Fey"],
    Shadowmancer: ["Abyssal Depths", "Red Dragon", "Void", "Endless Swarm", "High Celestial", "Reaver (story)"],
    Shepherd: ["Malice", "Mercy", "Protection", "The Forge (story)"],
    Songweaver: ["Snark", "Courage", "Singing Steel", "Torment", "Legends (story)"],
    Stormshifter: ["Sky & Storm", "Fang & Claw", "Cinder & Ash", "Venom & Web"],
    "The Cheat": ["Silent Blade", "Scoundrel", "Gambler", "Serpent", "The Honorseeker (story)"],
    Zephyr: ["Pain", "Iron", "Hurricanes", "Flame"],
    ...Object.fromEntries(Object.entries({ ...oakClasses, ...blueClasses }).map(([name, data]) => [name, data.subclasses]))
  };
  const coreSchools = ["Fire", "Ice", "Lightning", "Wind", "Radiant", "Necrotic"];
  const companionSource = { page: 7, sourceLabel: "Hunter 3.0" };
  const companionSizes = ["Small companion", "Medium companion", "Large companion"];
  const companionRules = {
    "Protect Me!": [
      (level) => `When you Defend, the attack misses. Move half your Speed. ${level >= 7 ? 2 : 1} use(s) per encounter.`,
      () => "When you Defend, first attack the attacker for 1d8 + LVL damage. Once per encounter.",
      (level) => `Your companion moves you up to 12 spaces to safety ${level >= 7 ? "before you take a Wound" : "after you take a Wound"}. ${level >= 15 ? 2 : 1} use(s) per encounter.`
    ],
    "Go for the Throat!": [
      (level) => `Spend 1 Thrill of the Hunt charge and no actions. Your companion hits your Quarry for 1d4 + LVL damage, ignoring armor. ${level >= 15 ? "3 uses" : level >= 11 ? "2 uses" : "1 use"} per encounter.`,
      (level) => `Spend 1 action and 1 Thrill of the Hunt charge. Your companion hits your quarry for 1d8 + (3 × LVL) damage, ignoring armor. ${level >= 11 ? 2 : 1} use(s) per encounter.`,
      (level) => `Spend 2 actions and 1 Thrill of the Hunt charge. Your companion hits your Quarry for 1d12 + (4 × LVL) damage, ignoring armor. If that kills the Quarry, you can deal half that damage to another creature within Reach 4. ${level >= 11 ? 2 : 1} use(s) per encounter.`
    ]
  };
  const companionTraits = [
    (level) => `Keen Eyes: Mark a target without spending an action. ${level >= 11 ? 3 : level >= 7 ? 2 : 1} use(s) per encounter.`,
    (level) => `Ferocious: When you crit your Quarry, deal an extra LVL damage, ignoring armor, and move up to ${level >= 15 ? 6 : level >= 7 ? 4 : 2} spaces for free.`,
    () => "Alpha Protector: Halve the damage from the first attack against you each round."
  ];

  function companionOptions(level) {
    return companionSizes.map((name, index) => ({
      ...companionSource, name, description: companionTraits[index](level)
    }));
  }

  const epicBoonSource = { page: 38, sourceLabel: "Game Master’s Guide 3.0" };
  const epicBoons = [
    ["Epic Agility", "Once per encounter, take one extra action."],
    ["Epic Criticals", "When rolling critical-hit damage, you can swap one of the dice for a d20."],
    ["Epic Defense", "Your shields grant 3 extra Defense."],
    ["Epic Foresight", "Add 5 to Initiative. Your first attack each encounter has advantage."],
    ["Epic Knowledge", "Once per Safe Rest, gain hidden knowledge about a legendary being or object."],
    ["Epic Mana", "When healed, you may recover mana instead, at a rate of 1 mana per 5 HP of healing."],
    ["Epic Mind", "Increase your maximum mana by 8."],
    ["Epic Stamina", "During a Field Rest, a Hit Die roll of 4 or more also heals one Wound."],
    ["Epic Speed", "Add 4 to both Speed and Initiative."],
    ["Epic Stats", "Add 1 to each of three different stats."],
    ["Epic Senses", "Gain Blindsight 6."],
    ["Epic Resistance", "Once per encounter, negate damage you would take or ignore a failed save."]
  ].map(([name, description]) => ({ ...epicBoonSource, name, description }));

  const artificerItems = Object.fromEntries([
    ["Thunder Gauntlets", 4, "1 action, Reach 4: deal 1d6 + INT damage. Add the Mana Dice total to damage and knock the target back 1 space per die. Mishap: you are knocked back too and land Prone.", [
      ["Kinetic Redirect", "Once per round, choose any direction for the knockback."],
      ["Paired Resonators", "Gain Dual Wielding."], ["Extended Arc Coils", "Increase Reach by 4."]], 2],
    ["Manablade", 4, "1 action, Reach 1: LVL damage. Deal 10 damage per Mana Die (minimum one die, leftmost is Primary) plus the dice total. Mishap: take 5 damage per die spent and repair with an action and a DC 10 Arcana check.", [
      ["Arc Module", "Once per encounter, also strike a creature adjacent to the first target. A Mishap deals 10 damage per die to you instead of 5."],
      ["Streamlined Ignition", "Add 3 to repair checks and regain an action on a 20+."],
      ["Twin Mana Core", "Gain Dual Wielding when spending at least two Mana Dice."]]],
    ["Manabolt Cannon", 4, "2 actions, Range 8: 1d12 + INT damage. Add the Mana Dice total (minimum one die) and hit all creatures between you and the target. Mishap: take 2 damage per die rolled; repair with an action and a DC 10 Finesse check.", [
      ["Amplified Conduit", "Add 4 Range and 2 damage per Mana Die, including on Mishaps."],
      ["Overload Dampener", "Add 3 to repair checks and regain an action on a 20+."],
      ["Selective Arc Filter", "You can spare one creature in the line."]]],
    ["Manaforged Plate", 5, "8 + STR Defense. Once per round reduce damage by INT for free. When you Defend, add 2×STR Defense per Mana Die spent. Mishap: become Restrained (escape DC 10). Wear only one armor at a time.", [
      ["Reactive Armor", "You can knock an adjacent Medium or smaller creature back one space per die rolled and knock it Prone if moved at least two spaces."],
      ["Ablative Coating", "Once per encounter, when crit in melee, deal your Defense back as damage for free."],
      ["Angled Deflectors", "Add INT to Defense."]]],
    ["Aethertuned Jerkin", 5, "1 + INT + DEX Defense; +1 Speed and Initiative. When you Defend, move one space per die spent first. The attack misses if you leave line of sight or reach/range. Mishap: land Prone within two spaces of the intended spot, chosen by the GM. Wear only one armor at a time.", [
      ["Autothrusters", "Regain an action when the Mana Dice rolled for this armor total 4 or more."],
      ["Chronoshard Modulator", "Once per encounter, gain an action and halve the damage when crit."],
      ["Passive Sensors", "Add INT to your Initiative and to one ally's after they roll."]]],
    ["Stim Bot", 6, "", [
      ["Calibrated Reagents", "Add 4 Reach; the recipient skips the STR save."],
      ["Enhanced Stimulants", "Double the healing; the recipient gains a Wound."],
      ["Improved Dosing", "Gain one extra use per Safe Rest."]]],
    ["Homing Missile", 6, "", [
      ["Long-Range Thrusters", "Add 4 Reach."], ["Reliable Explosives", "Roll with advantage."],
      ["Reusable Parts", "Gain one extra use per Safe Rest."]]],
    ["Scrapbot Swarm", 6, "", [
      ["Dense Swarm", "Make two extra constructs."], ["Aerodynamic Scrap", "Add 4 Reach."],
      ["Hearty Scrap", "Gain one extra use per Safe Rest."]]],
    ["Safety Buddy", 6, "", [
      ["Advanced Propulsion System", "Add 2 Reach."], ["Explosive Framework", "Deal INTd6 damage and apply Smoldering to the attacker."],
      ["Durable Parts", "Gain one additional Safety Buddy."]]],
    ["Propulsive Boots", 6, "", [
      ["Enhanced Fuel Reserves", "Gain two extra uses per Safe Rest."], ["Micropropulsion", "Add INT Speed to this movement."],
      ["Powerful Boosters", "Move at normal Speed while Grappling."]]],
    ["Cheer Bot", 6, "Once per round, give an ally one action. The bot has 10 Defense and stops working if damaged until you repair it with a DC 10 Examination check.", [
      ["Invigorating Beacon", "The ally who gains the action has advantage on their next roll."],
      ["Self-Preservation Logic", "The bot has 20 Defense and attacks against it have disadvantage."],
      ["Annoy-o-bot", "Taunt enemies within Reach 4."]], 3, "Gadgeteer"],
    ["Tethercoil", 7, "Range 4 per Mana Die (minimum one). Tether, 1 action: pull a creature no larger than you toward you, or move to and ride a larger creature. Mishap: the GM can redirect it. Coil, 2 actions, once per encounter: restrain creatures fully in a square whose side equals the number of dice rolled, through the end of their next turn. Mishap: you are Restrained too.", [
      ["Gilded Conductors", "Add 4 Range."], ["Auto-coiler", "Tethercoil does not trigger Rushed Attacks."],
      ["Twin Grapplers", "Tether can pull up to two creatures."]], 3, "Inventor"],
    ["Aetheric Infuser", 8, "Battlebrew, 1 action, twice per encounter: brew a known potion you haven't brewed this encounter. Each potion has its own Mishap.", [
      ["Potion Launcher", "Add 4 Reach to potions."], ["Stable Admixtures", "Choose one potion to keep ready."],
      ["Innervating Brews", "When using a potion, gain INT temporary HP per Mana Die spent."]], 3, "Alchemist"],
    ["Alchemist’s Fire", 8, "In a 3×3 area, deal the sum of the Mana Dice plus 5 per die to creatures. Mishap: the GM changes the area to 1×1 or 5×5.", [], 3, "Alchemist", true],
    ["Propulsion Potion", 8, "In a 3×3 area, move creatures 4 spaces per die spent in a direction you choose; then you may knock them Prone and end the effect. Mishap: the GM picks the direction.", [], 3, "Alchemist", true],
    ["Cryowall", 8, "Create icy Full Cover for one round in two empty spaces per die spent. The wall has 20 Defense; any damage destroys one space. Mishap: take 2 damage per die spent and become Slowed.", [], 7, "Alchemist", true],
    ["Liquid Lightning", 8, "Consume at any time for 0 actions. Gain extra Mana Dice equal to your maximum. They can cause Mishaps and expire when your Mana Accumulator recharges.", [], 7, "Alchemist"],
    ["Bottled Luck", 8, "Affects a 3×3 area, enlarged by one per die spent. For each die spent, choose advantage or disadvantage on affected creatures' rolls this round. Mishap: the GM changes the area to 1×1 or 5×5.", [], 11, "Alchemist", true],
    ["Petrification Potion", 8, "Grant a creature 20 temporary HP per Mana Die. It is Incapacitated until those HP are gone (allies may end it early) and loses 30 of them at the start of each turn. Mishap: lose one max Mana Die until cleared with a DC 10 Might check.", [], 15, "Alchemist", true],
    ["Aberrant Brew", 8, "Grow or shrink a creature one size until your next turn. Bigger: Empowered 5 per die, and attacks by and against it gain advantage. Smaller: Weakened 5 per die, and those attacks gain disadvantage. Mishap: the GM applies the same effect to a second nearby creature.", [], 15, "Alchemist", true],
    ["Chronal Device", 9, "Timetinker: 0 actions, Reach 4, once per turn. Per Mana Die spent, double or halve movement (including Interpose), roll Assess with advantage or choose another Assess option, or adjust an attack's Primary Die by 1. Mishap: an enemy chosen by the GM takes an action immediately.", [], 3, "Chronurgist"]
  ].map(([name, page, description, upgrades, level, subclass, thrown]) => [name, {
    name, page, description: thrown ? `Throw: 1 action, Reach 2×STR. ${description}` : description,
    upgrades, level, subclass, sourceLabel: "Artificer 3.0"
  }]));

  function artificerCatalog(data, catalog) {
    return data.catalogs[catalog].map((row) => {
      const { description, upgrades, sourceLabel } = artificerItems[row.name];
      return { ...row, description: description || row.description.replace(/\s*Upgrades:$/, ""), upgrades, sourceLabel };
    });
  }

  function automaticAbilities(data, { className, subclass, level }) {
    const grant = (catalog, names, source, at) => level < at ? [] : data.catalogs[catalog]
      .filter(({ name }) => names.includes(name)).map((row) => ({ ...row, source, level: at }));
    switch (className) {
      case "Engineer":
      case "Specter":
        return data.features.filter((row) => row.grants && (!row.subclass || row.subclass === subclass))
          .flatMap((row) => grant(row.catalog, row.grants, row.name, row.level));
      case "Homebrewer": {
        const potions = grant("Menu", data.catalogs.Menu.map(({ name }) => name), "Menu Potions", 2)
          .map((row) => ({ ...row, activation: "Action", category: "Attacks & combat actions",
            description: row.dice ? row.description.replace(row.dice, homebrewerPotionDice(row.dice, level)) : row.description }));
        return [
          ...potions,
          ...(subclass === "Guidelines of the Polymorpher" ? grant("Polymorphs", data.catalogs.Polymorphs.map(({ name }) => name), "Polymorphs", 3) : []),
          ...(subclass === "Alchemical Abomination (story)" ? grant("Mutation Boons", data.catalogs["Mutation Boons"].map(({ name }) => name), "Mutation Boons", 3) : []),
          ...(subclass === "Alchemical Abomination (story)" && level >= 15
            ? grant("Beast Form", data.catalogs["Beast Form"].map(({ name }) => name), "The Alchemical Abomination", 15) : [])
        ];
      }
      case "Manawright (Artificer)":
        return Object.values(artificerItems).filter((row) => row.level <= level && (!row.subclass || row.subclass === subclass))
          .map((row) => ({ ...row, source: row.subclass || "Manawright" }));
      case "Hexbinder":
        return [...grant("Afflictions", ["Withered", "Frenzied"], "Afflictions", 1),
          ...(subclass === "The Hex" ? grant("Afflictions", ["Pestilent"], "Pestilential Reign", 11) : [])];
      case "Psion":
        return grant("Psionic Abilities", ["Psionic Strike"], "Psionic Abilities", 1);
      case "Zephyr": {
        const burst = data.features.find(({ name }) => name === "Burst of Speed");
        if (level < burst.level) return [];
        return burst.description.split("\n• ").slice(1).map((rule) => {
          const end = rule.indexOf(". ");
          const name = rule.slice(0, end);
          const activation = { Windstep: "Free action" }[name];
          return { name, description: `Spend 1 Burst of Speed. ${rule.slice(end + 2)}`, source: burst.name,
            level: burst.level, page: burst.page, subclass: "", activation,
            category: name === "Slipstream" ? "Reactions" : "Attacks & combat actions" };
        });
      }
      case "Stormshifter":
        return subclass === "Fang & Claw" ? grant("Chimeric Boon",
          data.catalogs["Chimeric Boon"].slice(0, data.catalogs["Chimeric Boon"].findIndex(({ activation }) => activation)).map(({ name }) => name),
          "Chimeric Sovereign", 15) : [];
      default:
        return [];
    }
  }

  function upgradeOptions(feature, learned, applied) {
    return learned.filter((row) => row.level <= feature.level &&
      (feature.name !== "Aetheric Infusions (2)" || row.name === "Aetheric Infuser"))
      .flatMap((row) => (row.upgrades || []).map(([name, description]) => ({
        name: `${row.name} — ${name}`, target: row.name, upgrade: name, description
      }))).filter(({ name }) => !applied.has(name));
  }

  function shieldstormGrant(data, learned) {
    if (learned.some(({ name }) => name === "Telekinetic Bastion")) return null;
    const bastion = data.catalogs["Psionic Abilities"].find(({ name }) => name === "Telekinetic Bastion");
    return { ...bastion, level: 11, source: "Shieldstorm" };
  }

  const fixedReplacements = [
    ["BOUNDLESS FLAMES", "BOUNDLESS RAGE"],
    ["Captain of Legions", "Unparalleled Tactics"],
    ["Professional Skulker", "Leave No Trace"],
    ["Even the Odds", "Twist the Blade"],
    ["Supreme Underdog", "Supreme Execution"],
  ];

  function unlockedFeatures(features, { subclass, level, companionSize }) {
    const activeSubclass = level >= 3 ? subclass : "";
    const available = features.filter((feature) =>
      feature.level <= level && (!feature.subclass || feature.subclass === activeSubclass));
    const replaced = new Set(fixedReplacements
      .filter(([replacement]) => available.some(({ name }) => name === replacement))
      .map(([, original]) => original));
    return available.flatMap((feature) => {
      const base = feature.name.replace(/ \(\d+\)$/, "");
      if (replaced.has(base)) return [];
      if (level >= 2 && base === "Thunder Gauntlets Prototype" && available.some(({ name }) => name === "Thunder Gauntlets")) return [];
      if (base === "Epic Boon") return [{ ...feature, ...epicBoonSource, choice: true, description: "Choose an Epic Boon. Its effects are listed here." }];
      if (activeSubclass === "Beastmaster (story)") {
        if (!feature.subclass && feature.level === 2 && feature.name === "Thrill of the Hunt") return [];
        if (feature.subclass === activeSubclass && feature.name === "Beastmaster Companion") {
          return [{ ...feature, ...companionSource, description: "Choose your companion's size. Its HP and movement are abstracted, and it acts without being commanded for its listed abilities. With GM approval, it can perform actions natural to the animal; commanding a more involved action such as Grapple or Help costs 1 action.\n\nGo for the Throat! and Protect Me! replace your first two Thrill of the Hunt picks. Your companion's attacks count as yours when earning Thrill of the Hunt charges: gain one when you hit your Quarry in melee, crit it at range, or it dies. Abilities that spend charges cannot miss or generate new charges. Unspent charges expire at the end of combat." }];
        }
        const effects = companionRules[feature.name];
        if (feature.subclass === activeSubclass && effects) {
          const index = companionSizes.indexOf(companionSize);
          const description = index < 0
            ? effects.map((effect, i) => `${companionSizes[i]}: ${effect(level)}`).join("\n\n")
            : `${companionSizes[index]}: ${effects[index](level)}`;
          const category = feature.name === "Protect Me!" ? "Reactions" : "Attacks & combat actions";
          return [{ ...feature, ...companionSource, choice: false, description, category, source: "Beastmaster Companion" }];
        }
      }
      if (activeSubclass === "Spellblade (story)" && ["Fit for Any Battlefield", "Weapon Mastery"].includes(base)) {
        if (!feature.choice) return [];
        const replaced = base === "Weapon Mastery" ? feature.name : feature.name.replace(base, "Combat Tactic");
        return [{ ...feature, name: `Arcane Command — ${replaced}`, level: Math.max(3, feature.level),
          subclass: activeSubclass, page: 9, replacement: "Arcane Command",
          description: "Choose an additional Commander’s Order or a spell of tier 1 or lower." }];
      }
      if (activeSubclass === "Legends (story)" && base === "Lyrical Weaponry") return [];
      if (activeSubclass === "The Forge (story)" && base === "Master of Twilight") {
        return [{ ...feature, description: feature.description.replace(/\bNecrotic\b/g, "Fire") }];
      }
      if (activeSubclass === "The Honorseeker (story)") {
        if (base === "Underhanded Ability" && !feature.subclass) {
          return [{ ...feature, name: "Honorable Gambits", subclass: activeSubclass,
            description: "Choose an Honorable Gambit instead of an Underhanded Ability." }];
        }
        if (["Sneak Attack", "Vicious Opportunist", "Honorable Gambits"].includes(base)) return [];
      }
      if (activeSubclass === "Arena" && /^Commander’s Orders\b/.test(feature.name)) return [];
      return [feature];
    }).sort((a, b) => a.level - b.level);
  }

  function arcaneCommandOptions(orders, spells) {
    return [...orders.filter((order) => !order.tactic),
      ...spells.filter((spell) => coreSchools.includes(spell.school) && !spell.is_secret && spell.tier <= 1)
        .map((spell) => ({ name: spell.name, spell }))];
  }

  function resolveFeaturePicks(slots, picks, knownFeatures) {
    const claimed = new Map(knownFeatures.map((name) => [name, null]));
    const duplicates = [];
    for (const { storedKey, options } of slots) {
      const option = options.get(picks[storedKey]);
      if (!option || option.repeatable) continue;
      if (claimed.has(option.name)) duplicates.push(storedKey);
      else claimed.set(option.name, storedKey);
    }
    return { claimed, duplicates };
  }
  const full = [2, 4, 6, 8, 10, 12, 14, 16, 18];
  const progressions = {
    Mage: full, Shepherd: full, Songweaver: full, Stormshifter: full, Conduit: full, Shaman: full, Specter: full,
    Oathsworn: [2, 4, 6, 8, 10, 13, 17],
    Shadowmancer: [2, 5, 7, 10, 13, 16, 19],
    Hexbinder: [2, 4, 6, 8, 10]
  };

  function classTier(character) {
    let level = character.level;
    if (character.subclass === blueRules.wraith) return [3, 7, 15].filter((unlock) => level >= unlock).length;
    if (homebrew.isSpellthief(character)) return [3, 7, 11, 15].filter((unlock) => level >= unlock).length;
    if (character.className === "Mage" && level >= 3 && ["Flame", "Frost"].includes(character.subclass)) level++;
    return (progressions[character.className] || []).filter((unlock) => level >= unlock).length;
  }

  function maxTier(character) {
    return Math.max(classTier(character), oakOptions.tier(character.subclass, character.level));
  }

  function conduitCastingCost({ level }, tier) {
    return tier * (level >= 20 ? 2 : 3);
  }

  function hitDieMinimum({ className, level }, size) {
    return className === "Conduit" ? Math.min(size, level >= 13 ? 6 : level >= 6 ? 3 : 1) : 1;
  }

  function homebrewerPotionDice(dice, level) {
    const sizes = [4, 6, 8, 10, 12, 20];
    const [count, size] = dice.split("d").map(Number);
    const upgrades = [5, 8, 10, 13].filter((at) => at <= level).length;
    return `${count}d${sizes[Math.min(sizes.length - 1, sizes.indexOf(size) + upgrades)]}`;
  }

  function deadeye({ subclass, level }) {
    const die = [[1, 4], [3, 6], [7, 8], [11, 10], [15, 12]].findLast(([at]) => level >= at)[1];
    const punches = subclass === "Slinger of Punches";
    return { die, closeDice: punches && level >= 15 ? 4 : 2, melee: punches && level >= 11 };
  }

  function spellClass(spell) {
    if (spell.className) return spell.className;
    if (spell.source === "blue") return blueRules.classSpells[spell.name];
    if (spell.source && spell.source !== "core") return undefined;
    if (["Hexbinder", "Shadowmancer", "Shepherd", "Songweaver"].includes(spell.school)) return spell.school;
    if (spell.school === "Muscle Mage") return "Berserker";
  }

  const coreSchoolChoices = {
    Songweaver: { "Wind Spellcasting and…": ["Fire", "Ice", "Lightning", "Radiant", "Necrotic"] },
    Stormshifter: { "Deepening Study": ["Ice", "Radiant"], Wildfire: ["Lightning", "Wind"], "Deadly Nature": ["Lightning", "Wind"] }
  };

  function coreSchoolOptions(className, featureName) {
    return coreSchoolChoices[className]?.[featureName] || [];
  }

  function coreSchoolPicks({ className, level, subclass, spellRules }, picks) {
    const current = { className, level, subclass, spellRules };
    if (blueRules.usesBlue(current)) return {};
    const pick = (at, name, path = "") => {
      const value = picks[JSON.stringify([className, path, at, name])];
      return level >= at && coreSchoolOptions(className, name).includes(value) ? value : undefined;
    };
    if (className === "Songweaver") return { songSchool: pick(2, "Wind Spellcasting and…") };
    if (className === "Stormshifter") return {
      stormSchool: subclass === "Sky & Storm" ? pick(3, "Deepening Study", subclass) : undefined,
      replacedStormSchool: subclass === "Cinder & Ash" ? pick(3, "Wildfire", subclass)
        : subclass === "Venom & Web" ? pick(3, "Deadly Nature", subclass) : undefined
    };
    return {};
  }

  function availability(spell, character) {
    if (!character.className) return "available";
    const { className, subclass, level } = character;
    const activeSubclass = level >= 3 ? subclass : "";
    const isCore = coreSchools.includes(spell.school);
    const tier = classTier(character);
    if (spell.hitDieCost) return className === "Mage" && activeSubclass === homebrew.scarletSage
      ? spell.name === "Blood Mend" ? "known" : "option" : null;
    if (className === "Songweaver" && activeSubclass === homebrew.illusionist) {
      if (spell.school === character.droppedSchool) return null;
      if (spell.school === "Summon") return !spell.is_utility && spell.tier <= tier ? "known" : null;
    }
    if (spell.source === "blue") return blueRules.availability(spell, character, tier);
    if (blueRules.usesBlue(character) && spell.source !== "oak" && (isCore || Object.hasOwn(blueRules.classSpells, spell.name))) return null;
    if (spell.className) return className === spell.className && level >= spell.minimumLevel ? "known" : null;
    if (!spell.is_utility && activeSubclass === oakOptions.spellcaster && spell.school === character.mysticSchool &&
      spell.tier <= oakOptions.tier(activeSubclass, level)) return "known";
    if (spell.school === character.extraSchool && spell.tier <= tier && !spell.is_utility) return "known";
    if (className === "Virtuoso" && activeSubclass === oakClasses.Virtuoso.lightning && spell.school === "Lightning" &&
      spell.tier === 0 && !spell.is_utility) return "known";
    if (className === "Conduit" && character.conduitSchools?.includes(spell.school)) {
      return !spell.is_utility && spell.tier <= tier ? "known" : null;
    }
    if (className === "Shaman" && (spell.school === "Summon" || character.shamanSchools?.includes(spell.school))) {
      if (spell.is_utility) return level >= 14 ? "known" : null;
      return spell.tier <= tier ? "known" : null;
    }
    if (homebrew.isSpellthief(character) &&
      (isCore || (spell.source === "oak" && oakSpells.selectableSchools.includes(spell.school))) &&
      spell.school === character.spellthiefSchool &&
      !spell.is_utility && spell.tier <= tier) return "known";
    let status = null;
    let schools = [];

    if (className === "Mage") {
      schools = ["Fire", "Ice", "Lightning"];
      if (activeSubclass === "Flame") schools = ["Fire"];
      if (activeSubclass === "Frost") schools = ["Ice"];
      if (activeSubclass === "Surges") schools = ["Lightning"];
    } else if (className === "Oathsworn" && level >= 2) schools = ["Radiant"];
    else if (className === "Shadowmancer" && level >= 2) {
      schools = ["Necrotic"];
      if (activeSubclass === "Abyssal Depths") schools.push("Ice");
      if (activeSubclass === "Red Dragon") schools.push("Fire");
    } else if (className === "Shepherd") {
      schools = activeSubclass === "The Forge (story)" ? ["Radiant", "Fire"] : ["Radiant", "Necrotic"];
    } else if (className === "Songweaver") {
      schools = ["Wind"];
      if (level >= 2 && character.songSchool) schools.push(character.songSchool);
    } else if (className === "Stormshifter") {
      schools = ["Lightning", "Wind"];
      if (activeSubclass === "Sky & Storm" && character.stormSchool) schools.push(character.stormSchool);
      if (["Cinder & Ash", "Venom & Web"].includes(activeSubclass)) {
        schools = schools.filter((school) => school !== character.replacedStormSchool);
        schools.push(activeSubclass === "Cinder & Ash" ? "Fire" : "Necrotic");
      }
    }

    if (isCore && !spell.is_utility && schools.includes(spell.school) && spell.tier <= tier) status = "known";
    if (isCore && spell.is_utility) {
      if (className === "Mage" && level >= 3 && schools.includes(spell.school)) status = "option";
      if (className === "Oathsworn" && level >= 7 && (spell.school === "Radiant" || (activeSubclass === "Oathbreaker (story)" && spell.school === "Necrotic"))) status = "option";
      if (className === "Shadowmancer" && spell.school === "Necrotic" && level >= 6) status = level >= 14 ? "known" : "option";
      if (className === "Shadowmancer" && level >= 7 && schools.includes(spell.school) && spell.school !== "Necrotic") status = "option";
      if (className === "Shepherd" && level >= 3 && schools.includes(spell.school)) status = level >= 11 ? "known" : "option";
      if (className === "Songweaver" && level >= 3 && schools.includes(spell.school)) status = level >= 14 ? "known" : "option";
      if (className === "Stormshifter" && level >= 4 && schools.includes(spell.school)) status = "option";
    }

    if (className === "Mage" && level >= 7 && isCore && !spell.is_utility && spell.tier <= tier) {
      if (activeSubclass === "Control" && spell.school === "Necrotic") status = "option";
      if (activeSubclass === "Chaos" && spell.school === "Wind") status = "option";
      if (["Flame", "Frost"].includes(activeSubclass) && ["Fire", "Ice", "Lightning"].includes(spell.school) && !schools.includes(spell.school)) status = "option";
    }
    if (className === "Mage" && activeSubclass === "Surges" && isCore && !spell.is_utility && spell.tier <= tier &&
        (spell.school === "Fire" || (level >= 7 && spell.school === "Wind"))) status = "option";

    if (className === "Oathsworn" && activeSubclass === "Oathbreaker (story)") {
      if (["True Strike", "Heal", "Warding Bond"].includes(spell.name)) status = null;
      if (["Entice", "Shadow Trap", "Dread Visage"].includes(spell.name) && spell.tier <= tier && !spell.is_utility) status = "known";
    }
    if (className === "Songweaver" && level >= 2 && !character.songSchool && isCore &&
      spell.school !== "Wind" && spell.tier <= tier && (!spell.is_utility || level >= 3)) status = "option";
    if (className === "Stormshifter" && isCore && spell.tier <= tier && (!spell.is_utility || level >= 4)) {
      if (activeSubclass === "Sky & Storm" && !character.stormSchool && ["Ice", "Radiant"].includes(spell.school)) status = "option";
      if (["Cinder & Ash", "Venom & Web"].includes(activeSubclass) && !character.replacedStormSchool &&
        ["Lightning", "Wind"].includes(spell.school)) status = "option";
    }
    if (className === "Stormshifter" && activeSubclass === "Cinder & Ash" && !spell.is_secret) {
      if ((spell.name === "Enchant Weapon" || (level >= 7 && spell.name === "Pyroclasm")) && status !== "known") status = "conditional";
    }
    if (className === "Shadowmancer" && !spell.is_secret) {
      if (activeSubclass === "Abyssal Depths" && ((level >= 7 && ["Omenrime", "Rimeblades"].includes(spell.name)) || (level >= 15 && spell.school === "Ice" && !spell.is_utility)) && status !== "known") status = "conditional";
      if (activeSubclass === "Red Dragon" && ((level >= 7 && spell.name === "Pyroclasm") || (level >= 15 && spell.name === "Dragonform")) && status !== "known") status = "conditional";
    }
    if (className === "Hexbinder" && spell.school === "Hexbinder" && spell.tier <= tier) status = "known";
    if (className === "Hexbinder" && level >= 4 && isCore && !spell.is_utility && spell.tier > 0 && spell.tier <= tier) status = "option";
    if (className === "Shadowmancer" && spell.school === "Shadowmancer" && !(activeSubclass === "Reaver (story)" && spell.name === "Shadow Blast")) status = "known";
    if (className === "Shadowmancer" && activeSubclass === "Reaver (story)" && status === "known" && spell.tier > 0) status = "conditional";
    if (className === "Shepherd" && spell.school === "Shepherd") status = "known";
    if (className === "Songweaver" && spell.school === "Songweaver" && (spell.name !== "Legend’s Tale" || activeSubclass === "Legends (story)")) status = "known";
    if (className === "Berserker" && activeSubclass === "Muscle Mage (story)" && spell.school === "Muscle Mage") status = "conditional";
    if (className === "Commander" && activeSubclass === "Spellblade (story)" && isCore) {
      const max = level >= 15 ? 4 : level >= 11 ? 3 : level >= 7 ? 2 : 1;
      if (spell.is_utility || spell.tier <= max) status = "option";
      if (spell.name === "Enchant Weapon" && !spell.is_secret) status = "conditional";
    }
    if (className === "Revenant" && activeSubclass === "Elemental Lord" && isCore && !spell.is_utility && spell.tier > 0 && ["Fire", "Ice", "Lightning", "Wind"].includes(spell.school)) status = "conditional";
    if (className === "Revenant" && activeSubclass === "Celestial" && !spell.is_secret && ["Rebuke", "Warding Bond"].includes(spell.name)) status = "conditional";
    if (spell.is_secret && status) return "conditional";
    return status;
  }

  function explanation(character) {
    if (!character.className) return "";
    const notes = ["Options are eligible choices, not necessarily spells already learned. Backgrounds, boons, items, multiclassing and other optional features are not included."];
    if (character.level < 3) notes.push("Most subclasses begin at level 3; story-based subclasses require GM approval.");
    if (character.className === "Mage") notes.push("Utility spells require school choices. Control, Chaos, Flame, Frost and Surges may grant a limited number of other-school spells.");
    if (character.className === "Oathsworn") notes.push("Utility spells are chosen individually; Oathbreaker exchanges specific spells.");
    if (character.className === "Shadowmancer") notes.push("Utility spells are chosen individually. Some subclass spells can be cast early only under special conditions.");
    if (character.className === "Shepherd") notes.push("Utility spells are chosen individually until level 11. The Forge exchanges the Necrotic school for Fire.");
    if (character.className === "Songweaver") notes.push("At level 2, choose one additional school; other-school results are alternatives, not all known. Utility spells are chosen individually.");
    if (character.className === "Stormshifter") notes.push("Sky & Storm chooses one extra school; Cinder & Ash and Venom & Web replace either Lightning or Wind. Utility spells are chosen individually.");
    if (character.className === "Hexbinder") notes.push("The Coven Mystic Mark is optional and requires an ally’s school. Non-Hexbinder results are options only if Coven is selected.");
    if (character.className === "Commander" && character.subclass === "Spellblade (story)") notes.push("Spellblade chooses individual spells; Enchant Weapon is a special free casting.");
    if (character.className === "Revenant" && character.subclass === "Elemental Lord") notes.push("Choose individual spells; casting depends on Wounds. Earth spells are not in the supplied spell database.");
    if (character.className === "Berserker" && character.subclass === "Muscle Mage (story)") notes.push("Muscle spells require Fury Dice; level 11 reduces the requirement by 2. They are not cantrips.");
    notes.push("Core spell data is based on Core Rules 3.3. Secret spells require GM approval.");
    return notes.join(" ");
  }

  function castingResource({ className, subclass, level }) {
    if (subclass === blueRules.wraith && level >= 3) {
      return { stat: "INT", multiplier: 1, bonus: Math.floor(level / 2), unit: "max mana" };
    }
    if (className === "Conduit") return level < 2 ? { text: "Cantrips only" }
      : { stat: "WIL", multiplier: 1, bonus: level, unit: "max mana" };
    if (level >= 3 && className === "Commander" && subclass === "Spellblade (story)") {
      return { stat: "INT", multiplier: 1, bonus: 0, unit: "mana at Initiative" };
    }
    if (level >= 2 && className === "Manawright (Artificer)") {
      const bonus = Number(level >= 13) + Number(level >= 18) + Number(level >= 15 && subclass === "Inventor");
      return { stat: "STR", multiplier: 1, bonus, unit: "Mana Dice" };
    }
    if (level >= 2 && className === "Shadowmancer") return { text: "No mana pool; uses Pilfered Power." };
    if (level >= 2 && Object.hasOwn(progressions, className)) {
      const stat = ["Mage", "Songweaver", "Specter"].includes(className) ? "INT" : "WIL";
      const multiplier = ["Hexbinder", "Oathsworn"].includes(className) ? 1 : 3;
      return { stat, multiplier, bonus: level, unit: "max mana" };
    }
    return { text: "No mana pool" };
  }

  function secondaryResource({ className, subclass, level }) {
    const size = (steps) => `d${steps.findLast(([at]) => level >= at)[1]}`;
    if (className === "Manawright (Artificer)" && level >= 2) {
      return { label: "Mana Die Size", value: subclass === "Inventor" && level >= 15 ? "d12" : size([[2, 4], [5, 6], [10, 8], [14, 10]]) };
    }
    if (className === "Berserker") {
      return { label: "Fury Dice", value: `${subclass === "Burning Rage" && level >= 3 ? "d4" : size([[1, 4], [6, 6], [9, 8], [13, 10], [17, 12]])} · Max KEY` };
    }
    if (className === "Commander" && level >= 2 && subclass !== "Spellblade (story)") {
      return { label: "Combat Dice", value: `${size([[2, 6], [5, 8], [9, 10], [13, 12], [17, 20]])} · Base STR per encounter` };
    }
    if (className === "Oathsworn") {
      return { label: "Judgment Dice", value: `${level >= 14 ? 3 : 2}${size([[1, 6], [3, 8], [5, 10], [8, 12], [10, 20]])}` };
    }
    if (className === "Hexbinder" && (level >= 5 || (subclass === "The Sight" && level >= 3))) {
      return { label: "Futuresight Dice", value: `${1 + Number(level >= 10) + Number(subclass === "The Sight" && level >= 11)}d${4 + 2 * Number(level >= 17) + 2 * Number(subclass === "The Sight" && level >= 11)}` };
    }
    if (className === "Psion") return { label: "Strain Dice", value: level >= 13 ? "d10" : "d8" };
    if (className === "Hunter" && level >= 2) {
      return { label: "Thrill of the Hunt Charges", combatRule: "Thrill of the Hunt", value: [
        "Gain 1 charge when you hit your Quarry in melee, crit it at range, or it dies.",
        subclass === "Beastmaster (story)" && level >= 3 ? "Your companion's attacks count as yours." : "",
        level >= 18 ? "Also gain 1 charge at the start of each of your turns." : "",
        "Unspent charges expire at the end of combat."
      ].filter(Boolean).join(" ") };
    }
    if (className === "Zephyr") {
      return { label: "Momentum", value: "Gain 1 per space moved; lost when damaged or combat ends" };
    }
    return null;
  }

  function hasOngoingChoiceRules({ name, subclass, choice }) {
    return choice && (/^(?:Fit for Any Battlefield|Weapon Mastery|Hexbinder’s Familiar|Beastmaster Companion|Spellshaper|Power Surge \(2\)|Shadowrime|We’ll ALL Burn!|Electrical Dedication|(?:Mighty |Elemental )Avatar|Elemental Prowess|A “People“ Person|Chimeric Boon)$/.test(name) ||
      (name === "Elemental Mastery" && subclass === "Elemental Lord"));
  }

  function featureCategory({ name, description = "" }) {
    if (name === "Coordinated Strike!") return "Attacks & combat actions";
    if (/^(?:upgraded cantrips|.*spellcasting|mana and|tier \d+ spells|spell tiers|skilled hero|key stat|secondary stat|\+(?:key|secondary) stat)/i.test(name)) return "Progression";
    if (/\breaction\b|\bwhen(?:ever)? you defend\b/i.test(description)) return "Reactions";
    if (/\b(?:\d+\s+Actions?\b|Action:)/i.test(description)) {
      return /\b(?:damage|attack|hit|crit)\b/i.test(description) ? "Attacks & combat actions" : "Utility & support";
    }
    if (/\b(?:heals?|restores?|teleport|summon|field rest|safe rest)\b/i.test(description) &&
        !/\b(?:recharges?|damage|attack|crit)\b/i.test(description)) return "Utility & support";
    if (/^\((?:Reach|Range)\b.*\b(?:damage|\dd\d+)\b/i.test(description)) return "Attacks & combat actions";
    return "Passives & upgrades";
  }

  function rageSummary({ level, subclass }) {
    const burning = level >= 3 && subclass === "Burning Rage";
    const upgrades = [6, 9, 13, 17].filter((unlock) => level >= unlock).length;
    const count = (level >= 5 ? 2 : 1) + (burning ? upgrades : 0);
    const die = burning ? 4 : 4 + 2 * upgrades;
    const dice = count === 1 ? `1d${die} Fury Die` : `${count}d${die} Fury Dice`;
    const fixed = burning && level >= 15;
    const floor = !burning && level >= 20;
    return [
      ["Rage", `Once per turn, spend 1 action to gain ${dice}${fixed ? " (each counts as 5 instead of rolling)" : ""}. Keep up to KEY Fury Dice; if you go over, choose which dice to keep. You can Rage again while already Raging.`],
      ["While Raging", `Add your Fury Dice to every STR attack.${level >= 2 ? ` If you start your turn Raging, gain one Fury Die for free${fixed ? " (it counts as 5)" : ""}.` : ""}${floor ? " Treat Fury Die rolls below 5 as 5." : ""}`],
      ["Ends when", `You leave combat${level < 18 ? ", drop to 0 HP," : ""} or go a round without attacking or Raging. Lose all banked Fury Dice.${level >= 18 ? " Dropping to 0 HP no longer ends Rage." : ""}`],
      ...(level >= 4 ? [["While Dying", "Rage for free at the start of your turn. Your action cap is 2, and you skip the STR saves normally required to attack."]] : []),
      ...(burning ? [["Overflowing Fury", `For each Fury Die you discard over your cap, deal 5 fire damage to a creature within Reach ${level >= 7 ? 4 : 2} and apply Smoldering.`]] : []),
      ...(burning && level >= 7 ? [["Initiative", "Rage for free when you roll Initiative."]] : []),
      ...(subclass === "Mountainheart" && level >= 11 ? [["Titan’s Fury", "Rage for free after you miss an attack or an enemy crits you."]] : []),
      ...(level >= 20 ? [["Level 20", burning
        ? "Increase two stats by 1. Once per round when attacked, deal half your Fury Dice damage to an adjacent creature."
        : "Increase two stats by 1."]] : [])
    ];
  }

  function abilityUpgradeSummary(className, name, features) {
    const has = (title) => features.some((feature) => feature.name === title);
    if (className === "Hexbinder" && name === "Hex") {
      const extra = Number(has("Sage of Banes"));
      const touch = has("Blightwielder’s Touch");
      const fate = has("Cursed Fate");
      if (!extra && !touch && !fate) return null;
      return [
        ["Attack", "1 action, Reach 4: deal 1d4 damage."],
        ["On hit", `Add LVL damage or apply ${1 + extra} Affliction${extra ? "s" : ""}.`],
        ["On crit", "Apply the Afflictions and add LVL damage."],
        ...(touch ? [["Blightwielder’s Touch", "Gain advantage when using Hex at Reach 1."]] : []),
        ...(fate ? [["Cursed Fate", "Double the value of a Futuresight Die used with Hex."]] : [])
      ];
    }
    if (className === "Psion" && has("Singularity")) {
      switch (name) {
        case "Gravity Well":
          return [
            ["Movement", "1 action, Reach 6, once per round: Gain 1 Strain to move a Medium or smaller creature up to 2 spaces per Strain Die you have. Gain 2 Strain instead to move a Large creature the same distance."],
            ["Opportunity Attacks", "Opportunity Attacks against creatures in your Psionic Field have advantage instead of disadvantage."]
          ];
        case "Catastrophic Release":
          return [["When Concentration ends", "Knock back all adjacent creatures 2 spaces per Strain Die you had. Creatures moved at least 2 spaces are also knocked Prone."]];
        case "Crushing Mass":
          return [["Free reaction, once per round", "When an enemy in your Psionic Field attacks, gain 1 Strain to apply Weakened 10 or gain 2 Strain to apply Weakened 20. Either lasts for this turn."]];
      }
    }
    return null;
  }

  function lifebindingSpirit(spell, className, features, level) {
    if (className === "Shepherd" && !spell.source && spell.school === "Shepherd" && spell.name === "Lifebinding Spirit") {
      const has = (name) => features.some((feature) => feature.name === name);
      const dice = has("Twilight Sage") ? 2 : 1;
      const strength = 1 + Math.floor(level / 5);
      const options = [];
      if (has("Merciful Healing")) options.push("While you are Dying, the spirit can act once per round for free.");
      if (has("Guardian Spirit")) options.push("Guardian Spirit: When you Interpose, you can spend a Mend use to have the spirit Interpose instead.");
      if (has("Veilwalker’s Blessing")) options.push("Veilwalker’s Blessing: Once per Safe Rest, when you would drop to 0 HP, react to drop to 1 HP instead and have the spirit crit the attacker.");
      const types = has("Harbinger of Decay") ? "radiant or necrotic" : "radiant";
      const critical = [has("Deathbringer’s Touch") ? "The spirit also crits on a 1." : "",
        has("Flameworker") ? "On crit: Smoldering." : "",
        has("Living Ember") ? "Deal double damage to a Smoldering target, then clear Smoldering." : ""].filter(Boolean).join(" ");
      const harm = `${dice}d8+${strength > 1 ? `${strength}×` : ""}STR ${types} damage (ignores Defense).`;
      const mend = `${dice > 1 ? `${dice}×` : ""}WIL d20 HP to a ${has("Merciful Healing") ? "creature, even if it is not Dying" : "Dying creature"}.`;
      const { groups } = /^(?<intro>.*?) It can:.*?(?<flavor>Flavor is Free\..*?) (?<rushed>Rushed Attacks and My Companion\?.*)$/s.exec(spell.description);
      return {
        ...groups,
        options,
        commands: [
          { name: "Harm", actions: 1, description: [`Deal ${harm}`, critical].filter(Boolean).join(" ") },
          { name: "Mend", actions: 1, description: `Restore ${mend}` },
          { name: "Assist me my friend!", actions: 0, locked: !has("Assist Me, My Friend!"),
            description: "Instead of having the spirit attack this round, add its Harm damage to one of your melee weapon attacks." }
        ]
      };
    }
  }

  function characterSpellDescription(spell, className, features, level = 1) {
    const spirit = lifebindingSpirit(spell, className, features, level);
    if (spirit) return [spirit.intro, ...spirit.commands.filter(({ locked }) => !locked)
      .map(({ name, actions, description }) => `${name}: ${actions ? `${actions} action. ` : ""}${description}`),
      ...spirit.options, spirit.flavor, spirit.rushed].join(" ");
    if (spell.hitDieCost && className === "Mage") {
      const ignoreArmor = level >= 7 ? " This spell ignores armor." : "";
      const description = level >= 11
        ? spell.description.replace(/\b(Range|Reach)(:?\s+)(\d+)\b/gi, (_, label, gap, distance) => `${label}${gap}${2 * Number(distance)}`)
        : spell.description;
      return description + ignoreArmor;
    }
    if (className === "Conduit" && !spell.is_utility) return `${spell.description} Sorcerous: Add 1 to the spell's Primary Die.`;
    if (!spell.source && spell.school === "Fire" && spell.name === "Enchant Weapon") {
      return spell.description.replace("on crit and gains (1/turn) +KEY damage.",
        "on a crit. Its wielder can apply +KEY bonus damage once per turn.");
    }
    if (className === "Hexbinder" && spell.school === "Hexbinder" && spell.name === "Misery" &&
        features.some(({ name }) => name === "Sage of Banes")) {
      return "Reach: 8. Damage: 1d8+LVL. On hit: apply 2 Afflictions. On crit: apply 3 Afflictions instead.";
    }
    return spell.description;
  }

  const featureChains = {
    "Manawright (Artificer)": { "Mana Accumulator": ["Tuned Mana Condenser", "Mana Recovery Valve", "Optimized Mana Compression", "Prime Configuration", "Big Brained Inventor", "Grand Mechanist"] },
    Commander: { "Coordinated Strike!": ["Master Commander", "Unparalleled Tactics", "Captain of Legions"] },
    Hexbinder: { Soothsayer: [] },
    Hunter: { "Hunter’s Mark": ["Nemesis"] },
    Mage: { "Elemental Surge": [] },
    Oathsworn: { "Radiant Judgment": ["Unending Judgment"] },
    Psion: { "Psionic Field": ["Reflexive Field", "Psionic Fortress", "Mindmaster"] },
    Revenant: { Incorporeal: ["Two, as One"], "Spectral Blast": ["Empowered Blast"] },
    Shadowmancer: { "Pilfered Power": ["Greedy Pact"] },
    Shepherd: { "My Buddy!": ["Assist Me, My Friend!", "Twilight Sage"] },
    Songweaver: { "Songweaver’s Inspiration": ["Quick Wit", "Fire in My Bones", "Unfailing Resolve", "I’m So Famous!"] },
    Stormshifter: { Beastshift: ["Direbeast Form"] },
    "The Cheat": { "Sneak Attack": ["Twist the Blade"], "Vicious Opportunist": ["Supreme Execution"] },
    Zephyr: { "Iron Defense": [], "Unyielding Resolve": [], Momentum: ["Kinetic Marvel"], "Swift Feet": [] }
  };

  function direbeastForms({ className, subclass, level }) {
    if (className !== "Stormshifter") return {};
    const fang = subclass === "Fang & Claw" && level >= 3;
    const doubled = fang && level >= 7;
    const forms = {
      "Fearsome Beast": { size: "Large", defenseScale: doubled ? 2 : 1, advantage: "STR", rules: [
        ["Bonuses", `Gain ${doubled ? "twice WIL" : "WIL"} Defense, ${doubled ? "twice (WIL + LVL)" : "WIL + LVL"} temporary HP, and advantage on STR saves.`],
        ["Fearsome", "When you Defend or Interpose, spend 1 mana to make the attacker reroll. Pick either result."],
        ["Gore · 1 action", `Deal 1d8 + LVL damage. On a hit, gain LVL temporary HP${fang ? " and Taunt the target through the end of its next turn" : ""}.`]
      ] }
    };
    if (level >= 2) {
      const dex = doubled ? "twice DEX" : "DEX";
      forms["Beast of the Pack"] = { size: "Medium", speedScale: doubled ? 2 : 1, freeMovement: true, advantage: "DEX", rules: [
        ["Bonuses", `Gain ${dex} Speed, move ${dex} spaces free on your turn, and roll DEX saves with advantage.${doubled ? " You can teleport instead of moving." : ""}`],
        ["Lightning Step · once per turn", "Spend 1 mana to teleport DEX spaces for free."],
        ["Frenzy · 1 action", `Deal ${fang ? "1d8" : "1d6"} + LVL damage. Build advantage on your next attack instead of disadvantage. The bonus resets when you crit or use a different attack.`]
      ] };
    }
    if (level >= 5) {
      forms["Beast of Nightmares"] = { size: "Tiny", fixedSpeed: 2, rules: [
        ["Silent But Deadly", "Become a frightening beast or insect with Speed 2. You cannot be targeted until you draw attention. Attacks against you have disadvantage. You cannot Defend or Interpose, and any damage ends the form."],
        ["Sting · 1 action · once per round · Reach 0", "Deal 1d4 + 3 × LVL acid damage that ignores Defense. On a crit, Daze the target."]
      ] };
    }
    if (subclass === "Circle of Hunger" && level >= 3) {
      forms["The Hunger"] = { size: "Medium", speedScale: 1, rules: [
        ["Bonuses", "Gain DEX Speed and advantage on Hide checks."],
        ["Claws · 1 action", "Deal 2d4 + DEX slashing damage. Add LVL damage on a critical hit."],
        ["Bite · 1 action", "Deal 2d4 + DEX piercing damage. The codex leaves the critical-hit recovery unspecified."],
        ["Ritual Hunter", "Cast Illusion and Shadow spells without a free hand, focus, gestures, or speech. The casting is imperceptible until the effect occurs."]
      ] };
      for (const form of Object.values(forms)) {
        form.creatureType = "Demon";
        form.rules.push(["Curse of Hunger", "While Beastshifted, attack Frightened or Bloodied targets with advantage."]);
      }
    }
    if (subclass === "Circle of Earth" && level >= 7) {
      forms["Stone Golem"] = { size: "Medium", creatureType: "Elemental", defenseStat: "DEX", defenseScale: 1, rules: [
        ["Bonuses", "Gain DEX Defense and Defend once per round for free."],
        ["Stone Fist · 1 action", "Deal 2d8 + LVL bludgeoning damage."],
        ["Colossal Smash", "After Stone Fist hits, spend 1 mana to also deal the damage to enemies adjacent to the target and create Slowed Terrain for 1 round."]
      ] };
    }
    if (subclass === "Circle of Spores" && level >= 3) {
      const halo = ["Halo of Spores", `Chosen creatures starting their turns within Reach 2 take ${level >= 11 ? "2 × KEY" : "KEY"} acid damage.`];
      if (level >= 15) for (const form of Object.values(forms)) form.rules.push(halo);
      forms["Fungal Guardian"] = { shellHP: 10 + 2 * level, rules: [
        ["Fungal Shell", "Keep your humanoid form, weapons, and armor. Gain 10 + 2 × LVL temporary HP. Fungal Host refills the shell up to that maximum. The form ends when the shell is depleted."],
        halo
      ] };
    }
    return forms;
  }

  function featureSummary(character, name, rows) {
    const { level, className } = character;
    const has = (title) => rows.some((row) => row.name === title);
    const highest = (steps) => steps.findLast(([at]) => level >= at)[1];
    if (className === "Berserker" && name === "Rage") return rageSummary(character);
    if (!Object.hasOwn(featureChains[className] || {}, name)) return null;
    const base = rows[0].description;
    switch (name) {
      case "Mana Accumulator": {
        const resource = castingResource(character);
        const die = secondaryResource(character).value;
        return [["Mana Dice", `Bank up to STR${resource.bonus ? ` + ${resource.bonus}` : ""} ${die} Mana Dice to power inventions. They fully recharge at the end of your turn.`],
          ...(has("Mana Recovery Valve") ? [["Mishap", "Roll your next Mana Die this encounter with advantage."]] : []),
          ...(has("Grand Mechanist") ? [["Once per encounter", "Reroll any number of your Mana Dice as d20s. Increase two stats by 1 at level 20."]] : [])];
      }
      case "Coordinated Strike!": {
        const extra = level < 5 ? "" : `, plus INT${[9, 13, 17].filter((at) => level >= at).length ? ` + ${[9, 13, 17].filter((at) => level >= at).length}` : ""} extra uses per Safe Rest (at most once per round)`;
        const actionBonus = level >= 20 ? " On the first use each encounter, INT allies each gain an extra action."
          : level >= 18 ? " On the first use each encounter, an ally who can hear you also gains an action for their next turn." : "";
        const lines = [["Strike", `Once per encounter${extra}, you and one ally within Reach 6 each immediately make a weapon or Unarmed Strike or cast a cantrip for free.${level >= 5 ? " Attacks made this way ignore disadvantage." : ""}${actionBonus}`]];
        if (level >= 20) lines.push(["Captain of Legions", "+1 to any two stats."]);
        if (level >= 5 && character.subclass !== "Spellblade (story)") lines.push(["Combat Dice", `d${highest([[5, 8], [9, 10], [13, 12], [17, 20]])}`]);
        return lines;
      }
      case "Soothsayer":
        return [["Futuresight", `At combat start, roll ${level >= 10 ? "two" : "one"} d${level >= 17 ? 6 : 4} Futuresight ${level >= 10 ? "Dice" : "Die"}${level >= 14 ? " with advantage" : ""}. Within Reach ${level >= 10 ? 8 : 4}, spend one to raise or lower a die roll by its value. Unused dice expire when combat ends.`]];
      case "Hunter’s Mark":
        return [["Quarry", level >= 20
          ? "Spend an action to mark creatures you can see as your Quarry; you may have any number marked at once. The mark lasts a day. Quarry cannot hide from you. Before each attack against Quarry, choose advantage or +LVL damage."
          : base], ...(level >= 20 ? [["Level 20", "Increase two stats by 1."]] : [])];
      case "Elemental Surge":
        return [["Initiative", `When you roll Initiative, regain WIL${level >= 17 ? " + 2d4" : level >= 10 ? " + 1d4" : ""} mana. Unspent mana from this feature expires at the end of combat.`]];
      case "Radiant Judgment": {
        const die = highest([[1, 6], [3, 8], [5, 10], [8, 12], [10, 20]]);
        return [["Judgment Dice", `When an enemy attacks you and you have no Judgment Dice, roll and bank ${level >= 14 ? 3 : 2}d${die}. Spend them on your next Reach attack this encounter, adding their total as radiant damage on a hit. They are lost on a miss.${level >= 18 ? " While you have none, your melee attacks deal +5 damage." : ""}`]];
      }
      case "Psionic Field":
        return [["Field", `Spend an action to create a Reach 3 field (Concentration: 1 min) that grants ${level >= 17 ? "2×INT" : "+INT"} Defense.${level >= 9 ? " If your Initiative total is 9 or less, create it for free when combat starts." : ""}`],
          ...(level >= 20 ? [["Mindmaster", "Increase two stats by 1. As a free action, gain 1 Strain to double the field’s Reach for the round."]] : [])];
      case "Incorporeal":
        if (has("Two, as One")) return [["Spectral form", "In spectral form, move for free once per round, ignore Difficult Terrain, pass through solid obstacles, and ignore Grappled, Restrained, and Ridden. When you Defend in this form, take one fewer Wound."],
          ["Two, as One", "Ignore the Dying or living restrictions on your abilities. Increase two stats by 1."]];
        return [["Spectral form", `While Dying, your body collapses and your spectral form emerges. You gain Spectral Blast and take one fewer Wound when you Defend.${level >= 2 ? " Ignore Difficult Terrain and move for free once per round." : ""}${level >= 8 ? " You can pass through solid obstacles and are immune to being Grappled, Restrained, or Ridden." : ""}`]];
      case "Spectral Blast":
        return [["Attack", `1 Action${level < 20 ? " while Dying" : ""}, Range 8: deal 1d6 + LVL${has("Empowered Blast") ? " + twice your Wounds" : ""} damage. No STR save required.`]];
      case "Pilfered Power":
        return [["Casting", `Cast tiered spells DEX times before your Patron notices. This allowance resets when you commune with your Patron during a Safe Rest.${level < 12 ? " Cast beyond the limit and take damage equal to half your maximum HP." : ""}`],
          ...(level >= 12 ? [["Over the limit", "Make a STR save: 1–9, suffer damage equal to half your max HP; 10–19, take 10 HP of damage; 20+, take no damage and cast one tier higher."]] : [])];
      case "My Buddy!":
        return [["Lifebinding Spirit", `You learn Lifebinding Spirit.${level >= 5 ? " You can add the spirit’s damage to one melee weapon attack instead of having it attack that round." : ""}${level >= 20 ? " The spirit rolls twice as many dice, and you increase two stats by 1." : ""}`]];
      case "Songweaver’s Inspiration":
        return [["Inspiration", `Free Reaction, 2×WIL uses per Safe Rest: let an ally reroll a die${has("Unfailing Resolve") ? " with advantage or increase its result by 2" : " or increase its result by 1"}.${has("Fire in My Bones") ? " They also gain one action." : ""}${level >= 3 ? " On Initiative, regain two spent uses until combat ends." : ""}${level >= 20 ? " The ally gains advantage on subsequent rolls that round. Increase two stats by 1." : ""}`]];
      case "Beastshift":
        return [["Beastshift", base], ["Direbeast", `For up to a minute, take a Direbeast form up to DEX times per encounter. Forms: ${Object.keys(direbeastForms(character)).join(", ")}.`]];
      case "Sneak Attack":
        return [["On crit", `Once per turn, deal +${highest([[1, "1d6"], [3, "1d8"], [7, "2d8"], [9, "2d10"], [11, "2d12"], [15, "2d20"], [17, "3d20"]])} damage.`],
          ...(has("Twist the Blade") ? [["Twist the Blade", `Set one Sneak Attack die to a result of your choice. ${has("Twist the Blade (2)") ? "You may do this for free once per turn." : "Costs 1 action."}`]] : [])];
      case "Vicious Opportunist":
        return [["On hit", `Once per turn when your melee attack hits a Distracted target, set the Primary Die to any result (maximum counts as a crit).${has("Supreme Execution") ? " Blade attacks ignore the Distracted requirement. Increase two stats by 1 at level 20." : ""}`]];
      case "Iron Defense":
        return [["Unarmored Defense", level >= 5 ? "(3×STR) + DEX" : "DEX + STR"]];
      case "Unyielding Resolve":
        return [["Wounds", `Ignore the first ${level >= 17 ? "three Wounds" : level >= 13 ? "two Wounds" : "Wound"} you would suffer each encounter. When-Wounded abilities still trigger.${level >= 17 ? " You have advantage on STR saves while Dying." : ""}`]];
      case "Momentum":
        return [["Movement", `Gain 1 Momentum per space moved. Spend it to add ${has("Kinetic Marvel") ? "2" : "1"} damage per point to a melee attack. All unspent Momentum is lost when you take damage or when combat ends.`]];
      case "Swift Feet":
        return [["Unarmored", `Gain +${has("Swift Feet (2)") ? 4 : 2} Speed and Initiative.`]];
    }
  }

  const api = { classes, availability, coreSchoolOptions, coreSchoolPicks, spellClass, explanation, castingResource, conduitCastingCost, hitDieMinimum, homebrewerPotionDice, deadeye, featureCategory, classTier, maxTier, featureChains,
    featureSummary, direbeastForms, rageSummary, unlockedFeatures, resolveFeaturePicks, companionOptions, epicBoons,
    artificerCatalog, automaticAbilities, upgradeOptions, shieldstormGrant, secondaryResource, hasOngoingChoiceRules,
    abilityUpgradeSummary, characterSpellDescription, lifebindingSpirit, arcaneCommandOptions };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.CharacterRules = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
