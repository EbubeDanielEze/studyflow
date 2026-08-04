import { SUBJECTS, SUBJECT_TOPIC_CATALOG } from '@/types/database';
import { createStudentFacingProcessBlock, createStudentFacingWorkedExampleBlock, getStudentFacingDefinitionTitle, serializeStructuredLessonToText } from '@/lib/lessonContent';
import { getLessonVisualPlan } from '@/lib/lessonVisualPolicy';
import type { Lesson, LessonContentMode, StructuredLessonBlock, StructuredLessonContent, Subject } from '@/types/database';

const CATALOG_CREATED_AT = '2026-01-01T00:00:00.000Z';

type SubjectTrack = 'mathematics' | 'language' | 'science' | 'theory' | 'commercial' | 'faith';

type CatalogLessonOverride = Omit<Lesson, 'id' | 'created_at'>;

const MATHEMATICS_SUBTOPICS: Record<string, string[]> = {
  'Number and Numeration': [
    'Place Value and Number Bases',
    'Factors and Multiples',
    'Fractions on the Number Line',
    'Rational and Irrational Numbers',
  ],
  Sets: ['Meaning of Sets', 'Types of Sets', 'Subsets', 'Union and Intersection', 'Complement of a Set', 'Venn Diagrams'],
  'Fractions, Decimals and Percentages': ['Fractions', 'Decimals', 'Percentages', 'Ratio', 'Proportion'],
  'Approximations and Estimation': ['Approximation', 'Decimal Places', 'Significant Figures', 'Estimation'],
  'Indices and Logarithms': [
    'Introduction to Indices',
    'Laws of Indices',
    'Fractional Indices',
    'Negative Indices',
    'Logarithms',
    'Laws of Logarithms',
    'Standard Form',
  ],
  Algebra: ['Algebraic Expressions', 'Expansion', 'Factorization', 'Algebraic Fractions'],
  'Linear Equations': ['Simple Linear Equations', 'Linear Inequalities', 'Simultaneous Equations', 'Word Problems'],
  'Quadratic Equations': ['Meaning of Quadratic Equations', 'Factorization Method', 'Completing the Square', 'Quadratic Formula', 'Nature of Roots'],
  Variation: ['Direct Variation', 'Inverse Variation', 'Joint Variation', 'Partial Variation'],
  'Sequences and Series': ['Number Patterns', 'Arithmetic Sequence', 'Arithmetic Series', 'Geometric Sequence', 'Geometric Series'],
  Mensuration: ['Perimeter', 'Area of Plane Shapes', 'Surface Area', 'Volume'],
  'Plane Geometry': ['Lines and Angles', 'Triangles', 'Quadrilaterals', 'Circles', 'Polygons'],
  'Coordinate Geometry': ['Cartesian Plane', 'Gradient', 'Midpoint', 'Distance Between Two Points', 'Equation of a Straight Line'],
  Trigonometry: ['Trigonometric Ratios', 'Angles of Elevation and Depression', 'Bearings', 'Sine Rule and Cosine Rule'],
  Probability: ['Experiments and Outcomes', 'Sample Space', 'Probability of Events', 'Complementary Events'],
  Statistics: ['Data Collection', 'Frequency Tables', 'Mean Median and Mode', 'Charts and Graphs'],
  'Bearing and Distances': ['Bearings', 'Scale Drawing', 'Distance Problems'],
  Calculus: ['Gradient of a Curve', 'Differentiation', 'Applications of Differentiation', 'Integration'],
};

const ENGLISH_SUBTOPICS: Record<string, string[]> = {
  Grammar: ['Parts of Speech', 'Sentence Elements', 'Tenses', 'Question Tags'],
  'Lexis and Structure': ['Word Meaning in Context', 'Word Classes', 'Sentence Structure', 'Common Structural Patterns'],
  Concord: ['Subject and Verb Agreement', 'Collective Nouns and Concord', 'Either Neither and Each', 'Common Concord Errors'],
  'Sentence Patterns': ['Simple Sentences', 'Compound Sentences', 'Complex Sentences', 'Sentence Transformation'],
  Registers: ['Formal Register', 'Informal Register', 'Occupational Registers', 'Context Clues in Registers'],
  'Figures of Speech': ['Simile', 'Metaphor', 'Personification', 'Hyperbole'],
  Comprehension: ['Reading for Main Idea', 'Reading for Details', 'Inference Questions', 'Vocabulary in Context'],
  Summary: ['Picking Main Points', 'Writing in Your Own Words', 'Avoiding Irrelevant Details', 'Answering Summary Questions'],
  'Oral English': ['Vowel Sounds', 'Consonant Sounds', 'Stress', 'Intonation'],
  'Vocabulary Development': ['Synonyms', 'Antonyms', 'Word Families', 'Usage in Context'],
  'Idioms and Expressions': ['Common Idioms', 'Literal and Figurative Meaning', 'Using Idioms in Sentences'],
  'Speech Sounds': ['Phonetic Symbols', 'Minimal Pairs', 'Consonant Contrasts', 'Vowel Contrasts'],
};

const BIOLOGY_SUBTOPICS: Record<string, string[]> = {
  'Cell Biology': ['Meaning of the Cell', 'Plant and Animal Cells', 'Cell Organelles', 'Levels of Organization'],
  'Organization of Life': ['Tissues', 'Organs', 'Systems', 'Complex Organisms'],
  Nutrition: ['Photosynthesis', 'Mineral Requirements', 'Modes of Nutrition', 'Food Storage in Plants'],
  'Transport Systems': ['Diffusion', 'Osmosis', 'Transport in Plants', 'Circulation in Animals'],
  Respiration: ['Meaning of Respiration', 'Aerobic Respiration', 'Anaerobic Respiration', 'Energy Release'],
  Excretion: ['Meaning of Excretion', 'Excretory Organs in Animals', 'Excretion in Plants', 'Waste Products'],
  'Support and Movement': ['Skeleton', 'Joints', 'Muscles', 'Movement in Plants'],
  Reproduction: ['Asexual Reproduction', 'Sexual Reproduction', 'Reproductive Organs', 'Life Cycles'],
  'Growth and Development': ['Meaning of Growth', 'Cell Division', 'Factors Affecting Growth', 'Developmental Changes'],
  Genetics: ['Genes and Alleles', 'Dominant and Recessive Traits', 'Genotype and Phenotype', 'Simple Inheritance'],
  Evolution: ['Variation', 'Natural Selection', 'Adaptation', 'Evidence of Evolution'],
  Ecology: ['Habitat', 'Population', 'Food Chains', 'Ecological Balance'],
  Conservation: ['Natural Resources', 'Environmental Protection', 'Conservation Methods', 'Human Impact'],
};

const GOVERNMENT_SUBTOPICS: Record<string, string[]> = {
  'Constitutional Principles': ['Meaning of Constitution', 'Rule of Law', 'Separation of Powers', 'Checks and Balances'],
  'Organs of Government': ['Legislature', 'Executive', 'Judiciary', 'Functions of the Three Arms'],
  'Political Ideologies': ['Capitalism', 'Socialism', 'Communism', 'Mixed Economy'],
  Democracy: ['Meaning of Democracy', 'Features of Democracy', 'Advantages of Democracy', 'Problems of Democracy'],
  Citizenship: ['Meaning of Citizenship', 'Rights of Citizens', 'Duties of Citizens', 'Acquisition and Loss of Citizenship'],
  'Political Parties': ['Meaning of Political Party', 'Functions of Political Parties', 'Party Systems', 'Problems of Party Politics'],
  'Electoral Process': ['Meaning of Election', 'Electoral Systems', 'Free and Fair Elections', 'Election Malpractices'],
  'Public Administration': ['Meaning of Public Administration', 'Civil Service', 'Public Corporations', 'Administrative Efficiency'],
  'Local Government': ['Meaning of Local Government', 'Functions of Local Government', 'Sources of Revenue', 'Problems of Local Government'],
  'Military Rule': ['Characteristics of Military Rule', 'Reasons for Military Intervention', 'Merits and Demerits', 'Transition to Civil Rule'],
  'International Relations': ['Meaning of International Relations', 'Foreign Policy', 'National Interest', 'Diplomacy'],
  'ECOWAS, AU and UN': ['ECOWAS', 'African Union', 'United Nations', 'Importance of International Organizations'],
};

const PHYSICS_SUBTOPICS: Record<string, string[]> = {
  Motion: ['Distance and Displacement', 'Speed and Velocity', 'Acceleration', 'Motion Graphs'],
  Forces: ['Types of Forces', 'Newton’s Laws of Motion', 'Friction', 'Equilibrium'],
  'Work, Energy and Power': ['Work Done', 'Kinetic Energy', 'Potential Energy', 'Power'],
  Machines: ['Simple Machines', 'Mechanical Advantage', 'Velocity Ratio', 'Efficiency'],
  'Heat Energy': ['Temperature', 'Heat Transfer', 'Specific Heat Capacity', 'Change of State'],
  Waves: ['Wave Motion', 'Wave Properties', 'Wave Equation', 'Electromagnetic Waves'],
  Sound: ['Production of Sound', 'Properties of Sound', 'Echoes', 'Applications of Sound'],
  Light: ['Reflection', 'Refraction', 'Lenses', 'Optical Instruments'],
  Electricity: ['Electric Charge', 'Current and Voltage', 'Resistance', 'Electric Circuits'],
  Magnetism: ['Magnetic Fields', 'Properties of Magnets', 'Electromagnets', 'Earth’s Magnetism'],
  'Electromagnetic Induction': ['Induced Current', 'Faraday’s Law', 'Generators', 'Transformers'],
  'Atomic and Nuclear Physics': ['Structure of the Atom', 'Radioactivity', 'Half Life', 'Nuclear Applications'],
  Fields: ['Gravitational Field', 'Electric Field', 'Magnetic Field', 'Field Lines'],
};

const CHEMISTRY_SUBTOPICS: Record<string, string[]> = {
  'Particulate Nature of Matter': ['Particles of Matter', 'Brownian Motion', 'Diffusion', 'Kinetic Theory'],
  'Atomic Structure': ['Atoms and Subatomic Particles', 'Atomic Number and Mass Number', 'Isotopes', 'Electronic Configuration'],
  'Periodic Table': ['Arrangement of Elements', 'Groups and Periods', 'Periodic Trends', 'Uses of the Periodic Table'],
  'Chemical Bonding': ['Ionic Bonding', 'Covalent Bonding', 'Metallic Bonding', 'Properties of Bonded Substances'],
  Stoichiometry: ['Chemical Formulae', 'Balancing Equations', 'Mole Concept', 'Empirical Formula'],
  'States of Matter': ['Solids Liquids and Gases', 'Changes of State', 'Gas Laws', 'Intermolecular Forces'],
  'Energy Changes': ['Exothermic Reactions', 'Endothermic Reactions', 'Activation Energy', 'Reaction Profiles'],
  'Rates of Reaction': ['Collision Theory', 'Factors Affecting Rate', 'Catalysts', 'Reaction Curves'],
  'Chemical Equilibrium': ['Reversible Reactions', 'Position of Equilibrium', 'Le Chatelier’s Principle', 'Industrial Applications'],
  'Acids, Bases and Salts': ['Meaning of Acids and Bases', 'Indicators', 'Neutralization', 'Salt Preparation'],
  'Redox Reactions': ['Oxidation', 'Reduction', 'Oxidizing and Reducing Agents', 'Everyday Redox Reactions'],
  Electrolysis: ['Electrolytes', 'Electrolysis of Solutions', 'Electrodes and Products', 'Applications of Electrolysis'],
  'Metals and Their Compounds': ['Occurrence of Metals', 'Extraction of Metals', 'Properties of Metals', 'Compounds of Common Metals'],
  'Non-metals and Their Compounds': ['Hydrogen', 'Oxygen', 'Nitrogen', 'Chlorine and Sulfur'],
  'Organic Chemistry': ['Hydrocarbons', 'Alkanes and Alkenes', 'Alcohols', 'Organic Reactions'],
};

const COMPUTER_SCIENCE_SUBTOPICS: Record<string, string[]> = {
  'Computer Fundamentals': ['Meaning of a Computer', 'Characteristics of a Computer', 'Applications of Computers', 'Computer Generations'],
  'Data and Information': ['Meaning of Data', 'Meaning of Information', 'Data Processing Cycle', 'Qualities of Good Information'],
  'Computer Hardware': ['Input Devices', 'Output Devices', 'Storage Devices', 'Processing Unit'],
  'Computer Software': ['System Software', 'Application Software', 'Utility Programs', 'Software Licensing'],
  'Operating Systems': ['Meaning of Operating System', 'Functions of an Operating System', 'Types of Operating Systems', 'Examples of Operating Systems'],
  Programming: ['Algorithms', 'Flowcharts', 'Programming Languages', 'Program Development Steps'],
  'Number Systems': ['Binary Numbers', 'Decimal Numbers', 'Octal and Hexadecimal', 'Base Conversion'],
  Networking: ['Meaning of Computer Network', 'Types of Networks', 'Network Devices', 'Uses of Networking'],
  Internet: ['Meaning of the Internet', 'Web Browsers', 'Search Engines', 'Online Safety'],
  Database: ['Meaning of Database', 'Fields and Records', 'Tables', 'Uses of Databases'],
};

const ECONOMICS_SUBTOPICS: Record<string, string[]> = {
  'Basic Economic Problems': ['Scarcity', 'Choice', 'Scale of Preference', 'Opportunity Cost'],
  Demand: ['Meaning of Demand', 'Law of Demand', 'Determinants of Demand', 'Changes in Demand'],
  Supply: ['Meaning of Supply', 'Law of Supply', 'Determinants of Supply', 'Changes in Supply'],
  'Price Determination': ['Equilibrium Price', 'Excess Demand', 'Excess Supply', 'Price Control'],
  Production: ['Factors of Production', 'Division of Labour', 'Scale of Production', 'Specialization'],
  'Market Structures': ['Perfect Competition', 'Monopoly', 'Monopolistic Competition', 'Oligopoly'],
  'National Income': ['Meaning of National Income', 'Methods of Measuring National Income', 'Uses of National Income', 'Problems of Measurement'],
  Money: ['Meaning of Money', 'Functions of Money', 'Qualities of Good Money', 'Inflation'],
  Banking: ['Commercial Banks', 'Central Bank', 'Credit Creation', 'Instruments of Monetary Policy'],
  'Public Finance': ['Taxation', 'Government Revenue', 'Government Expenditure', 'Budget'],
};

const GEOGRAPHY_SUBTOPICS: Record<string, string[]> = {
  'The Earth and the Solar System': ['Shape of the Earth', 'Rotation of the Earth', 'Revolution of the Earth', 'Latitudes and Longitudes'],
  'Map Reading': ['Types of Maps', 'Map Symbols', 'Scale', 'Direction and Bearing'],
  'Physical Geography': ['Relief Features', 'Weathering', 'Erosion', 'Drainage Patterns'],
  Climate: ['Elements of Weather', 'Factors Affecting Climate', 'Climate Types', 'Vegetation Belts'],
  Population: ['Population Distribution', 'Population Density', 'Migration', 'Population Problems'],
  Settlement: ['Rural Settlements', 'Urban Settlements', 'Settlement Patterns', 'Functions of Settlements'],
  'Economic Geography': ['Agriculture', 'Mining', 'Manufacturing', 'Transportation'],
  'Regional Geography of Africa': ['Relief of Africa', 'Climate of Africa', 'Vegetation of Africa', 'Resources of Africa'],
};

const COMMERCE_SUBTOPICS: Record<string, string[]> = {
  'Introduction to Commerce': ['Meaning of Commerce', 'Trade and Aids to Trade', 'Importance of Commerce', 'Occupation and Profession'],
  Trade: ['Home Trade', 'Foreign Trade', 'Wholesalers', 'Retailers'],
  'Aids to Trade': ['Transport', 'Communication', 'Insurance', 'Warehousing'],
  Advertising: ['Meaning of Advertising', 'Functions of Advertising', 'Media of Advertising', 'Advantages and Disadvantages'],
  Banking: ['Functions of Commercial Banks', 'Types of Bank Accounts', 'Cheques', 'Electronic Banking'],
  Insurance: ['Meaning of Insurance', 'Principles of Insurance', 'Types of Insurance', 'Importance of Insurance'],
  'Business Units': ['Sole Proprietorship', 'Partnership', 'Private Limited Company', 'Public Limited Company'],
  'Consumer Protection': ['Rights of Consumers', 'Consumer Cooperatives', 'Standards Organization', 'Consumer Problems'],
};

const ACCOUNTING_SUBTOPICS: Record<string, string[]> = {
  'Introduction to Accounting': ['Meaning of Accounting', 'Users of Accounting Information', 'Branches of Accounting', 'Accounting Terminologies'],
  'Source Documents and Books of Original Entry': ['Source Documents', 'Sales Day Book', 'Purchases Day Book', 'Petty Cash Book'],
  'Double Entry Principle': ['Meaning of Double Entry', 'Debit and Credit', 'Ledger Entries', 'Balancing Accounts'],
  'Cash Book': ['Single Column Cash Book', 'Double Column Cash Book', 'Triple Column Cash Book', 'Petty Cash Book'],
  'Trial Balance': ['Meaning of Trial Balance', 'Preparation of Trial Balance', 'Errors Not Shown', 'Suspense Account'],
  'Final Accounts': ['Trading Account', 'Profit and Loss Account', 'Balance Sheet', 'Adjustments'],
  'Control Accounts': ['Meaning of Control Accounts', 'Sales Ledger Control Account', 'Purchases Ledger Control Account', 'Uses of Control Accounts'],
  'Bank Reconciliation Statement': ['Meaning of Bank Reconciliation', 'Reasons for Differences', 'Preparation of BRS', 'Common Errors'],
};

const AGRICULTURAL_SCIENCE_SUBTOPICS: Record<string, string[]> = {
  'Introduction to Agriculture': ['Meaning of Agriculture', 'Branches of Agriculture', 'Importance of Agriculture', 'Problems of Agriculture'],
  Soil: ['Types of Soil', 'Soil Profile', 'Soil Properties', 'Soil Conservation'],
  'Crop Production': ['Land Preparation', 'Planting Materials', 'Cultural Practices', 'Harvesting'],
  'Animal Production': ['Farm Animals', 'Animal Feeds', 'Animal Housing', 'Animal Health'],
  Ecology: ['Farm Ecology', 'Food Chains', 'Interaction of Organisms', 'Environmental Factors'],
  'Agricultural Economics': ['Farm Records', 'Farm Budget', 'Marketing of Agricultural Produce', 'Agricultural Finance'],
  'Agricultural Extension': ['Meaning of Extension', 'Methods of Extension', 'Roles of Extension Agents', 'Communication in Extension'],
};

const CIVIC_EDUCATION_SUBTOPICS: Record<string, string[]> = {
  'National Values': ['Integrity', 'Contentment', 'Discipline', 'Courage'],
  Citizenship: ['Meaning of Citizenship', 'Rights of Citizens', 'Duties of Citizens', 'Responsible Citizenship'],
  Democracy: ['Meaning of Democracy', 'Features of Democracy', 'Importance of Democracy', 'Challenges of Democracy'],
  'Human Rights': ['Meaning of Human Rights', 'Categories of Rights', 'Abuse of Rights', 'Protection of Rights'],
  Constitution: ['Meaning of Constitution', 'Sources of Constitution', 'Importance of Constitution', 'Rule of Law'],
  'Public Service': ['Meaning of Public Service', 'Characteristics of Public Service', 'Problems of Public Service', 'Improving Public Service'],
};

const LITERATURE_SUBTOPICS: Record<string, string[]> = {
  Poetry: ['Meaning of Poetry', 'Types of Poetry', 'Poetic Devices', 'Themes in Poetry'],
  Prose: ['Features of Prose', 'Plot', 'Characterization', 'Theme and Setting'],
  Drama: ['Meaning of Drama', 'Elements of Drama', 'Types of Drama', 'Stage Directions'],
  'Literary Appreciation': ['Tone and Mood', 'Imagery', 'Symbolism', 'Point of View'],
  'African Oral Tradition': ['Folktales', 'Myths and Legends', 'Praise Poetry', 'Proverbs'],
};

const IGBO_SUBTOPICS: Record<string, string[]> = {
  'Asusu Igbo': ['Mkpuruokwu', 'Udaume na Mgbochiume', 'Nkebiokwu', 'Ahịrịokwu'],
  'Akwụkwọ ọgụgụ': ['Isi Okwu', 'Nkọwa Okwu', 'Ajụjụ na Azịza', 'Ihe E Si Nkuzi Mụta'],
  'Omenala Igbo': ['Nkọwa Omenala', 'Emume ndị Igbo', 'Uru Omenala', 'Mgbanwe Omenala'],
  'Edemede na Nkọwa': ['Akwụkwọ edemede', 'Akwụkwọ ozi', 'Nkọwa ihe', 'Nkọwa mmadụ'],
  Ilu: ['Ilu Mfe', 'Ilu Bara Uru', 'Ojiji Ilu', 'Nkọwa Ilu'],
};

const CRS_SUBTOPICS: Record<string, string[]> = {
  'Creation and the Early World': ['Creation Story', 'Meaning of Creation', 'The Fall of Man', 'Cain and Abel'],
  'The Patriarchs': ['Abraham', 'Isaac', 'Jacob', 'Joseph'],
  'Leadership in Israel': ['Moses', 'Joshua', 'Deborah', 'Samuel'],
  'The Kings and the Prophets': ['Saul', 'David', 'Solomon', 'Major and Minor Prophets'],
  'The Teachings of Jesus': ['Birth of Jesus', 'Parables of Jesus', 'Miracles of Jesus', 'The Sermon on the Mount'],
  'The Early Church': ['Pentecost', 'Missionary Journeys', 'Persecution of the Church', 'Christian Living'],
};

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getSubjectTrack(subject: Subject): SubjectTrack {
  if (subject === 'mathematics') return 'mathematics';
  if (['english', 'igbo', 'literature'].includes(subject)) return 'language';
  if (['physics', 'chemistry', 'biology', 'agricultural_science', 'computer_science'].includes(subject)) return 'science';
  if (['government', 'civic_education', 'geography'].includes(subject)) return 'theory';
  if (['economics', 'commerce', 'accounting'].includes(subject)) return 'commercial';
  return 'faith';
}

function getGenericSubtopics(subject: Subject, topic: string): string[] {
  const track = getSubjectTrack(subject);

  switch (track) {
    case 'language':
      return [`Introduction to ${topic}`, `Rules of ${topic}`, `Uses of ${topic}`, `Common Errors in ${topic}`];
    case 'science':
      return [`Introduction to ${topic}`, `Main Terms in ${topic}`, `Processes in ${topic}`, `Importance of ${topic}`];
    case 'theory':
      return [`Meaning of ${topic}`, `Features of ${topic}`, `Importance of ${topic}`, `Problems of ${topic}`];
    case 'commercial':
      return [`Meaning of ${topic}`, `Main Principles of ${topic}`, `Applications of ${topic}`, `Problems in ${topic}`];
    case 'faith':
      return [`Meaning of ${topic}`, `Main Teachings in ${topic}`, `Lessons from ${topic}`, `Moral Applications of ${topic}`];
    case 'mathematics':
    default:
      return [`Introduction to ${topic}`, `Main Rules in ${topic}`, `Practice on ${topic}`, `Revision of ${topic}`];
  }
}

function createApproximationLessonPack(subtopic: string): CatalogLessonOverride | null {
  switch (subtopic) {
    case 'Approximation': {
      const structured_content: StructuredLessonContent = {
        version: 1,
        mode: 'numerical',
        meta: {
          chapter_title: 'Approximations and Estimation',
          chapter_subtitle: 'Approximation',
        },
        blocks: [
          {
            id: 'approx-meaning',
            type: 'definition',
            title: 'Approximation',
            body: 'Approximation is the process of finding a value that is close to the exact answer. It is useful when an exact value is unnecessary or when a faster answer is needed.',
            callout: 'Measurements in everyday life are often approximate because instruments and observations are not perfectly exact.',
          },
          {
            id: 'approx-explanation',
            type: 'explanation',
            title: 'When Approximation Is Used',
            body: 'In mathematics, approximation is used when calculations need to be quicker, when values come from measurement, or when a result only needs to be reasonably close to the exact answer.',
          },
          {
            id: 'approx-process',
            type: 'process',
            title: 'How to Approximate a Number',
            steps: [
              { title: 'Step 1', body: 'Decide the level of accuracy required, such as whole number, decimal places, or significant figures.' },
              { title: 'Step 2', body: 'Look at the digit immediately to the right of the last digit you want to keep.' },
              { title: 'Step 3', body: 'If that digit is 5 or more, increase the kept digit by 1. If it is less than 5, leave the kept digit unchanged.' },
            ],
          },
          {
            id: 'approx-example',
            type: 'worked-example',
            title: 'Worked Example',
            prompt: 'Round 48.726 to 2 decimal places.',
            steps: [
              { title: 'Step 1', body: 'Keep the digits up to 2 decimal places: 48.72.' },
              { title: 'Step 2', body: 'Look at the third decimal digit, which is 6.' },
              { title: 'Step 3', body: 'Since 6 is greater than 5, increase the second decimal digit by 1.' },
            ],
            result: '48.726 ≈ 48.73',
          },
          {
            id: 'approx-practice',
            type: 'try-it-yourself',
            title: 'Try It Yourself',
            prompt: 'Round 93.468 to 1 decimal place.',
            follow_up: 'Look at the second decimal digit before deciding whether to round up or leave the first decimal digit unchanged.',
            answer_lines: ['The second decimal digit is 6.', '93.468 ≈ 93.5'],
          },
          {
            id: 'approx-points',
            type: 'key-points',
            title: 'Key Points',
            points: [
              'Approximation gives a value close to the exact answer.',
              'The required level of accuracy tells you which digit to keep.',
              'The next digit to the right decides whether the last kept digit changes.',
            ],
          },
        ],
      };

      return {
        subject: 'mathematics',
        title: 'Approximation',
        summary: 'Learn what approximation means and how to round values correctly.',
        topic: 'Approximations and Estimation',
        content: serializeStructuredLessonToText(structured_content),
        content_mode: 'numerical',
        structured_content,
        estimated_minutes: 9,
        level: 'foundation',
        is_featured: false,
      };
    }
    case 'Decimal Places': {
      const structured_content: StructuredLessonContent = {
        version: 1,
        mode: 'numerical',
        meta: {
          chapter_title: 'Approximations and Estimation',
          chapter_subtitle: 'Decimal Places',
        },
        blocks: [
          {
            id: 'decimal-definition',
            type: 'definition',
            title: 'Decimal Places',
            body: 'Decimal places show how many digits are kept after the decimal point. Rounding to decimal places helps us control how accurate a decimal answer should be.',
          },
          {
            id: 'decimal-notation',
            type: 'notation',
            title: 'Place Value Reminder',
            entries: [
              { symbol: '4.3', meaning: '1 decimal place' },
              { symbol: '4.38', meaning: '2 decimal places' },
              { symbol: '4.381', meaning: '3 decimal places' },
            ],
          },
          {
            id: 'decimal-process',
            type: 'process',
            title: 'Rounding to Decimal Places',
            steps: [
              { title: 'Step 1', body: 'Find the decimal place required by the question.' },
              { title: 'Step 2', body: 'Check the digit immediately after that place.' },
              { title: 'Step 3', body: 'Round the kept digit up if the next digit is 5 or more; otherwise leave it unchanged.' },
            ],
          },
          {
            id: 'decimal-example',
            type: 'worked-example',
            title: 'Worked Example',
            prompt: 'Round 6.4837 to 3 decimal places.',
            steps: [
              { title: 'Step 1', body: 'Keep the first three decimal digits: 6.483.' },
              { title: 'Step 2', body: 'Look at the next digit, which is 7.' },
              { title: 'Step 3', body: 'Because 7 is greater than 5, increase the 3 to 4.' },
            ],
            result: '6.4837 ≈ 6.484',
          },
          {
            id: 'decimal-practice',
            type: 'try-it-yourself',
            title: 'Try It Yourself',
            prompt: 'Round 12.0946 to 2 decimal places.',
            follow_up: 'Keep two digits after the decimal point, then inspect the next digit.',
            answer_lines: ['The third decimal digit is 4.', '12.0946 ≈ 12.09'],
          },
          {
            id: 'decimal-points',
            type: 'key-points',
            title: 'Key Points',
            points: [
              'Decimal places are counted from the first digit after the decimal point.',
              'Only the next digit to the right decides whether you round up.',
              'Rewrite the final answer with exactly the required number of decimal places.',
            ],
          },
        ],
      };

      return {
        subject: 'mathematics',
        title: 'Decimal Places',
        summary: 'Round decimal numbers accurately to the required number of places.',
        topic: 'Approximations and Estimation',
        content: serializeStructuredLessonToText(structured_content),
        content_mode: 'numerical',
        structured_content,
        estimated_minutes: 9,
        level: 'foundation',
        is_featured: false,
      };
    }
    case 'Significant Figures': {
      const structured_content: StructuredLessonContent = {
        version: 1,
        mode: 'numerical',
        meta: {
          chapter_title: 'Approximations and Estimation',
          chapter_subtitle: 'Significant Figures',
        },
        blocks: [
          {
            id: 'sf-definition',
            type: 'definition',
            title: 'Significant Figures',
            body: 'Significant figures are the digits in a number that carry meaning about its accuracy. Counting begins from the first non-zero digit.',
            callout: 'Leading zeros are not significant. Zeros between non-zero digits are significant.',
          },
          {
            id: 'sf-explanation',
            type: 'explanation',
            title: 'Counting Significant Figures',
            body: 'To round a number to significant figures, start at the first non-zero digit, count the required number of digits, then inspect the next digit to decide whether to round up.',
          },
          {
            id: 'sf-process',
            type: 'process',
            title: 'Using Significant Figures',
            steps: [
              { title: 'Step 1', body: 'Find the first non-zero digit in the number.' },
              { title: 'Step 2', body: 'Count the required number of significant figures from that point.' },
              { title: 'Step 3', body: 'Use the next digit to decide whether the last kept digit should change.' },
            ],
          },
          {
            id: 'sf-example',
            type: 'worked-example',
            title: 'Worked Example',
            prompt: 'Round 0.004763 to 3 significant figures.',
            steps: [
              { title: 'Step 1', body: 'Ignore the leading zeros and start counting from 4.' },
              { title: 'Step 2', body: 'The first three significant figures are 4, 7, and 6.' },
              { title: 'Step 3', body: 'The next digit is 3, so the 6 stays unchanged.' },
            ],
            result: '0.004763 ≈ 0.00476',
          },
          {
            id: 'sf-practice',
            type: 'try-it-yourself',
            title: 'Try It Yourself',
            prompt: 'Round 50837 to 2 significant figures.',
            follow_up: 'Start from the first non-zero digit and count only two significant figures.',
            answer_lines: ['The first two significant figures are 5 and 0.', '50837 ≈ 51000'],
          },
          {
            id: 'sf-points',
            type: 'key-points',
            title: 'Key Points',
            points: [
              'Significant figures begin at the first non-zero digit.',
              'Leading zeros are not counted as significant figures.',
              'The next digit after the last kept figure determines rounding.',
            ],
          },
        ],
      };

      return {
        subject: 'mathematics',
        title: 'Significant Figures',
        summary: 'Learn how to count and round numbers using significant figures.',
        topic: 'Approximations and Estimation',
        content: serializeStructuredLessonToText(structured_content),
        content_mode: 'numerical',
        structured_content,
        estimated_minutes: 10,
        level: 'exam-focus',
        is_featured: false,
      };
    }
    case 'Estimation': {
      const structured_content: StructuredLessonContent = {
        version: 1,
        mode: 'numerical',
        meta: {
          chapter_title: 'Approximations and Estimation',
          chapter_subtitle: 'Estimation',
        },
        blocks: [
          {
            id: 'estimate-definition',
            type: 'definition',
            title: 'Estimation',
            body: 'Estimation is the process of finding a quick approximate answer by using simple rounded values. It helps you judge whether an exact answer is reasonable.',
          },
          {
            id: 'estimate-explanation',
            type: 'explanation',
            title: 'Why Estimation Matters',
            body: 'Estimation is useful in mental mathematics, measurement, shopping, and exam checking. A good estimate can reveal whether a detailed calculation is too large, too small, or sensible.',
          },
          {
            id: 'estimate-process',
            type: 'process',
            title: 'Estimating a Result',
            steps: [
              { title: 'Step 1', body: 'Round the numbers to values that are easy to calculate mentally.' },
              { title: 'Step 2', body: 'Carry out the simpler calculation.' },
              { title: 'Step 3', body: 'Compare the estimate with the original expression to judge whether the answer is reasonable.' },
            ],
          },
          {
            id: 'estimate-example',
            type: 'worked-example',
            title: 'Worked Example',
            prompt: 'Estimate 49.8 × 3.02.',
            steps: [
              { title: 'Step 1', body: 'Round 49.8 to 50 and 3.02 to 3.' },
              { title: 'Step 2', body: 'Multiply the rounded numbers: 50 × 3 = 150.' },
              { title: 'Step 3', body: 'Use 150 as the estimated answer because it is close to the exact product.' },
            ],
            result: 'Estimated value ≈ 150',
          },
          {
            id: 'estimate-practice',
            type: 'try-it-yourself',
            title: 'Try It Yourself',
            prompt: 'Estimate 198 ÷ 4.1.',
            follow_up: 'Round each number to a convenient value before dividing.',
            answer_lines: ['198 ≈ 200 and 4.1 ≈ 4.', '200 ÷ 4 = 50, so the estimate is about 50.'],
          },
          {
            id: 'estimate-points',
            type: 'key-points',
            title: 'Key Points',
            points: [
              'Estimation uses convenient rounded values.',
              'It gives a quick answer that is close to the exact value.',
              'Estimation helps you check whether a detailed calculation makes sense.',
            ],
          },
        ],
      };

      return {
        subject: 'mathematics',
        title: 'Estimation',
        summary: 'Use rounded numbers to get quick answers and check whether results are reasonable.',
        topic: 'Approximations and Estimation',
        content: serializeStructuredLessonToText(structured_content),
        content_mode: 'numerical',
        structured_content,
        estimated_minutes: 9,
        level: 'exam-focus',
        is_featured: false,
      };
    }
    default:
      return null;
  }
}

function createLinearEquationsLessonPack(subtopic: string): CatalogLessonOverride | null {
  if (subtopic !== 'Simple Linear Equations') {
    return null;
  }

  const structured_content: StructuredLessonContent = {
    version: 1,
    mode: 'numerical',
    meta: {
      chapter_title: 'Linear Equations',
      chapter_subtitle: 'Simple Linear Equations',
    },
    blocks: [
      {
        id: 'linear-meaning',
        type: 'definition',
        title: 'Simple Linear Equations',
        body: 'A simple linear equation is an equation in which the highest power of the variable is 1. Solving it means finding the value of the unknown that makes both sides equal.',
        callout: 'Think of the equation as a balance. Whatever is done to one side must also be done to the other side.',
      },
      {
        id: 'linear-notation',
        type: 'notation',
        title: 'Useful Form',
        entries: [
          { symbol: 'ax + b = c', meaning: 'general form of a simple linear equation' },
          { symbol: 'x', meaning: 'the unknown value to be found' },
          { symbol: '=', meaning: 'both sides have the same value' },
        ],
      },
      {
        id: 'linear-process',
        type: 'process',
        title: 'How to Solve a Simple Linear Equation',
        steps: [
          { title: 'Step 1', body: 'Collect like terms so that variable terms and constants are clearly separated.' },
          { title: 'Step 2', body: 'Move the variable terms to one side and the constants to the other side.' },
          { title: 'Step 3', body: 'Divide by the coefficient of the variable to isolate the unknown.' },
        ],
      },
      {
        id: 'linear-example',
        type: 'worked-example',
        title: 'Worked Example',
        prompt: 'Solve 3x + 5 = 17.',
        steps: [
          { title: 'Step 1', body: 'Subtract 5 from both sides: 3x = 12.' },
          { title: 'Step 2', body: 'Divide both sides by 3: x = 4.' },
          { title: 'Step 3', body: 'Check the answer by substitution: 3(4) + 5 = 17.' },
        ],
        result: 'x = 4',
      },
      {
        id: 'linear-practice',
        type: 'try-it-yourself',
        title: 'Try It Yourself',
        prompt: 'Solve 2x - 7 = 9.',
        follow_up: 'Move the constant first, then divide by the coefficient of x.',
        answer_lines: ['Add 7 to both sides: 2x = 16.', 'Divide by 2: x = 8.'],
      },
      {
        id: 'linear-points',
        type: 'key-points',
        title: 'Key Points',
        points: [
          'Keep the equation balanced at every step.',
          'Move terms carefully and watch the signs.',
          'Always check the final answer in the original equation.',
        ],
      },
    ],
  };

  return {
    subject: 'mathematics',
    title: 'Simple Linear Equations',
    summary: 'Solve one-variable equations step by step and check the result correctly.',
    topic: 'Linear Equations',
    content: serializeStructuredLessonToText(structured_content),
    content_mode: 'numerical',
    structured_content,
    estimated_minutes: 10,
    level: 'foundation',
    is_featured: false,
  };
}

function createPhotosynthesisLessonPack(subtopic: string): CatalogLessonOverride | null {
  if (subtopic !== 'Photosynthesis') {
    return null;
  }

  const structured_content: StructuredLessonContent = {
    version: 1,
    mode: 'science',
    meta: {
      chapter_title: 'Nutrition',
      chapter_subtitle: 'Photosynthesis',
    },
    blocks: [
      {
        id: 'photo-meaning',
        type: 'definition',
        title: 'Photosynthesis',
        body: 'Photosynthesis is the process by which green plants manufacture food from carbon dioxide and water in the presence of sunlight and chlorophyll.',
        callout: 'The glucose produced may be used immediately by the plant or stored as starch.',
      },
      {
        id: 'photo-diagram',
        type: 'diagram',
        title: 'Photosynthesis Diagram',
        body: 'The leaf takes in carbon dioxide from the air, receives water from the roots, traps sunlight with chlorophyll, and produces glucose while releasing oxygen.',
        diagram_key: 'photosynthesis-flow',
        labels: ['Sunlight', 'Carbon dioxide', 'Water', 'Glucose', 'Oxygen'],
      },
      {
        id: 'photo-process',
        type: 'process',
        title: 'Stages of Photosynthesis',
        steps: [
          { title: 'Step 1', body: 'Roots absorb water from the soil and transport it to the leaves.' },
          { title: 'Step 2', body: 'Carbon dioxide enters the leaf through tiny pores called stomata.' },
          { title: 'Step 3', body: 'Chlorophyll traps light energy from the sun.' },
          { title: 'Step 4', body: 'The plant uses light energy to combine water and carbon dioxide to form glucose.' },
          { title: 'Step 5', body: 'Oxygen is released into the atmosphere as a by-product.' },
        ],
      },
      {
        id: 'photo-practice',
        type: 'try-it-yourself',
        title: 'Try It Yourself',
        prompt: 'State the raw materials needed for photosynthesis and the main product formed.',
        follow_up: 'Separate the materials the plant uses from the substances it produces.',
        answer_lines: [
          'The raw materials are carbon dioxide and water.',
          'The main product is glucose, while oxygen is released as a by-product.',
        ],
      },
      {
        id: 'photo-points',
        type: 'key-points',
        title: 'Key Points',
        points: [
          'Photosynthesis takes place mainly in green leaves because they contain chlorophyll.',
          'Sunlight provides the energy needed to make glucose.',
          'Photosynthesis helps plants make food and also supplies oxygen to the environment.',
        ],
      },
    ],
  };

  return {
    subject: 'biology',
    title: 'Photosynthesis',
    summary: 'Understand how green plants use sunlight, water, and carbon dioxide to make food.',
    topic: 'Nutrition',
    content: serializeStructuredLessonToText(structured_content),
    content_mode: 'science',
    structured_content,
    estimated_minutes: 9,
    level: 'foundation',
    is_featured: false,
  };
}

function createPartsOfSpeechLessonPack(subtopic: string): CatalogLessonOverride | null {
  if (subtopic !== 'Parts of Speech') {
    return null;
  }

  const structured_content: StructuredLessonContent = {
    version: 1,
    mode: 'language',
    meta: {
      chapter_title: 'Grammar',
      chapter_subtitle: 'Parts of Speech',
    },
    blocks: [
      {
        id: 'speech-meaning',
        type: 'definition',
        title: 'Parts of Speech',
        body: 'Parts of speech are the different functions words perform in a sentence. Knowing them helps you understand how sentences are built and how meaning is expressed.',
      },
      {
        id: 'speech-explanation',
        type: 'explanation',
        title: 'Main Groups',
        body: 'A noun names a person, place, thing, or idea. A verb shows action or state. An adjective describes a noun, while an adverb adds meaning to a verb, adjective, or another adverb.',
        callout: 'Pronouns replace nouns, prepositions show relationship, conjunctions join words or clauses, and interjections express sudden feeling.',
      },
      {
        id: 'speech-notation',
        type: 'notation',
        title: 'Quick Grammar Guide',
        entries: [
          { symbol: 'Noun', meaning: 'names a person, place, thing, or idea' },
          { symbol: 'Verb', meaning: 'shows action or state' },
          { symbol: 'Adjective', meaning: 'describes a noun' },
          { symbol: 'Adverb', meaning: 'describes a verb, adjective, or another adverb' },
        ],
      },
      {
        id: 'speech-example',
        type: 'worked-example',
        title: 'Worked Example',
        prompt: 'In the sentence “The brilliant girl answered quickly,” identify the parts of speech of the underlined words.',
        steps: [
          { title: 'Step 1', body: '“girl” is a noun because it names a person.' },
          { title: 'Step 2', body: '“brilliant” is an adjective because it describes the noun “girl”.' },
          { title: 'Step 3', body: '“answered” is a verb because it shows the action.' },
          { title: 'Step 4', body: '“quickly” is an adverb because it tells us how the action was performed.' },
        ],
        result: 'Noun: girl; Adjective: brilliant; Verb: answered; Adverb: quickly.',
      },
      {
        id: 'speech-practice',
        type: 'try-it-yourself',
        title: 'Try It Yourself',
        prompt: 'Identify the part of speech of the word “beautifully” in the sentence “They sang beautifully.”',
        follow_up: 'Ask what work the word is doing in the sentence.',
        answer_lines: [
          '“Beautifully” is an adverb.',
          'It modifies the verb “sang” by showing how they sang.',
        ],
      },
      {
        id: 'speech-points',
        type: 'key-points',
        title: 'Key Points',
        points: [
          'Parts of speech describe the function of words in a sentence.',
          'A word is classified by its use in context, not by memorising a list alone.',
          'Checking the job of the word first makes grammar questions easier.',
        ],
      },
    ],
  };

  return {
    subject: 'english',
    title: 'Parts of Speech',
    summary: 'Learn how words function in sentences and classify them correctly in context.',
    topic: 'Grammar',
    content: serializeStructuredLessonToText(structured_content),
    content_mode: 'language',
    structured_content,
    estimated_minutes: 8,
    level: 'foundation',
    is_featured: false,
  };
}

function createSeparationOfPowersLessonPack(subtopic: string): CatalogLessonOverride | null {
  if (subtopic !== 'Separation of Powers') {
    return null;
  }

  const structured_content: StructuredLessonContent = {
    version: 1,
    mode: 'theory',
    meta: {
      chapter_title: 'Constitutional Principles',
      chapter_subtitle: 'Separation of Powers',
    },
    blocks: [
      {
        id: 'powers-meaning',
        type: 'definition',
        title: 'Separation of Powers',
        body: 'Separation of powers is the principle that governmental powers should be shared among different organs so that no single person or institution controls everything.',
        callout: 'This principle helps to prevent abuse of power and protects liberty.',
      },
      {
        id: 'powers-process',
        type: 'process',
        title: 'How the Principle Works',
        steps: [
          { title: 'Legislature', body: 'The legislature makes laws for the state.' },
          { title: 'Executive', body: 'The executive carries out the laws and manages the daily affairs of government.' },
          { title: 'Judiciary', body: 'The judiciary interprets laws and settles disputes.' },
          { title: 'Checks and Balances', body: 'Each arm can question or limit the actions of another arm when necessary.' },
        ],
      },
      {
        id: 'powers-case',
        type: 'case-study',
        title: 'Case Study',
        prompt: 'Imagine a state where one ruler makes the laws, enforces them, and judges every complaint alone.',
        steps: [
          { title: 'Point 1', body: 'Such a ruler can punish opponents unfairly because there is no independent check on power.' },
          { title: 'Point 2', body: 'Citizens may lose confidence in justice when the same authority controls every decision.' },
          { title: 'Point 3', body: 'Separating power makes abuse more difficult because each arm is answerable to another.' },
        ],
        result: 'Separation of powers helps to prevent dictatorship and supports accountability.',
      },
      {
        id: 'powers-practice',
        type: 'try-it-yourself',
        title: 'Try It Yourself',
        prompt: 'State two reasons why separation of powers is important in a democratic state.',
        follow_up: 'Think about abuse of power, accountability, and the protection of citizens.',
        answer_lines: [
          'It prevents too much power from being concentrated in one hand.',
          'It promotes accountability because each arm can check another.',
        ],
      },
      {
        id: 'powers-points',
        type: 'key-points',
        title: 'Key Points',
        points: [
          'The legislature makes laws, the executive implements them, and the judiciary interprets them.',
          'Checks and balances help prevent abuse of power.',
          'Separation of powers supports accountability, fairness, and the rule of law.',
        ],
      },
    ],
  };

  return {
    subject: 'government',
    title: 'Separation of Powers',
    summary: 'Understand how the three organs of government share power and check one another.',
    topic: 'Constitutional Principles',
    content: serializeStructuredLessonToText(structured_content),
    content_mode: 'theory',
    structured_content,
    estimated_minutes: 8,
    level: 'foundation',
    is_featured: false,
  };
}

function createAlgorithmsLessonPack(subtopic: string): CatalogLessonOverride | null {
  if (subtopic !== 'Algorithms') {
    return null;
  }

  const structured_content: StructuredLessonContent = {
    version: 1,
    mode: 'numerical',
    meta: {
      chapter_title: 'Programming',
      chapter_subtitle: 'Algorithms',
    },
    blocks: [
      {
        id: 'algo-meaning',
        type: 'definition',
        title: 'Algorithms',
        body: 'An algorithm is a finite sequence of clear steps used to solve a problem or perform a task. In computing, it gives the logic to follow before any code is written.',
        callout: 'A good algorithm must be clear, ordered, and able to produce the correct output from the given input.',
      },
      {
        id: 'algo-explanation',
        type: 'explanation',
        title: 'Why Algorithms Matter',
        body: 'Algorithms help programmers break problems into logical steps. They reduce confusion, make testing easier, and help the same solution work for many similar inputs.',
      },
      {
        id: 'algo-process',
        type: 'process',
        title: 'Writing an Algorithm',
        steps: [
          { title: 'Step 1', body: 'State the problem clearly and identify the input values needed.' },
          { title: 'Step 2', body: 'List the processing steps in the correct order.' },
          { title: 'Step 3', body: 'State the expected output and test the steps with a simple example.' },
        ],
      },
      {
        id: 'algo-example',
        type: 'worked-example',
        title: 'Worked Example',
        prompt: 'Write an algorithm to find the average of three scores.',
        steps: [
          { title: 'Step 1', body: 'Start.' },
          { title: 'Step 2', body: 'Input the three scores.' },
          { title: 'Step 3', body: 'Add the three scores together.' },
          { title: 'Step 4', body: 'Divide the total by 3.' },
          { title: 'Step 5', body: 'Display the average and stop.' },
        ],
        result: 'The algorithm should end by showing the average score.',
      },
      {
        id: 'algo-practice',
        type: 'try-it-yourself',
        title: 'Try It Yourself',
        prompt: 'List the steps of an algorithm for checking whether a number is even or odd.',
        follow_up: 'Think about the calculation or test that tells you whether a number divides exactly by 2.',
        answer_lines: [
          'Input the number.',
          'Divide the number by 2 and check the remainder.',
          'If the remainder is 0, display even; otherwise display odd.',
        ],
      },
      {
        id: 'algo-points',
        type: 'key-points',
        title: 'Key Points',
        points: [
          'An algorithm is a step-by-step method for solving a problem.',
          'The steps must be arranged logically and clearly.',
          'Testing an algorithm helps to confirm that the logic is correct before coding begins.',
        ],
      },
    ],
  };

  return {
    subject: 'computer_science',
    title: 'Algorithms',
    summary: 'Learn how to describe problem-solving steps clearly before writing code.',
    topic: 'Programming',
    content: serializeStructuredLessonToText(structured_content),
    content_mode: 'numerical',
    structured_content,
    estimated_minutes: 9,
    level: 'foundation',
    is_featured: false,
  };
}

function createDebitAndCreditLessonPack(subtopic: string): CatalogLessonOverride | null {
  if (subtopic !== 'Debit and Credit') {
    return null;
  }

  const structured_content: StructuredLessonContent = {
    version: 1,
    mode: 'numerical',
    meta: {
      chapter_title: 'Double Entry Principle',
      chapter_subtitle: 'Debit and Credit',
    },
    blocks: [
      {
        id: 'dc-meaning',
        type: 'definition',
        title: 'Debit and Credit',
        body: 'Debit and credit are the two sides of every accounting entry. Under double entry, every transaction affects at least two accounts, and the total debit must equal the total credit.',
        callout: 'Debit does not always mean increase, and credit does not always mean decrease. The effect depends on the type of account involved.',
      },
      {
        id: 'dc-notation',
        type: 'notation',
        title: 'Account Rules',
        entries: [
          { symbol: 'Asset', meaning: 'increase with debit, decrease with credit' },
          { symbol: 'Liability', meaning: 'increase with credit, decrease with debit' },
          { symbol: 'Capital', meaning: 'increase with credit, decrease with debit' },
          { symbol: 'Expense', meaning: 'increase with debit, decrease with credit' },
        ],
      },
      {
        id: 'dc-process',
        type: 'process',
        title: 'Applying Debit and Credit',
        steps: [
          { title: 'Step 1', body: 'Identify the accounts affected by the transaction.' },
          { title: 'Step 2', body: 'Classify each account as asset, liability, capital, income, or expense.' },
          { title: 'Step 3', body: 'Apply the debit and credit rule for each account and ensure both sides are equal.' },
        ],
      },
      {
        id: 'dc-example',
        type: 'worked-example',
        title: 'Worked Example',
        prompt: 'The business pays cash of 12,000 naira for rent. Show the double entry.',
        steps: [
          { title: 'Step 1', body: 'Rent is an expense, so Rent Account is debited.' },
          { title: 'Step 2', body: 'Cash is an asset leaving the business, so Cash Account is credited.' },
          { title: 'Step 3', body: 'Record: Debit Rent Account 12,000 naira; Credit Cash Account 12,000 naira.' },
        ],
        result: 'Debit Rent Account, Credit Cash Account.',
      },
      {
        id: 'dc-practice',
        type: 'try-it-yourself',
        title: 'Try It Yourself',
        prompt: 'Goods worth 30,000 naira are bought for cash. Which account is debited and which is credited?',
        follow_up: 'Think about what the business receives and what leaves the business.',
        answer_lines: [
          'Purchases Account is debited because goods bought are treated as purchases.',
          'Cash Account is credited because cash leaves the business.',
        ],
      },
      {
        id: 'dc-points',
        type: 'key-points',
        title: 'Key Points',
        points: [
          'Every transaction has equal debit and credit entries.',
          'The meaning of debit or credit depends on the type of account involved.',
          'Correct classification of accounts is the first step in solving double entry questions.',
        ],
      },
    ],
  };

  return {
    subject: 'accounting',
    title: 'Debit and Credit',
    summary: 'Understand how double entry records transactions with matching debit and credit sides.',
    topic: 'Double Entry Principle',
    content: serializeStructuredLessonToText(structured_content),
    content_mode: 'numerical',
    structured_content,
    estimated_minutes: 10,
    level: 'foundation',
    is_featured: false,
  };
}

function getCatalogLessonOverride(subject: Subject, topic: string, subtopic: string): CatalogLessonOverride | null {
  if (subject === 'mathematics' && topic === 'Approximations and Estimation') {
    return createApproximationLessonPack(subtopic);
  }
  if (subject === 'mathematics' && topic === 'Linear Equations') {
    return createLinearEquationsLessonPack(subtopic);
  }
  if (subject === 'biology' && topic === 'Nutrition') {
    return createPhotosynthesisLessonPack(subtopic);
  }
  if (subject === 'english' && topic === 'Grammar') {
    return createPartsOfSpeechLessonPack(subtopic);
  }
  if (subject === 'government' && topic === 'Constitutional Principles') {
    return createSeparationOfPowersLessonPack(subtopic);
  }
  if (subject === 'computer_science' && topic === 'Programming') {
    return createAlgorithmsLessonPack(subtopic);
  }
  if (subject === 'accounting' && topic === 'Double Entry Principle') {
    return createDebitAndCreditLessonPack(subtopic);
  }
  return null;
}

function withCatalogLessonMeta(
  lesson: CatalogLessonOverride,
  topic: string,
  subtopic: string,
  orderIndex: number,
  lessonCount: number
): CatalogLessonOverride {
  const progress_percent = Math.round(((orderIndex + 1) / lessonCount) * 100);
  return {
    ...lesson,
    structured_content: {
      ...lesson.structured_content!,
      meta: {
        ...(lesson.structured_content?.meta ?? {}),
        chapter_title: topic,
        chapter_subtitle: subtopic,
        lesson_index: orderIndex + 1,
        lesson_count: lessonCount,
        progress_percent,
      },
    },
  };
}

export function getChapterSubtopics(subject: Subject, topic: string): string[] {
  if (subject === 'mathematics' && MATHEMATICS_SUBTOPICS[topic]) return MATHEMATICS_SUBTOPICS[topic];
  if (subject === 'english' && ENGLISH_SUBTOPICS[topic]) return ENGLISH_SUBTOPICS[topic];
  if (subject === 'biology' && BIOLOGY_SUBTOPICS[topic]) return BIOLOGY_SUBTOPICS[topic];
  if (subject === 'government' && GOVERNMENT_SUBTOPICS[topic]) return GOVERNMENT_SUBTOPICS[topic];
  if (subject === 'physics' && PHYSICS_SUBTOPICS[topic]) return PHYSICS_SUBTOPICS[topic];
  if (subject === 'chemistry' && CHEMISTRY_SUBTOPICS[topic]) return CHEMISTRY_SUBTOPICS[topic];
  if (subject === 'computer_science' && COMPUTER_SCIENCE_SUBTOPICS[topic]) return COMPUTER_SCIENCE_SUBTOPICS[topic];
  if (subject === 'economics' && ECONOMICS_SUBTOPICS[topic]) return ECONOMICS_SUBTOPICS[topic];
  if (subject === 'geography' && GEOGRAPHY_SUBTOPICS[topic]) return GEOGRAPHY_SUBTOPICS[topic];
  if (subject === 'commerce' && COMMERCE_SUBTOPICS[topic]) return COMMERCE_SUBTOPICS[topic];
  if (subject === 'accounting' && ACCOUNTING_SUBTOPICS[topic]) return ACCOUNTING_SUBTOPICS[topic];
  if (subject === 'agricultural_science' && AGRICULTURAL_SCIENCE_SUBTOPICS[topic]) return AGRICULTURAL_SCIENCE_SUBTOPICS[topic];
  if (subject === 'civic_education' && CIVIC_EDUCATION_SUBTOPICS[topic]) return CIVIC_EDUCATION_SUBTOPICS[topic];
  if (subject === 'literature' && LITERATURE_SUBTOPICS[topic]) return LITERATURE_SUBTOPICS[topic];
  if (subject === 'igbo' && IGBO_SUBTOPICS[topic]) return IGBO_SUBTOPICS[topic];
  if (subject === 'christian_religious_studies' && CRS_SUBTOPICS[topic]) return CRS_SUBTOPICS[topic];
  return getGenericSubtopics(subject, topic);
}

function buildLessonSummary(subjectLabel: string, topic: string, subtopic: string): string {
  return `${subtopic} as part of ${topic} in ${subjectLabel}.`;
}

function getTrackContentMode(track: SubjectTrack): LessonContentMode {
  if (track === 'science') return 'science';
  if (track === 'language') return 'language';
  if (track === 'theory' || track === 'faith') return 'theory';
  return 'numerical';
}

function buildIntroByTrack(track: SubjectTrack, topic: string, subtopic: string) {
  const intros: Record<SubjectTrack, string> = {
    mathematics: `${subtopic} sits inside ${topic} and is best learned by linking the rule to each line of working. Accuracy comes from following the structure of the method and checking the result against the condition in the question.`,
    language: `${subtopic} is learned through meaning, pattern, and usage. The learner should notice the rule, how it appears in context, and how to avoid the errors that weaken expression or interpretation.`,
    science: `${subtopic} explains a scientific relationship inside ${topic}. The learner should connect the definition, the components involved, and the observable result produced by the system or process.`,
    theory: `${subtopic} should be read as an idea with characteristics, causes, effects, and practical significance. Strong answers depend on clear definitions, accurate points, and grounded examples.`,
    commercial: `${subtopic} shows how ${topic} works in records, decisions, transactions, or market behaviour. The learner should focus on the principle, the workflow, and the effect on business or finance.`,
    faith: `${subtopic} should be understood through its message, moral force, and practical application. Good learning here joins the event or teaching to the lesson it carries into daily life.`,
  };
  return intros[track];
}

function buildRevisionPoints(track: SubjectTrack, topic: string, subtopic: string) {
  if (track === 'mathematics') {
    return [
      `State the rule or relation behind ${subtopic}.`,
      `Show each working step in the order demanded by ${topic}.`,
      `Check whether the final answer satisfies the original condition.`,
    ];
  }
  if (track === 'science') {
    return [
      `Define ${subtopic} in clear scientific language.`,
      `Identify the main parts, inputs, or variables involved.`,
      `Link the process to the final observation or effect.`,
    ];
  }
  if (track === 'language') {
    return [
      `Know the rule or pattern that controls ${subtopic}.`,
      `Study how it appears in real sentences or passages.`,
      `Watch for the common usage errors that examiners test.`,
    ];
  }
  return [
    `Start with a direct meaning of ${subtopic}.`,
    `Organise the main features or stages logically.`,
    `Support the idea with a short real-world application.`,
  ];
}

function buildCatalogStructuredLesson(subject: Subject, topic: string, subtopic: string): StructuredLessonContent {
  const track = getSubjectTrack(subject);
  const mode = getTrackContentMode(track);
  const intro = buildIntroByTrack(track, topic, subtopic);
  const blocks: StructuredLessonBlock[] = [
    {
      id: 'foundation',
      type: 'definition',
      title: getStudentFacingDefinitionTitle(subtopic, mode),
      body: intro,
      callout: `Anchor ${subtopic.toLowerCase()} to the bigger chapter idea in ${topic}.`,
    },
  ];

  if (track === 'mathematics' || track === 'commercial') {
    blocks.push({
      id: 'notation',
      type: 'notation',
      title: 'Core Terms',
      entries: [
        { symbol: subtopic, meaning: `Main focus area inside ${topic}.` },
        { symbol: topic, meaning: `Parent chapter that gives the rule set and context.` },
      ],
    });
  }

  const visualPlan = getLessonVisualPlan(`${subject} ${topic} ${subtopic}`, mode);
  if (visualPlan) {
    if (visualPlan.type === 'diagram') {
      blocks.push({
        id: 'visual-model',
        type: 'diagram',
        title: visualPlan.title,
        body: `${subtopic} is easier to understand when its structure or arrangement is seen directly.`,
        diagram_key: visualPlan.diagram_key ?? `${subject}-${topic}-${subtopic}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        labels: [subtopic, topic].filter(Boolean),
      });
    } else {
      blocks.push({
        id: 'visual-model',
        type: visualPlan.type,
        title: visualPlan.title,
        body: `${subtopic} becomes clearer when the learner studies the relationship being shown here.`,
        visual_kind: visualPlan.visual_kind ?? 'cartesian',
        equation: visualPlan.type === 'graph' && track === 'mathematics' ? `${subtopic} relation` : '',
        axes: visualPlan.type === 'graph' || visualPlan.type === 'chart' ? { x: 'input', y: 'response' } : null,
        interactions: visualPlan.type === 'simulation' ? ['step through', 'compare cases', 'change one variable'] : ['inspect the pattern'],
        highlights: [`Observe the pattern in ${subtopic}.`, `Link the visual behaviour back to ${topic}.`],
      });
    }
  }

  blocks.push({ ...createStudentFacingProcessBlock(subtopic, topic, mode), id: 'learning-flow' });

  blocks.push({ ...createStudentFacingWorkedExampleBlock(subtopic, topic, mode), id: 'guided-practice' });

  blocks.push({
    id: 'revision',
    type: 'key-points',
    title: 'Key Points',
    points: buildRevisionPoints(track, topic, subtopic),
  });

  return {
    version: 1,
    mode,
    meta: {
      chapter_title: topic,
      chapter_subtitle: subtopic,
      lesson_label: SUBJECTS.find((item) => item.key === subject)?.label ?? topic,
    },
    blocks,
  };
}

function buildLessonContent(subjectLabel: string, topic: string, subtopic: string, subject: Subject): string {
  const structured = buildCatalogStructuredLesson(subject, topic, subtopic);
  return `${buildLessonSummary(subjectLabel, topic, subtopic)}\n\n${serializeStructuredLessonToText(structured)}`;
}

function createCatalogLesson(subject: Subject, topic: string, subtopic: string, orderIndex: number): Lesson {
  const override = getCatalogLessonOverride(subject, topic, subtopic);
  if (override) {
    const lessonCount = getChapterSubtopics(subject, topic).length;
    const hydratedOverride = withCatalogLessonMeta(override, topic, subtopic, orderIndex, lessonCount);
    return {
      ...hydratedOverride,
      id: `catalog-${subject}-${slugify(topic)}-${slugify(subtopic)}`,
      created_at: CATALOG_CREATED_AT,
    };
  }

  const subjectLabel = SUBJECTS.find((item) => item.key === subject)?.label ?? 'this subject';
  const structured_content = buildCatalogStructuredLesson(subject, topic, subtopic);
  const lessonCount = getChapterSubtopics(subject, topic).length;
  const progress_percent = Math.round(((orderIndex + 1) / lessonCount) * 100);
  return {
    id: `catalog-${subject}-${slugify(topic)}-${slugify(subtopic)}`,
    subject,
    title: subtopic,
    summary: buildLessonSummary(subjectLabel, topic, subtopic),
    topic,
    content: buildLessonContent(subjectLabel, topic, subtopic, subject),
    content_mode: structured_content.mode,
    structured_content: {
      ...structured_content,
      meta: {
        ...(structured_content.meta ?? {}),
        lesson_index: orderIndex + 1,
        lesson_count: lessonCount,
        progress_percent,
      },
    },
    estimated_minutes: 10 + orderIndex,
    level: orderIndex === 0 ? 'foundation' : orderIndex < 3 ? 'exam-focus' : 'advanced',
    is_featured: false,
    created_at: CATALOG_CREATED_AT,
  };
}

export function compareLessonsByCurriculum(a: Lesson, b: Lesson): number {
  const subjectOrderA = SUBJECTS.findIndex((item) => item.key === a.subject);
  const subjectOrderB = SUBJECTS.findIndex((item) => item.key === b.subject);
  if (subjectOrderA !== subjectOrderB) return subjectOrderA - subjectOrderB;

  const chapterOrder = SUBJECT_TOPIC_CATALOG[a.subject] ?? [];
  const chapterIndexA = chapterOrder.indexOf(a.topic);
  const chapterIndexB = chapterOrder.indexOf(b.topic);
  if (chapterIndexA !== chapterIndexB) return chapterIndexA - chapterIndexB;

  const subtopics = getChapterSubtopics(a.subject, a.topic);
  const subtopicIndexA = subtopics.indexOf(a.title);
  const subtopicIndexB = subtopics.indexOf(b.title);
  if (subtopicIndexA !== subtopicIndexB) {
    if (subtopicIndexA === -1) return 1;
    if (subtopicIndexB === -1) return -1;
    return subtopicIndexA - subtopicIndexB;
  }

  return a.title.localeCompare(b.title);
}

export function sortLessonsByCurriculum(lessons: Lesson[]): Lesson[] {
  return [...lessons].sort((a, b) => {
    if (a.is_featured !== b.is_featured) {
      return Number(b.is_featured) - Number(a.is_featured);
    }
    return compareLessonsByCurriculum(a, b);
  });
}

export function mergeCatalogLessons(lessons: Lesson[]): Lesson[] {
  return sortLessonsByCurriculum(lessons);
}
