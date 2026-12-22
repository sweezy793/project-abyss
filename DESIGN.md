# Project: Abyss
## Exploration build • 0.2.1

**A tiny aquarium fish pilots mechanical predators to bring Professor Pine home.**

Pine’s label **P.I.P.** stands for **Pelagic Intelligence Project**. Pip is the name he actually uses. He studies how genetically enhanced marine life communicates on an alternate Earth where prehistoric creatures survived. Pip is silent. Their shared language begins with three taps on the aquarium glass.

Pine’s former friend Elias Voss wanted to sell the research to the military. Pine refused and removed Voss from the company. Voss hired a private military crew to kidnap Pine and obtain the locked gene bank. The opening shows the abduction. Hostile machines and collared animals provide the opposition during play. The story ends with Pine safe and the three taps answered.

### What the player learns

1. **The nursery.** Four flat cartoon stills show the three-tap greeting, Pine’s abduction, the tank breaking and Pip emerging above the reef. Pip’s colors match the selected species. Start among corals and schooling fish. Even a reef fish is several times Pip’s length. The first objective is an amber glint on the seabed. Before boarding there is no bite, sonar, chart, workshop or powered dash.
2. **The descent.** Swim roughly 100 m to the wreck. Before boarding, Pip cruises at 2.4 m/s or 3 m/s as Voltwing. The initial current eases after 3.5 seconds. Sharks patrol deeper water. Move past them, change direction when they wind up and approach the abandoned Kestrel. The first guardian is in a separate lair more than 300 m from the nursery.
3. **The cockpit.** Board at close range. Echo boots with the sub and explains the controls. The Kestrel has 28 out of 100 hull points. Collect three metal scraps and seal the hull to survive below 54 m. Food powers the drive. Physical salvage repairs the ship. Research points unlock paired skills.
4. **The survey.** Travel reveals the immediate area on the chart. Sonar expands it to a 63 m radius, or 96 m after the mapping upgrade. Scan animals and investigate eight optional signals, two per region. A signal yields a log entry and three knowledge points. Custom pins and chart coverage persist across saves.
5. **The guardians.** Approach the lair with a sealed, region-appropriate hull. Fight at close range or scan the collar three times. The first nonlethal rescue attracts Inky, an octopus who extends salvage reach. Entering the next region before resolving its predecessor sends that guardian after Pip. A catch is lethal. The player can try to escape back into the previous reef.
6. **The reunion.** Find the prison sub beyond the final guardian and scan the lock. The epilogue features the selected fish and the professor.

### A connected world

The four regions occupy one water column with a seabed extending about 1.7 km along the main axis and 0.44 km across. Longitudinal bands are 420 m apart. The light, water color and ambient score respond along the route. A common elevation function drives rendering, the map and movement. Crossing between regions retains position, speed, heading and the live scene. Retreat and revisit earlier habitats freely. The outer edge uses a return current.

| Region | Guardian and lair | Vehicle | Pressure rating | Reward |
| --- | --- | --- | --- | --- |
| Sunlit Gardens | Crownjaw in the Ivory Vault | Kestrel, a piranha sub | 153 m sealed | Stagger on dash |
| Emerald Forest | Veil Serpent in the Drowned Spires | Current, an eel sub | 302 m | Two seconds of camouflage |
| Thermal Springs | Furnace Ray in Cinder Caldera | Thermal Manta | 499 m | Passive hull repair |
| Midnight Trench | Hollow Lantern in the Cathedral | Leviathan | Final depth | Resonance unlocks the prison |

### Survival and tuning

- **Species** — Emberfin improves mechanical bite damage by 20%, Bloomtail increases biological health by 25%, and Voltwing improves swim speed by 25%.
- **Difficulties** — Easy removes hunger and halves incoming damage. Survival is standard. Hardcore increases damage by 35% and erases the run when Pip dies. A territorial guardian’s lethal catch overrides ordinary damage reductions.
- **Damage** — A sub failure destroys the vehicle. Pip survives at the haven and must rebuild using its emergency frame. The frame restores the last unlocked hull type at 32 HP. An ordinary death or vehicle loss retains 70% of carried metal rounded down. After the first seal, two scraps restore up to 60 hull points.
- **Progression** — Each subsequent hull requires the previous boss reward and a combination of metal and food power. The three upgrades cost 3/2, 4/3 and 5/4 metal/power respectively. Knowledge branches improve scanning and salvage, bites and combos, or protection and healing.
- **Feel** — Body waves travel down the spine. Fins and tails flex. Bites have a wind-up, an impact window and a recovery. Dash changes acceleration, bank, camera field of view and thruster wake. The camera pulls back as the vessel grows. First person adds a canopy after boarding.

## Next commercial milestone

The current route is a compact proof of play. It uses procedurally modelled fish, repeated reef elements and scripted encounters. The map is a horizontal survey, with no vertical layers. Scenery collisions and camera occlusion are approximate. The sub changes directly into the next model at upgrade time. There is no free exit and re-entry after boarding. The campaign has no multiplayer, Steam services, controller support or cloud saves.

**First, test discovery.** Observe five first-time players without coaching. Can they identify the wreck as a vehicle, understand when controls unlock and find the three scraps? Measure how much they explore when Follow is optional. If they spend most of the dive following markers, replace exact salvage bearings with directional sound, light and current cues. Check whether the lethal pursuit feels forecast and fair.

**Then, invest in the first 30–60 minutes.** Author a nursery, a kelp refuge and diverging routes to the wreck. Add paths only bare Pip can enter, voluntary docking and distinct movement and tactics for each vehicle. Replace repeated underwater structures with bespoke landmark scenes. Give each guardian a different nonlethal interaction. Preserve the pressure to survive and the emotional reason to explore.

**Visual and technical production.** Compare the procedural surfaces against fish anatomy and locomotion references, then commission or build rigged hero assets with authored textures and multiple levels of detail. Profile sustained frame time, input latency, memory, heat and load times on low-end Android, iPhone, tablet and desktop GPUs. Provisional targets are 30 fps on mobile and 60 fps on desktop. Real-device measurements remain pending.

**Release review.** Add gamepad navigation, remapping, reduced-motion options, localization, save migration and recovery tools. Validate the complete campaign with external players. Review asset rights, title availability, desktop packaging and storefront integration before commercial release. Player reception can only be established through testing.
