(function (root, factory) {
  if (typeof module !== "undefined" && module.exports) module.exports = factory();
  else root.NimbleBlueSubclasses = factory();
})(globalThis, function () {
  "use strict";

  const sourceLabel = "Blue's Codex";
  const classes = {};
  const coreChoices = [
    ["Savage Arsenal", "Savage Arsenal"],
    ["Underhanded Abilities", "Underhanded Ability"],
    ["Commander’s Orders", "Commander’s Orders"],
    ["Combat Tactics", "Fit for Any Battlefield"],
    ["Weapon Mastery", "Weapon Mastery"],
    ["Thrill of the Hunt", "Thrill of the Hunt"],
    ["Spellshaper", "Spellshaper"],
    ["Sacred Decrees", "Sacred Decree"],
    ["Lesser Invocations", "Lesser Invocations"],
    ["Greater Invocations", "Invocations"],
    ["Sacred Graces", "Sacred Grace"],
    ["Lyrical Weaponry", "Lyrical Weaponry"],
    ["People Person", "A “People“ Person"],
    ["Chimeric Boons", "Chimeric Boon"]
  ];

  function forms(level, page, entries) {
    return entries.map(([name, description]) => {
      const match = /^(Sho|Ga|Advanced|De|Yoi)(?:, (\d+)(?:-Action (Reaction)| Actions?)\b|:)/.exec(description);
      if (!match) return [level, name, description, null, page];
      const [, rank, actions, reaction] = match;
      const burstCost = { Sho: 0, Ga: 1, Advanced: 2, De: 2, Yoi: 3 }[rank];
      const activation = actions ? `${actions} ${actions === "1" ? "Action" : "Actions"}${reaction ? " Reaction" : ""}` : "";
      return [level, name, description, null, page, { formRank: rank, burstCost, activation }];
    });
  }

  function add(className, subclass, page, rows, catalogs = {}) {
    const data = classes[className] ||= { subclasses: [], features: [] };
    data.subclasses.push(subclass);
    for (const [level, name, description, catalog, citation = page, timing] of rows) {
      const extendsChoice = catalog && coreChoices.find(([suffix]) => catalog.endsWith(` ${suffix}`))?.[1];
      data.features.push({ level, name, description, subclass, page: citation, sourceLabel,
        ...timing,
        ...(catalog ? { choice: true, catalog } : {}),
        ...(extendsChoice ? { extendsChoice } : {}) });
    }
    for (const [catalog, options] of Object.entries(catalogs)) {
      (data.catalogs ||= {})[catalog] = options.map(([name, description, citation = page, label = sourceLabel]) =>
        ({ name, description, page: citation, sourceLabel: label }));
    }
  }

  add("Berserker", "Path of the Cinderheart", 64, [
    [3, "Immolating Fury", "On entering Rage, take STR Fire damage to become Ablaze until Rage ends or you dismiss it. After your first turn, take STR Fire at each turn start; Fury Dice each add 1 damage and deal Fire. At each turn end, enemies in Reach 1 take KEY armor-ignoring Fire damage."],
    [3, "Heat of the Soul", "Instead of the normal That All You Got?! effect, deal STR+DEX Fire per Fury Die spent to enemies in Burst 1, ignoring armor."],
    [3, "Cinderheart Arsenal", "Add these options to Savage Arsenal; this grants no extra selection.", "Cinderheart Savage Arsenal"],
    [7, "Blaze Breaker", "1 Action, Cone 3: spend one or more Fury Dice. Creatures save DEX for half of the sum rolled + KEY Fire damage. The area burns for 1 minute; entering a space deals KEY Fire."],
    [11, "King of Fires", "Resist Fire; while Ablaze, further reduce Fire damage taken by STR. Your aura and Blaze Breaker inflict Smoldering on enemies they damage."],
    [15, "Flames of War", "Increase your Fury Die maximum by 2 while Ablaze."]
  ], {
    "Cinderheart Savage Arsenal": [
      ["Flaming Heart", "Entering Rage or gaining a Fury Die deals STR Fire to enemies in Reach 1."],
      ["Scorched Earth", "While Raging, each space you enter burns for 1 round. Creatures entering it take DEX Fire."],
      ["Burn Together", "Gaining a Wound deals 2d10 Fire to enemies in Burst 1."],
      ["Last Blaze", "Free Action: end Rage and sacrifice HP; adjacent enemies take that much armor-ignoring Fire damage."],
      ["Cleansing Fire", "Once per encounter when you take Fire damage, you may clear one negative condition other than a Wound."],
      ["Phoenix Rising", "Return to life 1d4 days after death, at most once in 30 days."]
    ]
  });

  add("Berserker", "Path of the Lycan", 66, [
    [3, "Lycan Fury", "Rage transforms you into a hybrid for its duration. You cannot wield weapons; you are proficient with Bite (1d10+STR) and Claws (1d8+STR), gain DEX Speed, and That All You Got?! becomes 2×STR+DEX per Fury Die spent. Reskin the attacks without altering dice; ask the GM about swimming or flight, not extra damage or traits."],
    [3, "Predator’s Senses", "See in darkness and roll Perception (WIL) with advantage to detect creatures by sight, sound, or scent."],
    [3, "Beast Form", "Free Action: take your curse's animal shape. Gain Lycan Fury's benefits, but no other Rage benefits; you cannot speak, use hands, or act beyond that animal's abilities."],
    [3, "Lust of the Hunt (optional)", "At each Raging turn start, save WIL DC 10 or lose control (automatic failure in full moonlight): until you save, stay transformed, approach the nearest sensed creature prioritizing injured creatures, and spend remaining actions melee attacking reachable creatures with the most missing HP. Full moonlight also forces WIL DC 20: failure forces uncontrolled Rage until dawn; success grants 24 hours of immunity. Beast Form automatically passes these saves."],
    [7, "Feral Pounce", "While Raging, moving at least 3 spaces adds LVL damage to your next attack. Spend a Fury Die to knock its target Prone if Large or smaller."],
    [11, "Lunar Regeneration", "While Bloodied, recover STR HP at each turn start."],
    [15, "Apex Lycan", "Add one damage die to your natural weapons."],
    [15, "Howl in the Night", "1 Action and one Fury Die, Burst 3: enemies save WIL or become Frightened of you for 1 turn. When attacking a target Frightened of you, maximize two of your Fury Dice."]
  ]);

  add("Berserker", "Path of the Skald", 68, [
    [3, "Battle Hymn", "During Rage, allies in Burst 4 gain advantage on STR saves and saves against Frightened or Taunted. When entering Rage, spend one Fury Die for a verse that affects allies starting or entering the Burst on their turn before your next turn: Violence adds the roll to the next attack, spell or ability's damage, healing or temp HP; Pride grants that much Armor for 1 round; Survival grants half the roll in temp HP."],
    [3, "Storyteller", "Use STR instead of WIL to tell stories of battle, victories, or similar deeds."],
    [3, "Skald Arsenal", "Add these options to Savage Arsenal; this grants no extra selection.", "Skald Savage Arsenal"],
    [7, "Boltering Howl", "Reaction when an ally in Reach 4 is attacked: use That All You Got?! on them instead of yourself."],
    [11, "Saga of Battles", "Battle Hymn can spend two Fury Dice on the same verse or different verses. While Raging, allies starting their turn in Burst 4 gain +2 Speed."],
    [15, "Warrior Poet", "Once per turn, when an ally in the Battle Hymn area deals damage, you may roll a Fury Die."]
  ], {
    "Skald Savage Arsenal": [
      ["Thunderous Bellow", "On entering Rage, enemies in Burst 1 take STR Thunder damage; push Large or smaller targets 1 space away."],
      ["Brothers in Blood", "When you gain a Wound, let an ally in Range 4 Move immediately for free and grant them STR temp HP for 1 round."],
      ["War Chant", "While Raging, spend a Fury Die on a weapon hit to bypass its Rushed Attack penalty."],
      ["Deafening Rebuke", "Reaction when expending Fury Dice on That All You Got?!: an attacker within Range 4 takes Thunder damage equal to the highest die rolled."]
    ]
  });

  add("The Cheat", "Tools of the Deadeye", 70, [
    [3, "Master Thrower", "Vicious Opportunist also works with thrown weapons against Distracted targets. Increase thrown weapon Reach by 4 and draw or stow daggers and improvised weapons freely."],
    [3, "Improviser", "Throw hand-sized dangerous objects as Light, Thrown weapons for 1d4+DEX. You have at least 2×LVL usable objects within reach."],
    [3, "Deadeye Tricks", "Add these options to Underhanded Ability; this grants no extra selection.", "Deadeye Underhanded Abilities"],
    [7, "Ricochet Shot", "INT uses per Safe Rest: after a thrown weapon hit, a second target within Range 4 of the first takes your Sneak Attack dice in damage."],
    [11, "Interceptive Shot", "INT uses per Safe Rest. Reaction when a ranged weapon attacks an ally in Range 8: impose disadvantage. If it misses, make a free thrown weapon attack if the attacker is in range."],
    [15, "Impossible Angle", "Once per Field Rest, 1 Action: make an advantaged thrown attack against a known target in Range 8 regardless of cover. On hit, add maximum Sneak Attack damage to weapon damage."]
  ], {
    "Deadeye Underhanded Abilities": [
      ["Grappling Hook!", "1 Action: tether up to 12 spaces, leaving a rope allies can traverse for 1 Action."],
      ["Hamstringer", "On a Sneak Attack hit, omit half your Sneak Attack dice (round down) to set target Speed to 0 for 1 turn."],
      ["Press the Advantage", "Hitting a Distracted target lets you immediately attack that target again for free."],
      ["Temple Strike", "On a Sneak Attack hit, omit half your Sneak Attack dice (round down) to Blind, Stun and Deafen the target for 2 turns."]
    ]
  });

  add("The Cheat", "Tools of the Wraith", 72, [
    [3, "Time to Practice", "Lose all Core Underhanded Ability selections. The accompanying options are listed for reference; this subclass does not gain a selection."],
    [3, "Dusk Magic (1)", "Learn Spell Magick, two additional cantrips and one tier 1 spell from Illusion or Shadow (you can mix schools). Substitute INT for KEY in known spells. Spell crits do not trigger Sneak Attack. Maximum mana is INT+LVL/2; refill on a Safe Rest."],
    [3, "Eyes of Darkness", "See in darkness while you have at least 1 mana."],
    [7, "Dusk Magic (2)", "Learn the remaining Illusion and Shadow cantrips, the other tier 1 spell, one tier 2 spell from either school, and one Utility Spell."],
    [7, "Who Did That?", "INT uses per Safe Rest: cast a cantrip without speech, gestures, free hand, or focus; the cast is hidden until its effect."],
    [11, "Dusk Magic (3)", "Learn the remaining Illusion/Shadow tier 2 spell and one Utility Spell."],
    [11, "Dusk Step", "When moving, spend 2 mana to teleport up to your Speed instead; this costs nothing when in shadow."],
    [15, "Dusk Magic (4)", "Learn one Illusion or Shadow tier 3 spell and one Utility Spell."],
    [15, "Rending Shade", "INT uses per Safe Rest: add Sneak Attack dice to a spell that would critically hit."]
  ], {
    "Wraith Underhanded Abilities (reference only)": [
      ["Never Really There", "Reaction when targeted by a melee attack: teleport half your Speed; the attack misses if you leave its Reach."],
      ["Ledgermain", "On a melee hit, forgo damage to steal an easily accessible Small or Tiny object from the target."],
      ["Sudden Opportunity", "Once per turn when an ally within Range 6 crits, make a free DEX weapon attack with advantage against that target."],
      ["Are You Sure About That?", "When a creature fails to see you or catch you lying, subtract 1 from its next roll."]
    ]
  });

  add("The Cheat", "Tools of the Shifter", 74, [
    [3, "Cheater’s Shift", "1 Action, INT charges per Safe Rest: take harmless beast form and speak with animals. Revert at 0 HP or freely on your turn. In Tiny form, attacks against you have disadvantage, but any damage ends the form."],
    [3, "Shifter Tricks", "Add these options to Underhanded Ability; this grants no extra selection.", "Shifter Underhanded Abilities"],
    [7, "Sneaky Beast", "Cheater’s Shift unlocks the Small/Medium Sneaky Direbeast: +DEX Speed and Armor, Quick Footed, and Swipe (1 Action, 1d4+DEX; on a crit you may forgo damage to steal an easily accessible Small or Tiny object). Enemy spaces do not count as Slowed Terrain for you, and moving through a Large or smaller enemy Distracts it."],
    [11, "Cheater’s Evolution", "Choose one Core Stormshifter Chimeric Boon; you can add it to your Sneaky Beast form when you shift.", "Chimeric Boon"],
    [15, "Hidden Predator", "Once per encounter after leaving Beastshift, make a free melee attack against a target treated as Distracted. On hit, maximize Sneak Attack dice."]
  ], {
    "Shifter Underhanded Abilities": [
      ["Pocket Critter", "1 Action, Reach 2: toss a pocket critter to Distract and Slow the target for 1 turn."],
      ["Roguish Charm", "1 Action: Influence DC 15 charms a creature for 1 hour as a friendly acquaintance. It will not risk its life, and any harm from you or your allies ends the effect."],
      ["Play Possum", "Once per encounter, free Reaction when damaged: fall Prone, appear dead and become untargetable until you take an Action."],
      ["Beguiling Haze", "Once per encounter on a Sneak Attack hit, forgo its bonus damage to disable passive monster traits for 1 turn."]
    ],
    // Blue points to these Core Boons, not the Direbeast forms printed alongside them.
    "Chimeric Boon": [
      ["Beast of the Sea", "After Defending against melee, you can Blind the attacker until their next turn. Move, breathe and fight underwater normally."],
      ["Climber", "Walk on walls or ceilings and ignore Difficult Terrain."],
      ["Fleet Footed", "Move 2 spaces free each turn. Gain advantage on Stealth and against Grappled."],
      ["Earthwalker", "Add STR to Defense, burrow without ending your turn underground, and stand from Prone free on your turn."],
      ["Keen Senses", "Gain advantage on Perception and Assess; Blind does not affect you."],
      ["Leader of the Pack", "You and allies in Reach 6 gain advantage against fear and charm. Allies can Move 2 spaces toward you free on their turns."],
      ["Phasebeast", "When entering or leaving this form, teleport up to 6 spaces to a visible destination."],
      ["Prehensile Tail", "Your melee hits can Grapple one creature at a time."],
      ["Winged", "Gain flight; while flying, forced movement moves you twice as far."]
    ].map(([name, effect]) => [name, effect, 4, "Nimble Core: Stormshifter"])
  });

  add("Commander", "Champion of the Bringer", 76, [
    [3, "Javelin of Light", "Free Action: create a javelin that deals Piercing or Radiant damage and vanishes at turn end. Its damage die steps up at levels 7, 11 and 15."],
    [3, "Paragon’s Wings", "Coordinated Strike grants you and the selected ally flight equal to walk Speed for 1 turn. Each may Move once for free before attacking or casting."],
    [3, "Bringer Orders", "Add these options to Commander’s Orders; this grants no extra selection.", "Bringer Commander’s Orders"],
    [3, "Bringer Tactics", "Add these options to Combat Tactics; this grants no extra selection.", "Bringer Combat Tactics"],
    [3, "Bringer Weapon Mastery", "Javelin is an added Weapon Mastery option; it is not automatically granted.", "Bringer Weapon Mastery"],
    [7, "Winged Shield", "Interpose from up to 8 spaces away and gain LVL temp HP for the intercepted attack."],
    [11, "Defender’s Zeal", "Regain a Coordinated Strike charge when you or an ally you can see gains a Wound."],
    [15, "Ascended Wings", "Your Paragon’s Wings flight becomes permanent. Allies flying through your feature add INT Radiant damage to attacks and spells."]
  ], {
    "Bringer Commander’s Orders": [
      ["Brace for Impact!", "Once per encounter, react to a forced save by you or allies who can hear you; allies in earshot save with advantage."],
      ["Go for the Eyes!", "Once per encounter, free Action, Range 6: the target's next attack on hit Blinds for 1 minute or until the victim saves STR on its turn."],
      ["It’s Just a Flesh Wound!", "INT uses per Safe Rest; react to a Wound suffered by an ally in Range 6 and heal them INT+5 HP."]
    ],
    "Bringer Combat Tactics": [
      ["Sundering Strike", "Add a Combat Die roll to your attack damage and inflict Sundered."],
      ["Blazing Strike", "Add a Combat Die of Fire damage and inflict Smoldering."],
      ["Maiming Strike", "Add a Combat Die of damage; inflict Slowed and Dazed until the target saves STR on its turn."]
    ],
    "Bringer Weapon Mastery": [["Javelin", "Javelin attacks treat monster armor as one tier lower."]]
  });

  add("Commander", "Champion of the Broken", 78, [
    [3, "Combat Medic", "Carry INT kits; replenish when Making Camp or on a Safe Rest. Spend a kit and 1 Action on a touched ally, who may spend a Hit Die and heal its roll + their STR + your INT. If they have none, you may supply your own."],
    [3, "Years of Study", "INT uses per Safe Rest: examine a creature for 6 seconds with INT Examination to identify nonmagical maladies or cause of death."],
    [3, "Broken Orders", "Add these options to Commander’s Orders; this grants no extra selection.", "Broken Commander’s Orders"],
    [3, "Broken Tactics", "Add these options to Combat Tactics; this grants no extra selection.", "Broken Combat Tactics"],
    [7, "Triage Specialist", "During a Field Rest, chosen allies roll spent Hit Dice with advantage. Each ally spending any Hit Dice also gets your Field Medic bonus per die."],
    [7, "Second Wind", "Once per encounter, when Bloodied, you may heal 2×LVL HP."],
    [11, "Advanced Combat Medic", "Gain two additional medic kits and +2 maximum Hit Dice. A spent kit can also clear one negative condition."],
    [15, "Heroes Never Die!", "Once per Safe Rest, free Reaction when a visible ally would reach 0 HP: leave them at 1 HP instead, and grant allies in earshot LVL temp HP for 1 minute."]
  ], {
    "Broken Commander’s Orders": [
      ["Hold This Position!", "Once per encounter, 1 Action, Burst 2: allies in the area gain LVL temp HP until your next turn starts."],
      ["Triage!", "Once per Field Rest, 1 Action, Range 6: for 1 minute maximize the ally's healing from potions and your Combat Medic."],
      ["Dig In!", "1 Action, Range 6: grant INT temp HP and advantage on the target's next attack."],
      ["Shake It Off!", "INT uses per Safe Rest, 1 Action, Range 6: clear two Impaired, Hampered or Influenced conditions."]
    ],
    "Broken Combat Tactics": [
      ["Pure Strike", "Allies adjacent to your target heal HP equal to a Combat Die roll."],
      ["Defensive Stance", "1 Action: gain a Combat Die roll in Armor until the end of your next turn."],
      ["Endless Combo", "1 Action: attack and add a Combat Die roll on hit. After each hit, spend another die for another attack with bonus damage, following Rushed Attack rules."]
    ]
  });

  add("Commander", "Champion of the Watch", 80, [
    [3, "Crossbow Specialist", "Gain crossbow and hand ballista proficiency, use INT instead of DEX, and ignore the hand ballista's STR requirement. Prone does not penalize your ranged weapon attacks."],
    [3, "On My Mark!", "Forgo your own Coordinated Strike attack to give the ally advantage and a Combat Die of extra damage."],
    [3, "Watch Orders", "Add these options to Commander’s Orders; this grants no extra selection.", "Watch Commander’s Orders"],
    [3, "Watch Tactics", "Add these options to Combat Tactics; this grants no extra selection.", "Watch Combat Tactics"],
    [3, "Watch Weapon Mastery", "Crossbows is an added Weapon Mastery option; it is not automatically granted.", "Watch Weapon Mastery"],
    [7, "Suppressing Fire", "When an enemy provokes an ally's Opportunity Attack, you may make a ranged weapon Opportunity Attack against it if in range. A hit Slows for 2 turns."],
    [11, "Tactical Reload", "Once per round after you Move, reduce the next reload's cost by 1 Action (minimum 0)."],
    [15, "Precision Command", "On My Mark! treats monster armor as one tier lower. Against unarmored targets, the ally deals two Combat Die rolls in bonus damage."]
  ], {
    "Watch Commander’s Orders": [
      ["Dodge This!", "Once per encounter, 1 Action, Range 6: the ally's next attack ignores Cover and crits on the top two die results."],
      ["Find Their Weakness!", "Once per encounter, 1 Action, Range 6: the ally's next attack ignores Resistance and treats Immunity as Resistance."],
      ["Help Me!", "Once per encounter, free Reaction when an ally Interposes for you: reduce their damage from that attack by INT+LVL."]
    ],
    "Watch Combat Tactics": [
      ["Interrupting Strike", "Reaction when an enemy Moves adjacent to an ally: spend a Combat Die to attack it. On hit, Daze it this turn."],
      ["Retreating Strike", "On hit, add a Combat Die of damage, Move half Speed for free, then become Guarded for 1 round."],
      ["Splinter Strike", "On hit, deal a Combat Die of damage to enemies in a Cone 3 from the target, directed away from you."]
    ],
    "Watch Weapon Mastery": [["Crossbows", "Crossbows gain Vicious and hand ballistas reload for 1 fewer Action."]]
  });

  add("Hunter", "Keeper of the Frozen North", 82, [
    [3, "Arctic Survivalist", "Resist Cold damage, ignore Slowed Terrain from snow or ice, and tolerate extreme cold without penalty."],
    [3, "Northern Hunter", "Attacks against your quarry Slow for 1 turn. Hunter’s Mark damage may be Cold."],
    [3, "Frozen North Hunts", "Add these options to Thrill of the Hunt; no extra selection.", "Frozen North Thrill of the Hunt"],
    [7, "Enchanted Frost", "When you hit your quarry, spend one Thrill of the Hunt charge to Restrain it for 1 round and Slow adjacent enemies for 1 turn."],
    [11, "Winter’s Bite", "Once per turn when you deal Cold damage, deal WIL Cold damage to the target and adjacent enemies, ignoring armor."],
    [15, "True Ice", "Spend an additional Thrill of the Hunt charge on Enchanted Frost to Stun the quarry and make it vulnerable to Cold for 1 minute."]
  ], {
    "Frozen North Thrill of the Hunt": [
      ["Icy Shot", "1 Action: ranged weapon attack at half range, adding 1d8+WIL Cold damage."],
      ["Frozen Ground", "2 Actions, Range 8, Blast 3: Slowed Terrain for 1 minute; creatures entering a space fall Prone on a failed DEX save."],
      ["Rimebind Shot", "1 Action: ranged weapon attack at half range. On hit, set Speed to 0 for 2 rounds or until the target saves STR on its turn."],
      ["Heart of Ice", "Free Reaction when you Defend: gain WIL+LVL temp HP; the attacker takes Cold damage equal to temp HP lost."],
      ["Cleansing Cold", "Free Action: take 1d4 Cold damage to clear a negative condition other than a Wound."],
      ["Fracturing Cold", "1 Action: melee or ranged weapon attack. Against a Slowed target, clear Slowed and add 2d10 Cold damage."]
    ]
  });

  add("Hunter", "Keeper of the Winding Path", 84, [
    [3, "Skirmisher’s Step", "If no enemies are adjacent when you finish moving, immediately use Hunter’s Mark for free."],
    [3, "Lone Hunter", "Gain Cover against your quarry while no creature other than the quarry is adjacent to you, including allies."],
    [3, "Winding Path Hunts", "Add these options to Thrill of the Hunt; no extra selection.", "Winding Path Thrill of the Hunt"],
    [7, "Harrying Retreat", "Reaction when an enemy moves adjacent: spend a Thrill of the Hunt charge to attack for free, with advantage against your quarry. Move for free before or after the attack regardless of its result."],
    [11, "Flowing Strikes", "Ignore Rushed Attack disadvantage on your turn if you move or teleport before each attack."],
    [15, "Ghost of the Wilds", "Once per encounter, free Action: for 1 minute, double Speed and teleport up to 2 spaces for free before or after each attack."]
  ], {
    "Winding Path Thrill of the Hunt": [
      ["Venom Coated", "1 Action: weapon attack (half range for ranged weapons); a hit Poisons for 1 minute or until a STR save on the target's turn."],
      ["Smoke Screen", "1 Action, Blast 2: fill the area with sight-blocking smoke for 2 rounds."],
      ["Fade Away", "1 Action: make a DC 12 DEX Stealth check. On success, become Hidden and stay Invisible while Hidden."],
      ["Spike Trap", "Once per encounter, react to a Huge or smaller enemy moving adjacent to you or an ally in Range 6: drop it into a 6-space-deep pit for LVL Piercing damage. The pit remains until filled."],
      ["Trip Wire Trap", "Twice per encounter, react to a Huge or smaller enemy moving into Range 6: deal LVL damage, knock it Prone, and reduce its Speed by 2 for 1 minute."]
    ]
  });

  add("Hunter", "Keeper of the Swarm", 86, [
    [3, "Gathered Swarm", "When attacking your quarry, replace either regular mark benefit with a push: Large 1 space, Medium 2, Small or Tiny 3."],
    [3, "Swarm Hunts", "Add these options to Thrill of the Hunt; no extra selection.", "Swarm Thrill of the Hunt"],
    [7, "Writhing Tide", "Gain flying Speed 2 while a quarry is marked. When it dies, automatically mark the next closest enemy within Range 8."],
    [7, "Swarm Dispersal", "1-Action Reaction, Range 12: when your quarry targets an ally, spend a Thrill of the Hunt charge to place the ally up to 2 spaces away. The effect misses if they leave its range or area."],
    [11, "Mighty Swarm", "Increase each Gathered Swarm push by 1 and unlock a 1-space push on Huge targets. When dealing LVL Hunter’s Mark damage, you may also push Huge or smaller targets 1 space."],
    [15, "Living Swarm", "Once per encounter, free Action: your Burst 3 becomes Slowed Terrain for enemies for 1 minute. While active, when anyone attacks you, use Swarm Dispersal on yourself without spending a charge."]
  ], {
    "Swarm Thrill of the Hunt": [
      ["Follow ’em", "1 Action: you and up to two allies may each Move half Speed for free, ending closer to your quarry."],
      ["Leech Life", "1 Action: weapon attack; on hit, heal WIL HP, doubled if the target is Bloodied or your quarry."],
      ["Bait and Switch", "1-Action Reaction, Reach 4, when an ally is attacked: Interpose and Defend for free. Your quarry has disadvantage on this attack."],
      ["Get Over Here", "1 Action: ranged weapon attack at half range. On hit, pull a Medium or smaller target up to an adjacent space."]
    ]
  });

  add("Mage", "Invoker of Ether", 88, [
    [3, "No More Elements", "Your three Core school selections come from the Book of Ether instead of the Book of Elements. Choose Ether schools at level 1 if planned, or replace your three schools at level 3."],
    [3, "Illusory Subtlety", "Contact with your Spell Magick illusions does not reveal them automatically. Interacting creatures immediately save INT to see through them."],
    [3, "Fast Casting", "Gain Stretch Time without spending a Spellshaper selection. Its minimum Action cost becomes 0."],
    [3, "Ether Spellshaping", "Add these options to Spellshaper; no extra selection.", "Ether Spellshaper"],
    [7, "Elemental Mage", "Learn one Book of Elements cantrip and one tiered spell; each may deal Psychic damage or its school's usual type."],
    [7, "Sharper Images", "Once per turn, have an illusion deal damage on interaction for free."],
    [11, "Mind Fortress", "Resist Psychic damage and gain advantage on saves against Influenced conditions and mind-altering effects."],
    [15, "Ether Master", "Reduce Spellshaper costs by 1 (minimum 0) and use them three times per turn instead of once."]
  ], {
    "Ether Spellshaper": [
      ["Subtle Casting", "1 mana: your next spell requires no focus and produces no noticeable sound or visual casting sign, though anything traveling from you remains visible."],
      ["Arcane Thievery", "Choose a spell seen since your last Safe Rest. Until your next Safe Rest, use Spell Magick to cast it at double mana cost with your stats."],
      ["Illusory Spell", "2 mana: your next spell can appear to originate from a visible creature or object in range; measure its actual range from yourself."],
      ["Temporal Manipulation", "2 mana at cast: delay the spell while you maintain Concentration; choose its target when releasing it."]
    ]
  });

  add("Mage", "Invoker of Elements", 90, [
    [3, "Elementalist", "Learn a fourth Book of Elements school. Your schools must be Fire, Earth, one of Ice/Water, and one of Wind/Lightning."],
    [3, "Elemental Attunement", "Always attune to Fire, Water (Ice/Water), Air (Wind/Lightning), or Earth; only cast spells of the attuned element. The feature lists one free use per turn and a 1-Action cost to swap. Mana spent adds that much Fire damage in Fire, grants that much temp HP in Water, lets you Move that far for free in Air, or grants that much Armor for 1 turn in Earth."],
    [3, "Elemental Spellshaping", "Add these options to Spellshaper; no extra selection.", "Elements Spellshaper"],
    [7, "Attunement Shift", "When switching in initiative, apply the new element: Fire deals KEY Fire and Smolders enemies in Burst 1; Water Slows enemies and heals allies KEY HP in Burst 1; Air deals 2×KEY Lightning to one enemy in Range 12 and makes you Charged; Earth pushes Large or smaller enemies in Burst 1 away 1 space."],
    [11, "One With the Elements", "Fire spells add 1 to crit range; Water temp HP also goes to allies in Reach 2; Air movement may be a teleport; Earth Armor stacks to 5+LVL and lasts until changing attunement."],
    [15, "Weaver", "Once per Safe Rest when attuning, gain KEY mana immediately and at each turn start for 1 minute. Attune to two elements; later swaps can change one or both at once."]
  ], {
    "Elements Spellshaper": [
      ["Elemental Transmutation 2.0", "1 mana: change a spell's damage to Fire, Cold, Lightning, Slashing (Wind), or Bludgeoning (Earth)."],
      ["Energize", "1 mana: your next spell cannot crit but adds LVL damage, or LVL/2 if it affects an area."]
    ]
  });

  add("Mage", "Invoker of Knowledge", 92, [
    [3, "Scholar’s Grimoire", "Replace school-based casting with your Grimoire: when a new spell tier unlocks, permanently record three spells of that tier or lower from any school or book. Cast only recorded spells. During a Safe Rest you may also scribe a scroll of a tier you can cast."],
    [3, "Custom Spells", "During a Safe Rest, temporarily change damage types of Grimoire spells to other types already represented in your Grimoire."],
    [3, "Knowledge Spellshaping", "Add these options to Spellshaper; no extra selection.", "Knowledge Spellshaper"],
    [7, "Photographic Casting", "Gain Arcane Thievery without spending a Spellshaper selection: select a spell seen since your last Safe Rest and cast it with your stats at double mana until your next Safe Rest. If witnessed within 24 hours, instead pay normal mana."],
    [11, "Master Scriviner", "After a Safe Rest, spend up to LVL mana on temporary non-cantrip Grimoire scrolls. Each costs its tier plus any upcasting and crumbles at your next Safe Rest. Allies reading them reduce the check DC by your INT."],
    [15, "Epiphany", "Once per encounter, free Action: swap a recorded spell for one of the same or lower tier from any book. Its first cast this encounter costs no mana or Actions."]
  ], {
    "Knowledge Spellshaper": [
      ["Overcharged Casting", "Spend one or more mana; each mana reduces the first primary roll's crit range."],
      ["Practiced Reading", "Spend mana on Spellshaper abilities when using spell scrolls."],
      ["Seeking Spell", "1 mana: the next spell cannot miss, even on a primary die roll of 1."],
      ["Lasting Power", "2 mana: double the duration of noninstantaneous effects of your next spell."]
    ]
  });

  add("Oathsworn", "Oath of Blood", 94, [
    [3, "Oath of Blood", "Replace Radiant spells with Blood spells. Radiant Judgment becomes Ender’s Judgment (Necrotic or Poison). On Judgment or Lay on Hands, sacrifice HP to add the same amount to damage or healing respectively."],
    [3, "Sanguine Aura", "Burst 4: when a non-minion creature in the aura becomes Bloodied, gains a Wound, or dies, regain KEY HP and a Judgment Die."],
    [3, "Blood Decrees", "Add these options to Sacred Decree; no extra selection.", "Blood Sacred Decrees"],
    [7, "Shared Vitality", "When Sanguine Aura heals you, heal another chosen target in the aura by the same amount."],
    [11, "Vampiric Might", "Spend one Judgment Die to cast tier 3 Vampiric Bite or two for tier 5. While Bloodied, melee weapon attacks add 1d8 Necrotic or Poison damage."],
    [15, "Crimson Surge", "Once per encounter when Bloodied, refill your Judgment Dice to maximum."],
    [15, "Sanguine Ruin", "Once per Safe Rest, Ender’s Judgment may heal you for all damage it dealt."]
  ], {
    "Blood Sacred Decrees": [
      ["Siphoning Aura", "Once per Safe Rest, 1 Action: deal KEY Necrotic or Poison to each enemy in your aura and heal KEY HP for each damaged enemy. Excess healing becomes temp HP."],
      ["Cloak of Blood", "Gain temp HP equal to HP sacrificed, expiring after 1 minute."],
      ["Predator’s Thirst", "Against Bloodied targets, add 1 to attack results except a natural 1. An adjusted result above the die's maximum crits."],
      ["Seeping Wounds", "1 Action, Burst 2: deal 2d10 Necrotic or Poison to enemies and gain a Wound."]
    ]
  });

  add("Oathsworn", "Oath of the Sea", 96, [
    [3, "Oath of the Sea", "Replace Radiant spells with Water spells. Radiant Judgment becomes Depth’s Judgment (Bludgeoning or Cold). Swim at walk Speed and hold your breath twice as long."],
    [3, "Tidal Aura", "Allies in Burst 4 gain the oath's benefits. Gain one Judgment Die when you start a turn in a Large body of water (roughly 4+ grid spaces, GM adjudicates)."],
    [3, "Sea Decrees", "Add these options to Sacred Decree; no extra selection.", "Sea Sacred Decrees"],
    [7, "Rushing Wave", "Once per encounter, 1 Action, Burst 8: enemies failing STR saves fall Prone; seawater fills the area for 1 minute."],
    [11, "Crushing Depths", "Depth’s Judgment makes the target Prone and Slowed. It cannot stand until spending an Action on its turn to clear Slowed."],
    [11, "Blessing of the Depths", "Reduce Bludgeoning and Cold damage taken by WIL, breathe underwater, and ignore the adverse effects of deep dives."],
    [15, "Churning Seas", "Once per Safe Rest when using Rushing Wave, Concentrate for up to 1 minute and spend 1 Action to repeat the effect while maintained."]
  ], {
    "Sea Sacred Decrees": [
      ["Crushing Aura", "Once per Safe Rest, 1 Action: enemies in your aura save STR. Failure deals LVL Bludgeoning or Cold and knocks Prone; success halves damage and Slows for 1 round."],
      ["Tidal Rush", "Once per turn, free Action while standing in a Large body of water: gain +4 Speed."],
      ["Raging Tide", "WIL uses per Safe Rest: react when an enemy in your aura hits you or an ally. Deal a Judgment Die of Bludgeoning or Cold; push it STR spaces on a failed STR save, automatic if adjacent to you."]
    ]
  });

  add("Oathsworn", "Oath of the Verdant", 98, [
    [3, "Oath of the Verdant", "Replace Radiant spells with Nature spells. Radiant Judgment becomes Nature’s Judgment (Acid or Poison). Ignore Slowed Terrain from natural sources and your own Nature spells."],
    [3, "Verdant Aura", "Allies in Burst 4 gain the oath's benefits. Gain one Judgment Die when your Slowed Terrain is destroyed or dispelled."],
    [3, "Verdant Decrees", "Add these options to Sacred Decree; no extra selection.", "Verdant Sacred Decrees"],
    [7, "Nature’s Protection", "You and adjacent allies take WIL less damage from magical attacks and effects."],
    [7, "Field of Brambles", "Bramble Patch can use your aura instead of its normal area. It follows you, stays within the aura and lasts 1 minute."],
    [11, "Ancient Seeds", "Nature’s Judgment hitting a Large or smaller enemy in your Slowed Terrain Restrains it with vines (10 HP), until it saves STR on its turn or destroys the vines."],
    [15, "Verdant Renewal", "Once per Safe Rest, Rejuvenation Spirit can cover your whole aura for 1 minute without a healing cap. Once per turn, allies starting in the aura or first entering that turn automatically receive the spell's healing."]
  ], {
    "Verdant Sacred Decrees": [
      ["Healing Aura", "Once per Safe Rest, 1 Action: each ally in your aura heals LVL+KEY HP and one Wound."],
      ["Ancestral Grace", "Once per turn, replace movement from your own Slowed Terrain with a teleport to visible Slowed Terrain you created."],
      ["Verdant Etchings", "After you damage an enemy with Judgment Dice, its next incoming attack ignores resistances."],
      ["Best Friends", "Name an ally at the end of a Safe Rest. Both gain +WIL Armor when adjacent to each other."]
    ]
  });

  add("Shadowmancer", "Pact of the Bringer", 100, [
    [3, "Light in the Shadow", "Choose Radiant, Protection, or Divination as your patron school. Your spells may use Radiant or normal damage; you cannot heal yourself with the chosen school when its Pilfered Power would cost HP."],
    [3, "Bringer’s Gift", "Pool of LVL d6s, refilled on a Safe Rest. Spend 1 Action to touch an adjacent ally or command a minion to touch one adjacent to it. Spend up to KEY dice and heal the ally by their sum."],
    [3, "Bringer Lesser Invocations", "Add these options to Lesser Invocations; no extra selection.", "Bringer Lesser Invocations"],
    [3, "Bringer Greater Invocations", "Add these options to Greater Invocations; no extra selection.", "Bringer Greater Invocations"],
    [7, "Body Betwixt", "Resist Radiant and Necrotic damage, add WIL when dealing either type, and learn one additional Utility Spell."],
    [7, "Blinding Light", "When you restore HP to a creature, adjacent enemies have disadvantage on their next attack before your next turn starts."],
    [11, "Guardian Spirit", "Once per Safe Rest, Reaction when you or an ally in Reach 6 would drop to 0 HP: set their HP to LVL instead. Enemies in Burst 1 of the target are Frightened of that target for 1 minute or until a WIL save on their turns."],
    [15, "Martyr’s Radiance", "When Pilfered Power would damage you, distribute that amount as healing among allies in Burst 3 and Blind enemies there for 1 turn."]
  ], {
    "Bringer Lesser Invocations": [
      ["Celestial Body", "Once per day, start the day with WIL+LVL temp HP."],
      ["Ender’s Final Gift", "On death, divide 5×LVL damage among enemies in Burst 2 as you choose."],
      ["Bringer’s Final Gift", "On death, divide 5×LVL healing among allies in Burst 2 as you choose."],
      ["Path of Shadows", "Once per turn, freely teleport up to 2 spaces between places in dim light or darkness."]
    ],
    "Bringer Greater Invocations": [
      ["Dying Light", "When one of your minions dies, adjacent enemies have disadvantage on their next attack."],
      ["Peer into Shadow", "Spend a Pilfered Power use to destroy any of your active minions. Enemies in Burst 1 of a destroyed minion take 1d12 damage per unlocked tier and are Frightened of you for 1 turn. No enemy takes the damage more than once per activation."],
      ["Guardian Shade", "Once per encounter with Summon Shadow, attach a minion to an ally in Range 8. It does not count toward your limit, cannot accept commands, and takes the next hit to that ally instead."]
    ]
  });

  add("Shadowmancer", "Pact of the Mesmer", 102, [
    [3, "Ether Storm", "Learn Illusion and Domination as your patron schools. Your spells and shadow minions can deal Psychic instead of normal damage. Shadow Blast becomes Mind Blast and summons a Mirror Army illusory clone on a crit; otherwise keep normal shadow minion rules."],
    [3, "Mesmer Lesser Invocations", "Add these options to Lesser Invocations; no extra selection.", "Mesmer Lesser Invocations"],
    [3, "Mesmer Greater Invocations", "Add these options to Greater Invocations; no extra selection.", "Mesmer Greater Invocations"],
    [7, "Mind Wrack", "1 Action, Range 8: destroy a minion of yours; enemies in Burst 1 of it take 1d10+KEY armor-ignoring Psychic damage."],
    [11, "Decoy", "Reaction when you would take damage: swap places with your minion before the attack resolves. If the minion is destroyed, the attacker is Blinded for 1 turn."],
    [15, "Reclaim Ether", "Free Action: destroy three of your minions. Your next Illusion or Domination spell costs no Pilfered Power."]
  ], {
    "Mesmer Lesser Invocations": [
      ["Fleeting Phantom", "Once per Field Rest when you move, become Invisible for 1 turn or until you attack or cast."],
      ["Mind Veil", "Advantage on saves against attempts to read your thoughts, senses or emotions. Insight checks to detect your lies have disadvantage."],
      ["Focused Mind", "Once per Field Rest after a failed Concentration check, take one Wound to turn it into a success."]
    ],
    "Mesmer Greater Invocations": [
      ["Doppelganger", "Once per Safe Rest, gain KEY illusory clones as with Mirror Army. Each destroyed clone summons an appropriate minion adjacent to you."],
      ["Mind Twist", "When Shadow Blast or a minion attack hits, spend one Pilfered Power use to Confuse the target."],
      ["Ether Step", "After casting with Pilfered Power, immediately teleport up to 6 spaces."]
    ]
  });

  add("Shadowmancer", "Pact of the Briar", 104, [
    [3, "Blood Soaked Briars", "Learn Nature as your patron school. Your spells may deal Acid, Poison, or normal damage. Nature spells cannot heal you when their Pilfered Power would cost you HP."],
    [3, "Violent Flora", "Your shadow minions have no Speed. Summon them in Range 8, and their attacks have Range 8; use normal minion rules otherwise."],
    [3, "Briar Lesser Invocations", "Add these options to Lesser Invocations; no extra selection.", "Briar Lesser Invocations"],
    [3, "Briar Greater Invocations", "Add these options to Greater Invocations; no extra selection.", "Briar Greater Invocations"],
    [7, "Snaring Spines", "Minion attacks Slow for 1 turn on hit. If three or more hit one target, a thorny spine Restrains it until it saves or destroys the spine (10 HP)."],
    [11, "Spiteful Bloom", "When a minion would be destroyed, adjacent enemies take LVL armor-ignoring Poison damage and are Blinded for 1 turn."],
    [15, "Garden of Thorns", "Increase your minion limit by 2."],
    [15, "Rampant Overgrowth", "Once per Safe Rest, 1 Action: summon your maximum number of minions and command all of them to attack."]
  ], {
    "Briar Lesser Invocations": [
      ["Whispers of Nature", "Once per Safe Rest, awaken a plant briefly and ask it three yes-or-no questions."],
      ["Horrid Gift", "Make one gift during a Safe Rest; communicate telepathically at any distance with its holder. Only one gift can be active."]
    ],
    "Briar Greater Invocations": [
      ["Stranglethorn", "When your minion dies, its space becomes Slowed Terrain for the rest of the encounter."],
      ["Dark Conduit", "Cast Shadow Blast from a minion's space and use its position for range. Either you or the minion must see each target."]
    ]
  });

  add("Shepherd", "Luminary of Fate", 106, [
    [3, "Seeker of Knowledge", "Know Divination, without increasing the Core cap of three schools."],
    [3, "Foretelling", "At the start of each day, record two separate 2d4 totals. Before any visible roll, spend a recorded total to add or subtract it. Above the die maximum crits; 1 or less misses. Each total is single use and expires at the new day."],
    [3, "Fate Graces", "Add these options to Sacred Grace; no extra selection.", "Fate Sacred Graces"],
    [7, "Vision Beyond", "Casting a tiered spell grants Sight Beyond Sight's benefits for free and reveals one vulnerability, resistance, or immunity of a visible enemy."],
    [11, "Unravel Destiny", "Once per Field Rest, react to a visible enemy hitting: force the attack to be rerolled with disadvantage 2. Sacrifice your active Lifebinding Spirit or spend a Searing Light charge to use this again."],
    [15, "Blessed by Fate", "Foretelling records three 2d6 totals instead of two 2d4 totals."]
  ], {
    "Fate Sacred Graces": [
      ["Spirits Ward", "An active Lifebinding Spirit within Range 6 grants you Armor equal to the mana spent summoning it."],
      ["Contemplation of Purity", "1 Action: sacrifice your active Lifebinding Spirit to clear as many negative conditions from an ally in Range 6 as the mana spent summoning it."],
      ["Life Attunement", "When summoning a Lifebinding Spirit, attach it to an ally. It cannot move and gains Reach 6."],
      ["Ender’s Pendulum", "Your first Radiant damage on your turn adds 1d6 to your next Necrotic damage before the end of your next turn. Your first Necrotic damage on your turn adds 1d6 to the next healing you grant with a spell or ability."],
      ["Sacred Ground", "A space your Lifebinding Spirit enters becomes Sacred Ground for 1 round. Undead and Fiends must pass a WIL save to enter."]
    ]
  });

  add("Shepherd", "Luminary of Storms", 108, [
    [3, "Storm’s Blessing", "Know Lightning without exceeding three schools. Searing Light and Lifebinding Spirit can deal Lightning instead."],
    [3, "Wrath of the Storm", "Once per round, free Reaction when hit in melee: deal WIL Lightning to the attacker and push it 1 space away."],
    [3, "Destructive Wrath", "Once per encounter, maximize the damage of a Lightning spell or Searing Light and count it as a crit."],
    [3, "Storm Graces", "Add these options to Sacred Grace; no extra selection.", "Storm Sacred Graces"],
    [7, "Thunderous Strikes", "Melee attacks deal +1d8 Lightning. When dealing Lightning, spend 1 mana to push a Large or smaller target 2 spaces away."],
    [11, "Stormborn", "Fly at your walk Speed."],
    [15, "Charged Wrath", "Once per Safe Rest when using Wrath of the Storm, cast Electrocharge on yourself for free and without Concentration. Destructive Wrath now has two uses per encounter."]
  ], {
    "Storm Sacred Graces": [
      ["Gift of Lightning", "Your commanded Lifebinding Spirit can Move up to 8 spaces and deals KEY Lightning to enemies it moves through, once per turn."],
      ["Reclaim Energy", "Free Action: dismiss your Lifebinding Spirit early and regain unspent ability charges as mana."],
      ["Polaric Swap", "2 Actions: swap places with your Lifebinding Spirit."],
      ["Dazing Discharge", "1 Action: sacrifice your Lifebinding Spirit. Choose Burst 3 centered on yourself or its last space: enemies take 1d6 Lightning per unused spirit charge and are Dazed and Blinded for 1 turn."],
      ["Shocking Revival", "When you clear Dying from an ally, deal LVL Lightning to enemies adjacent to them."]
    ]
  });

  add("Shepherd", "Luminary of Trickery", 110, [
    [3, "Smoke & Mirrors", "Know Illusion without exceeding three schools. Searing Light and Lifebinding Spirit can deal Psychic instead. Add WIL to skill checks for tricks, cheating, or deception."],
    [3, "Duplicitous Spirit", "Your Lifebinding Spirit is a sensory duplicate illusion, still Ethereal and immune to harm. Cast from its space using your senses. Seeing through it distinguishes it from you; the distinction resets if the creature loses sight of both or you swap with the spirit."],
    [3, "Trickery Graces", "Add these options to Sacred Grace; no extra selection.", "Trickery Sacred Graces"],
    [7, "Who’s Who?", "When you Move, you may instead swap places with your active Lifebinding Spirit."],
    [11, "Tricksy Ally", "When your spirit is adjacent to an enemy, allies within 1 space gain advantage on melee attacks."],
    [15, "Triple Trouble", "Duplicitous Spirit creates two spirits with a shared pool of uses. Command both with one Action; their orders may differ."]
  ], {
    "Trickery Sacred Graces": [
      ["Bend the Light", "Use Searing Light to become Invisible and Hidden for WIL turns, without its usual damage or healing."],
      ["Blessing Light", "Use Searing Light to make an ally's next weapon attack deal an extra WIL d8 Radiant damage."],
      ["Protective Light", "Use Searing Light on a Bloodied ally in Reach 6 to grant WIL d8 temp HP until the end of their next Safe Rest."],
      ["Shifting Light", "Use Searing Light to swap two willing allies within Reach 6, without damage or healing."]
    ]
  });

  add("Songweaver", "Herald of Disruption", 112, [
    [3, "Maestro of Confusion", "Learn Domination spells."],
    [3, "Stinging Words", "Subtract 1 from rolls affected by Vicious Mockery. A result of 1 or lower misses."],
    [3, "Disruption Weaponry", "Add this option to Lyrical Weaponry; no extra selection.", "Disruption Lyrical Weaponry"],
    [3, "Disruption Contact", "Add this contact to A “People” Person; no extra selection.", "Disruption People Person"],
    [7, "Sour Note", "Free Reaction: spend a Songweaver’s Inspiration to make an enemy reroll one attack or save die. You choose which of the two results to use."],
    [11, "Web of Disruption", "Once per encounter, enemies that hear you save WIL. Failure Confuses; success Dazes for 1 turn."],
    [15, "Chain of Mockery", "On a Vicious Mockery crit, cast it again ignoring Rushed Attack rules. Chain up to KEY times."]
  ], {
    "Disruption Lyrical Weaponry": [
      ["Aria of Distraction", "Once per encounter, 2 Actions: listeners save WIL; success Dazes, failure Enthralls for 2 turns. Enthralled targets can see, attack, or interact only with you, but other creatures' effects still reach them; they explain away anomalies and focus on you on their turns."]
    ],
    "Disruption People Person": [
      ["The Magnificent Mortimer", "Once per Safe Rest, summon a magician whose misdirection lets allies attempt Stealth without Cover and adds +5 to their Stealth checks. He leaves when initiative or nearby overt hostility begins."]
    ]
  });

  add("Songweaver", "Herald of Inspiration", 114, [
    [3, "Voice of the Muse", "Learn Inspiration spells."],
    [3, "Inspiring Performance", "1 Action and a Songweaver’s Inspiration: perform in Burst 2 for up to 1 minute as with Concentration. Allies starting a turn inside gain +2 Speed that turn. While performing, 1 Action and 1 mana grant allies in range KEY temp HP for 1 round."],
    [3, "Inspiration Weaponry", "Add these options to Lyrical Weaponry; no extra selection.", "Inspiration Lyrical Weaponry"],
    [3, "Inspiration Contact", "Add this contact to A “People” Person; no extra selection.", "Inspiration People Person"],
    [7, "Enchanting Performance", "While performing, spend 1 Action and 3 mana: enemies inside save WIL. Failure leaves them dancing at Speed 0 on their next turn; success Slows for 1 turn."],
    [11, "Giddy Energy", "Allies starting a turn in your performance deal +1d12 Force on their next melee attack."],
    [15, "Grande Performance", "Increase the performance to Burst 4. Allies starting inside may move for free once per turn. Its mana-powered temp HP becomes 3×KEY."]
  ], {
    "Inspiration Lyrical Weaponry": [
      ["Never Gonna Give You Up!", "Once per encounter, 1 Action: enemies who hear you take LVL armor-ignoring Psychic damage and save INT. Failure knocks Prone and Dazes for 1 turn; success Slows for 1 turn."],
      ["Never Gonna Let You Down!", "Once per encounter, 1 Action: allies who hear you gain 1d4 instances of advantage on their next activity, ending when they succeed once."]
    ],
    "Inspiration People Person": [
      ["Alec Ristky, The Sentient Storybook", "Summon a living book that tells a 10-minute tale to listeners it deems kind. Attentive listeners gain a Safe Rest and are magically cleaned. You must Safe Rest for at least a week before it tells you another tale."]
    ]
  });

  add("Songweaver", "Herald of Swords", 116, [
    [3, "Blade Dancer", "You can use WIL in place of DEX for melee weapons and Armor."],
    [3, "Blade Flourish", "On a melee weapon hit, spend a Songweaver’s Inspiration for one effect: Defensive grants KEY+DEX temp HP for 1 minute; Mobile lets you Move for free and ignore enemies; Slashing attacks a second enemy in reach without Rushed Attack penalties."],
    [3, "Swords Weaponry", "Add these options to Lyrical Weaponry; no extra selection.", "Swords Lyrical Weaponry"],
    [3, "Swords Contact", "Add this contact to A “People” Person; no extra selection.", "Swords People Person"],
    [7, "Vicious Rhythm", "Once per turn, when casting a tiered spell or Vicious Mockery, make a melee attack as part of the same Action without Rushed Attack penalties."],
    [11, "Dazzling Parry", "Reaction when targeted by a melee attack: spend a Songweaver’s Inspiration and roll a melee attack against the attacker. If your primary die beats theirs, their attack misses and yours deals its damage."],
    [15, "Blade Master", "Pick two different Blade Flourish effects in one use."],
    [15, "Grand Finale", "Once per encounter, 2 Actions: move up to your Speed for free, making one melee weapon attack each against up to five different enemies en route without Rushed Attack penalties. Recover one spent Inspiration per enemy hit."]
  ], {
    "Swords Lyrical Weaponry": [
      ["I Meant to Do That!", "When using Songweaver’s Inspiration on yourself, roll two dice for the reroll and keep the higher one."],
      ["Courage Friends!", "Once per encounter, 1 Action: allies who can hear you clear Frightened and become immune to it for 1 minute."]
    ],
    "Swords People Person": [
      ["Silverlight, the Singing Sword", "Summon a sentient sword for 1 hour, or until you refuse to sing with it. It deals 4d4+DEX Force; on a crit the target must sing instead of speaking until the end of its next turn. You cannot be Hidden or Invisible while wielding it."]
    ]
  });

  add("Stormshifter", "Circle of Earth", 118, [
    [3, "Student of the Earth", "Learn Earth spells and ignore your own Slowed Terrain."],
    [3, "Earthen Direbeast", "Add Stone Golem to your form progression; you can take it at level 7. While Beastshifted, cast Earth spells and move through soil, stone, or sand as if walking."],
    [3, "Earth Boons", "Add these options to Chimeric Boon; no extra selection.", "Earth Chimeric Boons"],
    [7, "Stonemail", "Casting an Earth spell grants Armor equal to three times its tier and prevents forced movement until the end of your next turn."],
    [7, "Tectonic Transformation", "Shifting into Fearsome Beast, Beast of the Pack, or Stone Golem creates Slowed Terrain in Burst 2 for 24 hours and Blinds enemies there for 1 turn."],
    [7, "Stone Golem", "Medium Elemental: +DEX Armor and one free Defend per round. Stone Fist (1 Action) deals 2d8+LVL Bludgeoning. On hit, Colossal Smash can spend 1 mana to deal equal damage to enemies adjacent to the target and create Slowed Terrain for 1 round."],
    [11, "Earthen Force", "Push enemies one extra space."],
    [11, "Stone’s Edge", "While Beastshifted with Stonemail active, attacks add 1d8 Bludgeoning, Piercing, or Slashing."],
    [15, "Master of Earth", "Once per turn, cast Armor of Earth for free. Your forced-movement spells and abilities deal 1d8 instead of 1d6 per space of movement prevented."]
  ], {
    "Earth Chimeric Boons": [
      ["Stone Spines", "A creature that hits you in melee or starts its turn in a grapple with you takes DEX armor-ignoring Piercing damage."],
      ["Seismic Sense", "While touching the ground, locate ground-contact creatures within 8 spaces; they gain no Cover against you."],
      ["Juggernaut’s Momentum", "As Fearsome Beast or Beast of the Pack, move through Huge or smaller creatures. The first entry into each creature's space on your turn forces a STR save against Prone. End in an empty space."]
    ]
  });

  add("Stormshifter", "Circle of Hunger", 120, [
    [3, "Cursed Magic", "Learn Shadow and Illusion spells without exceeding three schools."],
    [3, "Unending Hunger", "Gain The Hunger form. All your Direbeast forms become gaunt Demons, with advantage on attacks against Frightened or Bloodied targets while Beastshifted."],
    [3, "The Hunger", "Medium Demon: +DEX Speed and advantage to Hide. Claws (1 Action) deal 2d4+DEX Slashing and add LVL on crit. Bite (1 Action) deals 2d4+DEX Piercing; the source does not specify what its crit restores. Ritual Hunter lets you cast Illusion and Shadow in this form without speech, gestures, free hand, or focus, with no outward cast until the effect."],
    [6, "Hunger Boons", "Add these options to Chimeric Boon; no extra selection.", "Hunger Chimeric Boons"],
    [7, "Bump in the Night", "Melee attacks while Unseen deal +1d10 damage."],
    [11, "Curse of Bleeding", "A Beastshifted attack hit prevents the target from recovering HP for 1 turn; the target may end this with a WIL save on its turn."],
    [15, "Feast of Flesh", "Once per encounter when you kill a non-minion while Beastshifted, heal 2×LVL HP and recover two Beastshift uses. Enemies that see you feast save WIL or become Frightened of you until they save WIL on their turns."]
  ], {
    "Hunger Chimeric Boons": [
      ["Fearsome Presence", "On Beastshift, enemies in Burst 2 save WIL or become Frightened of you until they save WIL on their turns. Success grants 24 hours of immunity."],
      ["Amorphous Hide", "Move through gaps as narrow as one foot without squeezing. Once per encounter, turn a chosen crit against you into a normal hit."]
    ]
  });

  add("Stormshifter", "Circle of Spores", 122, [
    [3, "Fungal Host", "Learn Nature spells. When you deal Acid or Poison damage, gain that much temp HP, capped at LVL."],
    [3, "Fungal Guardian", "Spend a Beastshift charge; keep your humanoid form, weapons and armor. Fungal Shell grants 10+2×LVL temp HP; Fungal Host adds to that pool instead of replacing it, up to its starting maximum. Chosen targets starting a turn within Reach 2 take KEY Acid from Halo of Spores. This counts as Beastshift and lasts until the shell temp HP is gone."],
    [3, "Spore Boons", "Add these options to Chimeric Boon; no extra selection.", "Spore Chimeric Boons"],
    [7, "‘Shroom Minion", "When you kill a creature of your level or lower, freely reanimate it as a d8 minion until the encounter ends. Cap minions at the lower of KEY or LVL. Spend 1 Action to command all to move up to 6 spaces and attack for 1d8 each."],
    [11, "Virulent Spores", "Halo of Spores damage becomes 2×KEY. When your ‘Shroom Minion dies, deal that damage to adjacent enemies."],
    [15, "Elder Colony", "While Bloodied, you may turn Fungal Host temp HP into healing instead. Your Direbeast forms all gain Halo of Spores."]
  ], {
    "Spore Chimeric Boons": [
      ["Natural Form", "Choose a known Chimeric Boon. Spend 1 Action to gain its effects whether Beastshifted or not, while you maintain Concentration."],
      ["Deep Roots", "Free Action: root yourself. Set Speed to 0, gain KEY Armor and become immune to forced movement and Prone. Unroot at any time for free."]
    ]
  });

  add("Zephyr", "Way of Air", 124, [
    [3, "Shape Air (1)", "1+ Actions, Reach 6: make a Tiny or Small utility air effect; ask the GM about stronger effects costing more Actions. Not an attack or a substitute for a tiered ability. Examples: alter air direction, smell or temperature, muffle sound, clear smoke or gas, make a breathable pocket, or push an object 1 space."],
    [3, "Novice Wind Rider", "No fall damage while conscious; you may slow descent to 4 spaces per round. Unarmed strikes may deal Bludgeoning or Slashing. Gain one additional Burst of Speed on initiative. Replace all Martial Master/Martial Arts Ability selections with automatic Air Forms at levels 3, 7, 11 and 15."],
    ...forms(3, 125, [
      ["Air Forms", "Automatically gain four forms per rank: Sho at 3, Ga at 7, Advanced at 11, and Yoi at 15. Spend 0/1/2/3 Bursts of Speed respectively plus listed Actions; use ordinary spell/effect rules and your Hero DC. Forms may deal Bludgeoning, Piercing, or Slashing."],
      ["Air Ball", "Sho, 1 Action, Reach 6: deal 1d4+KEY. On hit, push yourself or a Large or smaller target 1 space; you take no collision damage from this push. Step up the die at each later Wind Rider rank. At Expert this counts as melee for Reverberating Strikes."],
      ["Leaf on the Wind", "Sho, 1-Action Reaction to an attack or an area-effect save: move 1 space before resolution and evade it if you leave its Reach or area. Listed Reach 6. Move 1 additional space per later rank; at Expert, fly until your next turn starts."],
      ["Wind Wall", "Sho, 1 Action: Wall 4 for 1 round; ranged attacks through it have disadvantage. Add 2 Wall per later rank. At Expert those attacks also deal DEX less damage."],
      ["Air Scooter", "Sho, 1 Action: Move up to Speed, ignoring Slowed Terrain and treating vertical surfaces as ground. Add 2 Speed per later rank. At Expert, launch upward up to 12 spaces at movement end."]
    ]),
    [7, "Shape Air (2)", "Shape Air now works on up to a Medium volume."],
    [7, "Intermediate Wind Rider", "Unarmed strikes become Reach 4. While falling, glide 2 spaces horizontally per space of descent; this counts as a Move but ignores your Speed cap. Gain all Ga Forms, strengthen your existing forms, and increase your initiative bonus to two Bursts of Speed."],
    ...forms(7, 125, [
      ["Air Blast", "Ga, 2 Actions, Reach 6: 4d4+16, Vicious. On hit, push yourself or a Large or smaller target up to 4 spaces, without taking collision damage yourself. Per later rank add 8 damage and 2 spaces. At Expert you can push Huge targets."],
      ["Air Pull", "Ga, 2 Actions, Reach 6: 4d4+16, Vicious. On hit, pull a Large or smaller target 2 spaces toward you. Per later rank add 8 damage and 1 space. At Expert you can pull Huge targets."],
      ["Twisting Wind", "Ga, 2 Actions, Burst 1, Concentration up to 1 minute: enemies inside are Slowed and allies gain +2 Speed. Each later rank adds 1 Burst and 2 Speed. At Expert, subtract 1 from noncritical ranged attack rolls into the area."],
      ["Air Dash", "Ga, 2 Actions, Line 6: Move to an empty space at the end of the line. Enemies save DEX or take 4d4+8 and are pushed 1 space out; success halves damage and prevents the push. Add 8 damage and 2 Line per later rank. At Expert, fly until your next turn starts."]
    ]),
    [11, "Shape Air (3)", "Shape Air now works on up to a Large volume."],
    [11, "Advanced Wind Rider", "Once per round while falling, gliding or flying, use one Burst of Speed maneuver free. Automatically gain all Advanced Forms and strengthen existing forms."],
    ...forms(11, 126, [
      ["Breath of Wind", "Advanced, 2 Actions, Arc 6: 4d4+16; Large or smaller targets failing STR saves fall Prone. At Expert, add 6 damage and 2 Arc; if only one target is hit, add LVL damage and it automatically fails."],
      ["Air Bomb", "Advanced, 1-Action Reaction while flying, gliding or falling: immediately land. Enemies in Burst 2 save STR; failure deals potential fall damage and pushes them out, success deals half without a push. At Expert, Burst +1 and immediately launch 12 spaces back up."],
      ["Cyclone", "Advanced, 2 Actions, Reach 6, Blast 6, Concentration up to 1 minute: enemies take KEY ignoring armor for each space entered and for starting or ending a turn inside. Enemies inside cannot see out. Move the area within range for 1 Action. At Expert, add 2d4 damage and prevent Large or smaller enemies from flying inside."],
      ["Reed in the Wind", "Advanced, 1 Action: use Leaf on the Wind for free until your next turn. At Expert, each time that form lets you evade an effect, retaliate with Air Ball if the attacker is in reach."]
    ]),
    [15, "Shape Air (4)", "Shape Air now works on up to a Huge volume."],
    [15, "Expert Wind Rider", "Unarmed attacks have Reach 6 while flying or gliding; glide 3 horizontal spaces per space of descent. Gain all Yoi Forms and all Expert upgrades. Increase your initiative bonus to three Bursts of Speed."],
    ...forms(15, 126, [
      ["Air Vacuum", "Yoi, 2 Actions, Reach 6, Blast 4: adjacent targets save STR or are pulled into the blast. Deal maximum 4d4+24 damage ignoring armor inside; adjacent targets take the normal roll with armor."],
      ["Rider’s Wind", "Yoi, 2 Actions, Burst 4, Concentration up to 1 minute: deal 4d4+8. Huge or smaller targets failing STR saves are pushed 6 spaces and knocked Prone; those saving are pushed 2 spaces only. Repeat for 2 Actions while concentrating."],
      ["Spiritual Projection", "Yoi: meditate at least 10 minutes to use Ethereal Projection without its usual daily use or distance limit. Projection lasts while meditating. You may physically interact, but once you do its damage transfers to you."],
      ["Freedom of the Sky", "Yoi, 1 Action: for 24 hours, fly at triple walk Speed, impose disadvantage on ranged attacks against yourself, and gain one Burst of Speed each turn start in initiative. Safe Rest for a week before using it again."]
    ])
  ]);

  add("Zephyr", "Way of Water", 128, [
    [3, "Shape Water (1)", "1+ Actions, Reach 2; requires a water source in reach. Shape a Small or Tiny water/ice utility effect, costing more Actions if stronger or longer, never as an attack or tiered ability. Examples: reshape liquid outside creatures or alter its temperature, pull water from plants, make a cloud, dry mud, or clean an object."],
    [3, "Novice Tidal Warrior", "Swim at walk Speed, hold your breath twice as long, and optionally deal Cold with unarmed strikes. Gain one additional Burst of Speed on initiative. Replace all Martial Master/Martial Arts Ability selections with automatic Water Forms at levels 3, 7, 11 and 15."],
    ...forms(3, 129, [
      ["Water Forms", "Automatically learn four forms per rank: Sho at 3, Ga at 7, De at 11 and Yoi at 15. Spend 0/1/2/3 Bursts of Speed respectively plus listed Actions. All require a water source and follow normal spell/effect rules using Hero DC. They may deal Bludgeoning, Cold, Piercing or Slashing, except where specified."],
      ["Flowing Strike", "Sho, 1 Action, Reach 4: deal 1d4+KEY. On hit, push Medium or smaller targets 1 space or apply Slowed for 1 turn. Step up the die per later rank. At Expert it counts as melee for Reverberating Strikes."],
      ["Redirect Flow", "Sho, 1-Action Reaction when attacked, Reach 4: Defend for free and impose disadvantage. If the attack misses, knock the attacker Prone if in Reach. Add 5 Armor per later rank. At Expert, deal LVL damage when you knock a target Prone this way."],
      ["Ocean’s Wall", "Sho, 1 Action: make a Wall 4 of water or ice for 1 round, with KEY HP per panel. Add 2 Wall per later rank. At Expert the wall may turn as long as every panel connects."],
      ["Sea Glide", "Sho, 1 Action: Move up to 4 spaces through Slowed Terrain or water unhindered; walk on water through the end of your next turn. Add 2 movement per later rank. At Expert, enemy creatures adjacent to your movement are Slowed for 1 turn."]
    ]),
    [7, "Shape Water (2)", "Shape Water now works on up to a Medium volume."],
    [7, "Intermediate Tidal Warrior", "Unarmed strikes become Reach 2. Learn every Ga Form, strengthen prior forms, and increase your initiative bonus to two Bursts of Speed."],
    ...forms(7, 129, [
      ["Tidal Slam", "Ga, 2 Actions, Line 4 or Burst 4: deal 4d8 and knock hit targets fully within the area Prone. Each later rank adds 6 damage and 2 Line or 1 to the alternate area. At Expert, targets knocked Prone are also Dazed."],
      ["Creeping Ice", "Ga, 2 Actions, Arc 4: failed DEX save deals 4d8 and Restrains with ice (KEY HP); success halves damage without restraint. Add 6 damage and 2 Arc per later rank. At Expert the area stays Slowed Terrain for 24 hours."],
      ["Misted Veil", "Ga, 2 Actions, Burst 1, Concentration up to 1 minute: mist obscures sight and gives Cover. Freely choose affected spaces in the area. Add 1 Burst per later rank. At Expert enemies inside no longer receive Cover."],
      ["Sacred Water", "Ga, 2 Actions, Reach 4: heal 2d8 HP, adding 4 per later rank. At Expert also clear one negative condition."]
    ]),
    [11, "Shape Water (3)", "Shape Water now works on up to a Large volume."],
    [11, "Advanced Tidal Warrior", "Once per round while in a Large or bigger body of water, use a Burst of Speed maneuver free. A Large body is roughly four grid spaces or more at GM discretion. Learn all De Forms and strengthen prior forms."],
    ...forms(11, 130, [
      ["Water Cloak", "De, 1 Action, Concentration up to 1 minute: unarmed strikes gain Reach 4 and +1d6 damage; you may Grapple Large or smaller targets on hit. At Expert, add 2 Reach and two additional grappling arms."],
      ["Cascading Columns", "De, 2 Actions, Line 8 or Arc 6: deal 4d8+6; Medium or smaller targets failing DEX saves are launched up 8 spaces and fall. At Expert, add 6 damage and leave 8-space-high, 1-space-wide columns for 1 minute with LVL HP each. Allies take no damage, auto-save, and can stay atop or beside them."],
      ["Ocean’s Current", "De, 1 Action, Concentration up to 1 minute: flying Speed 8 and maximum height 8. Medium or smaller enemies flown over are pushed 1 space aside and Slowed for 1 turn, at most once per turn each. At Expert, non-area forms have Reach 8 during this effect."],
      ["Surf", "De, 2 Actions, Blast 4: deal 4d8+6 ignoring armor. Large or smaller enemies failing STR saves are pushed out and knocked Prone. At Expert, add 6 damage and 2 Blast, and you may ride the wave to any space in the area."]
    ]),
    [15, "Shape Water (4)", "Shape Water now works on up to a Huge volume."],
    [15, "Expert Tidal Warrior", "Unarmed attacks have Reach 4 in a Large or bigger body of water. Learn all Yoi Forms and all Expert upgrades. Increase your initiative bonus to three Bursts of Speed."],
    ...forms(15, 130, [
      ["Pinwheel", "Yoi, 2 Actions, Burst 2, Concentration up to 1 minute: enemies crossing the perimeter take 4d8+12. Large or smaller enemies crossing it save STR or are pushed outside the farthest opposite edge. The perimeter blocks ranged attacks from outside into the area."],
      ["Pressure Shot", "Yoi, 2 Actions, Line 8: deal 1d4+35 Force ignoring armor; add 35 on the maximum die result, or deal only 20 on a natural 1."],
      ["Ocean’s Prison", "Yoi, 2 Actions, Reach 4, Blast 2, Concentration up to 1 minute: failed DEX save deals 4d8+12 and Freezes; success halves damage without Freezing. Allies can choose to fail, become Frozen for 1 turn only, and heal instead for half the damage."],
      ["Water Compression", "Yoi, 1 Action: compress a source into a floating bead. For 24 hours ignore the water source requirement, impose disadvantage on incoming melee attacks, and gain one Burst of Speed each turn start in initiative. Safe Rest for a week before using it again."]
    ])
  ]);

  return classes;
});
