(function (root) {
  "use strict";

  const sourceLabel = "Oak's Nimble Expansion";
  const feature = (level, name, description, choice = false, subclass = "", page = 36) =>
    ({ level, name, description, choice, subclass, page, sourceLabel });
  const catalogChoice = (level, name, description, catalog, count) =>
    ({ ...feature(level, name, description, true), choiceSpec: { kind: "catalog", catalog, count } });
  const option = ([name, description, activation]) =>
    ({ name, description, page: 37, sourceLabel, ...(activation ? { activation } : {}) });

  const starting = ["DEX INT", 8, 13, "DEX WIL", "Cheap Hides", "", "Dagger, Crossbow", ""];
  const flavor = "A ranged specialist who rewards careful positioning, bends shots around obstacles, and carries ammunition for unusual situations.";
  const notes = [
    "Leather armor and DEX weapons are your starting proficiencies; DEX saves have advantage and WIL saves have disadvantage.",
    "With GM approval, start with a Musket instead of the Crossbow. Keep the Dagger and Cheap Hides in either case. The Musket has a 2 STR requirement.",
    "The class works without firearms: use a crossbow or describe the projectiles as magical without changing their rules."
  ].map((description) => ({ name: "Starting equipment", description, page: 36, sourceLabel }));

  const catalogs = {
    Trickshot: [
      ["Akimbo", "Your next Load action can load two weapons."],
      ["Deny Projectile", "Make a ranged attack in response to an incoming ranged attack. Subtract the damage you roll from its damage.", "Reaction"],
      ["Disarm", "For your next attack, the target must pass a STR save or drop an item."],
      ["Headshot", "Roll your next attack with disadvantage. On a hit, add 2 Deadeye Dice to its damage."],
      ["Recoil", "On your next attack, you may move backward a number of spaces equal to the sum of your Deadeye Dice."],
      ["Ricochet", "Pick a point within Range 8. Use it as the origin of your next attack."],
      ["Slam Fire", "Ignore disadvantage from Rushed Attacks through the end of this turn."],
      ["Split Shot", "Assign your next attack's dice between two targets adjacent to one another."],
      ["Steady", "Drop Prone. Add 1 to the Primary Die on all your attacks this turn."],
      ["Traumatizing Trick", "Your next attack makes its target Frightened of you through the end of its next turn."]
    ].map(option),
    Arsenal: [
      ["Explosive Shot", "Attack within your weapon's Range; every creature within Reach 2 of the target takes damage.", "Action"],
      ["Fragment Shot", "Make a Cone 3 attack and damage each creature in the cone.", "Action"],
      ["Lighting Rounds", "Until combat ends, your attacks deal lightning damage instead. If your Deadeye Dice deal more than 10 damage, the target is Slowed through the end of its next turn.", "Free Action"],
      ["Piercing Shot", "Make a Line 20 attack and damage every target in the line.", "Action"],
      ["Poisonous Rounds", "Until combat ends, you may change your attacks' damage to poison. If your Deadeye Dice deal more than 10 damage, the target is Poisoned through the end of its next turn.", "Free Action"],
      ["Silvered Rounds", "Until combat ends, your attacks deal radiant damage instead, and you reroll 1s on your Deadeye Dice.", "Free Action"],
      ["Smoke Shot", "Attack an enemy and fill a 3×3 area centered on it with smoke. Creatures inside are Blind.", "Action"],
      ["Wounding Shot", "Attack an enemy. It cannot Hide, and it takes double damage if it fails a STR save.", "Action"]
    ].map(option)
  };

  const core = [
    [1, "Deadeye", "Attacks with ranged or thrown weapons deal 1 extra Deadeye Die of damage. The die starts at d4."],
    [1, "Closequarters", "If a ranged or thrown attack's distance is less than your Speed, add one more Deadeye Die (normally two total)."],
    [1, "Ballistic", "Roll checks involving ranged weapons or projectiles with advantage."],
    [2, "Quickdraw", "Gain 1 extra action on your first turn of combat."],
    [3, "Deadeye (2)", "Your Deadeye Die becomes a d6."],
    [3, "Bluff", "Once per Safe Rest, make a skill check and tell the GM what you rolled; you can give a false result. Being caught lying makes the check fail. Being wrongly accused makes it succeed."],
    [4, "Ranger", "All your ranged weapons gain +2 Range."],
    [6, "Cowboy’s Rest", "During a Field Rest, you may count the highest Hit Die result twice when recovering HP."],
    [7, "Deadeye (3)", "Your Deadeye Die becomes a d8."],
    [9, "Quickdraw (2)", "Gain another extra action on your first turn of combat (+2 total from Quickdraw)."],
    [11, "Deadeye (4)", "Your Deadeye Die becomes a d10."],
    [12, "Quick-Witted", "You cannot be surprised."],
    [15, "Deadeye (5)", "Your Deadeye Die becomes a d12."],
    [17, "Quickdraw (3)", "Gain another extra action on your first turn of combat (+3 total from Quickdraw)."],
    [19, "Epic Boon", "Choose an Epic Boon from the GM's Guide (p. 23).", true],
    [20, "Legendary Slinger", "+1 to any 2 of your stats. Treat a critical hit as Closequarters; if the attack was already Closequarters, double its damage instead."]
  ].map((row) => feature(...row));
  core.push(feature(2, "Reload", "When you take time to repair your weapons during a Safe Rest, you may change the Sharpshooter options available to you.", false, "", 37));

  for (const [index, level] of [2, 4, 6, 8, 10, 13, 16].entries()) {
    core.push(catalogChoice(level, index ? `Trickshot (${index + 1})` : "Trickshot",
      index ? "Learn one more Trickshot." : "Learn two Trickshots. Gain DEX charges when you roll Initiative. Spend one charge to use a learned Trickshot.",
      "Trickshot", index ? 1 : 2));
  }
  for (const [index, level] of [5, 10, 14, 18].entries()) {
    core.push(catalogChoice(level, index ? `Arsenal (${index + 1})` : "Arsenal",
      index ? "Learn one more Arsenal projectile." : "Learn one projectile from the Arsenal catalog. All learned projectiles share INT uses per Safe Rest.",
      "Arsenal", 1));
  }
  for (const level of [4, 8, 12, 16]) core.push(feature(level, "Key Stat Increase", "Gain +1 DEX or INT.", true));
  for (const level of [5, 9, 13, 17]) core.push(feature(level, "Secondary Stat Increase", "Gain +1 STR or WIL.", true));

  const subclassFeatures = {
    "Slinger of Law": [
      [3, "Righteous Rounds", "When an enemy in range attacks an ally, you may make a ranged Opportunity Attack or spend 1 Load action instead."],
      [3, "Stand Down!", "Make an Influence check against an enemy's current HP as the DC. On success, the enemy surrenders or flees.", "Action"],
      [7, "Halt", "Making a ranged Opportunity Attack reduces its target's movement to 0 through the end of its turn."],
      [11, "Justice", "Add 2 Deadeye Dice to damage when you attack an enemy that hit an ally last turn."],
      [15, "Sheriff", "When you hit an enemy, you may Taunt it through the end of its next turn."]
    ],
    "Slinger of Punches": [
      [3, "Skirmisher", "Gain proficiency with melee weapons. Making a melee attack lets you take one Load action for free."],
      [3, "Desperado", "When you successfully use Bluff, recover its use."],
      [7, "Point Blank", "A misfire becomes a critical hit rather than a miss, but you still have to Load twice before firing again. You may take one free Load action when you Defend."],
      [11, "Sucker Punch", "Melee attacks count as Closequarters. Recover 1 Trickshot charge the first time you drop to 0 HP in combat."],
      [15, "Locked and Loaded", "Roll 4 Deadeye Dice as your Closequarters damage dice instead of 2."]
    ],
    "Slinger of Mirrors": [
      [3, "Living Reflection", "Once per encounter, create a copy of yourself in an adjacent space. When you Attack, Load, Move, or Defend, the copy can do so for free. When either body takes damage, you may dismiss that body to prevent the damage. Otherwise you take the damage dealt to both bodies.", "Action"],
      [3, "Looking at the Mirror", "Gain +4 Insight."],
      [7, "Mirror Breaker", "If an attack makes you dismiss your copy, the attacker becomes Weakened LVL. You are Empowered LVL on your next attack against it."],
      [11, "Fractured", "On the first dismissal of Living Reflection, you may instead teleport that body next to the other one without removing it. This still triggers Mirror Breaker."],
      [15, "Shattered", "When a body is actually dismissed, extend Mirror Breaker to all enemies and all allies. Teleporting a body with Fractured does not count."]
    ],
    "Slinger of Knowledge": [
      [3, "Absolute Assessment", "When you Assess, Ask a Question allows up to three questions, Create an Opening adds 2 to the Primary Die, and Anticipate Danger subtracts 2 from the Primary Dice. You may also take one free Load action when you Assess."],
      [3, "Detective", "Gain +4 Examination."],
      [7, "Plan Accordingly", "You may Assess for free when you roll Initiative, first become Bloodied in an encounter, or drop to 0 HP."],
      [11, "Weak Point", "When you succeed on an Assess check against an enemy by 5 or more, your next attack deals 2 extra Deadeye Dice of damage."],
      [15, "Savant", "Add 1 to all your Primary Die rolls. Subtract 1 from all Primary Die rolls against you."]
    ]
  };
  const subclasses = Object.keys(subclassFeatures);
  const features = [...core, ...Object.entries(subclassFeatures).flatMap(([subclass, entries]) =>
    entries.map(([level, name, description, activation]) => ({
      ...feature(level, name, description, false, subclass, 38),
      ...(activation ? { activation } : {})
    })))
  ].sort((a, b) => a.level - b.level);

  const api = { subclasses, features, catalogs, flavor, starting, notes };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.NimbleOakSharpshooter = api;
})(globalThis);
