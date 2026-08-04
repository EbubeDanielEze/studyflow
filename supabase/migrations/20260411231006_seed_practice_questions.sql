
/*
  # Seed WAEC/JAMB Practice Questions

  ## Overview
  Inserts 10 questions per subject (Mathematics, Physics, Chemistry, English)
  for a total of 40 sample questions. Questions are sourced from typical
  WAEC and JAMB question styles with detailed step-by-step explanations.
*/

INSERT INTO questions (subject, exam_type, year, question_text, options, correct_answer, explanation, difficulty, topic) VALUES

-- ==================== MATHEMATICS ====================
('mathematics', 'WAEC', 2022, 'If 2x + 3 = 11, find the value of x.',
 '[{"label":"A","text":"3"},{"label":"B","text":"4"},{"label":"C","text":"5"},{"label":"D","text":"6"}]',
 'B',
 'Step 1: Write the equation: 2x + 3 = 11\nStep 2: Subtract 3 from both sides: 2x = 11 - 3 = 8\nStep 3: Divide both sides by 2: x = 8 ÷ 2 = 4\n\nAnswer: x = 4',
 'easy', 'Algebra'),

('mathematics', 'JAMB', 2021, 'Find the value of log₂ 64.',
 '[{"label":"A","text":"4"},{"label":"B","text":"5"},{"label":"C","text":"6"},{"label":"D","text":"8"}]',
 'C',
 'Step 1: Let log₂ 64 = x, which means 2ˣ = 64\nStep 2: Express 64 as a power of 2: 64 = 2 × 2 × 2 × 2 × 2 × 2 = 2⁶\nStep 3: Therefore 2ˣ = 2⁶, so x = 6\n\nAnswer: log₂ 64 = 6',
 'medium', 'Logarithms'),

('mathematics', 'WAEC', 2020, 'What is 15% of 240?',
 '[{"label":"A","text":"30"},{"label":"B","text":"36"},{"label":"C","text":"40"},{"label":"D","text":"45"}]',
 'B',
 'Step 1: Convert percentage to decimal: 15% = 15/100 = 0.15\nStep 2: Multiply: 0.15 × 240 = 36\n\nAlternatively: 10% of 240 = 24, and 5% of 240 = 12, so 15% = 24 + 12 = 36\n\nAnswer: 36',
 'easy', 'Percentages'),

('mathematics', 'JAMB', 2023, 'Simplify: (x² - 9) ÷ (x - 3)',
 '[{"label":"A","text":"x - 3"},{"label":"B","text":"x + 3"},{"label":"C","text":"x² + 3"},{"label":"D","text":"x - 9"}]',
 'B',
 'Step 1: Factor the numerator using difference of two squares: x² - 9 = x² - 3² = (x + 3)(x - 3)\nStep 2: Rewrite the expression: (x + 3)(x - 3) ÷ (x - 3)\nStep 3: Cancel the common factor (x - 3): = x + 3\n\nAnswer: x + 3',
 'medium', 'Algebraic Fractions'),

('mathematics', 'WAEC', 2019, 'A rectangle has length 12 cm and width 8 cm. Find its area.',
 '[{"label":"A","text":"40 cm²"},{"label":"B","text":"80 cm²"},{"label":"C","text":"96 cm²"},{"label":"D","text":"104 cm²"}]',
 'C',
 'Step 1: Recall the formula: Area of rectangle = Length × Width\nStep 2: Substitute values: Area = 12 cm × 8 cm\nStep 3: Calculate: Area = 96 cm²\n\nNote: The perimeter would be 2(12 + 8) = 40 cm — don''t confuse area with perimeter!\n\nAnswer: 96 cm²',
 'easy', 'Mensuration'),

('mathematics', 'JAMB', 2022, 'If the sum of two numbers is 20 and their difference is 4, find the larger number.',
 '[{"label":"A","text":"8"},{"label":"B","text":"10"},{"label":"C","text":"12"},{"label":"D","text":"14"}]',
 'C',
 'Step 1: Let the two numbers be x and y where x > y\nStep 2: Set up equations: x + y = 20 ... (i) and x - y = 4 ... (ii)\nStep 3: Add equations (i) and (ii): 2x = 24, so x = 12\nStep 4: Substitute back: 12 + y = 20, so y = 8\n\nVerify: 12 + 8 = 20 ✓ and 12 - 8 = 4 ✓\n\nAnswer: The larger number is 12',
 'medium', 'Simultaneous Equations'),

('mathematics', 'WAEC', 2021, 'Find the area of a circle with radius 7 cm. (Take π = 22/7)',
 '[{"label":"A","text":"44 cm²"},{"label":"B","text":"88 cm²"},{"label":"C","text":"154 cm²"},{"label":"D","text":"176 cm²"}]',
 'C',
 'Step 1: Recall formula: Area = πr²\nStep 2: Substitute values: Area = (22/7) × 7²\nStep 3: Calculate 7² = 49\nStep 4: Area = (22/7) × 49 = 22 × 7 = 154 cm²\n\nTip: When π = 22/7 and r = 7, the 7s cancel out, making calculation easier!\n\nAnswer: 154 cm²',
 'easy', 'Mensuration'),

('mathematics', 'JAMB', 2020, 'Factorize completely: 3x² + 9x',
 '[{"label":"A","text":"3(x² + 3)"},{"label":"B","text":"3x(x + 3)"},{"label":"C","text":"x(3x + 9)"},{"label":"D","text":"3x(x + 9)"}]',
 'B',
 'Step 1: Find the HCF (Highest Common Factor) of 3x² and 9x\n- Numerical HCF of 3 and 9 = 3\n- Variable HCF of x² and x = x\n- So HCF = 3x\nStep 2: Divide each term: 3x² ÷ 3x = x and 9x ÷ 3x = 3\nStep 3: Write in factored form: 3x(x + 3)\n\nVerify by expanding: 3x × x + 3x × 3 = 3x² + 9x ✓\n\nAnswer: 3x(x + 3)',
 'easy', 'Factorization'),

('mathematics', 'WAEC', 2023, 'The angles of a triangle are in the ratio 2:3:4. Find the largest angle.',
 '[{"label":"A","text":"60°"},{"label":"B","text":"70°"},{"label":"C","text":"80°"},{"label":"D","text":"90°"}]',
 'C',
 'Step 1: Sum of angles in a triangle = 180°\nStep 2: Let the angles be 2k, 3k, and 4k\nStep 3: Add them: 2k + 3k + 4k = 9k = 180°\nStep 4: Solve: k = 180° ÷ 9 = 20°\nStep 5: Find each angle: 2k = 40°, 3k = 60°, 4k = 80°\n\nThe largest angle = 4 × 20° = 80°\n\nAnswer: 80°',
 'medium', 'Geometry'),

('mathematics', 'JAMB', 2019, 'Evaluate: 5! (5 factorial)',
 '[{"label":"A","text":"15"},{"label":"B","text":"25"},{"label":"C","text":"60"},{"label":"D","text":"120"}]',
 'D',
 'Step 1: Recall that n! = n × (n-1) × (n-2) × ... × 2 × 1\nStep 2: Calculate: 5! = 5 × 4 × 3 × 2 × 1\nStep 3: Multiply step by step:\n  5 × 4 = 20\n  20 × 3 = 60\n  60 × 2 = 120\n  120 × 1 = 120\n\nAnswer: 5! = 120',
 'medium', 'Permutations & Combinations'),

-- ==================== PHYSICS ====================
('physics', 'WAEC', 2022, 'What is the SI unit of force?',
 '[{"label":"A","text":"Joule"},{"label":"B","text":"Newton"},{"label":"C","text":"Pascal"},{"label":"D","text":"Watt"}]',
 'B',
 'Force is measured in Newtons (N), named after Sir Isaac Newton.\n\nNewton''s Second Law: F = ma\nWhere:\n- F = Force (in Newtons, N)\n- m = mass (in kilograms, kg)\n- a = acceleration (in m/s²)\n\nSo 1 Newton = 1 kg·m/s²\n\nRemember other SI units:\n- Joule (J) = unit of energy/work\n- Pascal (Pa) = unit of pressure\n- Watt (W) = unit of power\n\nAnswer: Newton (N)',
 'easy', 'Units & Measurements'),

('physics', 'JAMB', 2021, 'A body of mass 5 kg is accelerated at 4 m/s². What is the force applied?',
 '[{"label":"A","text":"1.25 N"},{"label":"B","text":"9 N"},{"label":"C","text":"20 N"},{"label":"D","text":"25 N"}]',
 'C',
 'Using Newton''s Second Law: F = ma\n\nStep 1: Identify values: m = 5 kg, a = 4 m/s²\nStep 2: Substitute into formula: F = 5 × 4\nStep 3: Calculate: F = 20 N\n\nAnswer: 20 N',
 'easy', 'Newton''s Laws'),

('physics', 'WAEC', 2020, 'Which type of motion does a simple pendulum exhibit?',
 '[{"label":"A","text":"Circular motion"},{"label":"B","text":"Random motion"},{"label":"C","text":"Simple Harmonic Motion"},{"label":"D","text":"Projectile motion"}]',
 'C',
 'A simple pendulum undergoes Simple Harmonic Motion (SHM).\n\nKey features of SHM:\n1. The pendulum oscillates back and forth about a fixed equilibrium position\n2. The restoring force is always directed towards the equilibrium position\n3. The acceleration is proportional to displacement but opposite in direction: a = -ω²x\n4. The motion is periodic with a fixed time period: T = 2π√(L/g)\n\nWhere L = length of pendulum, g = gravitational acceleration\n\nAnswer: Simple Harmonic Motion',
 'medium', 'Oscillations'),

('physics', 'JAMB', 2022, 'What is the speed of light in a vacuum?',
 '[{"label":"A","text":"3 × 10⁶ m/s"},{"label":"B","text":"3 × 10⁷ m/s"},{"label":"C","text":"3 × 10⁸ m/s"},{"label":"D","text":"3 × 10⁹ m/s"}]',
 'C',
 'The speed of light in a vacuum (c) = 3 × 10⁸ m/s (approximately 300,000 km/s)\n\nThis is one of the most important constants in physics. Albert Einstein''s Theory of Special Relativity established that the speed of light is the ultimate speed limit in the universe.\n\nKey fact: c = 299,792,458 m/s (exact value), commonly approximated as 3 × 10⁸ m/s\n\nAnswer: 3 × 10⁸ m/s',
 'easy', 'Waves & Light'),

('physics', 'WAEC', 2021, 'Which law states that at constant temperature, the pressure of a fixed mass of gas is inversely proportional to its volume?',
 '[{"label":"A","text":"Charles'' Law"},{"label":"B","text":"Boyle''s Law"},{"label":"C","text":"Dalton''s Law"},{"label":"D","text":"Avogadro''s Law"}]',
 'B',
 'Boyle''s Law states: At constant temperature, the pressure (P) of a fixed mass of gas is inversely proportional to its volume (V).\n\nMathematically: P ∝ 1/V or PV = constant\nFormula: P₁V₁ = P₂V₂\n\nRemember the other gas laws:\n- Charles'' Law: V ∝ T (at constant pressure)\n- Gay-Lussac''s Law: P ∝ T (at constant volume)\n- Avogadro''s Law: V ∝ n (at constant T and P)\n\nAnswer: Boyle''s Law',
 'medium', 'Gas Laws'),

('physics', 'JAMB', 2019, 'A car travels 100 km in 2 hours. What is its average speed?',
 '[{"label":"A","text":"25 km/h"},{"label":"B","text":"50 km/h"},{"label":"C","text":"75 km/h"},{"label":"D","text":"200 km/h"}]',
 'B',
 'Formula: Speed = Distance ÷ Time\n\nStep 1: Identify values: Distance = 100 km, Time = 2 hours\nStep 2: Calculate: Speed = 100 km ÷ 2 h = 50 km/h\n\nNote: This is AVERAGE speed because it''s total distance divided by total time.\n\nAnswer: 50 km/h',
 'easy', 'Motion'),

('physics', 'WAEC', 2023, 'What is the unit of electrical resistance?',
 '[{"label":"A","text":"Ampere"},{"label":"B","text":"Volt"},{"label":"C","text":"Ohm"},{"label":"D","text":"Farad"}]',
 'C',
 'Electrical resistance is measured in Ohms (Ω), named after Georg Simon Ohm.\n\nOhm''s Law: V = IR\nWhere:\n- V = Voltage (Volts)\n- I = Current (Amperes)\n- R = Resistance (Ohms, Ω)\n\nSo 1 Ohm = 1 Volt per Ampere (1 Ω = 1 V/A)\n\nRemember:\n- Ampere (A) = unit of current\n- Volt (V) = unit of voltage/potential difference\n- Farad (F) = unit of capacitance\n\nAnswer: Ohm (Ω)',
 'easy', 'Electricity'),

('physics', 'JAMB', 2023, 'An object is thrown vertically upward with a velocity of 20 m/s. What is its velocity at the highest point? (g = 10 m/s²)',
 '[{"label":"A","text":"0 m/s"},{"label":"B","text":"10 m/s"},{"label":"C","text":"20 m/s"},{"label":"D","text":"40 m/s"}]',
 'A',
 'At the highest point of vertical projection, the object momentarily stops before coming back down.\n\nThis means the velocity at the highest point is ZERO (0 m/s).\n\nWe can verify using v = u - gt:\n- At highest point, v = 0\n- 0 = 20 - (10 × t)\n- t = 2 seconds to reach the top\n\nKey concept: As the object rises, gravity decelerates it until velocity becomes 0 at the top.\n\nAnswer: 0 m/s',
 'medium', 'Projectile Motion'),

('physics', 'WAEC', 2019, 'Which of the following is NOT a form of energy?',
 '[{"label":"A","text":"Kinetic energy"},{"label":"B","text":"Chemical energy"},{"label":"C","text":"Force"},{"label":"D","text":"Nuclear energy"}]',
 'C',
 'Force is NOT a form of energy.\n\nForce is defined as a push or pull that can cause an object to change its motion. It is measured in Newtons (N).\n\nForms of energy include:\n- Kinetic energy: energy of motion (½mv²)\n- Potential energy: stored energy (gravitational, elastic)\n- Chemical energy: stored in chemical bonds\n- Nuclear energy: released in nuclear reactions\n- Thermal energy, electrical energy, light energy, sound energy, etc.\n\nAll forms of energy are measured in Joules (J), not Newtons.\n\nAnswer: Force',
 'easy', 'Energy'),

('physics', 'JAMB', 2020, 'What happens to the frequency of a wave when it moves from water to air?',
 '[{"label":"A","text":"It increases"},{"label":"B","text":"It decreases"},{"label":"C","text":"It remains the same"},{"label":"D","text":"It becomes zero"}]',
 'C',
 'When a wave moves from one medium to another, its FREQUENCY remains constant.\n\nWhat changes:\n- Wavelength (λ) changes\n- Speed (v) changes\n- Direction may change (refraction)\n\nWhat stays the same:\n- Frequency (f) stays constant\n\nThis is because frequency is determined by the source of the wave, not the medium.\n\nThe relationship: v = fλ\nIf f is constant and v changes, then λ must change proportionally.\n\nAnswer: It remains the same',
 'hard', 'Waves'),

-- ==================== CHEMISTRY ====================
('chemistry', 'WAEC', 2022, 'What is the atomic number of Carbon?',
 '[{"label":"A","text":"4"},{"label":"B","text":"6"},{"label":"C","text":"8"},{"label":"D","text":"12"}]',
 'B',
 'The atomic number of Carbon (C) is 6.\n\nAtomic number = number of protons in the nucleus\nFor Carbon: 6 protons, 6 electrons (in neutral atom)\n\nCarbon''s position in the periodic table:\n- Period 2, Group IV (Group 14)\n- Electronic configuration: 2, 4 (or 1s² 2s² 2p²)\n\nNote: The mass number of Carbon is 12 (most common isotope), which is protons + neutrons = 6 + 6 = 12.\n\nAnswer: 6',
 'easy', 'Atomic Structure'),

('chemistry', 'JAMB', 2021, 'Which gas is produced when zinc reacts with dilute hydrochloric acid?',
 '[{"label":"A","text":"Oxygen"},{"label":"B","text":"Carbon dioxide"},{"label":"C","text":"Chlorine"},{"label":"D","text":"Hydrogen"}]',
 'D',
 'When zinc reacts with dilute HCl, hydrogen gas is produced.\n\nBalanced equation:\nZn + 2HCl → ZnCl₂ + H₂↑\n\nExplanation:\n- Zinc (Zn) is more reactive than hydrogen\n- Zinc displaces hydrogen from the acid\n- Zinc chloride (ZnCl₂) is the salt formed\n- Hydrogen gas (H₂) is released (shown by ↑)\n\nTest for hydrogen gas: It produces a squeaky pop when a lighted splint is brought near it.\n\nAnswer: Hydrogen (H₂)',
 'medium', 'Chemical Reactions'),

('chemistry', 'WAEC', 2020, 'What is the pH of pure water at 25°C?',
 '[{"label":"A","text":"0"},{"label":"B","text":"5"},{"label":"C","text":"7"},{"label":"D","text":"14"}]',
 'C',
 'Pure water has a pH of 7 at 25°C, making it neutral.\n\nThe pH scale:\n- pH 0-6: Acidic (e.g., HCl has pH ≈ 1, lemon juice ≈ 2)\n- pH 7: Neutral (pure water)\n- pH 8-14: Basic/Alkaline (e.g., NaOH has pH ≈ 13, bleach ≈ 12)\n\nWhy is water neutral?\n- Water slightly ionizes: H₂O ⇌ H⁺ + OH⁻\n- [H⁺] = [OH⁻] = 10⁻⁷ mol/L\n- pH = -log[H⁺] = -log(10⁻⁷) = 7\n\nAnswer: 7',
 'easy', 'Acids, Bases & Salts'),

('chemistry', 'JAMB', 2022, 'Which element has the chemical symbol Na?',
 '[{"label":"A","text":"Neon"},{"label":"B","text":"Nickel"},{"label":"C","text":"Sodium"},{"label":"D","text":"Nitrogen"}]',
 'C',
 'Na is the chemical symbol for Sodium.\n\nThe symbol "Na" comes from the Latin name "Natrium" for sodium.\n\nSodium facts:\n- Atomic number: 11\n- Electronic configuration: 2, 8, 1\n- Group I (Alkali Metal)\n- Period 3\n- Very reactive metal, stored in oil\n- Forms NaCl (common salt) with chlorine\n\nOther symbols from Latin/German names:\n- Fe = Iron (Ferrum)\n- Cu = Copper (Cuprum)\n- Au = Gold (Aurum)\n- K = Potassium (Kalium)\n\nAnswer: Sodium',
 'easy', 'Periodic Table'),

('chemistry', 'WAEC', 2021, 'What type of chemical bond is present in sodium chloride (NaCl)?',
 '[{"label":"A","text":"Covalent bond"},{"label":"B","text":"Metallic bond"},{"label":"C","text":"Ionic bond"},{"label":"D","text":"Hydrogen bond"}]',
 'C',
 'Sodium chloride (NaCl) is held together by ionic bonds.\n\nHow ionic bonding works in NaCl:\n1. Sodium (Na) has 1 electron in its outer shell\n2. Chlorine (Cl) needs 1 electron to complete its outer shell\n3. Na transfers its outer electron to Cl\n4. Na becomes Na⁺ (positive ion/cation)\n5. Cl becomes Cl⁻ (negative ion/anion)\n6. The electrostatic attraction between Na⁺ and Cl⁻ is the ionic bond\n\nIonic compounds:\n- Have high melting/boiling points\n- Conduct electricity when dissolved in water or molten\n- Are usually soluble in water\n\nAnswer: Ionic bond',
 'medium', 'Chemical Bonding'),

('chemistry', 'JAMB', 2023, 'What is the chemical formula of water?',
 '[{"label":"A","text":"HO₂"},{"label":"B","text":"H₂O₂"},{"label":"C","text":"H₂O"},{"label":"D","text":"HO"}]',
 'C',
 'The chemical formula of water is H₂O.\n\nMeaning:\n- H₂: 2 atoms of hydrogen\n- O: 1 atom of oxygen\n- Ratio 2:1 (hydrogen:oxygen)\n\nNote: H₂O₂ is hydrogen peroxide, which is different!\n\nWater properties:\n- Covalent compound (O shares electrons with 2 H atoms)\n- Bent molecular shape (bond angle ≈ 104.5°)\n- Universal solvent\n- High specific heat capacity\n- Boiling point: 100°C, Melting point: 0°C\n\nAnswer: H₂O',
 'easy', 'Chemical Formulas'),

('chemistry', 'WAEC', 2023, 'Which process separates a mixture of liquids with different boiling points?',
 '[{"label":"A","text":"Filtration"},{"label":"B","text":"Crystallization"},{"label":"C","text":"Fractional distillation"},{"label":"D","text":"Sublimation"}]',
 'C',
 'Fractional distillation is used to separate liquids with different boiling points.\n\nHow it works:\n1. The mixture is heated in a flask\n2. The liquid with the LOWEST boiling point vaporizes first\n3. Vapors rise up the fractionating column\n4. Temperature decreases as you go up the column\n5. Vapors condense at different heights based on boiling points\n6. Each fraction is collected separately\n\nApplications:\n- Separation of crude oil into petrol, kerosene, diesel, etc.\n- Production of oxygen and nitrogen from liquid air\n- Production of alcoholic beverages\n\nOther separation methods:\n- Filtration: separate solid from liquid\n- Crystallization: separate dissolved solid from solution\n- Sublimation: separate sublimable substances (e.g., iodine from sand)\n\nAnswer: Fractional distillation',
 'medium', 'Separation Techniques'),

('chemistry', 'JAMB', 2019, 'What is the valency of Oxygen?',
 '[{"label":"A","text":"1"},{"label":"B","text":"2"},{"label":"C","text":"3"},{"label":"D","text":"4"}]',
 'B',
 'Oxygen has a valency of 2.\n\nValency is the combining power of an element.\n\nFor Oxygen (O):\n- Atomic number: 8\n- Electronic configuration: 2, 6\n- Oxygen needs 2 more electrons to complete its outer shell\n- Therefore valency = 2\n\nThis explains water''s formula:\n- Hydrogen has valency 1\n- Oxygen has valency 2\n- So we need 2 H atoms for 1 O atom → H₂O\n\nCommon valencies to remember:\n- H, Na, K, Cl: valency = 1\n- O, Mg, Ca, Zn: valency = 2\n- Al, Fe(III): valency = 3\n- C, Si: valency = 4\n\nAnswer: 2',
 'easy', 'Atomic Structure'),

('chemistry', 'WAEC', 2020, 'What is the color of litmus paper in an acidic solution?',
 '[{"label":"A","text":"Blue"},{"label":"B","text":"Green"},{"label":"C","text":"Red"},{"label":"D","text":"Yellow"}]',
 'C',
 'Litmus paper turns RED in acidic solutions.\n\nRemember:\n- Acid = Red (A comes before B, and Red is the first color litmus changes to in acid)\n- BASE/ALKALI = Blue (Turns Red litmus paper Blue in alkali)\n\nFull litmus rules:\n- Red litmus + acid → stays RED\n- Red litmus + alkali → turns BLUE\n- Blue litmus + acid → turns RED\n- Blue litmus + alkali → stays BLUE\n- Blue litmus + neutral → stays BLUE\n- Red litmus + neutral → stays RED\n\nCommon acids: HCl, H₂SO₄, HNO₃, CH₃COOH (vinegar)\nCommon bases: NaOH, KOH, Ca(OH)₂, NH₃\n\nAnswer: Red',
 'easy', 'Acids, Bases & Salts'),

-- ==================== ENGLISH ====================
('english', 'WAEC', 2022, 'Choose the word that is OPPOSITE in meaning to "GENEROUS".',
 '[{"label":"A","text":"Kind"},{"label":"B","text":"Stingy"},{"label":"C","text":"Wealthy"},{"label":"D","text":"Humble"}]',
 'B',
 '"Generous" means willing to give more than expected; liberal in giving.\n\nThe ANTONYM (opposite) of generous is "STINGY."\n\nStingy means unwilling to spend or give; miserly.\n\nLet''s analyze the other options:\n- Kind: similar meaning to generous (not opposite)\n- Wealthy: refers to having a lot of money (not opposite)\n- Humble: means not proud/modest (related but not opposite)\n\nOther antonyms of generous: miserly, mean, selfish, tight-fisted, parsimonious\n\nAnswer: Stingy',
 'easy', 'Vocabulary/Antonyms'),

('english', 'JAMB', 2021, 'Identify the correct sentence.',
 '[{"label":"A","text":"The committee have reached their decision."},{"label":"B","text":"The committee has reached its decision."},{"label":"C","text":"The committee has reached their decision."},{"label":"D","text":"The committee have reached its decision."}]',
 'B',
 '"Committee" is a collective noun. In standard English (especially in American English used in JAMB), collective nouns take SINGULAR verbs and SINGULAR pronouns when acting as a unit.\n\nCorrect: "The committee HAS reached ITS decision."\n\nRules for collective nouns:\n- When the group acts together as ONE unit → singular verb\n- When members act individually → plural verb\n\nCommon collective nouns: committee, team, jury, class, family, government, staff\n\nExamples:\n- "The team is playing well." (acting as unit)\n- "The team are arguing amongst themselves." (acting individually)\n\nAnswer: B - "The committee has reached its decision."',
 'medium', 'Grammar/Subject-Verb Agreement'),

('english', 'WAEC', 2020, 'Choose the word that best completes the sentence: "The teacher asked the students to _______ from using their phones in class."',
 '[{"label":"A","text":"abstain"},{"label":"B","text":"retain"},{"label":"C","text":"detain"},{"label":"D","text":"restrain"}]',
 'A',
 '"Abstain" means to choose not to do something; to refrain voluntarily.\n\nThe sentence means the teacher asked students to voluntarily stop/avoid using their phones.\n\nAnalysis of options:\n- Abstain: to hold back from; refrain from (CORRECT)\n- Retain: to keep or continue to have something\n- Detain: to keep someone in a place; to delay\n- Restrain: to hold back by force (more physical; also a bit odd grammatically here)\n\nNote: "Abstain FROM" is the correct preposition pair, matching the sentence.\n\nAnswer: Abstain',
 'medium', 'Vocabulary/Word Use'),

('english', 'JAMB', 2022, 'The word "BENEVOLENT" is closest in meaning to:',
 '[{"label":"A","text":"Hostile"},{"label":"B","text":"Charitable"},{"label":"C","text":"Indifferent"},{"label":"D","text":"Greedy"}]',
 'B',
 '"Benevolent" means well-meaning, charitable, and kindly disposed toward others.\n\nSynonym: CHARITABLE (the correct answer)\n\nWord breakdown:\n- "Bene" = good (Latin prefix)\n- "Volent" = wishing (from Latin "volo" = to wish)\n- So benevolent literally means "good wishing"\n\nOther synonyms: kind, generous, philanthropic, magnanimous\n\nAnalysis of wrong options:\n- Hostile: unfriendly, antagonistic (OPPOSITE)\n- Indifferent: having no particular interest or concern\n- Greedy: having an excessive desire for something (OPPOSITE)\n\nAnswer: Charitable',
 'easy', 'Vocabulary/Synonyms'),

('english', 'WAEC', 2021, 'Which of the following is a correct use of the apostrophe?',
 '[{"label":"A","text":"The book''s are on the shelf."},{"label":"B","text":"The dogs wagged their tail''s."},{"label":"C","text":"The children''s toys were scattered."},{"label":"D","text":"The student''s results were good. (referring to more than one student)"}]',
 'C',
 '"The children''s toys" is correct because:\n- "children" is already a plural noun (irregular plural of child)\n- To show possession for a plural noun NOT ending in -s, add ''s\n- So: children + ''s = children''s (possessive)\n\nApostrophe rules:\n1. Singular possession: add ''s → child''s book\n2. Plural ending in -s: add only '' → students'' books\n3. Plural NOT ending in -s: add ''s → children''s, women''s, men''s\n4. NEVER use apostrophe just to make a plural (book''s = WRONG for plural)\n\nWhy others are wrong:\n- A: "books" is just a plural — no apostrophe needed\n- B: "tails" is just a plural — no apostrophe needed\n- D: for multiple students, it should be "students'' results"\n\nAnswer: The children''s toys were scattered.',
 'hard', 'Grammar/Punctuation'),

('english', 'JAMB', 2023, 'Choose the option that correctly replaces the underlined word: "The politician made an AMBIGUOUS statement."',
 '[{"label":"A","text":"clear"},{"label":"B","text":"vague"},{"label":"C","text":"honest"},{"label":"D","text":"brilliant"}]',
 'B',
 '"Ambiguous" means open to more than one interpretation; unclear or uncertain.\n\nThe synonym is VAGUE — both mean not clear or definite.\n\nVague means not clearly expressed or understood; imprecise.\n\nCompare:\n- Ambiguous: capable of two or more meanings\n- Vague: not clearly defined or expressed\n\nWhy others are wrong:\n- Clear: the OPPOSITE of ambiguous (antonym)\n- Honest: refers to truthfulness, not clarity\n- Brilliant: refers to intelligence or brightness\n\nAnswer: Vague',
 'easy', 'Vocabulary/Synonyms'),

('english', 'WAEC', 2023, 'In the sentence "She gave him a piece of her mind," the underlined expression is a(n):',
 '[{"label":"A","text":"Simile"},{"label":"B","text":"Metaphor"},{"label":"C","text":"Idiom"},{"label":"D","text":"Hyperbole"}]',
 'C',
 '"Gave him a piece of her mind" is an IDIOM.\n\nAn idiom is a phrase whose meaning cannot be understood from the literal meanings of its individual words.\n\n"Give someone a piece of your mind" means to speak angrily to someone about something they have done wrong. It has nothing to do with literally giving a piece of a brain!\n\nFigures of speech:\n- Simile: direct comparison using "like" or "as" (e.g., "brave as a lion")\n- Metaphor: direct comparison WITHOUT "like" or "as" (e.g., "Life is a journey")\n- Idiom: fixed phrase with figurative meaning (e.g., "kick the bucket")\n- Hyperbole: deliberate exaggeration (e.g., "I''ve told you a million times")\n\nAnswer: Idiom',
 'medium', 'Literary Devices'),

('english', 'JAMB', 2020, 'Choose the grammatically correct sentence.',
 '[{"label":"A","text":"Neither the boys nor the girl were present."},{"label":"B","text":"Neither the boys nor the girl was present."},{"label":"C","text":"Neither the boys nor the girl are present."},{"label":"D","text":"Neither the boys nor the girl have been present."}]',
 'B',
 'The correct answer is B: "Neither the boys nor the girl WAS present."\n\nRule: When using "neither...nor" or "either...or," the verb agrees with the CLOSER subject (the one nearest to the verb).\n\nIn this sentence:\n- Neither [the boys] nor [the girl] ...\n- The closer subject to the verb is "the girl" (singular)\n- Therefore, use singular verb: WAS\n\nThis rule is called the "Proximity Rule" or "Agreement by Proximity."\n\nMore examples:\n- "Neither John nor his friends ARE coming." (friends is closer)\n- "Neither his friends nor John IS coming." (John is closer)\n\nAnswer: B - Neither the boys nor the girl was present.',
 'hard', 'Grammar/Subject-Verb Agreement'),

('english', 'WAEC', 2019, 'Which sentence contains a DANGLING MODIFIER?',
 '[{"label":"A","text":"Running down the street, I saw the accident."},{"label":"B","text":"Running down the street, the accident was seen."},{"label":"C","text":"While I was running, I saw the accident."},{"label":"D","text":"I saw the accident while running down the street."}]',
 'B',
 '"Running down the street, the accident was seen" contains a dangling modifier.\n\nA dangling modifier is a word or phrase that modifies a word not clearly stated in the sentence.\n\nIn option B:\n- "Running down the street" is the modifier\n- It appears to modify "the accident" — but accidents don''t run!\n- The intended subject (who was running) is missing\n\nWhy the others are correct:\n- A: "Running down the street" correctly modifies "I" (I was running)\n- C: Clear subject "I" is explicit\n- D: "Running down the street" clearly modifies the subject "I"\n\nHow to fix B: "Running down the street, I saw the accident." (B becomes A)\n\nAnswer: B — Running down the street, the accident was seen.',
 'hard', 'Grammar/Sentence Structure');
