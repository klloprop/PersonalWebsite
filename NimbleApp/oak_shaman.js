(function (root) {
  "use strict";

  const sourceLabel = "Oak's Nimble Expansion";
  const starting = ["WIL STR", 6, 10, "WIL INT", "Cheap Hides", "", "Mace", "Ritual Set"];
  const feature = (level, name, description, choice = false, subclass = "", page = 31) =>
    ({ level, name, description, choice, subclass, page, sourceLabel });
  const choose = (level, name, description, choiceSpec, subclass = "", page = 31) =>
    ({ ...feature(level, name, description, true, subclass, page), choiceSpec });
  const entry = (name, description, page = 32) => ({ name, description, page, sourceLabel });
  const blessingUses = "Apply a known Blessing at most once per round, with KEY uses per encounter. Each Wound you gain adds one use.";
  const manifest = { ...entry("Manifest", "You can swap Shaman choices by communing with nature or spirits during a Safe Rest."), level: 4 };

  const catalogs = {
    Blessings: [
      entry("Barrier", "Until your next turn starts, nothing can enter or leave the Domain. You cannot use Barrier on consecutive turns."),
      entry("Might", "One ally ignores Rushed Attack disadvantage on their next turn."),
      entry("Overflow", "Double your Domain's Reach through the end of your next turn."),
      entry("Reinforce", "Create Cover around KEY allies inside the Domain until your next turn starts."),
      entry("Restrain", "Try to Grapple KEY enemies in the Domain."),
      entry("Restore", "Clear one negative condition each from KEY allies.")
    ],
    Totem: [
      entry("Bravery Totem", "Allies in the Domain have advantage on every save."),
      entry("Hazardous Totem", "Enemies treat the Domain as difficult terrain."),
      entry("Sprouting Totem", "When your turn ends, one creature in the Domain takes KEY damage that bypasses Defense."),
      entry("Stretched Totem", "Increase the Domain's Reach by 1.")
    ],
    Desummon: [{
      ...entry("Desummon", "Target only a Bloodied creature in your Domain that is native to another plane. It repeats WIL saves; resolve the contest when either successes or failures reach three. Failures send it back to its home plane; successes leave it Dazed. Upcast: +1 DC."),
      school: "Summon", tier: 3, casting_time: "2 Actions", tags: "Single target",
      is_utility: false, is_secret: false, className: "Shaman", minimumLevel: 6,
      source: "oak", source_file: "OaksNimbleExpansion1.pdf", pdf_page: 32
    }]
  };

  const core = [
    choose(1, "Soulcaster", "Learn all Summon cantrips and all cantrips from one other school you choose.",
      { kind: "school", count: 1, grants: ["Summon"] }),
    feature(1, "Indomitable", "Increase your maximum Wounds by 2."),
    feature(1, "Paranormal", "You can detect hauntings."),
    feature(2, "Spiritual Domain", "You gain a Domain with Reach 3. It can Interpose for anyone inside it: make a WIL save and take Wounds instead of damage (20+: 1 Wound; 10–19: 2; 9 or less: 3). The Domain can also Restrain an enemy inside it using the Grappling rules."),
    feature(2, "Mana and Unlock Tier 1 Spells", "Unlock tier 1 spells in your known schools. Your mana pool is 3 × WIL + LVL and refills on a Safe Rest. You may use any point inside your Domain as a spell's origin."),
    feature(2, "Endless Resolve", "You can maintain concentration on two spells at the same time."),
    feature(3, "Mend", "Recover twice the usual number of Wounds during a Safe Rest."),
    choose(3, "Spirit", "Choose one Utility Spell from each school you know.",
      { kind: "utility", countPerSchool: 1 }),
    feature(7, "Indomitable (2)", "Increase your maximum Wounds by 1, for a total of +3 from Indomitable."),
    feature(14, "Indomitable (3)", "Increase your maximum Wounds by 1, for a total of +4 from Indomitable."),
    feature(14, "Spirit (3)", "Learn every Utility Spell in your known schools; you no longer choose them individually."),
    feature(19, "Epic Boon", "Choose an Epic Boon (GM's Guide, p. 23).", true),
    feature(20, "Elder Chief", "+1 to any 2 of your stats. You and allies inside your Domain have advantage on WIL saves.")
  ];

  for (const [index, level] of [4, 7, 9, 13].entries()) {
    core.push(choose(level, index ? `Bless (${index + 1})` : "Bless",
      index ? "Learn one more Blessing." : `Learn two Blessings. ${blessingUses} ${manifest.name} (PDF page ${manifest.page}): ${manifest.description}`,
      { kind: "catalog", catalog: "Blessings", count: index ? 1 : 2 }));
  }
  for (const [index, level] of [5, 10, 17].entries()) {
    core.push(choose(level, index ? `Totem (${index + 1})` : "Totem",
      index ? "Add one more Totem type to your Domain." : "Choose one Totem type to enhance your Domain.",
      { kind: "catalog", catalog: "Totem", count: 1 }));
  }
  for (let tier = 2; tier <= 9; tier++) {
    core.push(feature(tier * 2, `Tier ${tier} Spells`, `You can cast and upcast spells to tier ${tier}.`));
  }
  core.push(feature(6, "Dismissal", "Learn Desummon, the Shaman's tier 3 Summon spell (see p. 32)."),
    choose(6, "Spirit (2)", "Choose a second Utility Spell from each school you know.",
      { kind: "utility", countPerSchool: 1 }));
  for (const level of [5, 10, 15, 20]) {
    core.push(feature(level, "Upgraded Cantrips", "Apply the next upgrade specified by each cantrip."));
  }
  for (const level of [4, 8, 12, 16]) core.push(feature(level, "Key Stat Increase", "Gain +1 WIL or STR.", true));
  for (const level of [5, 9, 13, 17]) core.push(feature(level, "Secondary Stat Increase", "Gain +1 INT or DEX.", true));

  const moon = "Spirit of The Moon";
  const subclassFeatures = {
    "Spirit of The Grave": [
      [3, "Harvest", "When an enemy dies inside the Domain, recover 1 mana. Unspent mana recovered this way expires when combat ends."],
      [3, "Whispers of the Damned", "Perform a ritual to speak with a lost soul for up to one minute; you can end the conversation sooner."],
      [7, "Exorcist", "Once per encounter, spend 1 action to mark a creature you can see. It counts as undead while inside the Domain. Whenever you damage an undead or cowardly creature inside the Domain, double that damage."],
      [11, "Graveyard", "A Dying ally in the Domain takes only 1 Wound when damaged, or 2 on a critical hit."],
      [15, "Soulkeeper", "Gain +1 action while Dying. Dying allies in your Domain also gain +1 action."]
    ],
    [moon]: [
      [3, "Lunar Knowledge", "Learn either Water or Radiant. Enemies in the Domain move at half Speed when moving away from you.",
        { kind: "school", count: 1, options: ["Water", "Radiant"] }],
      [3, "Lunar Whispers", "Perform a ritual to commune with nearby bodies of water for up to one minute; you can end it sooner."],
      [7, "Moonbeam", "Once per encounter, spend 1 action to deal radiant damage equal to WIL d6s to all enemies in the Domain and heal all allies there for WIL d6s HP."],
      [11, "Moonlight", "Enemies damaged by Moonbeam become Weakened LVL. Allies it heals become Empowered LVL on their next attack."],
      [15, "Crescent Moon", "Each time you deal damage, add a cumulative +WIL to the damage of your spells for the rest of the encounter."]
    ],
    "Spirit of Culture": [
      [3, "Together", "When you use your Domain to Interpose, the ally gains temporary HP equal to STR + WIL."],
      [3, "Community Whispers", "Perform a ritual to speak with a willing living person you know for up to one minute; you can end the conversation sooner."],
      [7, "Compassion", "Gain +2 maximum Hit Dice. When an ally in the Domain drops to 0 HP, you can use a reaction to spend any number of your Hit Dice and heal them for the total rolled plus your STR per die, as on a Field Rest."],
      [11, "Synergy", "When Together triggers (see source note), you and the other allies in the Domain also gain temporary HP equal to STR + WIL."],
      [15, "Sharing is Caring", "Once per round, when you bless an ally, you may gain that Blessing's effects too. Separately, once per round when an ally heals in your Domain, you also recover the same amount of HP."]
    ],
    "Spirit of Time": [
      [3, "Borrowed Time", "You may dismiss a Summon you are concentrating on to gain +1 action."],
      [3, "Whispers of Tomorrow", "Perform a ritual to glimpse a possible near future. You can watch for up to one minute or stop early."],
      [7, "Time Theft", "Once per encounter, spend 1 action to Daze an enemy inside the Domain and gain +1 action on your next turn."],
      [11, "Rewind", "Once per encounter, restore your HP and Wounds to their values at the end of your previous turn."],
      [15, "Chronologist", "Your first spell cast in each encounter is free."]
    ]
  };
  const subclasses = Object.keys(subclassFeatures);
  const features = [...core, ...Object.entries(subclassFeatures).flatMap(([subclass, entries]) =>
    entries.map(([level, name, description, choiceSpec]) => choiceSpec
      ? choose(level, name, description, choiceSpec, subclass, 33)
      : feature(level, name, description, false, subclass, 33)))
  ].sort((a, b) => a.level - b.level);

  const notes = [
    entry("Proficiencies", "Leather armor; maces, staves, and wands.", 31),
    entry("Blessings", blessingUses),
    manifest,
    entry("Dismissal / Desummon", "The advancement table calls this Dismissal; the spell entry calls it Desummon. They are treated as one grant. The save wording is read as a race to three successes or three failures; confirm that reading with the GM."),
    entry("Synergy", "The text names Synergy as its own trigger. The feature here assumes it extends Together's Domain Interpose; confirm that reading with the GM.", 33),
    entry("Chronologist", "The source calls the casting free but does not specify whether this waives actions, mana, or both.", 33)
  ];
  const flavor = "A spirit mediator who calls allies from beyond, shelters companions in a magical Domain, and helps restless souls find peace.";
  const api = { subclasses, features, catalogs, flavor, starting, notes };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.NimbleOakShaman = api;
})(globalThis);
