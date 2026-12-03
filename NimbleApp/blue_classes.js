(function (root) {
  "use strict";

  const sourceLabel = "Blue's Codex";
  const feature = (level, name, description, page, options = {}) =>
    ({ level, name, description, subclass: "", page, sourceLabel, ...options });
  const entry = (name, description, page, options = {}) =>
    ({ name, description, page, sourceLabel, ...options });
  const select = (level, name, description, page, choiceSpec) =>
    feature(level, name, description, page, {
      choice: true, ...(choiceSpec.catalog ? { catalog: choiceSpec.catalog } : {}), choiceSpec
    });
  const catalogChoice = (level, name, description, page, catalog) =>
    select(level, name, description, page, { kind: "catalog", catalog, count: 1 });
  const statChoice = (level, name, stats, page) =>
    feature(level, name, `Increase either ${stats.join(" or ")} by 1.`, page, { choice: true, stats });
  const combine = (core, groups) => ({
    subclasses: Object.keys(groups),
    features: [...core, ...Object.entries(groups).flatMap(([subclass, [page, rows]]) =>
      rows.map(([level, name, description, options]) => feature(level, name, description, page, { ...options, subclass })))]
      .sort((a, b) => a.level - b.level)
  });

  const turrets = [
    ["Rifle Turret", "Offense", "Range 12; 1d10 piercing. Special: make INT shots without Rushed Attack penalties."],
    ["Flame Turret", "Offense", "Line 4; 1d8 fire. A crit also makes targets Smoldering. Special: Burst 1 for INTd8 fire and opaque smoke that lasts 1 minute or until dispersed. The printed example uses d6s instead of d8s; confirm the die with the GM."],
    ["Rocket Turret", "Offense", "Range 8, Blast 3; 1d12 fire, halved on a successful DEX save. Cannot target enemies within Range 2. Special: fire again at triple Range, adding 3 damage per space traveled (bonus capped at 3 × LVL); ignore armor."],
    ["Healing Turret", "Utility", "Allies in Burst 2 gain 1d4 + INT temporary HP for 1 turn. Special: heal INTd4 HP and grant the same roll in temporary HP to those allies."],
    ["Electro-Net Turret", "Utility", "Reach 6; 1d6 lightning and, on a hit, Slowed for 1 turn. Special: Reach 6, Blast 2, INTd6 damage; leave Slowed Terrain for 2 rounds. Entering a space there or starting or ending a turn there deals INT lightning that ignores armor. A failed STR save also inflicts Restrained and Dazed for 1 turn."],
    ["Thumper Turret", "Utility", "Burst 1; 1d8 force. Large or smaller enemies fail a DEX save and fall Prone, or succeed and become Slowed for 1 turn. Special: Burst 2 with +INTd8 force; a failed DEX save pushes a Large or smaller enemy INT spaces, knocking it Prone if pushed the full distance. A successful save instead Slows it for 1 minute."]
  ].map(([name, role, description]) => entry(name, description, 47, {
    role, activation: "1 Action", toolbeltActivation: "2 Actions", toolbeltCost: 1
  }));

  const kits = [
    ["Grenade Kit", "Cryo Grenade (Range 6): 2d6 cold, half to targets adjacent to the chosen space. Toolbelt modes (2 actions): Flame Grenade (Range 6, Blast 3) deals 2d6 fire and applies Smoldering on hit; it can miss or crit. For 1 round, entering each burning space deals INT fire that ignores armor. Smoke Grenade (Range 6, Blast 3) creates opaque smoke for 1 minute or until dispersed. Concussion Grenade (Range 6, Blast 2) Dazes for 1 turn; a failed STR save also Blinds and Slows. Every 5 levels, add 5 damage to Cryo Grenade and Flame Grenade."],
    ["Elixir Gun", "Tranq Dart (Range 8): 1d4 piercing, plus 1d4 acid on hit. Toolbelt modes (2 actions): Glob Shot (Range 8) Slows for 1 minute, then bounces to the nearest other target within Range 8; Slow an enemy or grant an ally a one-time +2 Speed within 1 minute. Fumigate (Cone 3) deals 3d4 acid to enemies and clears one non-Wound negative condition from each ally in the cone. Super Elixir (Range 8, Blast 3) heals allies for INT HP immediately and again at the start of their next turn. Every 5 levels, add 6 acid damage to Tranq Dart and Fumigate and 2 healing to Super Elixir."],
    ["Flamethrower", "Flame Jet (Reach 4): 1d8 fire ignoring armor, doubled against a Smoldering target; a crit inflicts Smoldering. Toolbelt modes (2 actions): Flame Blast (Cone 3) deals 2d8 fire ignoring armor and makes targets Smoldering on hit. Air Blast (Reach 4) deals 3d8 fire; Large or smaller targets that fail a STR save are pushed INT spaces. Air Blast cannot miss a Smoldering target, which automatically fails the save. Napalm (Reach 4, Wall 4) lasts 1 minute or until dispersed; anyone entering an adjacent space or starting or ending a turn adjacent takes KEY fire ignoring armor. Every 5 levels, add 5 damage to Flame Jet, Flame Blast, and Air Blast and 2 to Napalm."],
    ["Med Kit", "Med Blaster (Reach 2): grant INT temporary HP for 1 round, or heal INT HP instead if the target is Bloodied. Toolbelt modes (2 actions): Vital Burst (Cone 2) heals 2 × INT HP. Cleansing Mist (Burst 2) heals 1d4 HP and clears one negative condition per target. Stim Pack (Reach 2) grants an ally +2 Speed and +1 maximum action on its next turn, then Dazes it for 1 turn at the end of the round. Every 5 levels add 2 to the temporary HP or healing from Med Blaster, Vital Burst, and Cleansing Mist."],
    ["Electro Baton", "Counts as a mace. Strike (Reach 1): 2d6 + STR lightning; roll with advantage while Charged and gain Charged on a crit. Toolbelt modes (2 actions): System Shock (Reach 1) deals 2d6 + STR lightning and spends Charged if present. If spent, the target saves STR or is Stunned; on a success it is Dazed for 1 turn. Arc Leap (Range 6) grants Charged and teleports you to the chosen spot, then deals 2d6 in Burst 1 ignoring armor. Discharge (Reach 1) deals 2d6 lightning ignoring armor and can miss or crit; spend Charged if present to make it Burst 2 instead. Every 5 levels add 6 damage to Strike and System Shock, and 4 to Arc Leap and Discharge."]
  ].map(([name, description]) => entry(name, description, 48, {
    activation: "1 Action", toolbeltActivation: "2 Actions"
  }));

  const firearms = [
    ["Pistol", "2d6", "Reach 6, Light, Ammo 6", 6, 60],
    ["Rifle", "2d10", "Range 12, 2-handed, Ammo 2, Precise (with advantage, crit on 8+)", 2, 150],
    ["Blunderbuss", "2d8", "Cone 3, 2-handed, Ammo 1, Scatter (half damage beyond 1 space)", 1, 120]
  ].map(([name, damage, properties, ammo, priceGp]) => entry(name,
    `${damage} piercing; ${properties}. After ${ammo} shots, reload for 1 action. Costs ${priceGp} gp.`, 48,
    { damage, damageType: "Piercing", properties, ammo, priceGp }));

  const gadgets = [
    [49, "Rocket Boots", "1 Action", "Clear Restrained and Grappled, then leap 8 spaces without falling damage. Enhanced: deal 5 + LVL damage in Burst 1 at takeoff and landing, ignoring armor and applying Smoldering on hit. Passive: halve falling damage."],
    [49, "AED", "Free Reaction", "Once per Safe Rest, when you would reach 0 HP, stop at 1 HP instead, gain Charged, and deal LVL lightning in Burst 1 ignoring armor. Enhanced: heal INT + LVL HP. Passive: +1 maximum Wound."],
    [49, "Hidden Pistol", "1 Action", "Make a pistol attack at Reach 2 without Rushed Attack penalties. Enhanced: attack every enemy within Reach 2 instead. Passive: +1 Ammo for firearms."],
    [49, "Surprise Battering Ram", "2 Actions", "Reach 2; STRd8 force. A hit pushes a Large or smaller target 2 spaces away. Enhanced: Daze the target for 2 turns. Passive: advantage on saves against forced movement."],
    [49, "Hidden Mine", "Reaction", "Trigger when an enemy enters a space within Range 6. Deal STRd8 force ignoring armor to it and adjacent enemies; a successful DEX save halves the damage. Enhanced: if the first target is Large or smaller and fails its save, launch it INT spaces backward. Passive: halve damage from your own explosives."],
    [49, "Utility Goggles", "Free Action", "Gain advantage on your next roll. Enhanced: treat that roll as 2 higher; exceeding the die's maximum counts as a crit. Passive: see in darkness."],
    [49, "Elemental Munition", "Free Action", "Reload your firearms and choose acid, cold, fire, or lightning for their damage until the next reload. Enhanced: attacks add STR damage of that type and ignore armor. Passive: +1 Ammo for firearms."],
    [49, "Ether Capacitator", "Reaction", "When magical damage hits you, recover 2 Toolbelt scraps. Enhanced: halve the triggering damage. Passive: +2 Toolbelt capacity."],
    [49, "Slick Shoes", "Free Action", "Grease the spaces you enter this turn. For 1 minute or until removed, grease makes Slowed Terrain and anyone entering it must save DEX or fall Prone. Enhanced: also grease the spaces adjacent to you. Passive: ignore Slowed Terrain you create."],
    [49, "Mist Cloak", "1 Action", "Become Invisible for 1 minute, ending early if you attack or use an ability. Enhanced: become Hidden as on a successful Stealth check. Passive: become Invisible in smoke, mist, fog, or similar gases."],
    [49, "Mechanical Familiar", "1 Minute", "Create a mechanical Magical Familiar for 24 hours. Enhanced: spend 1 action to destroy it in a burst for STRd6 fire; the source does not give a Burst size. Passive: advantage on Perception while it is active."],
    [49, "Smoke Screen", "2 Actions", "Range 6; create opaque smoke in a Line 6 or Blast 4 for 1 minute or until dispersed. Enhanced: extend it to all adjacent spaces. Passive: see through smoke and other gases."],
    [50, "Elixir B", "1 Action", "Raise one stat by 1 for 2 turns. Enhanced: extend to 1 minute, then become Stunned for 1 turn. Passive: gain 1 extra temporary HP whenever you receive temporary HP."],
    [50, "Elixir U", "Free Action", "Gain +1 maximum action for 1 turn. Enhanced: the effect lasts 1 + STR turns, then you are Stunned for 1 round. Passive: +2 to Initiative rolls."],
    [50, "Elixir C", "Reaction", "When you gain a negative condition, clear one non-Wound negative condition; recover 1 action if you were Dazed. Enhanced: clear all non-Wound negative conditions. Passive: advantage on saves against Poisoned."],
    [50, "Elixir S", "Reaction", "When attacked, become Tiny for 1 round. All attacks against you miss, but you cannot deal damage or heal allies. Enhanced: advantage on non-STR saves while Tiny. Passive: choose your normal size or one smaller until your next Safe Rest."],
    [50, "Elixir R", "Free Action", "Once per Safe Rest, regain all spent actions, then lose the same number next turn. Enhanced: skip the loss next turn. Passive: while Dying, the STR DC to take an action is 8."],
    [50, "Elixir H", "1 Action", "Heal 2d4 + 4 HP. Enhanced: heal 3d6 + 6 HP instead. Passive: heal +INT HP when you drink a healing potion or Elixir H."],
    [50, "Omni-Tool", "1 Minute", "Turn your tool set into another kind. Enhanced: add 5 to the first check with the new set. Passive: you always have the most recent set you created. Confirm available tools and activities with the GM."],
    [50, "Endothermic Shell", "2 Actions", "Requires a firearm. Range 6, Blast 3; STRd8 cold. Targets that fail a STR save are Restrained; on success they are Slowed for 1 round. Enhanced: leave Slowed Terrain for 1 minute. Passive: Slowed you apply lasts 1 turn longer."],
    [50, "Glue Shell", "2 Actions", "Requires a firearm. Range 6, Blast 3; create Slowed Terrain for 1 minute or until dispersed. Starting or ending a turn there requires a STR save to avoid Restrained. Enhanced: departing creatures are Slowed for 2 more turns. Passive: advantage on Grapple (STR) saves."],
    [50, "Acid Shell", "2 Actions", "Requires a firearm. Range 6, Blast 3; STRd4 damage, inflicting Sundered on damage. A target can spend an action to clear it. Enhanced: Sundered lasts for 2 attacks. Passive: your acid damage ignores Medium Armor."],
    [50, "Tool Wrench", "1 Action", "Counts as a mace. Reach 1; 1d6 + STR bludgeoning. Targeting your turret undeploys it and refunds its scrap instead. Enhanced: Daze a target for 3 turns or let the turret last 3 more rounds. Passive: you can make turrets Tiny."],
    [50, "Deployable Shield", "Free Reaction", "Requires a shield. When you Defend, add INT Armor. Enhanced: add 2 × INT instead. Passive: shields no longer occupy a hand."],
    [50, "Repulsion Armor", "Free Reaction", "When you Defend, deal STRd8 force to the melee attacker. Enhanced: push a Huge or smaller attacker STR spaces away. Passive: +1 Armor."],
    [50, "Amp Armor", "Free Reaction", "When you Defend, gain Charged and deal STR lightning to adjacent enemies. Enhanced: teleport up to your Speed after the attack resolves. Passive: +1 Armor."]
  ].map(([page, name, activation, description]) => entry(name, description, page, {
    activation, toolbeltCost: 1, enhancedToolbeltCost: 2
  }));

  const engineerCore = [
    feature(1, "Toolbelt", "Carry up to 2 × (INT + STR) scraps. Spend them on inventions and replenish them all on a Safe Rest.", 45),
    feature(1, "Proficiencies", "Leather and shields; firearms, weapon kits, and gadgets. Begin with Cheap Hides, a Pistol, a Tool Kit, and your first invention.", 45),
    feature(2, "Gadget Rules", "A gadget's passive works without spending scraps and can benefit an ally carrying it. Only an Engineer can activate one: spend 1 scrap for the ordinary effect, or 2 total for the enhanced effect. You cannot learn the same gadget twice.", 49,
      { toolbeltCost: 1, enhancedToolbeltCost: 2 }),
    feature(2, "Tinkering", "Make up to STR small disposable devices per day, such as a flare, a noisemaker, or a lockpick. Each breaks after one use.", 45),
    feature(2, "Reduce, Reuse & Recycle", "You can reselect eligible Engineer options after a Safe Rest or at least an hour of tinkering.", 45),
    feature(3, "Mechanical Mayhem (1)", "You automatically learn to build and deploy a Rifle Turret.", 45,
      { catalog: "Turrets", grants: ["Rifle Turret"] }),
    feature(3, "Turret Deployed!", "Once per turn, take 1 action and spend 1 scrap to put a known turret in an adjacent space.", 45,
      { activation: "1 Action", toolbeltCost: 1 }),
    feature(3, "Turret Rules", "Your turret is a Small stationary object. It activates on placement; on later turns use 1 action to activate it. It is destroyed by a single hit dealing LVL damage and normally lasts until initiative ends or you deploy a replacement. A turret counts separately for Rushed Attacks. Its special takes 2 actions and 1 scrap, then destroys it.", 47,
      { toolbeltActivation: "2 Actions", toolbeltCost: 1 }),
    feature(5, "Testing In Progress!", "Once per encounter, deploy a turret for 0 scraps; the action is still required.", 45, { toolbeltCost: 0 }),
    statChoice(6, "Secondary Stat Increase", ["INT", "STR"], 46),
    feature(7, "Auto Deploy!", "When you roll Initiative, place a Rifle Turret without spending a scrap or using up a turret slot.", 46, { toolbeltCost: 0 }),
    feature(10, "Overclocked (1)", "Add INT to the damage, temporary HP, and healing from your turrets.", 46),
    feature(13, "Jumpstart (1)", "Recover 2 Toolbelt scraps when you roll Initiative.", 46),
    feature(14, "Turret Fortifications", "Your turrets become Medium and can provide Cover to Medium or smaller creatures.", 46),
    feature(16, "Overclocked (2)", "Add a die to your turret damage, temporary HP, and healing.", 46),
    feature(17, "Jumpstart (2)", "Recover 4 Toolbelt scraps instead of 2 when you roll Initiative.", 46),
    feature(19, "Epic Boon", "Choose an Epic Boon.", 46, { choice: true }),
    feature(20, "Mechanical Prodigy", "Increase two different stats by 1 each. You can now deploy a turret anywhere within Reach 8.", 46)
  ];
  for (const [index, level] of [1, 5, 9].entries()) {
    engineerCore.push(catalogChoice(level, `Kit Training (${index + 1})`, index
      ? "Learn another weapon kit."
      : "Learn one weapon kit as your first invention. A kit swaps and stows like a weapon. Its basic move takes 1 action; its Toolbelt modes take 2 actions and spend scraps (p. 48 does not give a scrap amount).",
    level <= 5 ? 45 : 46, "Weapon Kits"));
  }
  for (const [index, level] of [2, 4, 6, 8, 10, 12, 14, 16, 18, 20].entries()) {
    engineerCore.push(catalogChoice(level, `Gadgeteer (${index + 1})`, "Learn to make one gadget you do not already know.",
      level <= 5 ? 45 : 46, "Gadgets"));
  }
  for (const [index, level] of [7, 11, 15].entries()) {
    engineerCore.push(catalogChoice(level, `Mechanical Mayhem (${index + 2})`, "Learn to build and deploy one more turret type.", 46, "Turrets"));
  }
  for (const level of [4, 8, 12, 16]) engineerCore.push(statChoice(level, "Key Stat Increase", ["INT", "STR"], level === 4 ? 45 : 46));
  for (const level of [5, 9, 13, 17]) engineerCore.push(statChoice(level, "Secondary Stat Increase", ["DEX", "WIL"], level === 5 ? 45 : 46));

  const engineer = {
    ...combine(engineerCore, {
      "Ingenious Scrapper": [51, [
        [3, "Scrapper's Armory", "Gain proficiency with hammers, maces, and mail armor."],
        [3, "Gyroscopics", "Deploy gyros instead of turrets. They occupy your space, move with you, and use your position as the origin of their effects."],
        [7, "Applied Force", "On a hammer or mace hit, you can spend 1 scrap to add LVL force damage that ignores armor. Push all adjacent Large or smaller enemies 1 space away.", { toolbeltCost: 1 }],
        [11, "Kinetic Stabilizers", "In mail, reduce incoming bludgeoning, piercing, and slashing damage by STR and gain advantage on saves against forced movement."],
        [15, "Bulwark Gyro", "Once per Safe Rest, use 1 action to protect yourself and allies in Burst 3. For 1 minute each protected creature reduces damage from any source by LVL.", { activation: "1 Action" }]
      ]],
      "Ingenious Mechanist": [51, [
        [3, "Master Technician", "Maintain up to two active turrets of any combination. The once-per-turn deployment limit no longer applies."],
        [3, "Extra Plating", "A single instance of damage must reach 2 × LVL to destroy one of your turrets."],
        [7, "Targeting Matrix", "After your turret damages an enemy, the next attack against it has advantage."],
        [11, "Coordinated Assault", "Once per turn when you attack with a firearm, every Rifle Turret in range fires at the target. Each shot uses your attack's outcome: hit, crit, or miss."],
        [15, "Optimized Activation", "Once per Safe Rest, spend 1 action and 1 scrap to use the special of every active turret without destroying any of them.", { activation: "1 Action", toolbeltCost: 1 }]
      ]],
      "Ingenious Alchemist": [52, [
        [3, "Elixir Savant", "To choose this subclass, already know Med Kit or Elixir Gun. Gain the other kit without spending a Kit Training pick; if you know both, there is nothing to add.",
          { catalog: "Weapon Kits", grantSpec: { kind: "unlearned", options: ["Med Kit", "Elixir Gun"], count: 1 } }],
        [3, "Shared Elixirs", "Your Elixir gadgets gain Reach 6. Spend 1 action to throw one to an ally, who gains its active effect for the normal duration but not its passive.", { activation: "1 Action" }],
        [7, "Enhanced Formula", "Add 3 to the damage, temporary HP, and healing you produce with Med Kit, Elixir Gun, Healing Turret, or gadgets."],
        [11, "Potent Concoction", "Whenever you grant an ally temporary HP, add INT Armor to that ally until those temporary HP end. Stim Pack no longer Dazes its recipient."],
        [15, "Medical Dispersion Field", "Once per Safe Rest, start a 1-minute field as a free action. When you regain HP, each ally in Burst 3 heals INT HP, or 2 × INT HP if you are at full HP.", { activation: "Free Action" }]
      ]]
    }),
    catalogs: { "Weapon Kits": kits, Gadgets: gadgets, Turrets: turrets, Firearms: firearms },
    starting: ["INT STR", 8, 13, "INT WIL", "Cheap Hides", "", "Pistol", "Tool Kit"],
    flavor: "A battlefield tinkerer who spends salvaged scraps on specialized weapon kits, gadgets, and mechanical sentries."
  };

  const sculpting = [
    ["Splinter", "A Soul Touched enemy takes STR damage for each space it moves willingly. This damage ignores armor."],
    ["Frozen Touch", "A Soul Touched enemy remains Slowed while marked."],
    ["Jinxed", "A Soul Touched enemy remains Cursed while marked."],
    ["Soothing", "A Soul Touched enemy has disadvantage on saves to clear the mark."],
    ["Shared Anguish", "After a successful Soul Twist, you may spend 1 mana to mark a second target within Reach 4 of the first and deal half the damage the first target took."],
    ["Overflowing Essence", "When casting a spell, spend 1 mana per target you want to make Soul Touched. This spending bypasses the normal casting limits."],
    ["Lingering", "When a Rite clears a Soul Touched mark, you may spend 1 mana to put it back after resolving the Rite."],
    ["Painful Bond", "After a successful Soul Twist, spend 1 mana to also mark every target adjacent to the first."],
    ["Soul Channeling", "Once per turn, you may Soul Twist yourself for 0 actions."],
    ["Corpsesong", "After exploiting a corpse, your next Soul Twist costs 0 actions."],
    ["Dying Surge", "While Dying, spend 0 actions on your first Soul Twist each turn."],
    ["Bloodsong", "After gaining a Wound, your next Soul Twist costs 0 actions."],
    ["Rupture", "When a target saves to clear its Soul Touched mark, deal STR + LVL damage to all enemies adjacent to it, ignoring armor."],
    ["Agony", "A target that saves to clear its mark takes STR + LVL damage, ignoring armor."],
    ["Dissonance", "A target that saves to clear its mark is Dazed for 1 turn."],
    ["Earthbind", "A target that saves to clear its mark falls Prone."],
    ["Armor of Unfeeling", "A Soul Touched ally gains Armor equal to your STR while marked."],
    ["Gaze Beyond", "A Soul Touched ally can see in normal and magical darkness while marked."],
    ["Ghostly Form", "A Soul Touched ally can pass through solid objects. If it ends a turn inside one, it takes damage equal to your soul power and has Full Cover but is Blinded while inside."],
    ["Warmonger", "If a harmful Rite would affect a Soul Touched ally, apply it to every adjacent enemy instead."]
  ].map(([name, description]) => entry(name, description, 57));

  const rites = {
    "Soul Rite": [55, 8, [
      ["Ruin", "Deal your soul power in cold damage that ignores armor."],
      ["Haunt", "The target is Frightened of you for 1 turn."],
      ["Protect", "Grant temporary HP equal to your soul power for 1 round."]
    ]],
    "Rage Rites": [58, 8, [
      ["Defile", "Against this target, your next spell has advantage 2, or the target has disadvantage 2 on its save."],
      ["Shelter", "Your next harmful spell or Ruin does not affect this target."]
    ]],
    "Iron Rites": [58, 6, [
      ["Warp", "Teleport to a space adjacent to the target."],
      ["Chain", "A Huge or smaller target is Restrained for 1 turn."]
    ]],
    "Defiance Rites": [59, 8, [
      ["Recovery", "Heal an ally for LVL HP. Spend up to your highest unlocked spell tier in mana to add 5 HP per mana."],
      ["Purity", "Clear two non-Wound negative conditions from the target."]
    ]],
    "Reanimation Rites": [59, 8, [
      ["Ravage", "Order each remaining minion to move up to 12 spaces and attack for 1d12 damage that ignores armor."],
      ["Feast", "Order each remaining minion to move up to 6 spaces and attack for 1d8; each hit restores 2 HP per damage die."]
    ]],
    "Suffering Rites": [60, 8, [
      ["Meekness", "Daze the target for 2 turns."],
      ["Corrupt", "Apply an Impaired condition of your choice to the enemy for 2 turns. Until it ends, the enemy loses its resistances."]
    ]]
  };
  const riteTarget = (name) => name === "Reanimation Rites" ? "one of your undead minions" : "the target";
  const riteActivation = (name, reach) =>
    `Spend 1 action (Reach ${reach}) and clear Soul Touched from ${riteTarget(name)}. If you did not clear it, the Rite has no effect.`;
  const riteRow = (level, name, extra = "") => {
    const [, reach, options] = rites[name];
    return [level, name, `${riteActivation(name, reach)} Choose one: ${options.map(([option, description]) =>
      `${option} — ${description}`).join(" ")}${extra ? ` ${extra}` : ""}`, {
      activation: "1 Action", catalog: "Soul Rites", grants: options.map(([option]) => option)
    }];
  };
  const riteCatalog = Object.entries(rites).flatMap(([name, [page, reach, options]]) =>
    options.map(([option, description]) => entry(option, `${riteActivation(name, reach)} ${description}`, page,
      { activation: "1 Action", group: name })));
  const [, soulRiteName, soulRiteDescription, soulRiteOptions] = riteRow(1, "Soul Rite");

  const utility = (level, name, count, page) => select(level, name,
    `Learn ${count === 1 ? "one Utility Spell" : "two Utility Spells"}.`, page, { kind: "utility", count });
  const specterCore = [
    select(1, "Dark Knowledge", "Choose two schools from the Book of Ruin: Shadow, Death, Blood, or Curse. Learn their cantrips.", 55,
      { kind: "school", count: 2, options: ["Shadow", "Death", "Blood", "Curse"] }),
    feature(1, "Proficiencies", "Cloth armor; blades, wands, and staves. Start with Adventurer’s Garb, a Dagger, and a lost-soul companion.", 55),
    feature(1, "Soul Twist", "For 1 action (Reach 8), deal cold damage equal to your soul power and inflict Soul Touched. An ally takes no damage. Your soul power starts at 1d8.", 55, { activation: "1 Action" }),
    feature(1, "Soul Touched", "This combat mark enables your Rites for 1 minute or until cleared. Unwilling targets can attempt a free WIL save against your Hero DC at the end of each of their turns to clear it. Track each Specter's mark separately; constructs, undead, and ostensibly soulless creatures can still be marked (FAQ, p. 60).", 55),
    feature(1, soulRiteName, soulRiteDescription, 55, soulRiteOptions),
    feature(2, "Unlock Tier 1 Spells", "Gain access to tier 1 spells in your known schools. Mana equals 3 × INT + LVL and refills on a Safe Rest.", 55),
    feature(3, "Ghostly Sight", "You can see and speak with Invisible spirits and roaming souls without taking a special action. They generally recognize you as an acquaintance, but need not help or tell the truth.", 55),
    utility(3, "Pierce the Veil (1)", 2, 55),
    feature(3, "Lamentations", "You can reselect eligible Specter options during a Safe Rest spent reflecting or conversing with your lost-soul companion.", 55),
    feature(5, "Soul Twist (2)", "Your soul power becomes 2d8.", 56),
    utility(6, "Pierce the Veil (2)", 1, 56),
    feature(7, "Soul Taker", "When an enemy dies within Range 8, your next Soul Twist this encounter costs no action.", 56),
    utility(9, "Pierce the Veil (3)", 1, 56),
    feature(10, "Soul Twist (3)", "Your soul power becomes 3d8.", 56),
    utility(11, "Undead Master (4)", 1, 56),
    feature(14, "Oblivion", "You can extend a target's Soul Touched mark by Concentrating on it. If the mark is cleared, reapply it when your turn starts while you are still Concentrating. A successful save still clears the mark and triggers effects that respond to that save (FAQ, p. 60).", 56),
    feature(15, "Soul Twist (4)", "Your soul power becomes 4d8.", 56),
    feature(19, "Epic Boon", "Choose an Epic Boon (GM's Guide, p. 23).", 56, { choice: true }),
    feature(20, "Master of the Veil", "Increase two different stats by 1 each. Your soul power becomes 5d8. You can apply a Soul Rite to a second Soul Touched target within Reach.", 56)
  ];
  for (const [index, level] of [2, 6, 9, 13, 17].entries()) {
    specterCore.push(catalogChoice(level, `Soul Sculpting (${index + 1})`, "Learn one Soul Sculpting technique.",
      level === 2 ? 55 : 56, "Soul Sculpting"));
  }
  for (let tier = 2; tier <= 9; tier++) {
    specterCore.push(feature(tier * 2, `Tier ${tier} Spells`, `You can cast and upcast spells to tier ${tier}.`, tier === 2 ? 55 : 56));
  }
  for (const level of [5, 10, 15, 20]) {
    specterCore.push(feature(level, "Upgraded Cantrips", "Apply the next level-based upgrade specified by each cantrip.", 56));
  }
  for (const level of [4, 8, 12, 16]) specterCore.push(statChoice(level, "Key Stat Increase", ["INT", "STR"], level === 4 ? 55 : 56));
  for (const level of [5, 9, 13, 17]) specterCore.push(statChoice(level, "Secondary Stat Increase", ["DEX", "WIL"], 56));

  const specter = {
    ...combine(specterCore, {
      "Eidolon of Rage": [58, [
        [3, "Soul of Rage", "Choose Fire or Lightning as an additional spell school. Ruin may deal cold or the chosen school's damage type. You can cast through obstructions at a Soul Touched target within the spell's normal Range or Reach. If you do, the spell affects only that target, even if it is an area or multi-target spell, and clears its mark. Other normal targeting rules still apply (FAQ, p. 60).",
          { choice: true, choiceSpec: { kind: "school", count: 1, options: ["Fire", "Lightning"] } }],
        riteRow(3, "Rage Rites"),
        [7, "Spirit Siphon", "A spell cast through Soul of Rage gets the effect of one tier higher even if you have not unlocked that tier, up to tier 5."],
        [11, "Raging Ruin", "Ruin can damage the targeted enemy and every enemy adjacent to it."],
        [15, "Destruction", "Once per round, a spell you cast through Soul of Rage gets a bonus equal to your soul power. Healing spells do not get this bonus."]
      ]],
      "Eidolon of Iron": [58, [
        [3, "Iron Armory", "Choose two melee weapons to become proficient with. Also gain proficiency with plate armor and shields, and you may use a shield as a spellcasting focus.",
          { choice: true, choiceSpec: { kind: "weapon", count: 2, melee: true } }],
        [3, "Soul of Iron", "Once per turn on a melee hit against a Soul Touched target, you may use Ruin or Haunt on it within the same action and gain KEY temporary HP for 1 round."],
        riteRow(7, "Iron Rites", "When you use an Iron Rite or Protect, you may make a melee weapon attack in the same action without Rushed Attack penalties."),
        [11, "Soul Reflection", "When an attacker removes temporary HP granted by Protect or Soul of Iron, it takes the amount lost as damage that ignores armor."],
        [15, "Soul Forged", "While you are Soul Touched, add your soul power in damage to the first weapon attack you make each turn."]
      ]],
      "Eidolon of Defiance": [59, [
        [3, "Soul of Defiance", "A Soul Touched ally cannot be moved against its will. Regardless of distance, you may clear an ally's mark to Help that ally as a free reaction.", { activation: "Free Reaction" }],
        riteRow(3, "Defiance Rites"),
        [7, "Reclaim Essence", "Whenever you clear Soul Touched, heal STR HP."],
        [11, "Ghostmirror", "When you use Protect or a Defiance Rite, you may give the same benefits to a second ally within Reach 8 of the first. The second ally does not need a mark and does not lose it if marked."],
        [15, "Generosity", "Using Soul of Defiance to Help an ally can also give it the effect of Protect or a Defiance Rite in that reaction at no action cost."]
      ]],
      "Eidolon of Reanimation": [59, [
        [3, "Reanimated Soul", "Instead of a normal Soul Twist, conjure one d8 undead minion per die of soul power within Reach 8. You can have at most the lower of STR or LVL minions. A non-minion enemy that dies within Range 8 immediately rises as one of your minions if you have room. Your minions follow normal minion rules, are Soul Touched, and die if their mark is cleared. They count separately for Rushed Attacks. Spend 1 action to have all minions move up to 6 spaces and attack for 1d8. When a minion dies, its attacker becomes Soul Touched."],
        riteRow(7, "Reanimation Rites", "Clearing a minion's mark leaves an exploitable corpse that dissolves after 1 hour."),
        [11, "Twitchy", "If an enemy willingly leaves a space adjacent to your minion, it takes STR damage that ignores armor."],
        [15, "Death Nova", "Once per round when your minion would be destroyed, use a free reaction to apply Ruin or Haunt to it and to all adjacent enemies.", { activation: "Free Reaction" }]
      ]],
      "Eidolon of Suffering": [60, [
        [3, "Soul of Suffering", "When you Soul Twist an unwilling target, you can choose which stat it saves with to clear the mark."],
        riteRow(3, "Suffering Rites"),
        [7, "Rotting Flesh", "An enemy that saves to clear Soul Touched is Poisoned for 1 round."],
        [11, "Feed the Corruption", "If you gain a negative condition other than Dying or Bloodied while Soul Touched, gain STR temporary HP. You may apply the same condition for the same duration to an enemy within Reach 8."],
        [15, "Poltergeist", "Once per round, when you use a Soul or Suffering Rite, you can also apply Haunt to that target at no action cost."]
      ]]
    }),
    catalogs: { "Soul Sculpting": sculpting, "Soul Rites": riteCatalog },
    starting: ["INT STR", 8, 13, "INT WIL", "Adventurer’s Garb", "", "Dagger", "Lost-soul companion"],
    flavor: "A spellcaster who marks living and dead foes alike, then channels those marks into damage, protection, or control."
  };

  const classes = { Engineer: engineer, Specter: specter };
  if (typeof module !== "undefined" && module.exports) module.exports = classes;
  else root.NimbleBlueClasses = classes;
})(globalThis);
