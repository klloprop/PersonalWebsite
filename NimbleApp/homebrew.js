(function (root) {
  "use strict";

  const blue = "Blue's Codex";
  const oak = "Oak's Nimble Expansion";
  const ancestry = (name, size, trait, description, page, options = {}) =>
    ({ name, size, trait, description, page, source: blue, ...options });
  const blueAncestries = [
    ancestry("Human (Tyrian)", "Medium", "The Faithful",
      "Once per Field Rest, use a free action to pray. Choose: heal a touched ally for 1d8+KEY HP; gain darkvision; gain advantage on Naturecraft, Influence, or Insight; or protect a touched ally from Frightened. Effects other than healing last 1 minute.", 134),
    ancestry("Charr", "Medium", "Legion Discipline", "Your chosen legion determines your training. You speak Charr.", 134, {
      language: "Charr", choice: "High Legion", variants: {
        "Iron Legion": { bonuses: { Finesse: 1 }, text: "Carry a concealed pistol you are proficient with (Range 8, 2d4 piercing)." },
        "Blood Legion": { bonuses: { "Max Wounds": 1 }, text: "Once per encounter, use a free action to rally allies who can hear you. Each ignores their next Wound within 1 minute." },
        "Ash Legion": { bonuses: { Stealth: 1 }, text: "Once per encounter, use a free action to fill adjacent spaces with smoke. It obscures vision for 1 minute or until dispersed." }
      }
    }),
    ancestry("Norn", "Medium", "Wild at Heart", "Choose a Spirit of the Wild. Once per Safe Rest, invoke your chosen spirit as a free action for 1 minute.", 134, {
      choice: "Spirit of the Wild", variants: {
        Bear: { text: "Gain advantage on Might and +2 Defense." },
        Raven: { text: "Gain advantage on Perception and see twice as far." },
        "Snow Leopard": { text: "Gain +2 Speed; your Hide DC becomes 12." },
        Wolf: { text: "Gain advantage on melee attacks against targets adjacent to one of your allies." }
      }
    }),
    ancestry("Asura", "Small", "Academic Prowess", "Choose a stat to increase by 1. You speak Asuran and gain your college's benefit.", 135, {
      language: "Asuran", choice: "College", chooseStat: true, variants: {
        Statics: { neutralSave: true, text: "Once per Safe Rest, make an Assess check with advantage. Your disadvantaged save becomes neutral." },
        Dynamics: { bonuses: { Examination: 1 }, text: "Once per Safe Rest, add KEY to a save you make." },
        Synergetics: { bonuses: { Arcana: 1 }, text: "Once per Safe Rest, change the save required by one of your abilities or spells to INT." }
      }
    }),
    ancestry("Sylvari", "Medium", "Child of the Pale Tree", "Gain advantage on saves against Charmed. Speak Sylvan if your INT is nonnegative. Your cycle grants an additional benefit.", 135, {
      language: "Sylvan", languageNeedsInt: true, choice: "Birth cycle", variants: {
        Dawn: { bonuses: { Influence: 1, Insight: 1 }, text: "Gain advantage on Influence and Insight against non-hostile creatures." },
        Noon: { bonuses: { Initiative: 2, Defense: 2 }, text: "If you act first, gain +2 Speed on your first turn and your first attack cannot miss." },
        Dusk: { bonuses: { Lore: 1, Arcana: 1 }, text: "Gain advantage on Lore and Arcana in libraries and similar places of learning." },
        Night: { bonuses: { Stealth: 1, Perception: 1 }, text: "Outside combat, treat Hide rolls below 9 as 9." }
      }
    }),
    ancestry("Highland Kodan", "Medium", "Heart of Koda", "Reduce Cold damage you take by KEY. Slowed only reduces your Speed by 1. You speak Kodan. At the start of the day, offer a gift to gain LVL temporary HP, +1 to one skill that day, or advantage on your first save that day.", 135, { language: "Kodan" }),
    ancestry("Lowland Kodan", "Medium", "Breath of Koda", "Ignore Slowed Terrain and mundane attempts to get you lost in nature. You speak Kodan. At the start of the day, offer a gift to clear 1 Wound, ignore your first Wound that day, or gain +1 to one skill that day.", 135, { language: "Kodan" }),
    ancestry("Skritt", "Small", "Collective Cunning", "You speak Skritt. Every pair of Skritt within speaking distance grants each +1 INT. Each pair in your community also raises its members' INT maximum by 1, up to 10; this bonus resets after more than two days away. At the start of the day, you can scavenge materials for a weapon or basic supplies.", 136, { language: "Skritt", bonuses: { INT: -1 } }),
    ancestry("Tengu", "Medium", "Isolated Precision", "You speak Tengu. Gain advantage on melee attacks if no ally is adjacent to your target, and on ranged attacks if no other creature is within 3 spaces of you.", 136, { language: "Tengu", bonuses: { Perception: 1 } }),
    ancestry("Hylek", "Medium", "Amphibian Biology", "You speak Hylek, swim at your walking Speed, and can hold your breath four times as long. Your tongue functions as a hand with Reach 4 but cannot wield a weapon.", 136, { language: "Hylek", swimming: true }),
    ancestry("Largos", "Medium", "Hunter of the Depths", "Swim at your walking Speed and breathe underwater. You have Cold resistance and darkvision; while Hidden underwater you are Invisible.", 136, { swimming: true }),
    ancestry("Quaggan", "Small", "Cute then Deadly", "Swim at your walking Speed, breathe underwater, and usually go unnoticed outside combat. Once per Safe Rest while Bloodied, use a free action to transform for 1 minute: lower your crit threshold by 1, gain +2 Speed and +2 Defense, and gain a proficient Bite (Reach 1, 4d4+STR piercing).", 136, { swimming: true }),
    ancestry("Grawl", "", "Primal Aptitude", "You speak Grawl. Gain +1 maximum Wound and +2 maximum Hit Dice. Add 2 to each Hit Die used to heal, beyond STR. You can forage enough food and water for yourself in nature.", 136,
      { language: "Grawl", bonuses: { "Max Wounds": 1, "Hit Dice": 2 }, healingPerDie: 2 })
  ];

  const blueBackgrounds = [
    ["Vigil Crusader", "Gain 1 Defense per adjacent ally. Vigil members and other soldiers generally respect you."],
    ["Priory Scholar", "Gain +1 Lore and +1 Insight. In the Priory Library, research an answer in a number of days equal to its DC. If the library lacks the answer, identify where to look in half that time.", { Lore: 1, Insight: 1 }],
    ["Whispers Agent", "You know the Order's secret code and can encode or decode messages with time. After observing someone for 10 minutes, you can imitate their accent, mannerisms, and posture."],
    ["Junker", "Gain advantage on checks to understand, repair, or disable mechanical devices or traps. Once per day, spend 10 minutes making a temporary gadget from spare parts."],
    ["Black Lion Trader", "Gain advantage when appraising goods or bargaining for better prices. You have trading contacts and start with 200 extra gold."],
    ["Outcast", "Gain +3 Defense when no ally is within 3 spaces. You have disadvantage on Influence with organized militaries and close-knit communities."],
    ["Mist-Touched", "You may move by teleporting instead, but take 2 damage per space that cannot be reduced."],
    ["Astral Ward Warden", "Gain advantage on checks to recall information about extraplanar creatures. You can sense the presence, but not the exact location, of nearby hidden creatures of that kind."],
    ["Sycophant", "Gain advantage on Influence when flattering or agreeing with a person in authority. You have disadvantage when trying to earn the genuine trust of commoners or subordinates."],
    ["Cultist", "Once per encounter, after failing a save, you may sacrifice 5+LVL HP to succeed instead."]
  ].map(([name, description, bonuses]) => ({ name, description, bonuses, page: 138, source: blue }));

  const blueConditions = [
    ["Hampered", "Dazed", "You lose one action."],
    ["Hampered", "Grappled", "You cannot move and attacks against you have advantage."],
    ["Hampered", "Restrained", "You cannot move and attacks against you have advantage."],
    ["Hampered", "Prone", "You are Slowed and have disadvantage on attacks. Melee attacks against you have advantage; ranged attacks have disadvantage. Spend 3 spaces of Speed to stand."],
    ["Hampered", "Slowed", "Reduce Speed by 2. Spend an action to end this condition."],
    ["Influenced", "Charmed", "Treat the charmer as an ally. They have advantage when trying to influence you."],
    ["Influenced", "Frightened", "You have disadvantage on rolls while within 3 Moves of the source of fear and are Slowed when moving closer to it."],
    ["Influenced", "Confused", "Immediately take an action chosen by the creature that caused this condition."],
    ["Influenced", "Taunted", "Your attacks have disadvantage unless they target the creature that most recently taunted you."],
    ["Incapacitated", "Asleep", "You are dimly aware of your surroundings (DC 8). Taking damage or having a creature spend an action to wake you ends this condition."],
    ["Incapacitated", "Unconscious", "As Asleep: DC 8 to notice your surroundings. Taking damage or another creature spending an action to wake you ends it."],
    ["Incapacitated", "Petrified", "You are stone, immune to most damage until the effect is removed."],
    ["Incapacitated", "Frozen", "You are ice, immune to most damage until the effect is removed."],
    ["Incapacitated", "Stunned", "Ends when you next take damage or succeed on a save."],
    ["Engaged", "Riding", "You move with your mount. Attacks that miss you hit the mount instead."],
    ["Impaired", "Blinded", "You cannot see; enemies count as Unseen. Your attacks have disadvantage, and attacks against you have advantage."],
    ["Impaired", "Deafened", "You cannot hear. Attacks against you have advantage."],
    ["Impaired", "Silenced", "You cannot speak, and your spells have disadvantage."],
    ["Afflicted", "Poisoned", "You have disadvantage on all rolls until cured."],
    ["Afflicted", "Diseased", "Halve any HP you regain."],
    ["Afflicted", "Cursed", "Your Primary Die misses on a 1 or 2."],
    ["Injured", "Wounded", "You have at least one Wound."],
    ["Injured", "Bloodied", "You have half your maximum HP or less."],
    ["Injured", "Dying", "You have 0 HP. Damage you take causes 2 Wounds, or 3 if it crits."],
    ["Injured", "Sundered", "The next attack against you ignores armor or Defend. The condition ends on that attack or when you spend an action to clear it."],
    ["Unseen", "Hidden", "You cannot be detected until you move out of cover or attack. That first attack has advantage."],
    ["Unseen", "Invisible", "Your attacks have advantage, and attacks against you have disadvantage."],
    ["Boon", "Blessed", "Your next Primary Die crits on either of its top two results."],
    ["Boon", "Guarded", "The next attack against you has disadvantage or your next save has advantage."],
    ["Boon", "Inspired", "Roll with advantage. The effect ends after one roll unless stated otherwise."],
    ["Boon", "Ethereal", "Non-Ethereal targets do not affect you. Ignore non-Ethereal objects and terrain."],
    ["Minor Status", "Smoldering", "You are primed for other effects for 1 minute. Spend an action to clear it."],
    ["Minor Status", "Charged", "You are primed for other effects for 1 minute. Spend an action to clear it."],
    ["Minor Status", "Distracted", "The target is Engaged or Taunted by an ally, or you are Hidden."]
  ].map(([group, name, text]) => [name, `${group}: ${text}${group === "Incapacitated" ?
    " You cannot act. Attacks against you have advantage, and melee attacks crit on the first roll." : ""}`]);
  blueConditions.unshift(["Engaged", "You are in melee contact with another creature."],
    ["Incapacitated", "You cannot act. Attacks against you have advantage, and melee attacks crit on the first roll."],
    ["Unseen", "You cannot be seen."]);

  const oakSubclass = "Champion of Crimson";
  const oakFeatures = [
    [3, "Blood Arts", "On a weapon hit, put 1 Rite on the enemy. On its next turn, each space it moves or is moved deals 1 damage per Rite, bypassing Defense. On an attack hit, you can also push the target KEY spaces."],
    [3, "Hematologist", "A blood test lasting at least 10 minutes can reveal a curse."],
    [7, "Hemotherapy", "Gain +2 maximum Wounds and recover twice as many Wounds on a Safe Rest. While Bloodied, add 1 to your weapon attacks' Primary Die rolls."],
    [11, "Fatal Strikes", "You have advantage on attacks against enemies with Rites. Apply 2 Rites instead of 1 on a crit."],
    [15, "Crimson Knight", "At the start of your turn, gain temporary HP equal to the Rite damage dealt on your previous turn."]
  ].map(([level, name, description]) => ({ level, name, description, subclass: oakSubclass, page: 8, sourceLabel: oak }));
  const spellthief = "Tools of the Spellthief";
  const spellthiefFeatures = [
    [3, "Mana Thief", "On your first crit each encounter, gain mana equal to the sum of your Sneak Attack dice. Spend it on spells from your chosen school; remaining mana expires at the end of combat."],
    [3, "Spellthief School", "Choose one school. You learn its cantrips and tier 1 spells.", true],
    [3, "Trickster", "Choose one utility spell from your school.", true],
    [7, "Spellthief", "Unlock tier 2 spells in your school and add INT damage to melee attacks."],
    [7, "Trickster (2)", "Choose another utility spell from your school.", true],
    [11, "Spellthief (2)", "Unlock tier 3 spells in your school. Once per encounter, treat a single-target spell as a melee attack, including for Vicious Opportunist."],
    [11, "Trickster (3)", "Choose another utility spell from your school.", true],
    [15, "Spellthief (3)", "Unlock tier 4 spells in your school. After Sneak Attack triggers, the next spell costs one fewer action, to a minimum of one."]
  ].map(([level, name, description, choice]) => ({ level, name, description, choice, subclass: spellthief, page: 8, sourceLabel: oak }));
  const isSpellthief = ({ className, subclass, level }) => className === "The Cheat" && subclass === spellthief && level >= 3;
  const luminary = "Luminary of Faith (story)";
  const illusionist = "Herald of Illusions (story)";
  const scarletSage = "Scarlet Sage (story)";
  const oakStorySubclasses = {
    Shepherd: { name: luminary, page: 9, rows: [
      [3, "Divine Scholar", "Your armor proficiency drops to Cloth, and you lose proficiency with STR weapons."],
      [3, "Prayer", "1 action: Give an ally you can see 1d8 temporary HP."],
      [3, "Miracle", "STR uses per Safe Rest. Free reaction: Change a crit to a miss or a miss to a crit."],
      [3, "Sacred Plea", "Once per Safe Rest, meditate for at least 1 minute to ask for divine guidance."],
      [7, "Nimbus", "A critical Prayer affects every ally."],
      [7, "Divine Companion", "After healing a creature, you may use Prayer on it for free."],
      [11, "Sacred Power", "A Miracle on an ally Empowers their next attack by 10; a Miracle on an enemy Weakens it by 10."],
      [15, "High Celestial", "Sacred Power increases to 20. At Initiative, when first Bloodied, or when reduced to 0 HP, regain a Miracle use. The regained use expires when combat ends."]
    ] },
    Songweaver: { name: illusionist, page: 9, rows: [
      [3, "Dropout", "Choose one of your original schools to give up.", true],
      [3, "Living Illusions", "Gain the Summon school. At Initiative, you may cast Summon Warrior or Summon Ranger for free; normal mana costs apply to upcasting."],
      [3, "Illusory Trick", "Create a Tiny visual illusion for 1 minute or until you make another."],
      [7, "Illusory Tactics", "1 action: Spend an Inspiration use to create either 3 empty spaces of wall (Full Cover) or 9 spaces of difficult terrain within Reach KEY."],
      [7, "TADAH!", "When an enemy kills your summon, you may cast Vicious Mockery on that enemy for free."],
      [11, "HELP!", "When first Bloodied, you may cast Summon Support for free and pay mana to upcast it normally."],
      [15, "Illusionist", "Once per summon, if an enemy kills it, you may summon it again for free at half maximum HP."]
    ] },
    Mage: { name: scarletSage, page: 10, rows: [
      [3, "Scarlet Scholar", "You give up Spellshaper."],
      [3, "Blood Magic", "Learn Blood Mend and choose two more Blood spells.", true],
      [3, "Bloodlines", "Recognize blood relations by sight."],
      [3, "Vitae", "Perform a ritual for at least 10 minutes to appear 10 years older or younger."],
      [7, "Blood Magic (2)", "Blood spells ignore armor. Choose two more Blood spells.", true],
      [11, "Blood Magic (3)", "Double the Range and Reach of Blood spells. Choose two more Blood spells.", true],
      [15, "Blood Magic (4)", "At Initiative, gain WIL + 1d4 Hit Dice until the encounter ends. Choose two more Blood spells.", true]
    ] }
  };
  const bloodSpells = [
    ["Blood Mend", 1, "1 Action", "Single target", "Reach: 3. A willing target spends a Hit Die and heals the result + INT."],
    ["Gore", 1, "1 Action", "Single target", "Range: 6. Damage: 3d6 necrotic. The highest die is primary; on hit, heal its result."],
    ["Vitality Drain", 1, "1 Action", "AoE", "Cone: 3. Damage: 3d6 necrotic. Targets are Poisoned until the end of their next turn."],
    ["False Life", 2, "0 Actions", "Self", "Castable only while Defending. Concentration: Up to 1 minute. Convert half the HP you lost into temporary HP until concentration ends."],
    ["Surge Macabre", 2, "1 Action", "Single target", "Reach: 3. Grant +1 maximum action, double Speed, and 4d6 temporary HP through the end of the target's next turn."],
    ["Bloodbind", 3, "0 Actions", "Special", "Castable only while Defending. The next time this creature attacks you, gain 4d6 temporary HP instead of taking damage."],
    ["Carnage", 3, "1 Action", "AoE", "Reach: 6. Target a Bloodied creature. It and adjacent creatures take 6d6 necrotic; on hit, Blind through the end of their next turn."],
    ["Blood Aegis", 4, "1 Action", "Special", "Concentration: Up to 1 minute. Reach: 3. At the end of each turn, heal 1 HP per creature in reach, or give that healing to an ally in reach."],
    ["Blood Transfer", 4, "1 Action", "Single target", "Reaction when an ally crits: Deal that attack's damage again plus 6d6 to a creature within Reach 6."]
  ].map(([name, hitDieCost, casting_time, tags, description]) => ({ name, hitDieCost, casting_time, tags, description,
    tier: 0, school: "Blood", source: "oak", source_file: "OaksNimbleExpansion1.pdf", pdf_page: 10 }));

  const oakWeapons = [
    ["Nunchucks", "1d4", "STR", "Bludgeoning", "Reach 1, Light, Whirling", 4],
    ["Whip", "1d4", "DEX", "Slashing", "Reach 1, Binding, Light", 8],
    ["Pick", "1d6", "STR", "Piercing", "Reach 1, Vicious", 8],
    ["Flail", "1d6", "STR", "Bludgeoning", "Reach 1, Whirling", 40],
    ["Hook Sword", "1d6", "DEX", "Slashing", "Reach 1, Binding", 60],
    ["Long Whip", "2d4", "DEX", "Slashing", "Reach 2, Binding", 40],
    ["Light Lance", "1d8", "STR", "Piercing", "Reach 2", 40],
    ["Heavy Flail", "1d8", "STR", "Bludgeoning", "Reach 2, Whirling", 60],
    ["Heavy Lance", "1d12", "STR", "Piercing", "Reach 3, Two-handed", 150, 2],
    ["Heavy Whip", "2d6", "DEX", "Slashing", "Reach 2, Two-handed, Binding", 60],
    ["Heavy Rapier", "3d4", "DEX", "Slashing", "Reach 1, Two-handed", 200, 2],
    ["Boomerang", "1d6", "DEX", "Bludgeoning", "Range 8, Light, Homing", 25],
    ["Harpoon", "1d8", "STR", "Piercing", "Range 4, Binding, Homing", 5],
    ["Hand Crossbow", "2d4", "DEX", "Piercing", "Range 8, Light, Load 1 action", 30],
    ["Flintlock", "2d6", "DEX", "Piercing", "Range 4, Light, Load 1 action, Misfire", 500],
    ["Heavy Flintlock", "2d8", "DEX", "Piercing", "Range 4, Load 1 action, Misfire", 1000],
    ["Blunderbuss", "6d4", "DEX", "Piercing", "Range 4, Two-handed, Load 2 actions, Misfire", 2500, 2],
    ["Musket", "6d6", "DEX", "Piercing", "Range 8, Two-handed, Load 2 actions, Misfire", 3000, 2],
    ["Hand Cannon", "8d6", "DEX", "Piercing", "Range 8, Two-handed, Load 3 actions, Misfire", 5000, 3],
    ["Magnum", "2d8", "DEX", "Piercing", "Range 4, Capacity 6, Load 3 actions, Misfire", 20000],
    ["Rifle", "6d6", "DEX", "Piercing", "Range 8, Two-handed, Capacity 4, Load 4 actions, Misfire", 50000, 2]
  ];
  const oakWearables = [
    ["shield", "Parrying Dagger", [1], 5, "Dagger"],
    ["shield", "Wooden Shield", [3], 20, "Shield", 1],
    ["shield", "Fencing Buckler", [1, "DEX", 2], 200, "Shield"],
    ["shield", "Iron Kite Shield", [5], 400, "Shield", 2],
    ["shield", "Bastion Shield", [10], 12000, "Shield", 4, -1],
    ["armor", "Heavy Garb", [4, "DEX"], 800, "Cloth", 2],
    ["armor", "Kraken Leather", [8, "DEX"], 10000, "Leather", 3],
    ["armor", "Iron Mail", [8, "DEX", 2], 40, "Mail"],
    ["armor", "Steel Plate", [12], 100, "Plate"],
    ["armor", "Impenetrable Plate", [26], 8000, "Plate", 5, -1]
  ];
  const oakItems = [
    ["Maladorous Essence", "5 sp", "Common", "For 1 minute the strong odor can attract or repel creatures with a keen sense of smell."],
    ["Invisible Ink", "1 gp", "Common", "Marks on an object are visible only to allies of the person who applied the ink."],
    ["Alter Voice", "50 gp", "Common", "The drinker controls their voice pitch and accent for 1 minute."],
    ["Interactive Gel", "50 gp", "Uncommon", "On impact, the gel operates the mechanism it hits, such as a lock or lever."],
    ["Water Paste", "150 gp", "Uncommon", "The drinker can breathe underwater and gains a swimming Speed for 1 minute."],
    ["Alchemical Silencer", "200 gp", "Uncommon", "Coated items make almost no noise for 1 minute."],
    ["Arcane Flask", "250 gp", "Uncommon", "The drinker gains +2 maximum mana until their next Safe Rest."],
    ["Truth Serum", "250 gp", "Rare", "The drinker makes a STR save. On failure, they cannot lie for 1 minute."],
    ["Speedy Essence", "500 gp", "Rare", "The drinker gains +2 Speed for 1 minute."],
    ["Reduction Flask", "600 gp", "Rare", "A coated creature or object becomes Tiny for 1 minute."],
    ["Philter of Skill", "800 gp", "Rare", "The drinker has advantage on skill checks for 1 minute."],
    ["Alchemist Air", "500 gp", "Rare", "The drinker gains a flying Speed of 8 for 1 minute."],
    ["Philtre of Memories", "3,000 gp", "Legendary", "The drinker forgets the previous 24 hours."],
    ["Elixir of Recovery", "5,000 gp", "Legendary", "The drinker gains the effects of a Safe Rest 1 hour after drinking."],
    ["Mutagen of Dragonform", "10,000 gp", "Legendary", "The drinker gains the effects of Dragonform for 10 minutes."]
  ];
  const oakEquipment = Object.fromEntries([
    ...oakWeapons.map(([name, dice, stat, damageType, traits, price, strength]) =>
      [name, { kind: "weapon", stats: [dice, stat, traits], damageType, price: `${price} gp`, strength, page: 5 }]),
    ...oakWearables.map(([kind, name, stats, price, type, strength, speed]) =>
      [name, { kind, stats, type, price: `${price} gp`, strength, speed, page: 6 }]),
    ...oakItems.map(([name, price, type, text]) => [name, { kind: "item", type, price, text, page: 7 }])
  ]);
  const oakTraits = {
    Binding: "Use the weapon to Restrain under the Grappling rules, or choose to Restrain instead on a crit.",
    Capacity: "Number of shots the weapon holds before you have to load it.",
    Homing: "The weapon returns to you after you throw it.",
    Misfire: "A 1 on the Primary Die misses and jams the weapon. Pay its loading cost twice to fire again.",
    Whirling: "If you have not moved this round, add your damage modifier a second time."
  };

  function sourceLabel(source) {
    if (source === blue || source === "blue") return "Blue";
    if (source === oak || source === "oak") return "Oak";
    return "";
  }

  const api = { blue, oak, sourceLabel, blueAncestries, blueBackgrounds, blueConditions, oakSubclass, oakFeatures, spellthief, spellthiefFeatures,
    oakStorySubclasses, luminary, illusionist, scarletSage, bloodSpells,
    isSpellthief, oakEquipment, oakTraits };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.NimbleHomebrew = api;
})(globalThis);
