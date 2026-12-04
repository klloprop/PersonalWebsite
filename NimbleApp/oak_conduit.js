(function (root) {
  "use strict";

  const sourceLabel = "Oak's Nimble Expansion";
  const shhhhh = { name: "Shhhhh", page: 20, level: 2,
    description: "You can swap Conduit choices by uncovering new secrets during a Safe Rest." };
  const feature = (level, name, description, choice = false, subclass = "", page = 19) =>
    ({ level, name, description, choice, subclass, page, sourceLabel });
  const core = [
    [1, "Innate Spellcasting", "Choose two schools of magic and learn their cantrips.", true],
    [1, "Distort", "Once per encounter, take a free reaction to turn a crit into a miss or a miss into a crit."],
    [1, "Sturdy", "Treat Hit Die rolls below 3 as 3."],
    [2, "Sorcerous", "Unlock tier 1 spells. Pay 3 HP or 3 temporary HP per spell tier. You cannot cast to regain your own HP or temporary HP."],
    [3, "External Sacrifice", "Once per encounter, when one of your spells reduces an enemy to 0 HP, recover the HP you sacrificed."],
    [5, "Grit", "Gain LVL temporary HP when you roll Initiative."],
    [7, "Sturdy (2)", "Your minimum Hit Die roll increases to 6."],
    [11, "Oddities (3)", "Learn every utility spell in your known schools."],
    [13, "Sturdy (3)", "Your minimum Hit Die roll increases to 9."],
    [19, "Epic Boon", "Choose an Epic Boon.", true],
    [20, "Conduit Supreme", "+1 to any 2 of your stats. Gain +20 maximum HP. Spellcasting costs 2 HP per tier instead of 3."]
  ].map((row) => feature(...row));
  for (const [index, level] of [2, 9, 13].entries()) {
    core.push(feature(level, index ? `Truths (${index + 1})` : "Truths",
      index ? "Choose one Truth." : `Choose one Truth. ${shhhhh.name} (PDF page ${shhhhh.page}): ${shhhhh.description}`, true));
  }
  for (const [index, level] of [4, 9, 17].entries()) {
    core.push(feature(level, index ? `Spell Stands (${index + 1})` : "Spell Stands", "Choose one Spell Stand.", true));
  }
  for (const [index, level] of [3, 6].entries()) {
    core.push(feature(level, index ? "Oddities (2)" : "Oddities", "Learn one utility spell from each of your known schools.", true));
  }
  for (let level = 4; level <= 18; level += 2) {
    core.push(feature(level, `Tier ${level / 2} Spells`, `You can cast and upcast to tier ${level / 2} in your known schools.`));
  }
  for (const level of [4, 8, 12, 16]) core.push(feature(level, "Key Stat Increase", "Gain +1 STR or WIL.", true));
  for (const level of [5, 9, 13, 17]) core.push(feature(level, "Secondary Stat Increase", "Gain +1 DEX or INT.", true));
  for (const level of [5, 10, 15, 20]) core.push(feature(level, "Upgraded Cantrips", "Apply your cantrips' higher-level effects."));

  const catalogs = Object.fromEntries(Object.entries({
    Truths: [
      ["No stranger", "You can communicate with every living creature."],
      ["Chain Seer", "You perceive relationships such as friendship, rivalry, and romance."],
      ["Manhunter", "You can see living creatures' emotions."],
      ["Algoritchmic", "You can measure an object's dimensions and weight by estimation with exact accuracy."],
      ["Clockwork", "You always know the time, even without daylight."],
      ["Eidetic", "You have a photographic memory."],
      ["Arcanist", "You can detect magic by smell."],
      ["Magical Density", "Count as one size larger than your actual size."]
    ],
    "Spell Stands": [
      ["Arcane Fury", "Spend an action. While you concentrate, your spells are Empowered KEY."],
      ["Focused Magic", "Limit yourself to 2 maximum actions. Your spells gain advantage and +1 to their Primary Die. You can dismiss this only at the end of your turn."],
      ["Overpowered", "After casting, add the HP you sacrificed as bonus damage to your melee attacks until you cast again or the encounter ends."],
      ["Immovable Fortress", "As a free action, become Slowed and gain LVL Defense. You can dismiss this only at the end of your turn."]
    ]
  }).map(([name, entries]) => [name, entries.map(([name, description]) => ({ name, description, page: 20, sourceLabel }))]));

  const unknown = "Secrets of the Unknown";
  const specter = "Secrets of the Specter";
  const subclassFeatures = {
    "Secrets of the Saint": [
      [3, "Mercy", "When you Interpose for an ally, restore one Distort use."],
      [3, "Bless", "When you sacrifice HP to cast, an ally can heal KEY HP. Allies can also add KEY to skill checks made with morally good intentions."],
      [7, "Protective", "When you heal an ally, you may remove one negative condition from them."],
      [11, "Emphatic Magic", "Once per turn, when you heal an ally, heal LVL additional HP."],
      [15, "Martyr", "Restore a Distort use when you spend Distort to help an ally."]
    ],
    [specter]: [
      [3, "Spectral", "Become Spectral at Initiative and on heads when you flip a coin at the end of your turn. The effect ends after KEY Spectral turns. You can also spend a Distort use to become Spectral. While Spectral, only adjacent creatures can see you, and you can pass through a wall if you know what is on the other side."],
      [3, "Paranormal Perception", "Gain +4 Insight."],
      [7, "Possession", "While Spectral, try to possess an adjacent creature. If it fails a WIL save, either spend an action to move it up to Speed (you may follow) or pay for your next spell with its HP."],
      [11, "Phase", "While Spectral, gain resistance to all damage."],
      [15, "Phantom", "Gain a flying Speed while Spectral."]
    ],
    [unknown]: [
      [3, "Eldritch", "Gain KEY extra uses of Distort per encounter."],
      [3, "Incomprehensible", "You are immune to Charmed. Select one skill; treat results below 10 as 10 on checks using it.", true],
      [7, "Otherworldly Sacrifice", "Gain one Wound each time you use Distort. You may waive a spell's HP cost when its tier is no higher than your current Wounds."],
      [11, "Paradoxal", "Once per encounter, instead of taking your final Wound, roll any number of your Hit Dice and set your HP to their total."],
      [15, "Eldritch Poet", "Once per encounter, if an ally would die, you may swap places and die in their place. If Paradoxal triggers, your ally heals half the HP you healed."]
    ],
    "Secrets of the Phoenix": [
      [3, "BURN!", "Record how much HP you sacrifice. Once per encounter, deal that much fire damage to an enemy."],
      [3, "Hot Pact", "Take advantage on your next skill check and disadvantage on the one after it. You cannot use this on consecutive checks."],
      [7, "Sunrise/Sunset", "Once per encounter when dealing fire damage, either double that damage or heal the same amount instead."],
      [11, "Reborn", "Regain a Distort use when first Bloodied. Whenever you spend Distort, heal LVL HP and deal LVL fire damage to an enemy."],
      [15, "Solar Conduit", "Your fire damage may ignore enemy Defense."]
    ]
  };
  const subclasses = Object.keys(subclassFeatures);
  const features = [...core, ...Object.entries(subclassFeatures).flatMap(([subclass, entries]) =>
    entries.map(([level, name, text, choice]) => feature(level, name, text, choice, subclass, 21)))
  ].sort((a, b) => a.level - b.level);

  const api = { subclasses, features, catalogs, unknown, specter, notes: [shhhhh],
    starting: ["STR WIL", 12, 20, "STR DEX", "Rusty Mail", "", "Mace", "Old Artifact"],
    flavor: "A durable spellcaster whose magic draws power from their own vitality." };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.NimbleOakConduit = api;
})(globalThis);
