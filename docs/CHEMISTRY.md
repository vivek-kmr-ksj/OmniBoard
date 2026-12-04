# Chemistry bench

These six supplementary activities use parameterized teaching models and original procedural apparatus. Class labels indicate suggested learning levels. Official practical procedure equivalence and independent scientific review remain open.

| Experiment | Supported range | Reference check | Model boundary |
|---|---|---|---|
| Water mixing calorimeter | Each portion 10–100 g; warm water 35–75 °C; cool water 5–30 °C; cup 0–80 J/K | Two 50 g portions at 60 °C and 20 °C with a negligible cup reach 40 °C. Energy residual tested to 10⁻¹⁰ J. | Insulated system with constant specific heat |
| Silver chloride precipitation | 0–5 mM of each stock; 50 mL silver solution and 5–100 mL chloride solution | Above saturation, residual ion product matches 1.8 × 10⁻¹⁰ M² to 10⁻²¹ M². Dissolved and solid solute conserve input amounts to 10⁻¹³ mol. | Instantaneous equilibrium at 25 °C; enlarged sediment band |
| Acetate buffer | 1–100 mL each of 0.10 M acetic acid and sodium acetate | Charge-balance residual under 10⁻¹² M at equal and extreme ratios. Total analytical concentration stays 100 mM. | Concentration-based equilibrium at 25 °C |
| First-order reaction clock | 10–100 µM initial dye; 0.005–0.050 s⁻¹; 0–180 s | Concentration and optical absorbance halve after ln(2)/k. Absolute numerical tolerance 10⁻¹². | Hypothetical dye with specified absorptivity and colourless product |
| Carbon dioxide yield | 0–2 mmol each reagent; 15–40 °C; 90–110 kPa | At 25 °C and 100 kPa, 1 mmol gives 24.7896 mL within 0.0001 mL. Both reagent limits are tested. | Dry gas collected quantitatively |
| Osmotic pressure | 0–50 mM sucrose; 5–45 °C | At 25 °C, 10 mM gives 24.7896 kPa within 0.0001 kPa. Doubling concentration doubles pressure. | Ideal dilute solution with perfectly selective membrane |

Run `node --test tests/chemistry.test.mjs` from the project directory. Model tolerances describe software checks. They do not describe measurement precision in a physical laboratory.

## Demonstration and viva

1. Open **Silver chloride precipitation**. Keep both stock solutions at 1 mM. Record 25, 50 and 75 mL chloride additions. Inspect the reversal in the excess dissolved ion. Explain how silver and chloride inventories determine the precipitate mass, and how Ksp sets the residual dissolved concentrations.
2. Open **Water mixing calorimeter**. Record equal masses and temperatures of 60 °C and 20 °C. Increase the cup heat capacity. Explain which parts absorb the heat lost by the warm sample.
3. Open **Acetate buffer pH**. Compare equal aliquots with a tenfold excess of acid. The solver brackets hydrogen ion concentration and bisects the monotone charge balance. Discuss the difference between concentration-based pH in this model and activity-based experimental pH.
4. Open **Carbon dioxide gas yield**. Hold acid fixed and raise the bicarbonate amount beyond equivalence. Explain why the syringe stops advancing and how changing gas temperature still changes the reading.

## Sources

- Energy conservation and specific heat measurements. [OpenStax Chemistry 2e, Calorimetry](https://openstax.org/books/chemistry-2e/pages/5-2-calorimetry)
- Equilibrium ion products and precipitation. [OpenStax Chemistry 2e, Precipitation and Dissolution](https://openstax.org/books/chemistry-2e/pages/15-1-precipitation-and-dissolution)
- Acid ionization constants and acetic acid ionization. [OpenStax Chemistry 2e, Relative Strengths of Acids and Bases](https://openstax.org/books/chemistry-2e/pages/14-3-relative-strengths-of-acids-and-bases)
- First-order concentration and half-life. [OpenStax Chemistry 2e, Integrated Rate Laws](https://openstax.org/books/chemistry-2e/pages/12-4-integrated-rate-laws)
- Gas molar quantities. [OpenStax Chemistry 2e, Stoichiometry of Gaseous Substances](https://openstax.org/books/chemistry-2e/pages/9-3-stoichiometry-of-gaseous-substances-mixtures-and-reactions)
- Osmotic pressure of dilute solutions. [OpenStax Chemistry 2e, Colligative Properties](https://openstax.org/books/chemistry-2e/pages/11-4-colligative-properties)
