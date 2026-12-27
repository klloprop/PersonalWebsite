(function (root) {
  "use strict";

  const sourceLabel = "Oak's Nimble Expansion";
  const showAndTell = { name: "Show and tell", page: 40, level: 4,
    description: "You can swap Virtuoso choices by telling or creating stories during a Safe Rest." };
  const feature = (level, name, description, choice = false, subclass = "", page = 39) =>
    ({ level, name, description, choice, subclass, page, sourceLabel });
  const core = [
    [1, "En Garde!", "Each melee hit adds 1 to your melee Primary Die rolls, up to DEX. A crit resets the bonus. Rushed Attacks do not benefit."],
    [1, "Devil's Tongue", "You can readily get rumors and information from townspeople."],
    [2, "Stylish", "After a kill or crit you become Stylish. While Stylish, gain +KEY Speed, +KEY Defense, and Empowered KEY. You can end Stylish at any time to make a free Opportunity Attack."],
    [2, "Dramatic Entry", "Become Stylish when you roll Initiative."],
    [5, "Duelist", "Ignore disadvantage on Opportunity Attacks."],
    [9, "Glamorous Tension", "Become Stylish when you become Bloodied or reach 0 HP."],
    [10, "Fencer", "Make Opportunity Attacks with advantage."],
    [13, "Swift", "Ignore difficult terrain while Stylish."],
    [16, "Heroic", "You are immune to Frightened."],
    [17, "Sacrifice", "End Stylish to remove one negative condition from yourself."],
    [18, "En Garde! (2)", "The En Garde! bonus now lasts until combat ends, including through crits."],
    [19, "Epic Boon", "Choose an Epic Boon.", true],
    [20, "Swordman", "+1 to any 2 of your stats. Once per round, gain +1 action upon becoming Stylish."]
  ].map((row) => feature(...row));
  for (const [index, level] of [4, 6, 8, 10, 12, 14].entries()) {
    core.push(feature(level, index ? `Panache (${index + 1})` : "Panache",
      index ? "Learn one more Panache ability." : `Learn WIL Panache abilities, minimum one. ${showAndTell.name} (PDF page ${showAndTell.page}): ${showAndTell.description}`, true));
  }
  for (const level of [4, 8, 12, 16]) core.push(feature(level, "Key Stat Increase", "Gain +1 DEX or WIL.", true));
  for (const level of [5, 9, 13, 17]) core.push(feature(level, "Secondary Stat Increase", "Gain +1 STR or INT.", true));

  const panache = [
    ["Atajo", "Spend Stylish to Grapple an enemy without an action."],
    ["Beware!", "Spend Stylish to push adjacent creatures 2 spaces away."],
    ["Blitz", "Spend Stylish to move up to half your Speed without an action."],
    ["Cocky", "Spend 1 action to become Stylish and Taunt an enemy until you drop to 0 HP."],
    ["Eagle Dive", "Become Stylish after a great fall; if you land somewhere safe, ignore the fall damage."],
    ["Epic Scars", "Become Stylish when you Interpose for an ally."],
    ["Guard break", "Spend Stylish to inflict Weakened KEY on an adjacent enemy."],
    ["Team up!", "Spend Stylish to give adjacent allies advantage on their next attacks."],
    ["Lunge", "Spend Stylish to add KEY to the Reach of your next attack."],
    ["Parkour!", "Spend Stylish to gain a climbing Speed through the end of your next turn."],
    ["Parry", "While Defending, spend Stylish to add a roll of your weapon's Primary Die to your Defense."],
    ["Precise Throw", "Spend Stylish to throw a melee weapon with Reach 4, or double its Thrown distance if it has that trait."],
    ["Sweep", "Spend Stylish. On a hit, your next attack makes its target Prone."],
    ["Surprise!", "Spend Stylish to Hide for free; leaving Hiding makes you Stylish again."]
  ].map(([name, description]) => ({ name, description, page: 40, sourceLabel }));

  const lightning = "Art of the Lightning Dancer";
  const subclassFeatures = {
    [lightning]: [
      [3, "Lightning Dancer", "You know Lightning cantrips and become Charged each time you become Stylish."],
      [3, "Static", "Choose a Lightning Utility Spell.", true],
      [7, "Charge", "You can cast Lightning cantrips as Opportunity Attacks."],
      [7, "Static (2)", "Choose another Lightning Utility Spell.", true],
      [11, "High Voltage", "Once per encounter, apply Dazed to a target when you crit."],
      [11, "Static (3)", "Choose another Lightning Utility Spell.", true],
      [15, "Electric", "You can cast Electrocharge on yourself for free when you roll Initiative."]
    ],
    "Art of the Stage Magician": [
      [3, "Vanish", "KEY uses per encounter. While Stylish, become Invisible until the end of your next turn or until you attack."],
      [3, "Stage Art", "You can perform elaborate sleight of hand."],
      [7, "Smoke & Mirrors", "Once per encounter, when an ally reaches 0 HP, set their HP to 1 instead. They become Invisible until the end of their next turn or until they attack."],
      [11, "Escapism", "You cannot be Grappled or Restrained unless you are Hampered."],
      [15, "Abrakadabra!", "While Invisible, you are immune to damage and your next attack deals double damage."]
    ],
    "Art of the Swashbuckler": [
      [3, "Guardian", "You are proficient with shields. Gain KEY temporary HP whenever you become Stylish."],
      [3, "Smith", "Gain advantage on checks to forge or smith adventuring gear."],
      [7, "Comeback", "Gain 1 action when you avoid all damage from a melee attack."],
      [11, "Feint", "Once per encounter, when you reach 0 HP, set your HP to LVL instead and become Stylish."],
      [15, "Rhythmic Defense", "You can Defend for free while Stylish. Defending sets your En Garde! bonus to its maximum."]
    ],
    "Art of the Bullfighter": [
      [3, "Olé", "Spend Stylish to Taunt all adjacent enemies through the end of their next turns. Enemies you Taunt take KEY psychic damage at the end of their turns, ignoring Defense."],
      [3, "Bullrider", "You can Ride larger creatures without spending an action."],
      [7, "Performer", "An enemy you Taunt takes −1 to Primary Die rolls against your allies."],
      [11, "Critically Taunt", "Taunting an already Taunted enemy makes it Critically Taunted. It takes LVL psychic damage at the start of its turn, ignoring Defense."],
      [15, "Toureiro", "You attack Taunted enemies with advantage and use the maximum En Garde! bonus against them."]
    ]
  };
  const subclasses = Object.keys(subclassFeatures);
  const features = [...core, ...Object.entries(subclassFeatures).flatMap(([subclass, entries]) =>
    entries.map(([level, name, text, choice]) => feature(level, name, text, choice, subclass, 41)))
  ].sort((a, b) => a.level - b.level);

  const api = { subclasses, lightning, features, panache, notes: [showAndTell],
    flavor: "A daring duelist who turns a good entrance, a clean hit, or a narrow escape into an advantage." };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.NimbleOakVirtuoso = api;
})(globalThis);
