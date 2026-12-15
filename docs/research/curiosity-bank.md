# Curiosity bank: famous things with a hidden, true mechanism (2026-12-01)

Owner's brief (2026-12-01): find the surprising, true mechanisms behind things every US/UK viewer already has a picture of
(household objects, cars, planes, phones, buildings, the body, nature, space), so viewers get curious and stay to the end.
Format: AGENTS.md "Inside the famous object" and `docs/research/title-thumbnail-study.md` (one nameable object, plain title
"How X Works" / "What's Inside X?", cut open in 3D part by part).

## 0. Method and limits (read first)

- **Demand evidence** = YouTube autocomplete (`suggestqueries.google.com`, ds=yt), fetched 2026-12-01. "AC: ..." gives the
  suggestions seen; "AC: none" means the query returned nothing (weak or phrased wrongly), not that nobody searches.
  **No view counts were checked** (no vidIQ, no outlier search). Where the table says "needs outlier check", find a 1 M+ video
  on the same object before scripting. Known outlier sources already in the repo: `docs/research/hooks-and-viewers.md` §1, `title-thumbnail-study.md`.
- **Sources**: every URL in the table returned HTTP 200 on 2026-12-01 (Wikipedia, NASA, NOAA, NWS, Nobel, DENSO, NIDDK, NIDCD,
  ShakeOut, ACS, DOE, Sydney Opera House). I chose a fetchable page where Britannica, CDC, NHTSA, MIT News and RNLI blocked or
  moved (403/404). Wikipedia is used where no better page loaded: **before scripting, follow its citation to the primary source**.
  I read only the page title for most; I read page text for NASA microgravity (confirms "falling around Earth") and NIDDK
  (about 150 quarts filtered a day, 1-2 quarts leave as urine). Anything else is the mechanism as I know it: mark = **(verify)**.
- **Not in this list on purpose** (made, held or already ranked in `hooks-and-viewers.md` §5): cables, Hoover Dam, Statue of
  Liberty, zipper, house fire, plane seat, car trunk, igloo, elevator, microwave, river tunnel, yakhchal, Cheyenne Mountain,
  icebreaker, plus the §5 candidates (ship floating, black box, AC, air fryer, watch, hydrant, quicksand, rip current, bear,
  frog, beetle, woodpecker, camel, traffic light, pyramid blocks, Venice, cargo ship). Overlaps the owner asked for by name:
  nuclear-submarine oxygen (row S1; §5 #7 covers submarine air) and the airbag (row I21; §5 #22).
- Format column: **L** = flagship long video (8-15 min), **S** = Short (45-150 s), **L+S** = long video plus Shorts cut from it.
- 3D column = what we cut open. Models: prefer objects with good free models (CC0/CC-BY); a modelling cost note is marked **(model)**.

## 1. Series `inside`: how a famous machine, body part or thing works inside

| # | Famous thing | The viewer's question | The aha (true mechanism) | Source | Demand (autocomplete 2026-12-01) | 3D: what we cut open | Fmt |
|---|---|---|---|---|---|---|---|
| I1 | Noise-cancelling headphones | How can headphones make silence? | Mics hear the noise, a chip plays the same wave upside down; the two cancel in your ear. It works on steady hums (engines), not on sudden sounds. | [Wikipedia](https://en.wikipedia.org/wiki/Noise-cancelling_headphones) | AC: "how noise cancelling headphones work" + airpods, earbuds, animation | Ear cup, wave and anti-wave meeting as a flat line | L+S |
| I2 | Airplane wing | What really holds a plane up? | The "air over the top travels farther to meet up" story is wrong. A wing bends the airflow downward and the air pushes back up. | [NASA Glenn: What is Lift?](https://www.grc.nasa.gov/www/k-12/VirtualAero/BottleRocket/airplane/lift1.html) | AC: "how do airplane wings generate lift / work / create lift" | Wing section, streamlines bending down, pressure colours | L+S |
| I3 | Jet engine | How does it not melt? | Turbine gas is hotter than the blade metal melts. Blades are single-crystal alloy, coated, hollow, and cooled by air bled from the compressor that forms a film over the surface. | [Wikipedia: Turbine blade](https://en.wikipedia.org/wiki/Turbine_blade) | AC: "how does a jet engine not melt" (exact phrase exists), "work", "start" | Engine cut open, one blade cooling passages in glowing colours | L+S |
| I4 | Plane door at cruise | Why can't you open it in the air? | Cabin pressure pushes the door shut with the force of several tons; it is a plug that is bigger than its frame hole. (verify force figure) | [Wikipedia: Cabin pressurization](https://en.wikipedia.org/wiki/Cabin_pressurization) | AC: "how do airplane doors work / open" | Door plug in frame, arrows of pressure | S |
| I5 | Smartphone orientation | How does it know which way is up? | A tiny silicon weight on springs (MEMS accelerometer) moves under gravity and changes a capacitance; a gyroscope senses rotation by a vibrating structure. | [Wikipedia: Accelerometer](https://en.wikipedia.org/wiki/Accelerometer) | AC: none for this wording (try "how does a phone know it's rotating") | Zoom from phone to a chip to a microscopic comb | L+S |
| I6 | Touchscreen | Why do gloves not work? | The screen holds a weak electric field; your finger (a conductor) steals a little charge at one spot and the controller finds it. | [Wikipedia: Touchscreen](https://en.wikipedia.org/wiki/Touchscreen) | AC: "how does a touchscreen work", "capacitive touch screen" | Glass grid of electrodes, a finger bending the field | S |
| I7 | Face ID | How does it see your face in the dark? | It throws a grid of invisible infrared dots and reads their distortion; it does not need light. (verify the "30,000 dots" figure on Apple's page, I could not confirm it) | [Apple Support](https://support.apple.com/en-us/102381) | AC: "how does face id work" + "in the dark" | Phone notch, dot cloud over a face | S |
| I8 | Hotel key card | How does a card with no key open a lock? | The card holds only a code (stripe or RFID); the lock reads it, compares and drives its own motor. RFID cards have no battery: the lock's field powers them. (type varies, verify) | [Wikipedia: Keycard lock](https://en.wikipedia.org/wiki/Keycard_lock) | AC: "how does a hotel key card work" | Door cut open, card, reader coil, latch motor | S |
| I9 | QR code | How does it work when half scratched? | Error-correction data (Reed-Solomon) lets a code survive up to about 30% damage at its top level. | [DENSO WAVE](https://www.qrcode.com/en/about/error_correction.html) | AC: "how does a qr code work" + "scanner" | Code with a bite taken out, the hidden redundancy | S |
| I10 | LED light bulb | How does a blue chip make white light? | White LEDs are a blue LED (Nobel 2014) coated with yellow phosphor; blue plus yellow looks white. | [Nobel Prize 2014 press release](https://www.nobelprize.org/prizes/physics/2014/press-release/) | AC: "how does an led work / bulb work / light work" | Chip, phosphor layer, photons changing colour | L+S |
| I11 | Lithium-ion battery | How does a battery hold a charge? | Lithium ions shuttle between two layered electrodes and slot between the layers (intercalation); nothing is "used up" like a fire. | [Nobel Prize 2019 press release](https://www.nobelprize.org/prizes/chemistry/2019/press-release/) | AC: "how does a lithium ion battery work" | Rolled cell unrolled, ions crossing the separator | L+S |
| I12 | Induction cooktop | Why does the pan get hot but the cooktop not? | A coil makes a fast-changing magnetic field; it drives currents inside the iron pan, which heats the pan itself. | [Wikipedia: Induction cooking](https://en.wikipedia.org/wiki/Induction_cooking) | AC: "how does induction cooking work / stove works" | Coil under glass, eddy currents in the pan base | S |
| I13 | Pressure cooker | Why does food cook faster? | The sealed lid lets pressure build to roughly twice normal pressure, so water boils near 120 °C instead of 100 °C. | [Wikipedia: Pressure cooker](https://en.wikipedia.org/wiki/Pressure_cooker) | AC: "how does a pressure cooker work / explode / physics" | Pot cut open, valve and safety plug | L+S |
| I14 | Thermos flask | How does it keep hot things hot and cold things cold? | A vacuum between two walls stops conduction and convection; silvered walls reflect radiation. It does not "know" which you put in. Invented by Dewar, 1892. | [Wikipedia: Vacuum flask](https://en.wikipedia.org/wiki/Vacuum_flask) | AC: "how does a thermos flask work / bottle work" | Flask walls and the gap, heat arrows bouncing | S |
| I15 | Bathroom mirror fogging | Why does it fog, and how does a "never fogs" mirror work? | Fog is water droplets forming where the glass is colder than the air's dew point; anti-fog mirrors have a heating pad. Warm-screen contrast (TV) is my idea: (verify). | [NWS: Dew point vs humidity](https://www.weather.gov/arx/why_dewpoint_vs_humidity) | AC: none (weak; test "why does mirror fog up") | Shower room slice, droplet growth, heated pad | S |
| I16 | Smoke detector | What is the radioactive thing inside? | An ionization alarm holds a tiny americium-241 source; its alpha particles make a small steady current and smoke blocks it. (Photoelectric types use light.) | [Wikipedia: Smoke detector](https://en.wikipedia.org/wiki/Smoke_detector) | AC: "how does a smoke detector work" + "alpha radiation" | Chamber with ions drifting, smoke entering | S |
| I17 | Fire sprinkler | Do all sprinklers go off at once? | No. Each head has a heat-sensitive glass bulb that bursts alone at its temperature (often about 68 °C) so only heads near the fire open. | [Wikipedia: Fire sprinkler](https://en.wikipedia.org/wiki/Fire_sprinkler) | AC: "how does a fire sprinkler work / head work" | Ceiling head, bulb liquid expanding | S |
| I18 | Flush toilet | Why does it empty by itself? | The tank dumps water fast enough to fill a bent pipe and start a siphon that pulls the bowl clean. | [Wikipedia: Flush toilet](https://en.wikipedia.org/wiki/Flush_toilet) | AC: "how does a toilet flush work / system work" | House cutaway to the S-trap, siphon start | L+S |
| I19 | Car catalytic converter | What's in the metal can under the car? | A ceramic honeycomb coated with a few grams of platinum, palladium and rhodium turns toxic exhaust into CO2, nitrogen and water (and is why thieves steal them). | [Wikipedia: Catalytic converter](https://en.wikipedia.org/wiki/Catalytic_converter) | AC: "how does a catalytic converter work / get clogged" | Exhaust path, molecules reacting on the walls | L+S |
| I20 | Anti-lock brakes | Why does the pedal buzz? | The computer releases and re-applies the brake many times a second so wheels keep rolling, which keeps steering possible. | [Wikipedia: ABS](https://en.wikipedia.org/wiki/Anti-lock_braking_system) | AC: "how does abs work / in car" | Wheel sensor, valve block, skid vs roll | S |
| I21 | Car airbag | How does a bag fill in 30 ms? | A crash sensor ignites a solid propellant that makes nitrogen gas in about 20-30 milliseconds. (verify; also mention its sodium azide history) | [Wikipedia: Airbag](https://en.wikipedia.org/wiki/Airbag) | AC: "how does a car airbag work / system work" | Wheel hub, chemical burn, bag unfolding in slow motion | L+S |
| I22 | Seat belt | Why does it lock only in a crash? | A tiny pendulum (or a spinning-speed sensor) locks the spool when the car brakes hard or you yank; a pyrotechnic pretensioner pulls it tight first. | [Wikipedia: Seat belt](https://en.wikipedia.org/wiki/Seat_belt) | AC: "how does a seatbelt work / retractor / lock work" | Retractor with the pendulum swing | S |
| I23 | Your heart | What makes it beat? | A cluster of cells (the sinoatrial node) fires on its own about 100,000 times a day; a heart transplanted with no nerves still beats. | [Wikipedia: Sinoatrial node](https://en.wikipedia.org/wiki/Sinoatrial_node) | AC: "how does the heart work / pump blood" | Heart with the electric wave lit up | L+S |
| I24 | Your eye | Why don't you see a hole in your vision? | You have a blind spot where the optic nerve leaves the retina and the brain fills it in; the image on the retina is also upside down. | [Wikipedia: Blind spot](https://en.wikipedia.org/wiki/Blind_spot_(vision)) | AC: "how do eyes work" | Eye cutaway, light path, the nerve gap | L+S |
| I25 | Your inner ear | Why does spinning make you dizzy? | Fluid in three loops keeps swirling after you stop, so the sensors say "turning" while the eyes say "still". | [NIDCD: Balance disorders](https://www.nidcd.nih.gov/health/balance-disorders) | AC: "why do we get dizzy / when we spin / stand up" | Ear cutaway, loops with fluid and crystals | S |
| I26 | Your kidneys | How much do they filter? | About 150 quarts of blood a day; only 1-2 quarts leave as urine, the rest goes back. | [NIDDK: Your kidneys and how they work](https://www.niddk.nih.gov/health-information/kidney-disease/kidneys-how-they-work) | AC: "how do kidneys work / filter blood" | Nephron, filter then reabsorb | L+S |

## 2. Space and nature (series `inside`)

| # | Famous thing | The viewer's question | The aha | Source | Demand | 3D | Fmt |
|---|---|---|---|---|---|---|---|
| X1 | Astronauts on the ISS | Why do they float? | There is gravity up there (about 90% of Earth's); they float because they and the station are falling together around the Earth. | [NASA: What is microgravity?](https://www.nasa.gov/missions/station/what-is-microgravity/) | AC: "why do astronauts float (in space)" | Orbit as a ball thrown sideways so fast it misses | L+S |
| X2 | A capsule re-entering | What really makes it burn? | Heat comes from squashing air in front of it into a plasma (a shock wave), not friction; an ablative shield chars and carries heat away. | [Wikipedia: Atmospheric entry](https://en.wikipedia.org/wiki/Atmospheric_entry) | AC: none for "survive reentry"; needs outlier check | Capsule with shock cone, shield layers peeling | L+S |
| X3 | James Webb telescope | How is it kept so cold in sunlight? | A five-layer sunshield the size of a tennis court keeps the mirror far colder than anything on Earth's surface (about -230 °C; verify). | [Wikipedia: JWST](https://en.wikipedia.org/wiki/James_Webb_Space_Telescope) | AC: "how does the james webb telescope work / see into the past" | Unfolding sequence, heat wedge between layers | L |
| X4 | A spacesuit | Is it clothing or a spaceship? | A pressurised, cooled, oxygen-supplied personal spacecraft; the layers include a water-cooled garment and the suit holds pressure. | [NASA: Spacesuits](https://www.nasa.gov/humans-in-space/spacesuits/) | AC: "how do spacesuits work" | Layer-by-layer peel | L+S |
| X5 | The Moon's face | Why do we only see one side? | The Moon does spin: once per orbit, so it always shows the same face (tidal locking). It is not "not spinning". | [NASA: Moon facts](https://science.nasa.gov/moon/facts/) | AC: "why do we only see one side of the moon" | Top-down orbit with an arrow painted on the Moon | S |
| X6 | The Sun | Does it burn like a fire? | No oxygen. Fusion in the core; light then takes tens of thousands of years or more to random-walk out to the surface (estimates vary; verify the range). | [NASA: Sun facts](https://science.nasa.gov/sun/facts/) | AC: "how does the sun burn without oxygen" | Sun cutaway, one photon's zig-zag | L+S |
| X7 | A rocket in space | What does it push against with no air? | It pushes against its own exhaust (Newton's third law), not the air; rockets work better in a vacuum. | [NASA Glenn: Beginner's guide to propulsion](https://www.grc.nasa.gov/www/k-12/airplane/bgp.html) | AC: "how do rockets work in space (if there is no air)" | Nozzle, particles shooting out | S |
| X8 | Voyager 1 | How does a 1977 probe still call home? | A 3.7 m dish, a radio of about the power of a fridge light bulb, and Earth's giant dishes that listen for a whisper more than 20 hours of light-travel away. (verify numbers) | [NASA: Voyager](https://science.nasa.gov/mission/voyager/) | AC: "how does voyager communicate with earth / travel without fuel" | Probe from far out, signal timeline | L+S |
| N1 | The blue sky | Why blue, and why red sunsets? | Air scatters short wavelengths far more (Rayleigh scattering); at sunset the light crosses so much air that the blue is scattered away. | [Wikipedia: Rayleigh scattering](https://en.wikipedia.org/wiki/Rayleigh_scattering) | AC: "why is the sky blue" (big, but crowded) | Sunbeam through atmosphere layers | S |
| N2 | A lightning bolt | Does it come down from the sky? | A faint "stepped leader" reaches down in steps; when it nears the ground a streamer rises to meet it and the bright flash runs upward. | [NSSL: Lightning basics](https://www.nssl.noaa.gov/education/svrwx101/lightning/) | AC: "how does lightning work / occur / form" | Storm cloud, leader branching, return stroke | L+S |
| N3 | A tall tree | How does water reach 100 m with no pump? | Evaporation from leaves pulls a continuous water thread up the trunk, kept under negative pressure by cohesion. | [Wikipedia: Cohesion-tension theory](https://en.wikipedia.org/wiki/Cohesion-tension_theory) | AC: "how do trees get water (to the top)" | Trunk slice with straws and a leaf pore | L+S |
| N4 | A snowflake | Why six sides, and why no two alike? | The ice crystal's molecules lock in a hexagon; each flake takes a different path through temperature and humidity so its arms grow differently. | [SnowCrystals.com (Caltech physicist Libbrecht)](https://www.snowcrystals.com/science/science.html) | AC: "why are snowflakes symmetrical / hexagonal" | Growing crystal in a drifting cloud | S |
| N5 | A rainbow | Is it an arc or a circle? | A full circle; the ground hides the lower part, and from a plane you can see all of it. Every viewer sees their own bow. | [Wikipedia: Rainbow](https://en.wikipedia.org/wiki/Rainbow) | AC: "why is a rainbow curved" | Raindrop with ray paths, viewer's cone | S |
| N6 | A firefly | How does it glow without heat? | A chemical reaction (luciferin, the enzyme luciferase, oxygen) makes light with very little heat. | [Wikipedia: Firefly](https://en.wikipedia.org/wiki/Firefly) | AC: "how do fireflies glow (at night)" | Lantern organ, molecules reacting | S |
| N7 | Ice | Why is it slippery? | The old "pressure melts it" story is wrong for skates and shoes; recent studies point to a thin liquid-like surface layer and friction heat. Science is still debated: (uncertain, mark in script). | [Wikipedia: Ice](https://en.wikipedia.org/wiki/Ice) (follow to the primary papers, e.g. Weber et al., Phys. Rev. Lett. 2018) | AC: "why is ice slippery / feynman / so slippery" | Molecular surface layer under a boot | L+S |

## 3. Series `invented`: how a famous thing was built or invented (the tries and failures)

| # | Famous thing | The viewer's question | The aha | Source | Demand | 3D | Fmt |
|---|---|---|---|---|---|---|---|
| D1 | Golden Gate Bridge | How does it stay up in wind? | It is allowed to move: the deck can sway many feet and the truss was stiffened after the 1940 Tacoma disaster taught engineers about wind. (verify sway figure) | [Golden Gate Bridge: history](https://www.goldengate.org/bridge/history-research/) | AC: "how does the golden gate bridge work / collapse" | Bridge cut at the tower, wind arrows, cable bundle | L+S |
| D2 | Tacoma Narrows (Galloping Gertie) | Why did a bridge shake itself apart? | Not simple resonance with the wind: wind-driven flutter fed the twisting motion. | [Wikipedia: Tacoma Narrows Bridge (1940)](https://en.wikipedia.org/wiki/Tacoma_Narrows_Bridge_(1940)) | AC: "tacoma narrows bridge collapse (explanation)" | The twisting deck, a cross-section with wind | S |
| D3 | Taipei 101's gold ball | Why is there a giant swinging ball? | A 660-tonne tuned mass damper swings against the tower's sway, soaking up the energy. | [Wikipedia: Taipei 101](https://en.wikipedia.org/wiki/Taipei_101) | AC: "how does taipei 101 damper work" | Tower cutaway, the ball's lag behind the tower | L+S |
| D4 | Eiffel Tower | Does it change size? | It grows several inches taller in summer heat as the iron expands (about 15 cm, verify). | [Wikipedia: Eiffel Tower](https://en.wikipedia.org/wiki/Eiffel_Tower) | AC: "how was the eiffel tower built / actually built" | Sun on one side, the tower leaning slightly | S |
| D5 | Burj Khalifa | How do you pour concrete 600 m up? | A Y-shaped footprint braces itself; concrete is pumped to record heights and chilled with ice. (verify the pumping record) | [Wikipedia: Burj Khalifa](https://en.wikipedia.org/wiki/Burj_Khalifa) | AC: "how was burj khalifa built / constructed" | Y plan, buttressed core, pump line | L |
| D6 | Sydney Opera House | How do you build those shells? | The architect solved it by making every shell a piece of one sphere, so the parts could be repeated and built. | [Sydney Opera House: history](https://www.sydneyoperahouse.com/our-story/sydney-opera-house-history.html) | AC: "how was the sydney opera house built" | Sphere with shells highlighted | L+S |
| D7 | Roman concrete | Why do Roman buildings outlast ours? | White lime chunks in the mix react with water later and fill cracks (MIT study, 2023). (verify via the paper) | [Wikipedia: Roman concrete](https://en.wikipedia.org/wiki/Roman_concrete) | AC: "how did romans make concrete" | Concrete micro-crack healing animation | L+S |
| D8 | Panama Canal locks | How do ships climb a hill? | Water flows by gravity from the lake into the lock; no pumps. | [Wikipedia: Panama Canal](https://en.wikipedia.org/wiki/Panama_Canal) | AC: "how do panama canal locks work" | Lock chamber filling in steps | L |
| D9 | Brooklyn Bridge | How did they dig underwater? | Workers sat in pressurised caissons; many got "caisson disease" (the bends) before it was understood. | [Wikipedia: Brooklyn Bridge](https://en.wikipedia.org/wiki/Brooklyn_Bridge) | AC: "how was the brooklyn bridge built" | Caisson under the river, air pressure gauge | L+S |
| D10 | Super glue | Why does it set in seconds? | It cures when it touches thin moisture on surfaces; it was found accidentally twice. | [Wikipedia: Superglue](https://en.wikipedia.org/wiki/Superglue) | AC: "how was super glue made" | Molecules chaining in a gap | S |
| D11 | Velcro | Where did the idea come from? | George de Mestral looked at burrs on his dog; hooks catch loops. | [Wikipedia: Velcro](https://en.wikipedia.org/wiki/Velcro) | AC: "how was velcro invented / discovered" | Microscope hooks | S |
| D12 | Post-it note | How can glue be bad on purpose? | A failed strong-glue experiment made weak glue spheres; years later someone used them as bookmarks. | [Wikipedia: Post-it](https://en.wikipedia.org/wiki/Post-it_note) | AC: none ("how was the post it note invented" returned nothing) | Glue spheres touching paper | S |
| D13 | Car windshield | Why doesn't it shatter? | Laminated glass is two sheets and a plastic layer; the idea came from a dropped flask in 1903. (verify) | [Wikipedia: Laminated glass](https://en.wikipedia.org/wiki/Laminated_glass) | AC: none | Crack stops at the plastic | S |
| D14 | The light bulb | Why thousands of failures? | Edison's team tried thousands of filament materials; a carbon filament in a vacuum lasted. | [US DOE: History of the light bulb](https://www.energy.gov/articles/history-light-bulb) | AC: "how was the light bulb invented" | Filament burn-out parade | L+S |
| D15 | Penicillin | How did mold save millions? | A contaminated dish in 1928 showed a ring where bacteria died. | [ACS landmark](https://www.acs.org/education/whatischemistry/landmarks/flemingpenicillin.html) | AC: "how was penicillin discovered / invented" | Petri dish, mold ring | S |
| D16 | Kevlar | How did a "ruined" mix become armour? | Stephanie Kwolek found a cloudy, runny solution in 1965; spun, it made fibre stronger than steel by weight. (verify) | [Wikipedia: Kevlar](https://en.wikipedia.org/wiki/Kevlar) | AC: "how is kevlar made / was invented" | Polymer chains lining up | S |
| D17 | Teflon | How was it found? | Roy Plunkett found a gas cylinder that "was empty" yet heavy; inside, a slippery white powder. | [ACS landmark: Teflon](https://www.acs.org/education/whatischemistry/landmarks/teflon.html) | AC: "how teflon was discovered" | Cylinder cut open | S |
| D18 | Wright Flyer | Why did they twist the wings? | They steered by warping the wing tips, tested wings in a home-built wind tunnel and found errors in other people's tables. | [Wikipedia: Wright Flyer](https://en.wikipedia.org/wiki/Wright_Flyer) | AC: "how did the wright brothers invent the airplane" | Wing warping cables | L+S |

## 4. Series `survive`: the physics of surviving a danger

| # | Danger | The viewer's question | The aha | Source | Demand | 3D | Fmt |
|---|---|---|---|---|---|---|---|
| S1 | Nuclear submarine air | How do they breathe for months? | Electrolysis splits water into oxygen (breathed) and hydrogen (dumped); a scrubber removes CO2. (verify the exact US Navy method) | [Wikipedia: Submarine](https://en.wikipedia.org/wiki/Submarine) (find a Navy page) | AC: "how do nuclear submarines make oxygen" | Sub cutaway, electrolysis rack, scrubber | L+S |
| S2 | Avalanche | Why dig for air pockets? | In a moving avalanche bigger chunks rise (the Brazil-nut effect), so airbag packs and swimming help you stay near the top. | [Wikipedia: Avalanche airbag](https://en.wikipedia.org/wiki/Avalanche_airbag) | AC: "how to survive an avalanche" | Slope cutaway, particles sorting by size | L+S |
| S3 | Tornado | Is a highway overpass safe? | No: wind funnels through and rises; low interior of a building is best. | [NWS: Tornado safety](https://www.weather.gov/safety/tornado) | AC: "where to hide in a tornado" | Overpass wind tunnel | S |
| S4 | Earthquake | Is the "triangle of life" real? | The advice is drop, cover and hold on; most injuries come from falling objects. | [ShakeOut: Drop, Cover, Hold On](https://www.shakeout.org/dropcoverholdon/) | needs outlier check | Room with a table | S |
| S5 | Carbon monoxide | Why is it called silent? | It binds to blood's oxygen carrier far tighter than oxygen does and you cannot smell it. | [Wikipedia: Carbon monoxide poisoning](https://en.wikipedia.org/wiki/Carbon_monoxide_poisoning) | AC: "how does carbon monoxide detector work / affect us" | Red blood cells with CO riding | L+S |
| S6 | Cabin decompression | Why mask yourself first? | At cruising altitude you may have well under a minute of useful thinking. (verify seconds) | [Wikipedia: Time of useful consciousness](https://en.wikipedia.org/wiki/Time_of_useful_consciousness) | AC: "how long can you survive without oxygen" | Cabin with a hole, mask drops | S |
| S7 | Flash flood | How deep is too deep? | About 6 inches knocks you down and about 12 inches can float a car. | [NWS: Turn around, don't drown](https://www.weather.gov/safety/flood-turn-around-dont-drown) | AC: none for the car depth wording | Water force against a wheel | S |
| S8 | Downed power line | Why shuffle away? | Current spreads in the ground, so each foot is at a different voltage ("step potential"); shuffle or hop. | [Wikipedia: Step potential](https://en.wikipedia.org/wiki/Step_potential) | AC: "downed power line safety" | Field of voltage rings | S |
| S9 | Hurricane | What kills most people? | Storm surge, not wind. | [NHC: Storm surge](https://www.nhc.noaa.gov/surge/) | AC: "storm surge explained" | Coastal cutaway | S |
| S10 | Cold-water shock | Why do swimmers drown in minutes? | The first minute's gasp reflex and uncontrolled breathing are the killers, not cold itself. | [Wikipedia: Cold shock response](https://en.wikipedia.org/wiki/Cold_shock_response) (overlaps §5 #12 falling through ice) | needs outlier check | Swimmer and a lung | S |

## 5. Extra formulas from the 1 Dec nine-Short sample

Owner's note (1 Dec): "Pigeons DON'T Bob Their Heads" 916 K (six-week-old channel); "1,000 Horsepower vs 1,000 Real Horses" 402 K (four-week-old channel); Hindi "CCTV red lights" 30 K on a first video. I did not watch them; I only note the pattern.

| Formula | The rule | Candidates from this bank (autocomplete 2026-12-01) |
|---|---|---|
| **A. Myth-buster** | Open on a belief everyone holds, flip it with the mechanism. Wording "X DON'T Y". | Wing lift (I2); Moon not spinning (X5); lightning comes up (N2); ice slipperiness (N7); "overpass" (S3); pigeon head bob (AC: "why do pigeons bob their heads"); golf-ball dimples (AC: "why are golf balls dimpled"); sprinklers all go off (I17) |
| **B. Head-to-head** | Two named things, one number, one winner you did not expect. (Untested ideas; no source yet.) | Real eye vs a camera; a jet engine vs a hurricane; Kevlar vs spider silk; a car's crumple zone vs a wall; phone battery vs a stick of TNT (energy per kg, verify) |
| **C. Detail is not decoration** | The odd little part on a thing you see daily has a job. Fit for Hindi. | Smoke-detector holes (I16); the plug in a phone case; hole in a plane window (hydrant #24 in the §5 list); golf dimples; a red light on CCTV (infrared lets it see in the dark; verify); tyre grooves (AC: "hydroplaning"); fuel gauge arrow |

## 6. Top 15: demand x twist x 3D fit

Scored 1-5 each; total in the last column (max 15). Demand is autocomplete only, so "needs outlier check" applies to all.

| Rank | Row | Title | Demand | Twist | 3D | Total |
|---|---|---|---|---|---|---|
| 1 | I3 | How a Jet Engine Doesn't Melt | 5 | 5 | 5 | 15 |
| 2 | X1 | Why Astronauts Float (They're Falling) | 5 | 5 | 4 | 14 |
| 3 | I2 | How Airplane Wings Really Work | 5 | 5 | 4 | 14 |
| 4 | D3 | What's the Giant Ball in Taipei 101? | 4 | 5 | 5 | 14 |
| 5 | I1 | How Noise-Cancelling Headphones Make Silence | 5 | 4 | 5 | 14 |
| 6 | N2 | How Lightning Really Works | 5 | 5 | 4 | 14 |
| 7 | I21 | How an Airbag Inflates in 30 ms | 5 | 4 | 5 | 14 |
| 8 | D1 | How the Golden Gate Bridge Doesn't Fall | 5 | 4 | 4 | 13 |
| 9 | I11 | What's Inside a Lithium-ion Battery? | 5 | 4 | 4 | 13 |
| 10 | I23 | What Makes Your Heart Beat? | 5 | 4 | 4 | 13 |
| 11 | I9 | How a QR Code Works When Damaged | 4 | 4 | 4 | 12 |
| 12 | S1 | How a Nuclear Submarine Makes Air | 4 | 4 | 4 | 12 |
| 13 | I13 | How a Pressure Cooker Cooks Faster | 4 | 4 | 4 | 12 |
| 14 | D7 | Why Roman Concrete Lasts 2,000 Years | 4 | 4 | 4 | 12 |
| 15 | X3 | How the James Webb Telescope Stays Cold | 4 | 4 | 4 | 12 |

## 7. Three recurring formulas that could become series

1. **"X Doesn't Do What You Think" (myth flip on a named object)**: wing lift, Moon spin, lightning direction, ice slipperiness. Each title names the object and the belief; the 3D shows the true path. Gate: a sourced correction, never invented controversy.
2. **"Inside the Part You Never Notice" (the detail is not decoration)**: the damper ball, the airbag, the seat-belt pendulum, the sprinkler bulb. One small part, one job, zoom from the whole object to the part. Easy to build in 3D and to translate into Hindi.
3. **"The Accident That Made It" (invented by luck or failure)**: super glue, Post-it, Teflon, Kevlar, penicillin. Fits the `invented` series: tries, failure, the lucky twist, the result, with a physical model for each.

## 8. What could not be verified

- No view counts (no vidIQ, outlier or competitor pulls). The "demand" column is autocomplete alone.
- Britannica, CDC, NHTSA, MIT News, RNLI and Cloudflare-fronted pages blocked fetching; I used other pages. The "(verify)" marks are mechanisms or figures I believe but did not confirm from the linked page.
- The user-suggested TV-fog angle (I15), Face ID dot count (I7) and Voyager figures (X8) are unconfirmed.
- Rows whose source is Wikipedia need their cited primary source before they go into `script.json` `"sources"`.
