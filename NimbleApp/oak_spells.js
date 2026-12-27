(function (root) {
  "use strict";

  const recharge = "Once per week: After casting, this spell is unavailable until you complete one week of Safe Rest.";
  const groups = [
    ["Astral", 12, [
      ["Shooting Star", 0, "1+ Actions (max 3)", "Single target", "Range: 8. Damage: 1d8 radiant. Each extra action adds one damage die. High levels: +4 damage per five levels."],
      ["Cosmic Alignment", 0, "1 Action", "Self", "Concentration: Up to 1 minute. Gain +1 Speed, plus another +1 per five levels."],
      ["Bright Mark", 1, "2 Actions", "Single target", "Range: 8. Damage: 2d4 radiant. On hit: The target is Vulnerable to the next attack against it. Upcast: Roll with advantage."],
      ["Astral Guard", 1, "0 Actions", "Self", "Castable only while Defending or when an ally Defends. Gain resistance to the triggering attack. For 1 extra mana, grant the resistance to an ally within Reach 2 instead. Upcast: +2 Reach."],
      ["Cosmic Flash", 2, "2 Actions", "AoE", "Cone 3. Damage: 1d20 radiant. On hit: The target is Vulnerable to the next attack against it. Upcast: +2 Range or roll with advantage."],
      ["Dazzle", 3, "2 Actions", "Single target", "Range: 6. Damage: 4d10+10 radiant. On hit: Blind the target through the end of its next turn. Upcast: +10 damage."],
      ["Starquake", 4, "2 Actions", "AoE", "Line: 4. Damage: 1d20+10 radiant. Repeat the effect from the endpoint of the line. Upcast: +5 damage."],
      ["Cosmic Dust", 5, "3 Actions", "Multiple targets", "Reach: 6. Roll 2d20 and assign the dice among targets in reach. Use each assigned result to heal that much HP or deal that much radiant damage. Upcast: +1 Reach or one more die."],
      ["Supernova", 7, "3 Actions", "AoE", "Reach: 4. Each other creature makes a STR save. Failure: d66 force damage and pull 2 spaces toward you. Success: Half damage. Upcast: +1 Reach or roll with advantage."],
      ["Astro", 9, "3 Actions", "AoE", "Casting consumes a meteorite valued at 5,000 gp. Concentration: Up to 1 minute. Create a Medium living star beside you. At the end of each of your turns, either move it in a straight line at its Speed (initially 4), dealing d44 radiant to targets in its path, or grow it one size (up to Huge), add 2 Speed (up to 8), and step its die from d44 to d66 to d88."]
    ]],
    ["Crystal", 13, [
      ["Force Fragments", 0, "1 Action", "Single target", "Range: 12. Damage: 2d4 force. On crit: Cast it again as a free action. Recasts are not disadvantaged by Rushed Attacks. High levels: +4 damage per five levels."],
      ["Barrier Bash", 0, "2 Actions", "AoE", "Line: 3. Damage: 2d4 force. On hit: Push the target 1 space to either side. High levels: +4 damage per five levels."],
      ["Force Weapon", 1, "Free Action", "Special", "Concentration: Up to 1 minute. Create a melee weapon of your choice that deals force damage. Upcast: Create one more weapon."],
      ["Force Fence", 1, "1 Action", "AoE", "Reach: 4. Create a barrier across 3 connected spaces, tall enough to cover Large creatures. A segment breaks when damaged. Upcast: +1 Reach or +3 spaces."],
      ["Crystalline Armor", 2, "1 Action", "AoE", "Concentration: Up to 1 minute. Reach: 1. Grant +2 Defense to yourself and KEY allies in reach. Spend +1 mana to cast when it is not your turn. Upcast: +1 Reach or +2 Defense.", 1],
      ["Force Crash", 3, "3 Actions", "AoE", "Reach: 8. Enemies in a 4×4 area make a DEX save against 4d4+10 force damage, taking half on a success. Upcast: +12 damage."],
      ["Crystal Clear", 4, "1 Action", "AoE", "Reach: 3. Allies in reach clear one negative condition. Enemies are Blinded through the end of their next turn. Upcast: +1 Reach."],
      ["Intertwine", 5, "2 Actions", "AoE", "Reach: 8. Link four points in reach for 1 minute. An ally next to one of the points can teleport to another for free."],
      ["Endless Fragments", 8, "2 Actions", "Self", "Range: 12. Damage: d44 force. If any die rolls its maximum, recast as a free action without spending mana. Recasts are not disadvantaged by Rushed Attacks."],
      ["Protective Field", 9, "3 Actions", "AoE", `Concentration: Up to 1 minute. Reach: 8. Enclose an area up to 8×8 in an indestructible barrier. Nothing inside can be affected or damaged from outside. ${recharge}`]
    ]],
    ["Sand", 14, [
      ["Pocket Sand", 0, "1 Action", "Single target", "Reach: 4. Damage: 1d6 piercing, ignoring Defense. On hit: Move the target 1 space away from you. High levels: +2 damage per five levels."],
      ["Sandblast", 0, "1 Action", "Multiple targets", "Reach: 6. Target only Dusted creatures, clearing Dusted. Damage: 4d6 slashing; an ally gets 2d6 temporary HP instead. Each additional target costs 1 mana. High levels: +6 damage or temporary HP per five levels."],
      ["Sandstone", 1, "2 Actions", "Multiple targets", "Reach: 8. Damage: 3d6 bludgeoning. On hit: A pillar pushes the target 1 space sideways and applies Dusted to adjacent creatures. Damage destroys the pillar. Upcast: +1 target."],
      ["Conviction", 2, "1 Action", "Multiple targets", "Reach: 8. Clear Dusted from the target and apply Blinded and Restrained until it escapes. Target must be Dusted. Upcast: +1 target."],
      ["Desert", 2, "2 Actions", "AoE", "Concentration: Up to 1 minute. Reach: 8. Scatter the ground across 16 connected spaces. Creatures there when cast, or that lie Prone there, become Dusted. Upcast: +5 spaces."],
      ["Shifting Dune", 3, "2 Actions", "AoE", "Line: 8. Creatures make a DEX save against 4d6+6 bludgeoning and Dusted. A success halves damage and prevents Dusted. Upcast: +1 width."],
      ["Quicksand", 4, "3 Actions", "AoE", "Reach: 6. Enemies in a 2×2 area make a DEX save. Failure: 6d6 bludgeoning and Restrained through the end of their next turn. Success: Half damage and Prone. Upcast: +2 Reach and +1 area."],
      ["Mirage", 5, "0 Actions", "Self", "Castable only while Defending. The triggering attack misses and the attacker becomes Blinded."],
      ["Sarcophagus", 6, "2 Actions", "Multiple targets", "Range: 8. Target only Dusted creatures, clearing Dusted. Damage: d66+30. On hit: Apply Dazed. Upcast: +1 target."],
      ["Sandstorm", 9, "3 Actions", "AoE", `Concentration: Up to 1 minute. Reach: 12. A creature that starts its turn in reach becomes Dusted. At the end of your turn, apply Sandblast in reach, ignoring Defense. ${recharge}`]
    ]],
    ["Smoke", 15, [
      ["Rapid Smokes", 0, "1 Action", "Single target", "Range: 8. Damage: 1d8. Teleport KEY spaces. High levels: Add 4 damage."],
      ["Death’s Breath", 0, "2 Actions", "AoE", "Cone 3. Deal 1d8 damage and apply Slowed. High levels: Add 4 damage."],
      ["Heavy Gas", 1, "2 Actions", "Single target", "Range: 8. Damage: 4d8. On hit: Apply Slowed to the target and adjacent creatures. Upcast: +2 Range or +8 damage."],
      ["Fume Mark", 2, "1 Action", "Single target", "Range: 8. Damage: 1d8+8. Once per casting, spend 1 action to teleport to the target. Upcast: +2 Range or +8 damage."],
      ["Gaseous Cover", 2, "2 Actions", "AoE", "Reach: 2. Raise cover in reach until your next turn starts. You can cast this as a reaction for 1 extra mana. Upcast: +1 Reach.", 1],
      ["Smoke Scatter", 3, "2 Actions", "AoE", "Reach: 8. Choose KEY creatures in reach. Those that fail a WIL save teleport to safe, empty spaces in reach. Upcast: +2 Reach."],
      ["Blurry Haze", 4, "2 Actions", "Self", "Concentration: Up to 1 minute. Attacks against you roll with disadvantage and also miss on a 2."],
      ["Phasing Smoke", 5, "2 Actions", "AoE", "Line: 8. Deal 2d8+20 damage and apply Slowed. You may teleport to the line’s endpoint. Upcast: +4 damage."],
      ["Suffocating Cloud", 6, "3 Actions", "Single target", "Concentration: Up to 1 minute. Reach: 8. Fill 24 connected spaces with smoke. Creatures in the cloud count as Poisoned and take 1d8 damage per smoky space they touch. Upcast: +4 spaces."],
      ["Endless Fumes", 8, "3 Actions", "AoE", "Cone 8. Deal d88 damage and apply Slowed. High levels: Add 16 damage."]
    ]],
    ["Summon", 16, [
      ["Flyby", 0, "1 Action", "Single target", "Range: 8. Damage: 1d8. On hit: Also damage one creature adjacent to the target. High levels: +4 damage per five levels."],
      ["Ram", 0, "1 Action", "Single target", "Reach: 3. Damage: 1d12. On crit: Apply Prone. High levels: +6 damage per five levels."],
      ["Summon Warrior", 1, "2 Actions", "Special", "Concentration: Up to 1 minute. Reach: 2. Summon a Small or Medium ally with 5 × KEY HP. Adjacent allies attack with advantage. Strike: 1d6+KEY. Upcast: +10 HP, and increase the die size by one step, up to d12."],
      ["Summon Ranger", 1, "2 Actions", "Special", "Concentration: Up to 1 minute. Reach: 2. Summon a Small or Medium ally with 3 × KEY HP. Throw: Range 4, 1d4+KEY. Double the range if the ranger does not move on its turn. Upcast: +5 HP, and increase the die size by one step, up to d12."],
      ["Summon Annoyance", 2, "2 Actions", "Multiple targets", "Reach: 6. Damage: 1d6. A Tiny creature appears on an enemy; repeat the damage each turn until it misses. Upcast: +1 target."],
      ["Summon Support", 3, "2 Actions", "Single target", "Reach: 4. A Small summon aids a creature in reach, granting it 20 temporary HP. Upcast: +1 Reach."],
      ["Summon Hoard", 4, "3 Actions", "Special", "Concentration: Up to 1 minute. Reach: 2. Summon 10 Small or Medium minions. Their strike deals 1d6 under the minion rules. Upcast: +1 minion."],
      ["Summon Guardian", 5, "2 Actions", "Special", "Concentration: Up to 1 minute. Reach: 2. Summon a Medium or Large ally with 10 × KEY HP that provides full cover. Bash: 2d8+20; on hit, Grapple. Upcast: +20 HP, and increase the die size by one step, up to d12."],
      ["Summon Swarm", 6, "2 Actions", "AoE", "Reach: 4. Enemies in reach take 4d6 damage. Any die that rolls its maximum makes the hit a crit. On crit: Apply Dazed."],
      ["Summon Monster", 7, "3 Actions", "Special", "Reach: 2. A Huge ally with 25 × KEY HP stays for 1 minute. Destroy: Reach 3, 4d6+LVL; on hit, Grapple. Shred: d66 to up to two Grappled enemies. Each turn, roll a d20; on a miss, hand control to the GM. Upcast: +25 HP and skip that control roll."]
    ]],
    ["Water", 17, [
      ["Water Pistol", 0, "1+ Actions (max 3)", "Multiple targets", "Reach: 3. Damage: 1d6 bludgeoning. Each extra action adds one target in reach. High levels: +3 damage per five levels."],
      ["Vortex Lash", 0, "2+ Actions (max 4)", "Single target", "Reach: 1. Damage: 2d12 slashing. On hit: Apply Soaked. Each extra action adds +1 Reach. High levels: +6 damage per five levels."],
      ["Rain", 1, "2+ Actions (max 3)", "AoE", "Reach: 6. Rain on six connected spaces deals KEY ice damage and applies Soaked. The extra action adds +1 area or +2 Reach. Upcast: +1 area or +2 Reach."],
      ["Defensive Torrent", 1, "1 Action", "Single target", "Concentration: 1 minute. A creature you touch gains Soaked and +6 Defense, and takes disadvantage on one DEX save. At 4+ mana, add another +6 Defense (+12 total). Upcast: +4 Reach."],
      ["Clashing Tide", 2, "1+ Actions (max 6)", "AoE", "Line: 6. Damage: 1d12+12 bludgeoning. Apply Soaked and move creatures 1 space away. Each extra action adds one damage die. Upcast: +2 Reach or +1 width."],
      ["Geyser", 3, "1+ Actions (max 6)", "AoE", "Reach: 6. Creatures in a 2×2 area take 1d12 fire damage. Fog fills that area through the end of your next turn. Each extra action adds +1 area. Upcast: Add one damage die."],
      ["Whirlpool", 4, "1+ Actions (max 3)", "AoE", "Reach: 2. Other creatures make a STR save against 2d12+12 slashing and Prone. Success halves damage and prevents Prone. Soaked creatures save with disadvantage. Each extra action adds +2 Reach. Upcast: +1 Reach or +6 damage."],
      ["Imprisoning Wave", 5, "3+ Actions (max 6)", "Single target", "Reach: 3. On a failed DEX save, deal 2d12+12 force and apply Soaked and Incapacitated through the end of the target's next turn. Success: Half damage. Each extra action adds +12 damage. Upcast: +1 Reach."],
      ["Cascade", 6, "2 Actions", "Special", "Reach: 6. Create a Huge-height wall of water in 12 connected spaces. Ranged attacks across it have disadvantage. A creature crossing it falls Prone on a failed STR save. Upcast: +2 Reach."],
      ["Flood", 7, "3 Actions", "AoE", "Concentration: Up to 1 minute. Reach: 12. Fill a 10×10 area with shallow water. Creatures entering become Soaked. While you are inside, your Water spells gain the benefits of three extra actions."]
    ]]
  ];
  const additional = [
    ["Fire", "Blazing Breath", 2, "2 Actions", "AoE", "Cone 4. Damage: 2d10. Apply Smoldering. Upcast: +5 damage."],
    ["Ice", "Heavy Hail", 1, "1+ Actions (max 2)", "Single target", "Reach: 8. Damage: 2d6. If any die rolls its maximum, the target falls Prone. Spend an extra action to add two dice. Upcast: +1 Reach."],
    ["Lightning", "Short Circuit", 2, "3 Actions", "AoE", "Reach: 3. Damage: 4d8. You take damage equal to the lowest damage die and become Charged. Upcast: +1 Reach."],
    ["Wind", "Airborne", 2, "2 Actions", "Single target", "Reach: 6. Move the target 1d4+KEY spaces. Costs only 1 action if the target is an ally. Upcast: Roll with advantage."],
    ["Radiant", "Sacred Flares", 2, "2 Actions", "AoE", "Reach: 4. KEY creatures in reach take 2d6 damage, ignoring Defense. Upcast: +2 Reach or one more damage die."],
    ["Necrotic", "Bewitch", 1, "2 Actions", "Single target", "Reach: 3. Damage: 1d20. On hit: Apply Poisoned through the end of the target's next turn. Upcast: Roll with advantage."]
  ];
  const utilities = [
    ["Astral", "Guidance", "1 hour", "Estimate your current position or learn the cardinal direction of a location you name."],
    ["Astral", "Fireworks", "1 Action", "Range: 12. Create a bright, loud distraction for 10 seconds."],
    ["Astral", "Ultraviolet", "1 hour", "Create a tiny star that lasts while you hold it. Its dim glow reveals traces of magic and things normally invisible."],
    ["Crystal", "Spyglass", "1 Action", "For 1 minute, make a Small or smaller opaque object transparent."],
    ["Crystal", "Transparency", "1 Action", "Touch a creature or object to make it invisible until it moves."],
    ["Crystal", "Wordless Barrier", "1 hour", "Concentration: Up to 10 minutes. Enclose an area up to 5×5 in a barrier. Sound cannot be made or heard inside."],
    ["Sand", "Detritus", "1 Action", "Touch a simple tool or mechanism and make it jam or malfunction for 1 minute."],
    ["Sand", "Dustform", "1 minute", "Turn yourself into living sand for up to 10 minutes."],
    ["Sand", "Sandbox", "1 minute", "Create a simple, functional but fragile Tiny object in a shape you choose."],
    ["Smoke", "Smoke Signal", "1 minute", "Shape a plume of smoke large enough to spot from the horizon."],
    ["Smoke", "Familiar Smell", "1 Action", "Reach: 8. Produce a scent of your choice."],
    ["Smoke", "Darkness", "1 minute", "Reach: 8. Shroud 20 spaces in smoke that conceals everything inside, including light."],
    ["Summon", "Summon Mount", "1 minute", "Reach: 2. Summon a Medium or Large creature that helps you travel for up to 1 hour."],
    ["Summon", "Summon Scout", "1 minute", "Reach: 2. Summon a Tiny or Small creature to perform one task a trained pet could do."],
    ["Summon", "Summon Tracker", "1 Action", "Reach: 2. Summon a Tiny creature that holds onto an object or creature you touch for 10 minutes."],
    ["Water", "Water Play", "1 Action", "Create up to one pool of fresh or salt water, or manipulate up to one pool that already exists."],
    ["Water", "Lunar Blessing", "1 minute", "For 1 hour, a creature you touch can either walk on water or breathe underwater and gain a swimming Speed."],
    ["Water", "Forecast", "1 hour", "Within a mile, disperse bad weather or create clouds, mist, rain, or snow. The change lasts one day."]
  ];
  const reflavor = "Work with the GM to match damage to your theme. Stick with one type for a consistent feel, or, with GM approval, roll a d10: bludgeoning, piercing, slashing, fire, ice, lightning, radiant, necrotic, force, poison, in that order.";
  const schoolNotes = {
    Sand: "Dusted: If an ally applied it, ignore difficult terrain. If an enemy applied it, you are Slowed. Becoming Soaked ends Dusted.",
    Smoke: `Choose what your smoke looks like or where it comes from. ${reflavor} Teleporting does not count as movement.`,
    Water: "Soaked: Ends Dusted and Smoldering. You are Vulnerable to Lightning damage; taking it ends Soaked.",
    Summon: `Restricted: Choose this school only through a feature that explicitly grants it. Summons are allies, obey your commands, and act immediately after you under the standard monster rules. Choose what your summons look like. ${reflavor}`
  };
  function spell(school, pdf_page, [name, tier, casting_time, tags, description, reactionMana], is_utility = false) {
    return { name, school, tier, casting_time, tags, description, is_utility, is_secret: false,
      source: "oak", source_file: "OaksNimbleExpansion1.pdf", pdf_page, reactionMana };
  }
  const spells = [
    ...groups.flatMap(([school, page, entries]) => entries.map((entry) => spell(school, page, entry))),
    ...additional.map(([school, ...entry]) => spell(school, 18, entry)),
    ...utilities.map(([school, name, time, text]) => spell(school, 19, [name, 0, time, "", text], true))
  ];
  const secretSpells = [
    ["Astral", "Starry Night", 1, "3 Actions", "", "Fill a completely dark room with starlike lights for one minute."],
    ["Crystal", "Fragments of Time", 9, "1 hour", "", "Break a costly crystal. Anyone looking into its pieces can glimpse possible outcomes in the near future."],
    ["Sand", "Sand Clone", 9, "1 hour", "", "Touch a creature to create a sand duplicate with its equipment and capabilities. The duplicate and anything it leaves behind disappear when it takes damage or you make another clone."],
    ["Smoke", "Smoke Stretch", 3, "1 minute", "", "Extend your body throughout one connected cloud of smoke. Return to your usual form when you leave it."],
    ["Summon", "Summon Flyer", 3, "1 hour", "", "Reach: 2. Summon a Medium or Large flying companion to help you travel for up to an hour."],
    ["Water", "Drown", 8, "3 Actions", "Single target", "Reach: 4. The target repeats a STR save until it succeeds, taking one Wound for each failure."],
    ["Water", "Sink", 2, "3 Actions", "AoE", "Enemies within Reach 4 fall Prone on a failed STR save. Soaked enemies roll with disadvantage."]
  ].map(([school, ...entry]) => ({ ...spell(school, 18, entry), is_secret: true }));
  const api = { spells, secretSpells, schools: groups.map(([school]) => school), schoolNotes, selectableSchools: groups.map(([school]) => school).filter((school) => school !== "Summon") };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.NimbleOakSpells = api;
})(globalThis);
