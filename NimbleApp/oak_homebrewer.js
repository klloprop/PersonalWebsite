(function (root) {
  "use strict";

  const sourceLabel = "Oak's Nimble Expansion";
  const starting = ["INT DEX", 6, 10, "INT WIL", "Rusty Mail", "", "Dagger", "Alchemic Supplies"];
  const flavor = "A field alchemist who studies strange ingredients and adapts each batch to the problem at hand.";
  const feature = (level, name, description, choice = false, subclass = "", page = 27) =>
    ({ level, name, description, choice, subclass, page, sourceLabel });
  const entries = (page, rows) =>
    rows.map(([name, description, details]) => ({ name, description, page, sourceLabel, ...details }));

  const menu = entries(28, [
    ["Acid Flask", "Range 3. Deal 4d6 acid damage and reduce the target's armor by one step for the next attack.", { range: 3, dice: "4d6" }],
    ["Alchemist Fire", "Range 8. Deal 2d8 fire damage. Against a Smoldering target, double the damage and end Smoldering.", { range: 8, dice: "2d8" }],
    ["Bottled Leap", "Range 3. The target can immediately jump up to its Speed horizontally or vertically for free, disregarding up to its Speed in spaces fallen on that jump.", { range: 3 }],
    ["Cluster Bomb", "Range 6. Deal 4d4 piercing damage; this cannot miss or crit. You can split the dice as you like among any number of creatures adjacent to the target.", { range: 6, dice: "4d4" }],
    ["Healing Tincture", "Range 3. Restore 2d6 HP without a chance to miss or crit.", { range: 3, dice: "2d6" }],
    ["Web Bomb", "Range 3. Restrain the target until it escapes.", { range: 3 }],
    ["Weapon Enhancer", "Range 3. The target's next weapon attack disregards disadvantage and deals LVL extra damage.", { range: 3 }]
  ]);
  const quirks = entries(28, [
    ["Battery", "Change the potion's damage to lightning or make the target Charged."],
    ["Blast", "Push the target 4 spaces."],
    ["Blessed", "Change the damage to radiant or grant the target temporary HP equal to INT + DEX."],
    ["Concentrated", "Raise the potion's die size one step on the d4, d6, d8, d10, d12, d20 ladder."],
    ["Flashy", "Roll with disadvantage. Choose to Blind either the target or the creatures next to it through the end of their next turn."],
    ["Light", "Double the potion's range."],
    ["Slippery", "Create a 3×3 area in which creatures are pushed twice as far, or make the target Soaked."],
    ["Sticky", "Slow the target through the end of its next turn."],
    ["Tactical", "Use the highest rolled die as the Primary Die."],
    ["Twisted", "Change the damage to necrotic or Frighten the target through the end of its next turn."],
    ["Volatile", "Roll two d10s and apply the two Quirks indicated by the rolls. On doubles, choose two Quirks instead."]
  ]);
  const polymorphs = entries(29, [
    ["Polymorph (Resistance)", "1 action: Polymorph the target and give it Resistance against the next attack before its next turn starts."],
    ["Polymorph (Vulnerability)", "1 action: Polymorph the target and make it Vulnerable to the next attack against it."]
  ]);
  const sideEffects = entries(29, [
    ["Water Breathing", "You can breathe underwater."],
    ["Climbing Speed", "You gain a climbing Speed."],
    ["Darkvision", "You gain Darkvision 4."],
    ["Natural Camouflage", "You can Hide without Cover."]
  ]);
  const firestarter = entries(29, [
    ["Firestarter", "1 action: Make your next potion inflict Smoldering on its target."]
  ]);
  const beastForms = entries(30, [
    ["Hulking Beast", "Gain advantage on STR saves, +4 Might and +5 maximum HP. Your Hit Dice become d8s."],
    ["Hasty Monster", "Gain advantage on DEX saves, +2 Finesse and Stealth, and a climbing Speed. When unarmored, your Defense equals DEX + LVL."]
  ]);
  const mutationBoons = entries(30, [
    ["Claw!", "Your unarmed strikes deal 1d6 plus STR or DEX damage. Once per round when damaged, you can make a free melee attack against an adjacent creature. The unarmed die becomes d8 at level 7, d10 at level 11 and d12 at level 15."],
    ["Hunger!", "Drink a potion and spray it in a cone, applying the effect to yourself and creatures in the cone. The cone starts at 3 and grows to 4 at level 7, 6 at level 11 and 8 at level 15."],
    ["Stretch!", "Increase the range of your potions by 2. The level 7, 11 and 15 entries each list +2 Range again."]
  ]);
  const catalogs = {
    Menu: menu,
    Quirks: quirks,
    Polymorphs: polymorphs,
    "Side Effects": sideEffects,
    Firestarter: firestarter,
    "Beast Form": beastForms,
    "Mutation Boons": mutationBoons
  };
  const pick = (row, catalog, count) =>
    ({ ...row, choice: true, choiceSpec: { kind: "catalog", catalog, count } });

  const core = [
    [1, "Alchemist Fire", "1 action, Reach 8: Deal 2d8 fire damage. This level-1 ability is separate from the Menu Potion."],
    [1, "Alchemical Schooling", "You can identify the ingredients of most liquids and formulas."],
    [2, "Menu", "Unlock every Menu Potion. Throw one for 1 action. All Menu Potions share a single pool with a capacity of 5 × INT; brew more on a Safe Rest without deciding what kinds to carry."],
    [2, "Reflex", "Once per turn, consume a potion without spending an action."],
    [3, "Follow the recipe", "Recreate a potion you know for half its listed price."],
    [5, "On the house", "Once per Safe Rest, when taking a Field Rest, you can make and serve DEX Healing Tinctures at no cost."],
    [6, "Handy Brew", "Once per Safe Rest, craft 3 known common potions without using crafting resources."],
    [6, "Overtime", "On a Field Rest that lasts at least 8 hours, brew DEX + 1d8 Menu Potions."],
    [10, "Handy Brew (2)", "The same use of Handy Brew can also produce 2 known uncommon potions."],
    [13, "Handy Brew (3)", "The same use of Handy Brew can also produce 1 known rare potion."],
    [14, "Quick Quirks", "When you spend 1 action to add a Quirk, you can add two instead. The KEY limit and ban on duplicates still apply."],
    [17, "Bottled Magic", "Once per Safe Rest, bottle a spell of tier 6 or lower that you witnessed being cast, then cast it as a spellcaster would."],
    [19, "Epic Boon", "Choose an Epic Boon.", true],
    [20, "Chemist", "+1 to any 2 of your stats. Once per encounter, you can have your potions deal their maximum rolled damage or healing until the start of your next turn."]
  ].map((row) => feature(...row));
  for (const [index, level] of [4, 7, 9, 12, 16, 18].entries()) {
    core.push(pick(feature(level, index ? `Quirks (${index + 1})` : "Quirks",
      index ? "Learn one more Quirk." : "Learn three Quirks. Spend 1 action to add a known Quirk to your next Menu Potion. A potion can have at most KEY Quirks, with no repeats."), "Quirks", index ? 1 : 3));
  }
  for (const [index, level] of [5, 8, 10, 13].entries()) {
    core.push(feature(level, index ? `Refined Menu (${index + 1})` : "Refined Menu",
      "Raise every Menu Potion's die size one step. The listed progression is d6, d8, d10, d12, d20."));
  }
  for (const level of [4, 8, 12, 16]) core.push(feature(level, "Key Stat Increase", "Gain +1 INT or DEX.", true));
  for (const level of [5, 9, 13, 17]) core.push(feature(level, "Secondary Stat Increase", "Gain +1 STR or WIL.", true));

  const polymorpher = "Guidelines of the Polymorpher";
  const abomination = "Alchemical Abomination (story)";
  const subclassFeatures = {
    "Guidelines of the Poisonier": [
      [3, "Poisonous Concussions", "Once per turn, you can use a potion to Poison its target through the end of its next turn."],
      [3, "Poisonier", "Once per turn, deal extra damage equal to LVL to a Poisoned enemy. Gain advantage on checks involving poison."],
      [7, "Contagious", "An enemy next to another enemy counts as Poisoned."],
      [11, "Easy Prey", "You and your allies attack Poisoned enemies with advantage."],
      [15, "Paralyzing Bane", "Enemies you Poison have one source of disadvantage on every save."]
    ],
    [polymorpher]: [
      [3, "Polymorphs", "Gain both Polymorph Quirks. Each costs 1 action and Polymorphs a target: one gives Resistance against the next attack before its next turn, and the other makes it Vulnerable to the next attack."],
      [7, "Volatile", "Roll one additional die when you throw a Menu Potion at a Polymorphed creature."],
      [11, "Polymorphed Menu", "Bottled Leap can let its target Fly instead of jumping; Weapon Enhancer also grants advantage on the attack; Web Bomb's DC becomes 13 + KEY."],
      [15, "Animal Jam", "Once per encounter, use a free reaction to Polymorph everyone within Reach 10."]
    ],
    "Guidelines of the Demolitioner": [
      [3, "Firestarter", firestarter[0].description],
      [3, "Demolitioner", "You resist fire damage and have advantage on checks involving explosives."],
      [7, "Boom", "Once per encounter, let your next Menu Potion affect every creature within Reach 2 of the target."],
      [7, "Calculated Explosion", "Your potions deal twice their usual damage to structures."],
      [11, "Explosive", "When your Menu Potion kills or crits an enemy, deal KEY damage to enemies adjacent to the target that have not already taken damage from this effect."],
      [15, "Pyromaniac", "Using Boom on a Smoldering target does not expend a use."],
      [15, "Dynamite", "Once per encounter, if an attack drops you to 0 HP, deal twice LVL in fire damage to adjacent creatures, bypassing Defense."]
    ],
    "Guidelines of the Pub": [
      [3, "Share a drink", "Your Menu Potion can also affect one creature adjacent to its target. When you heal a Dying creature, it gains 1 action."],
      [3, "Bartender", "Gain advantage on checks involving drinks."],
      [7, "Pregame", "Add INT to Initiative. When you roll Initiative, you can give allies INT potions without spending Menu Potions."],
      [11, "Pick-me-up", "Once per turn, healing an ally for at least 20 HP with a potion gives that ally 1 action."],
      [15, "Chug Chug", "When you drink a potion, you can take its maximum possible healing instead of rolling. Once per turn, you can also drink an extra potion for free."]
    ],
    [abomination]: [
      [3, "Beast Form", "You transform when you roll Initiative. Give up the class's Quirks feature and choose either Hulking Beast or Hasty Monster."],
      [3, "Mutation Boons", "Gain all three Mutation Boons: Claw!, Hunger!, and Stretch!"],
      [7, "Monstrous Rush", "Once per encounter, the first time you become Bloodied, gain 1 extra action on each of your turns until you reach 0 HP. When you reach 0 HP, become Dazed."],
      [7, "Mutation Boons (2)", "Claw!'s unarmed die becomes d8, Hunger! becomes Cone 4, and Stretch! lists +2 Range to your potions."],
      [11, "Healing Factor", "Whenever you would gain HP, either heal KEY additional HP or clear one negative condition. Triggering Monstrous Rush immediately clears all your negative conditions and restores LVL HP."],
      [11, "Mutation Boons (3)", "Claw!'s unarmed die becomes d10, Hunger! becomes Cone 6, and Stretch! lists +2 Range to your potions."],
      [15, "The Alchemical Abomination", "Gain the other Beast Form. On your first turn while Dying, gain the effects of Monstrous Rush. This wears off on your next turn, when you also lose Dazed."],
      [15, "Mutation Boons (4)", "Claw!'s unarmed die becomes d12, Hunger! becomes Cone 8, and Stretch! lists +2 Range to your potions."]
    ]
  };
  const subclasses = Object.keys(subclassFeatures);
  const features = [...core, ...Object.entries(subclassFeatures).flatMap(([subclass, rows]) =>
    rows.map(([level, name, description]) => {
      const row = feature(level, name, description, false, subclass, subclass === abomination ? 30 : 29);
      return name === "Beast Form" ? pick(row, "Beast Form", 1) : row;
    }))
  ];
  for (const [index, level] of [3, 7, 11].entries()) {
    features.push(pick(feature(level, index ? `Side Effects (${index + 1})` : "Side Effects",
      index ? "Choose one additional Side Effect." : "Choose one Side Effect.", false, polymorpher, 29), "Side Effects", 1));
  }
  features.sort((a, b) => a.level - b.level);

  const notes = entries(27, [
    ["Class profile", "Wildcard (p. 26). Proficient with mail and daggers."],
    ["Crafting stock", "Known ordinary potions are separate from the interchangeable Menu Potion pool. Oak's purchasable examples and their rarities are on page 7.", { page: 7 }],
    ["Test", "If you experiment with your Alchemic Supplies on a Safe Rest, you can change your available Homebrewer selections.", { page: 28 }],
    ["Volatile roll", "The Quirk table does not number the two d10 results. If a mapping is needed, agree with the table on how to assign the rolls to the ten other Quirks.", { page: 28 }],
    ["Refined Menu dice", "The page 27 ladder starts at d6 even though Cluster Bomb starts at d4. Concentrated (p. 28) lists d4 → d6. The table should confirm how to handle Cluster Bomb and die increases past d20."],
    ["Abomination progression", "Choose Beast Form when the subclass starts at level 3; both forms apply from level 15. Quirks and Quick Quirks are unavailable, but the subclass does not remove Menu Potions. The book repeats +2 Range for Stretch! at levels 3, 7, 11 and 15 without saying whether it stacks.", { page: 30 }]
  ]);
  const api = { subclasses, features, catalogs, flavor, starting, notes };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.NimbleOakHomebrewer = api;
})(globalThis);
