# School laboratory alignment

The following ten school experiments implement parameter-dependent apparatus and deterministic readings. The crosswalk refers to the 2026–27 general practical lists. A matching topic indicates that the virtual investigation exercises a particular skill. Full practical assessment also requires the apparatus handling, observations and record specified by the board.

| Class | CBSE practical | OmniBoard experiment | Skill and boundary |
|---|---|---|---|
| IX | 9 | Energy along a pendulum arc | Measure energy at different positions. Friction and air resistance are excluded. |
| IX | 10 | Pulse travel on a string | Time a pulse between markers. The 2 m string has an absorbing end. |
| IX | 12 | Trolley and hanging mass | Change masses and recover force and acceleration with ideal bearings. |
| IX | 13 | Motion on an inclined track | Build distance–time and velocity–time graphs with an adjustable time cursor. |
| X | 11 | Ray tracing through a glass slab | Compare incident and emergent directions and lateral shift. Straight rays replace the physical pin-alignment procedure. |
| X | 13 | Prism at minimum deviation | Inspect the symmetric ray path. Incidence automatically follows the minimum-deviation condition. |
| XI | A1 | Vernier outside measurement | Read coincidence and apply signed zero correction. Internal jaws and depth rod remain outside this model. |
| XI | B4 | Capillary rise in a wetting tube | Relate radius, contact angle and hydrostatic head. The displayed bore is enlarged. |
| XI | B10 | Air-column resonance | Use two resonant lengths, frequency and their difference. The learner selects the mode. The model uses an ideal closed end. |
| XII | A2 | Metre bridge null measurement | Move a contact and read signed null-detector voltage. The wire and detector are ideal. |

Sources consulted on 28 November 2026 include the [CBSE curriculum index](https://cbseacademic.nic.in/curriculum_2027.html), [Class IX Science, page 19](https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart1/ScienceSt_SecP1_2026-27.pdf), [Class X Science, pages 7–8](https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart1/Science_SecP1_2026-27.pdf) and [Class XI/XII Physics](https://cbseacademic.nic.in/web_material/CurriculumMain27/SecPart2/Physics_SecP2_2026-27.pdf). See OFFICIAL-COVERAGE.md for the separately indexed senior-secondary entries.

## Analytical validation

Run `node --test tests/school.test.mjs`. The suite checks conservation of energy along the pendulum arc, force balance of the trolley and hanger, displacement under constant acceleration, the time needed for a pulse to traverse the string, Snell-law refraction, a symmetric prism, vernier-scale correction, capillary hydrostatics, a bridge null and the difference between resonance lengths. All ten setups are also drawn into an instrumented geometry sink at their minimum, maximum and default control settings. This detects nonfinite geometry or readings. Algebraic invariants use an absolute tolerance of 10⁻⁹ in native output units. Benchmarks rounded to a published precision or hand calculation have their own tolerances in the test file. These checks cover arithmetic and geometry construction. Human practical validation and comparison against observations from a physical bench remain open.

For a viva, set the metre bridge arms to 3 Ω and 9 Ω. At 25 cm the detector reads zero, because both voltage dividers give one quarter of the applied potential. Moving the contact off balance changes the sign of the detector voltage. Explain why interpreting a length-ratio resistance estimate is justified only at null.

## AKTU semester coverage

| B.Tech year | Semesters | Verified official practical mappings |
|---|---|---|
| First | I, II | 0 in each semester |
| Second | III, IV | 0 in each semester |
| Third | V, VI | 0 in each semester |
| Fourth | VII, VIII | 0 in each semester |

Both the [AKTU syllabus endpoint](https://aktu.ac.in/syllabus.html) and the [first-year CSE stream PDF endpoint](https://fms.aktu.ac.in/Resources/aktu/pdf/syllabus/Syllabus2627/CSE_Stream_AKTU_UG_B_Tech__Course_Structure_Syllabus_Evaluation_Scheme_Hyperlinked.pdf) timed out during this review. The branch, admission cohort, subject code, semester and experiment number still require confirmation against an accessible university publication before these simulations can carry an AKTU practical designation.
