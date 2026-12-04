# Process engineering experiments

Four teaching experiments cover undergraduate reaction engineering, thermal engineering, mass transfer and biochemical engineering. They provide adjustable numerical inputs, calculated readings and original procedural apparatus. Their university-specific semester placement has yet to be verified.

| Experiment | Supported operating window | Analytical check |
|---|---|---|
| Continuous stirred tank | 1–10 L, 0.2–5 L/min, rate constant 0–1 per minute and feed 1–50 mmol/L | At 5 L, 1 L/min and k = 0.2/min, the residence time is 5 min and conversion is 50%. Feed minus discharge equals the reaction consumption. |
| Counterflow exchanger | Hot inlet 70–100 °C and outlet 45–65 °C; cold inlet 5–25 °C and outlet 30–60 °C. Hot capacity flow 0.1–5 kW/K and overall coefficient 100–1000 W/(m²·K). | Equal 40 K terminal approaches give a 40 K log mean. At 20 kW and 500 W/(m²·K), the required area is 1 m². |
| Enzyme saturation | Model substrate 0–50 mM, Michaelis constant 0.25–10 mM and limiting rate 1–100 µM/min | At one Michaelis constant the initial rate is half the limiting rate. Zero substrate gives zero reaction rate. |
| Flat membrane | Maintained boundary concentrations 0–20 mM, thickness 10–500 µm, effective diffusivity 0.1–2 × 10⁻⁹ m²/s and area 1–20 cm² | Across 100 µm, a difference of 10 mM and diffusivity of 10⁻⁹ m²/s give 100 µmol/(m²·s). A 10 cm² membrane transfers 6 µmol/min. |

Run `node --test tests/process.test.mjs` from the application directory. The reference comparisons use absolute tolerance 10⁻¹⁰ in the displayed units and 10⁻⁷ W for the reconstructed exchanger heat duty. Endpoint checks cover all 120 combinations of parameter extrema. These checks characterize the software equations. Physical measurement uncertainty, hardware calibration and independent engineering acceptance remain unassessed.

## Demonstration and viva

1. Open **Continuous stirred-tank conversion**. Compare two combinations of active volume and flow that have equal residence times. Explain why an ideally mixed outlet has the reactor concentration. [University of Michigan, reaction engineering](https://public.websites.umich.edu/~elements/7e/05chap/faq.html)
2. Open **Counterflow heat exchanger**. Move the cold outlet temperature while holding hot stream conditions fixed. Explain why the inferred cold capacity flow changes and how the equal-approach limit avoids division by zero. [MIT, heat exchanger analysis](https://web.mit.edu/16.unified/www/SPRING/thermodynamics/notes/node131.html)
3. Open **Enzyme saturation curve**. Record the rate as substrate concentration increases. Explain why adding the same amount of substrate gives progressively smaller rate increments. The assay models a hypothetical single-substrate catalyst. [IUPAC, Michaelis–Menten equation](https://goldbook.iupac.org/terms/view/11546)
4. Open **Diffusion through a flat membrane**. Swap the two boundary concentrations and compare the signed readings. Identify where the concentration, area and time conversions enter the solute flow calculation. [IUPAC, diffusion coefficient](https://goldbook.iupac.org/terms/view/D01719)
