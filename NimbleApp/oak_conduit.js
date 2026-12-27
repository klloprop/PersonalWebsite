(function (root) {
  "use strict";

  const sourceLabel = "Oak's Nimble Expansion";
  const shhhhh = { name: "Shhhhh", page: 23, level: 2, sourceLabel,
    description: "Uncover new secrets on a Safe Rest to change your available Conduit selections." };
  const feature = (level, name, description, choice = false, subclass = "", page = 22) =>
    ({ level, name, description, choice, subclass, page, sourceLabel });
  const choose = (level, name, description, choiceSpec, subclass = "", page = 22) =>
    ({ ...feature(level, name, description, true, subclass, page), choiceSpec });
  const core = [
    [2, "Innate Spellcasting", "Learn tier 1 spells from your schools. Your mana is WIL + LVL and refills on a Safe Rest. Instead of paying mana for a tiered spell, you can sacrifice 3 HP per tier. Spells paid for this way cannot restore your own HP."],
    [19, "Epic Boon", "Choose an Epic Boon.", true],
    [20, "Conduit Supreme", "+1 to any 2 of your stats and +20 maximum HP. When paying for a spell with HP, spend 2 HP per tier instead of 3."]
  ].map((row) => feature(...row));
  core.unshift(choose(1, "Sorcerous", "Pick two spell schools and learn their cantrips. Add 1 to the rolled Primary Die of every spell you cast.",
    { kind: "school", count: 2 }));
  for (const [index, level] of [2, 9].entries()) {
    core.push(choose(level, index ? "Truths (2)" : "Truths",
      index ? "Choose another Truth." : `Choose one Truth. ${shhhhh.name} (PDF page ${shhhhh.page}): ${shhhhh.description}`,
      { kind: "catalog", catalog: "Truths", count: 1 }));
  }
  for (const [index, level] of [5, 9, 17].entries()) {
    core.push(choose(level, index ? `Arcane Anomalies (${index + 1})` : "Arcane Anomalies",
      index ? "Choose another Arcane Anomaly." : "Choose one Arcane Anomaly.",
      { kind: "catalog", catalog: "Arcane Anomalies", count: 1 }));
  }
  for (const [index, level] of [3, 7, 11].entries()) {
    core.push(choose(level, index ? `Oddities (${index + 1})` : "Oddities", "Choose two Utility Spells from any school.",
      { kind: "utility", count: 2, anySchool: true }));
  }
  for (let level = 4; level <= 18; level += 2) {
    core.push(feature(level, `Tier ${level / 2} Spells`, `You can cast and upcast to tier ${level / 2} in your known schools.`));
  }
  core.push(feature(6, "Sturdy", "Treat Hit Die results under 3 as 3."));
  core.push(feature(13, "Sturdy (2)", "The minimum result for your Hit Dice rises to 6."));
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
    "Arcane Anomalies": [
      ["Arcane Fortress", "Casting a spell while Defending adds 2 Defense per tier of that spell."],
      ["Focused Magi", "Resolve concentration spells as though you had paid 3 more HP, even if this would exceed your usual spell tier limit."],
      ["Spellslinger", "Your second damaging cantrip on a turn does not count as a Rushed Attack."],
      ["Imbued Strikes", "Add the total HP you have sacrificed this encounter to your melee damage."],
      ["Magical Absorption", "You have Resistance against magical damage."],
      ["Momentum Magi", "When you move after casting, the spell's tier is the number of extra spaces you can move."],
      ["Nemesis", "Add KEY damage to your single-target spells."]
    ]
  }).map(([name, entries]) => [name, entries.map(([name, description]) => ({ name, description, page: 23, sourceLabel }))]));

  const unknown = "Secrets of the Unknown";
  const specter = "Secrets of the Specter";
  const subclassFeatures = {
    "Secrets of the Saint": [
      [3, "Healing Blitz", "Whenever you cast a tiered spell, one ally may regain KEY HP. Allies can add KEY to skill checks they make with morally good intentions."],
      [7, "Emphatic Magic", "When you heal an ally, allies next to that target recover half as much HP."],
      [11, "Martyr", "When you spend HP to cast a healing spell on an ally, add that HP to the amount the ally regains."],
      [15, "Angelic", "An ally you heal can clear up to KEY negative conditions."]
    ],
    [specter]: [
      [3, "Spectral Blitz", "Become Spectral at Initiative. At the end of your turn, flip a coin: on heads, become or remain Spectral. This stops after KEY turns spent Spectral."],
      [3, "Spectral", "Only adjacent creatures can see you while you are Spectral."],
      [3, "Paranormal Perception", "Gain +4 Insight."],
      [7, "Possession", "While Spectral, try to possess a creature within Reach 4. If it fails a WIL save, either spend an action to move it up to its Speed (you can move with it), or use its HP to pay for your next spell."],
      [11, "Boo!", "While Spectral, you may have your spells Frighten their targets through the end of their next turns."],
      [15, "Phantom", "While Spectral, you have Resistance to damage and a flying Speed."]
    ],
    [unknown]: [
      [3, "Eldritch Presence", "Enemies become Frightened if they end their turns adjacent to you. When casting, you can spend an extra action to Frighten the spell's targets."],
      [3, "Incomprehensible", "You are immune to Charmed. Select one skill; treat results below 10 as 10 on checks using it.", true],
      [7, "True Horror", "Creatures you Frighten cannot move toward you and pass Frightened to creatures next to them."],
      [11, "Mind Tether", "Add 1 damage to your spells for each Frightened target in the encounter."],
      [15, "Eldritch Poet", "Your spells bypass the armor of Frightened targets."]
    ],
    "Secrets of the Blight": [
      [3, "Blight Blitz", "On a crit, Poison the target. When you Defend, Poison the attacker. The Poison lasts through the end of the affected creature's next turn."],
      [3, "Own medicine", "Take advantage on your next skill check and disadvantage on the one after it. You cannot use this on consecutive checks."],
      [7, "Vile Formula", "When you Poison an enemy, you can also Blind or Slow it while that Poison lasts."],
      [11, "Contagious", "After an ally makes a melee attack against a Poisoned enemy, their next attack Poisons its target through the end of the target's next turn."],
      [15, "Blightblood", "When you Poison an enemy, apply both Blind and Slow, or apply Weakened 20 instead."]
    ]
  };
  const subclasses = Object.keys(subclassFeatures);
  const features = [...core, ...Object.entries(subclassFeatures).flatMap(([subclass, entries]) =>
    entries.map(([level, name, text, choice]) => feature(level, name, text, choice, subclass, 24)))
  ].sort((a, b) => a.level - b.level);

  const api = { subclasses, features, catalogs, unknown, specter,
    notes: [shhhhh, { name: "Proficiencies", description: "Cloth armor and one-handed weapons.", page: 22, sourceLabel }],
    starting: ["STR WIL", 12, 20, "STR DEX", "Adventurer’s Garb", "", "Mace", "Artifact"],
    flavor: "A durable spellcaster who can fuel their magic with mana or their own vitality." };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.NimbleOakConduit = api;
})(globalThis);
