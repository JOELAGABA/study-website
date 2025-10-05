// Config
const CONFIG = {
  title: "Joel's 5.0 GPA Crusher",
  startDateISO: '2025-10-05',
  endPrepISO: '2025-11-17T23:59:59', // countdown target per spec
  totalDays: 45,
  courses: [
    { key: 'embedded', name: 'Embedded Systems (CSC 2118)' },
    { key: 'discrete', name: 'Discrete Math (CSC 2105)' },
    { key: 'ai', name: 'AI (CSC 2114)' },
    { key: 'dbms', name: 'DBMS (CSC 2107)' },
    { key: 'networks', name: 'Computer Networks (BSE 2106)' }
  ],
  quotes: [],
  blocks: [
    { id: 'b1', title: 'Block 1: 06:00–12:00 New/Understand' },
    { id: 'b2', title: 'Block 2: 13:00–19:00 Apply' },
    { id: 'b3', title: 'Block 3: 21:30–02:00 Review' }
  ],
  // simple placeholder tasks per block x per course
  defaultSubtasksPerBlock: 3
};

// Storage keys
const STORAGE = {
  allTasks: 'gpa:tasks:map', // JSON { day1: { taskId: bool } }
  dayTasks: (dayIdx) => `gpa:day:${dayIdx}:tasks`, // legacy per-day
  dayNotes: (dayIdx) => `gpa:day:${dayIdx}:notes`, // string
  theme: 'gpa:theme',
  modules: 'gpa:modules:map', // JSON { courseKey: { idx: true } }
  version: 'gpa:version:2'
};

function $(sel) { return document.querySelector(sel); }
function $all(sel) { return Array.from(document.querySelectorAll(sel)); }

function formatDate(d) {
  return d.toLocaleDateString(undefined, { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
}

function getStartDate() { return new Date(CONFIG.startDateISO + 'T00:00:00'); }
function getTargetDate() { return new Date(CONFIG.endPrepISO); }

function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }

// Compute day number (1..45); if before start return 0; after return 45
function getCurrentDayNumber(today = new Date()) {
  const start = getStartDate();
  const diff = Math.floor((today.setHours(0,0,0,0) - start.setHours(0,0,0,0)) / 86400000) + 1;
  if (Number.isNaN(diff)) return 0;
  return clamp(diff, 0, CONFIG.totalDays);
}

// Study plan data (full 45 days)
const STUDY_PLAN = [
  { day: 1,  dateLabel: 'Oct 5, Sun',  courseKey: 'discrete', block1: 'Discrete Mod 4 (Proofs - Hard): Read Rosen Ch4-5, explain proofs/induction.', block2: 'Practice proofs (20 problems), apply to CS algos.', block3: 'Memorize methods, mini-test (10 Qs).', expected: 'Discrete: 10%' },
  { day: 2,  dateLabel: 'Oct 6, Mon',  courseKey: 'ai',       block1: 'AI Mod 4 (CSP - Hard): Read Russell Ch6, explain backtracking/arc consistency.', block2: 'Code CSP solver in Python (Sudoku example).', block3: 'Review agents (Mod1), flashcards.', expected: 'AI: 10%' },
  { day: 3,  dateLabel: 'Oct 7, Tue',  courseKey: 'embedded', block1: 'Embedded Mod 6 (Real-time OS - Hard): Read Lee/Seshia Ch10, explain scheduling/re-entrancy.', block2: 'Simulate multi-core in Arduino IDE.', block3: 'Memorize priorities, mini-test.', expected: 'Embedded: 10%' },
  { day: 4,  dateLabel: 'Oct 8, Wed',  courseKey: 'dbms',     block1: 'DBMS Mod 2 (Modeling - Hard): Read Elmasri Ch3-6, explain ER/EER/normalization.', block2: 'Draw 5 ER diagrams, normalize datasets.', block3: 'Review lifecycle (Mod1).', expected: 'DBMS: 10%' },
  { day: 5,  dateLabel: 'Oct 9, Thu',  courseKey: 'networks', block1: 'Networks Mod 6 (Security - Hard): Read Kurose Ch8, explain ACL/IPSec/SSL.', block2: 'Configure firewall in sim (Packet Tracer).', block3: 'Memorize threats, mini-test.', expected: 'Networks: 10%' },
  { day: 6,  dateLabel: 'Oct 10, Fri', courseKey: null,       block1: 'Mixed: Discrete Mod7 (Graphs - Hard), AI Mod7 (Bayesian).', block2: 'Problems: Graph coloring, Bayes calc.', block3: 'Review Week1, flashcards all.', expected: 'Overall: 20%' },
  { day: 7,  dateLabel: 'Oct 11, Sat', courseKey: null,       block1: 'Mock Test: Discrete/AI past Qs (e.g., AI Q1 logic, Discrete proofs - 3h timed).', block2: 'Analyze mistakes, redo.', block3: 'Full review weak areas.', expected: 'Week1 Milestone: 30%' },
  { day: 8,  dateLabel: 'Oct 12, Sun', courseKey: 'discrete', block1: 'Discrete Mod1 (Logic): Propositional/FOL, truth tables.', block2: '30 logic problems.', block3: 'Memorize quantifiers.', expected: 'Discrete: 25%' },
  { day: 9,  dateLabel: 'Oct 13, Mon', courseKey: 'ai',       block1: 'AI Mod5 (Adversarial - Hard): Minmax/Alpha-Beta.', block2: 'Code Tic-Tac-Toe AI.', block3: 'Review uninformed search (Mod2).', expected: 'AI: 25%' },
  { day: 10, dateLabel: 'Oct 14, Tue', courseKey: 'embedded', block1: 'Embedded Mod5 (Schematic - Hard): Circuit sim (Tinkercad).', block2: 'Design PCB for sensor.', block3: 'Review microcontrollers (Mod2).', expected: 'Embedded: 25%' },
  { day: 11, dateLabel: 'Oct 15, Wed', courseKey: 'dbms',     block1: 'DBMS Mod4 (Advanced): Relational algebra/query opt.', block2: 'Write 10 queries, hash/index sim.', block3: 'Mini-project plan.', expected: 'DBMS: 25%' },
  { day: 12, dateLabel: 'Oct 16, Thu', courseKey: 'networks', block1: 'Networks Mod4 (Network Layer): Routing algos, Dijkstra.', block2: 'Simulate OSPF in Packet Tracer.', block3: 'Practice shortest paths.', expected: 'Networks: 25%' },
  { day: 13, dateLabel: 'Oct 17, Fri', courseKey: null,       block1: 'Mixed: Discrete Mod3 (Relations), AI Mod6 (RL).', block2: 'Apply: Number theory proofs, MDP sim.', block3: 'Spaced review Week1-2.', expected: 'Overall: 40%' },
  { day: 14, dateLabel: 'Oct 18, Sat', courseKey: null,       block1: 'Mock: Embedded/DBMS past Qs (e.g., Embedded micro diff, DBMS modeling).', block2: 'Fix errors.', block3: 'Integrate concepts.', expected: 'Week2: 50%' },
  { day: 15, dateLabel: 'Oct 19, Sun', courseKey: 'discrete', block1: 'Discrete Mod2 (Sets/Functions): Ops, bijections.', block2: 'Set problems, graph functions.', block3: 'Review proofs.', expected: 'Discrete: 40%' },
  { day: 16, dateLabel: 'Oct 20, Mon', courseKey: 'ai',       block1: 'AI Mod3 (A*/Heuristics): Generate heuristics.', block2: 'Code A* pathfinder.', block3: 'Adversarial practice.', expected: 'AI: 40%' },
  { day: 17, dateLabel: 'Oct 21, Tue', courseKey: 'embedded', block1: 'Embedded Mod1 (Intro): Properties/architecture.', block2: 'Basic electronics circuits.', block3: 'Real-time examples.', expected: 'Embedded: 40%' },
  { day: 18, dateLabel: 'Oct 22, Wed', courseKey: 'dbms',     block1: 'DBMS Mod1 (Lifecycle): Trends/mistakes.', block2: 'Requirements doc for app.', block3: 'Modeling review.', expected: 'DBMS: 40%' },
  { day: 19, dateLabel: 'Oct 23, Thu', courseKey: 'networks', block1: 'Networks Mod3 (Transport): TCP/UDP congestion.', block2: 'Wireshark capture analysis.', block3: 'Security review.', expected: 'Networks: 40%' },
  { day: 20, dateLabel: 'Oct 24, Fri', courseKey: null,       block1: 'Mixed: Discrete Mod5 (Counting), Networks Mod7 (Trends).', block2: 'Permutations, IoT sim.', block3: 'Code/application.', expected: 'Overall: 60%' },
  { day: 21, dateLabel: 'Oct 25, Sat', courseKey: null,       block1: 'Mock: Networks/Discrete (e.g., Networks routing, Discrete counting).', block2: 'Redo weak Qs.', block3: 'Full week review.', expected: 'Week3: 70%' },
  { day: 22, dateLabel: 'Oct 26, Sun', courseKey: 'discrete', block1: 'Discrete Mod6 (Recursion): Solve recurrences.', block2: 'Algo implementations.', block3: 'Graphs review.', expected: 'Discrete: 60%' },
  { day: 23, dateLabel: 'Oct 27, Mon', courseKey: 'ai',       block1: 'AI Mod1-2: Intro/Uninformed.', block2: 'Agent code, BFS/DFS.', block3: 'CSP review.', expected: 'AI: 60%' },
  { day: 24, dateLabel: 'Oct 28, Tue', courseKey: 'embedded', block1: 'Embedded Mod3 (Arduino): IDE/projects.', block2: 'Build simple circuit.', block3: 'Schematic review.', expected: 'Embedded: 60%' },
  { day: 25, dateLabel: 'Oct 29, Wed', courseKey: 'dbms',     block1: 'DBMS Mod3 (SQL/Scripting): PL/SQL, mini-project.', block2: 'Build DB app (e.g., Firebase sim).', block3: 'Advanced algebra.', expected: 'DBMS: 60%' },
  { day: 26, dateLabel: 'Oct 30, Thu', courseKey: 'networks', block1: 'Networks Mod5 (Link/Multimedia): Ethernet/WiFi.', block2: 'QoS sim.', block3: 'Trends review.', expected: 'Networks: 60%' },
  { day: 27, dateLabel: 'Oct 31, Fri', courseKey: null,       block1: 'Mixed: AI Mod7, Embedded Mod4 (I/O).', block2: 'Bayesian net code, sensor interfaces.', block3: 'Spaced all.', expected: 'Overall: 75%' },
  { day: 28, dateLabel: 'Nov 1, Sat',  courseKey: null,       block1: 'Mock: Full course mix (2 past papers/course, 3h).', block2: 'Analyze.', block3: 'Integrate apps.', expected: 'Week4: 85%' },
  { day: 29, dateLabel: 'Nov 2, Sun',  courseKey: 'discrete', block1: 'Discrete Full Review: All mods, Feynman all.', block2: '50 mixed problems.', block3: 'Past Qs (e.g., logic proofs).', expected: 'Discrete: 90%' },
  { day: 30, dateLabel: 'Nov 3, Mon',  courseKey: 'ai',       block1: 'AI Full Review: Search/Bayesian focus.', block2: 'Code full AI agent.', block3: 'Past Qs (e.g., MinMax tree).', expected: 'AI: 90%' },
  { day: 31, dateLabel: 'Nov 4, Tue',  courseKey: 'embedded', block1: 'Embedded Full Review: Real-time/Arduino.', block2: 'Build project (e.g., sensor system).', block3: 'Past Qs (e.g., micro vs processor).', expected: 'Embedded: 90%' },
  { day: 32, dateLabel: 'Nov 5, Wed',  courseKey: 'dbms',     block1: 'DBMS Full Review: Modeling/SQL.', block2: 'Tune mini-app, algebra Qs.', block3: 'Past Qs (e.g., normalization).', expected: 'DBMS: 90%' },
  { day: 33, dateLabel: 'Nov 6, Thu',  courseKey: 'networks', block1: 'Networks Full Review: Layers/Security.', block2: 'Sim full network.', block3: 'Past Qs (e.g., TCP flags).', expected: 'Networks: 90%' },
  { day: 34, dateLabel: 'Nov 7, Fri',  courseKey: null,       block1: 'Mixed Reviews: Weak mods across.', block2: 'Application drills.', block3: 'Flashcards all.', expected: 'Overall: 90%' },
  { day: 35, dateLabel: 'Nov 8, Sat',  courseKey: null,       block1: 'Mock: 5-course integration (random Qs, 3h).', block2: 'Fix gaps.', block3: 'Memorize formulas.', expected: 'Week5: 95%' },
  { day: 36, dateLabel: 'Nov 9, Sun',  courseKey: 'discrete', block1: 'Discrete Mocks: 2 full papers, twist Qs.', block2: 'Explain errors Feynman.', block3: 'Final memorize.', expected: 'Discrete: 100%' },
  { day: 37, dateLabel: 'Nov 10, Mon', courseKey: 'ai',       block1: 'AI Mocks: Past exams (e.g., Bayes calc).', block2: 'Code tweaks.', block3: 'Integrate w/Embedded.', expected: 'AI: 100%' },
  { day: 38, dateLabel: 'Nov 11, Tue', courseKey: 'embedded', block1: 'Embedded Mocks: Tests (e.g., design process).', block2: 'Simulate failures.', block3: 'Review all.', expected: 'Embedded: 100%' },
  { day: 39, dateLabel: 'Nov 12, Wed', courseKey: 'dbms',     block1: 'DBMS Mocks: Query/ modeling Qs.', block2: 'Build/test app.', block3: 'Integrate w/Networks.', expected: 'DBMS: 100%' },
  { day: 40, dateLabel: 'Nov 13, Thu', courseKey: 'networks', block1: 'Networks Mocks: Past papers (e.g., Dijkstra).', block2: 'Security sims.', block3: 'Final trends.', expected: 'Networks: 100%' },
  { day: 41, dateLabel: 'Nov 14, Fri', courseKey: null,       block1: 'Full Integration: Cross-course apps (e.g., AI in networks).', block2: 'Mixed problems.', block3: 'Weak spot drills.', expected: 'Overall: 98%' },
  { day: 42, dateLabel: 'Nov 15, Sat', courseKey: null,       block1: 'Full Mock Day: 1 paper/course, timed.', block2: 'Analyze all.', block3: 'Rest/light review.', expected: 'Mock Pass: 95%' },
  { day: 43, dateLabel: 'Nov 16, Sun', courseKey: null,       block1: 'Light Review: Discrete/AI flashcards.', block2: 'Quick problems.', block3: 'Sleep early.', expected: 'Ready' },
  { day: 44, dateLabel: 'Nov 17, Mon', courseKey: null,       block1: 'Light Review: Embedded/DBMS.', block2: 'Code refresh.', block3: 'Sleep early.', expected: 'Ready' },
  { day: 45, dateLabel: 'Nov 18, Tue', courseKey: null,       block1: 'Light Review: Networks/all.', block2: 'Final mocks.', block3: 'Exam mode.', expected: '100% Ready' }
];

// Weekly milestones targets
const WEEKLY_TARGETS = [
  { week: 1, days: [1, 7], target: 30 },
  { week: 2, days: [8, 14], target: 50 },
  { week: 3, days: [15, 21], target: 70 },
  { week: 4, days: [22, 28], target: 85 },
  { week: 5, days: [29, 35], target: 95 },
  { week: 6, days: [36, 45], target: 100 }
];

// Detailed syllabus data per course
const COURSES_DATA = {
  embedded: {
    name: 'Embedded Systems', code: 'CSC 2118',
    modules: [
      { id: 1, title: 'Introduction to Embedded and Real time systems', hours: 10, content: 'Properties of embedded systems, design, practical applications. Embedded systems architecture. Basic electronics and circuit for embedded systems.', objectives: 'Understand principles, concepts and technologies for embedded and real-time systems.', outcomes: 'Design and develop embedded systems that address a practical challenge; demonstrate understanding of software tools for modern embedded systems development; build embedded systems with real-time constraints; understand micro-controllers and common architectures.', books: ['E. A. Lee and S. A. Seshia, Introduction to Embedded Systems - A Cyber-Physical Systems Approach, LeeSeshia.org, 2011.', 'Elecia White Making Embedded Systems, O’Reilly Media, Inc., 2011', 'Paul Scherz and Simon Monk Practical Electronics for Inventors 4th Edition, Mc Graw Hill Education, 2016.', 'Heath, Steve. Embedded systems design, Oxford: Newnes, 2003', 'Wolf, Marilyn. Computers as components: principles of embedded computing system design, Cambridge, MA: Morgan Kaufmann, 2017.', 'dawsonera. Computers as components: principles of embedded computing system design, London: Elsevier/Morgan Kaufmann, 2008'] },
      { id: 2, title: 'Micro-controllers and Microprocessors', hours: 10, content: 'Basic structure of a Micro-controller. Examples of micro-controllers (ATTiny85, PICx, 32-Bit) and Development Boards.', objectives: '...', outcomes: '...' },
      { id: 3, title: 'Embedded systems with Arduino', hours: 15, content: 'Introduction to Arduino boards, The Arduino IDE, Arduino Board models, Shields, Arduino programming and Arduino C Library, Arduino example projects.', objectives: '...', outcomes: '...' },
      { id: 4, title: 'I/O Interfaces', hours: 10, content: 'Switches, analog inputs, high-power digital outputs, sound interfaces, serial interfaces, actuators, sensors, level conversation and LED display interfaces.', objectives: '...', outcomes: '...' },
      { id: 5, title: 'Schematic design and simulation programs', hours: 9, content: 'Circuit schematics and simulator programs, PCB designs.', objectives: '...', outcomes: '...' },
      { id: 6, title: 'Real-time Scheduling and Real-time Operating Systems', hours: 6, content: 'Scheduling, priorities, re-entrancy, programming multi-core based embedded systems.', objectives: '...', outcomes: '...' }
    ]
  },
  discrete: {
    name: 'Discrete Math', code: 'CSC 2105',
    modules: [
      { id: 1, title: 'Logic: Propositional and First Order Logic', hours: 6, content: 'Propositional and First Order Logic', objectives: 'Use mathematical logic to solve problems; use iterative and recursive processes to prove properties of integers; use sets to codify mathematical objects; use discrete functions and relations to solve problems; use a problem-solving approach in applying counting techniques to determine probabilities.', outcomes: 'Use correctly the classical notions of logic: implications, equivalence, negation, proof by contradiction, proof by induction, quantificators; use set theory: union, intersection, complementary, maps, bijection, injection, surjection; know the main formulas in combinatorics: enumerations of subsets, enumerations of injections, surjections, bijections; know the main definitions, some classical theorems on graphs and apply graphs in concrete situations.', books: ['Discrete Mathematics and Its Applications by Kenneth H. Rosen, 7th Edition, McGraw Hill, 2012', 'Discrete Mathematics, by Kenneth A. Ross and Charles R. B. Wright, Fourth Edition', 'Discrete and Combinational Mathematics: An Applied Introduction, by Ralph Grimaldi, 4th Edition', 'Discrete Mathematics with Applications by Susanna S. Epp'] },
      { id: 2, title: 'Functions and The Set Theory', hours: 6, content: 'Basic set operations, one-to-one, onto, inverses, composition and graphs.', objectives: '...', outcomes: '...' },
      { id: 3, title: 'Relations and the Number Theory', hours: 6, content: 'Relations and the Number Theory', objectives: '...', outcomes: '...' },
      { id: 4, title: 'Methods of Proof', hours: 9, content: 'Direct Proofs, Implications, Contraposition, Contradiction, Proof by Cases, Induction', objectives: '...', outcomes: '...' },
      { id: 5, title: 'Counting', hours: 6, content: 'Sum Rule, Product Rule, Permutations, Combinations, Combinatorial Proofs', objectives: '...', outcomes: '...' },
      { id: 6, title: 'Recursion', hours: 3, content: 'Recursive definitions, recursive algorithms. Solving recurrences.', objectives: '...', outcomes: '...' },
      { id: 7, title: 'Graphs and Trees', hours: 9, content: 'Terminology, Representing Graphs, Isomorphism, Eulerian and Hamiltonian Graphs, Bipartite Graphs and Matchings, The Stable Marriage Problem, Graph Colorings.', objectives: '...', outcomes: '...' }
    ]
  },
  ai: {
    name: 'AI', code: 'CSC 2114',
    modules: [
      { id: 1, title: 'Introduction to Artificial intelligence (AI)', hours: 4, content: 'Broad introduction to AI, applications, intelligent agents, environment types and agent types.', objectives: 'Provide students with comprehensive and in-depth knowledge of AI principles and techniques; expose students to the frontiers of AI-intensive computing while providing a strong foundation.', outcomes: 'Explain AI and identify systems with AI; compare AI with human intelligence; discuss core concepts and algorithms of AI; apply principles and algorithms to solve real world problems; analyze structures and algorithms across AI subfields.', books: ['Russell Stuart Jonathan and Norvig Peter. Artificial Intelligence: A Modern Approach. 4th Edition, Prentice Hall, 2021.', 'Philip C Jackson. Introduction to Artificial Intelligence. Second enlarged Edition.'] },
      { id: 2, title: 'Planning- uninformed search', hours: 8, content: 'Depth-first, breadth-first, iterative deepening, uniform-cost search. Advantages and disadvantages.', objectives: '...', outcomes: '...' },
      { id: 3, title: 'Planning - A* and Heuristics search', hours: 8, content: 'Heuristics, state-space graph search, A*, greedy, admissible vs consistent heuristics, generating heuristics.', objectives: '...', outcomes: '...' },
      { id: 4, title: 'Constraint Satisfaction Problems (CSPs)', hours: 12, content: 'CSPs, constraint graphs, backtracking, AC-3, ordering, exploring graph structure, iterative algorithms like min-conflicts.', objectives: '...', outcomes: '...' },
      { id: 5, title: 'Adversarial Search', hours: 8, content: 'Game playing, minimax, alpha-beta pruning, uncertainty and utilities, expectimax, MEU.', objectives: '...', outcomes: '...' },
      { id: 6, title: 'Non-Deterministic Search and Reinforcement learning', hours: 10, content: 'MDPs, policies, reinforcement learning introduction.', objectives: '...', outcomes: '...' },
      { id: 7, title: 'Bayesian Network', hours: 10, content: 'Representation, independence and inference.', objectives: '...', outcomes: '...' }
    ]
  },
  dbms: {
    name: 'DBMS', code: 'CSC 2107',
    modules: [
      { id: 1, title: 'The Database Application Development Life-Cycle', hours: 15, content: 'History, basic definitions, file vs database systems, data models, players, trends, common mistakes, DB application process.', objectives: 'Carry out system and data requirement analysis; model, map and tune database schema; implement typical DB apps; monitor and tune operational DB systems; handle security and performance issues.', outcomes: 'Develop requirements; carry out conceptual, logical and physical modeling; implement DB app; diagnose and fix performance problems; explain security, performance and integrity issues.', books: ['Thomas Conolly and Carollyn Begg(2010) Database systems. A practical approach to design, implementation and management (Addison-Wesley)', 'Ramez Elmasri, and Shamkant B. Navathe,(2016) Fundamentals of Database Systems, (7th Edition)'] },
      { id: 2, title: 'Database Applications Modeling', hours: 15, content: 'System and data modeling process, documentation standards, conceptual/logical/physical modeling, EER, normalization/denormalization, tuning, data dictionary.', objectives: '...', outcomes: '...' },
      { id: 3, title: 'SQL, Scripting and Mini Project', hours: 20, content: 'SQL, PL/SQL, scripting language survey, micro project building a small DB app.', objectives: '...', outcomes: '...' },
      { id: 4, title: 'Advanced topics in DBMS', hours: 10, content: 'Relational algebra, query processing, indexing, hashing, parallel/distributed DB.', objectives: '...', outcomes: '...' }
    ]
  },
  networks: {
    name: 'Computer Networks', code: 'BSE 2106',
    modules: [
      { id: 1, title: 'Computer Networks and the Internet', hours: 4, content: 'Intro to networks/internet, edge and core, delay/loss/throughput, protocol layers and service models.', objectives: 'Provide theoretical and practical understanding; introduce standards and guidelines; impart design/implementation/maintenance skills; introduce emerging technologies.', outcomes: 'Describe theoretical concepts and infrastructure devices; design/install/manage LAN/WAN; describe wireless/fiber technologies; deploy security practices; describe research directions; write network scripts.', books: ['James F. Kurose, Keith W. Ross, Computer Networking A Top-Down Approach, sixth Edition, Pearson Education, 2013.', 'Larry L. Peterson, Bruce S. Davie, Computer Networks: A Systems Approach, Fifth Edition, Morgan Kaufmann Publishers, 2011.'] },
      { id: 2, title: 'Application Layer', hours: 8, content: 'DNS, HTTP, SMTP, FTP, P2P systems.', objectives: '...', outcomes: '...' },
      { id: 3, title: 'Transport Layer', hours: 8, content: 'Demultiplexing & multiplexing, TCP, UDP, congestion control, reliable transfer.', objectives: '...', outcomes: '...' },
      { id: 4, title: 'Network Layer', hours: 8, content: 'Routing/forwarding, intra/inter-domain, Mobile IP, queuing and scheduling.', objectives: '...', outcomes: '...' },
      { id: 5, title: 'The Link Layer and Multimedia Networking', hours: 12, content: 'Ethernet, WiFi, mobility; multimedia comms and QoS.', objectives: '...', outcomes: '...' },
      { id: 6, title: 'Network Security and Management', hours: 12, content: 'Measurement, inference, management; ACL, IPSec, SSL; programming, experimentation, verification.', objectives: '...', outcomes: '...' },
      { id: 7, title: 'Emerging Trends', hours: 8, content: 'IoT, IPv6, 5G etc.', objectives: '...', outcomes: '...' }
    ]
  }
};

// Random quote
function setRandomQuote() {
  const gogginsQuotes = [
    "Don't stop when you're tired. Stop when you're done.",
    "The most important conversations you’ll ever have are the ones you’ll have with yourself.",
    "You are in danger of living a life so comfortable and soft, that you will die without ever realizing your true potential.",
    "When you think that you are done, you're only 40% into what your body's capable of doing.",
    "We live in a world where people need to be coddled. They need their safe space. I'm not that guy.",
    "Motivation is crap. Motivation comes and goes. When you're driven, whatever is in front of you will get destroyed.",
    "You have to be willing to go to war with yourself.",
    "The mind is the most powerful weapon in the world. Once you have control of your mind, you can do anything.",
    "It's a lot more than mind over matter. It takes relentless self-discipline to schedule suffering into your day, every day.",
    "The ticket to victory is a willingness to push yourself to the point of discomfort.",
    "Be the person that looks at the weather report and hopes it's gonna be nasty.",
    "Everybody comes to a point in their life when they want to quit. But it's what you do at that moment that determines who you are.",
    "If you can get through doing things that you hate to do, on the other side is greatness.",
    "We all have the ability to be mentally tough, but it's a choice.",
    "I don’t run from the things I’m afraid of. I run toward them because I know that’s the only way to conquer them.",
    "Callous your mind.",
    "The things that we decide to run from are the things that we need to run towards.",
    "Excuses are the lies you tell yourself.",
    "You can't be worried about looking good. You gotta be worried about being good.",
    "If you're not physically and mentally prepared for what life is going to throw at you, then you're just going to crumble.",
    "The work is what it is. You gotta do it.",
    "You have to build a mind that is so strong that it can control the body.",
    "Peace is found on the other side of suffering.",
    "Stop making excuses. Excuses are the nails that build a house of failure.",
    "No one is going to come help you. No one's coming to save you.",
    "The path to success is paved with struggle.",
    "You have to be a master of your own mind.",
    "Find the one thing you're not doing and do it.",
    "I'm not gifted. I'm driven.",
    "The hard part is not the physical. The hard part is the mental.",
    "My happiness is my reflection on the suffering I've been through.",
    "You want to be uncommon amongst uncommon people.",
    "Do what you have to do, then you can do what you want to do.",
    "It's about what you do when no one is watching.",
    "Attack your weaknesses. That's it.",
    "Get comfortable being uncomfortable.",
    "The only person who is going to pull you out of the darkness is you.",
    "Out-work everyone.",
    "Most people are living at 40% of their capability. You have to go to the other 60%.",
    "I was the weakest man on the planet. I was not the person I am today. I built this.",
    "You have to show the monster in you. The monster is the guy who is willing to do whatever it takes to get the job done.",
    "We don't rise to the level of our expectations, we fall to the level of our training.",
    "You have to learn to be your own hero.",
    "Life is one big head game. You have to be willing to play.",
    "The only easy day was yesterday.",
    "It’s not about the start, it's about the finish.",
    "You have to be willing to be misunderstood.",
    "Find your own lane and dominate it.",
    "Do something that sucks every day.",
    "The cost of regret is always higher than the cost of discipline.",
    "You can't let the noise of the world distract you from your mission.",
    "There's no finish line.",
    "You have to be obsessed with the process of getting better.",
    "Your goals should scare you.",
    "If you want to be the best, you have to be willing to do what others are not.",
    "The darkness is a tool. Use it.",
    "Don't let your mind control you. You control your mind.",
    "There is no magic pill. There is only work.",
    "Get after it.",
    "Stay hard."
  ];
  const dayNum = getCurrentDayNumber() || 1;
  const idx = (dayNum - 1) % gogginsQuotes.length;
  const el = $('#quote');
  if (el) el.textContent = `Goggins Daily: ${gogginsQuotes[idx]}`;
}

// Countdown
function countdown() {
  const end = getTargetDate();
  const now = new Date();
  const diff = end - now;
  if (diff < 0) return 'Go Time!';
  const d = Math.floor(diff / (24*60*60*1000));
  const h = Math.floor((diff % (24*60*60*1000)) / (60*60*1000));
  const m = Math.floor((diff % (60*60*1000)) / (60*1000));
  const s = Math.floor((diff % (60*1000)) / 1000);
  return `${d}d ${h}h ${m}m ${s}s to go`;
}

function startCountdown() {
  const el = $('#countdown');
  const tick = () => { if (!el) return; el.textContent = countdown(); };
  tick();
  setInterval(tick, 1000);
}

// Build tasks structure for a given day
function buildDayTaskIds(dayIdx) {
  const tasks = [];
  CONFIG.blocks.forEach((block) => {
    // One checkbox per block
    tasks.push(`block-${block.id}`);
    for (let i = 1; i <= CONFIG.defaultSubtasksPerBlock; i += 1) {
      tasks.push(`${block.id}:t${i}`);
    }
  });
  return tasks;
}

function readAllTasks() {
  try {
    const raw = localStorage.getItem(STORAGE.allTasks);
    if (raw) return JSON.parse(raw);
  } catch {}
  return {};
}

function writeAllTasks(map) {
  localStorage.setItem(STORAGE.allTasks, JSON.stringify(map));
}

function migrateTasksIfNeeded() {
  const map = readAllTasks();
  let changed = false;
  for (let d = 1; d <= CONFIG.totalDays; d += 1) {
    const legacy = localStorage.getItem(STORAGE.dayTasks(d));
    if (legacy && !map[`day${d}`]) {
      try { map[`day${d}`] = JSON.parse(legacy) || {}; changed = true; } catch {}
      localStorage.removeItem(STORAGE.dayTasks(d));
    }
  }
  if (changed) writeAllTasks(map);
}

function readDayTasks(dayIdx) {
  const map = readAllTasks();
  return map[`day${dayIdx}`] || {};
}

function writeDayTasks(dayIdx, data) {
  const map = readAllTasks();
  map[`day${dayIdx}`] = data || {};
  writeAllTasks(map);
}

function readDayNotes(dayIdx) {
  return localStorage.getItem(STORAGE.dayNotes(dayIdx)) || '';
}

function writeDayNotes(dayIdx, text) {
  localStorage.setItem(STORAGE.dayNotes(dayIdx), text || '');
}

// Compute overall progress across all days (% of tasks checked)
function computeOverallProgress() {
  let total = 0; let done = 0;
  for (let day = 1; day <= CONFIG.totalDays; day += 1) {
    const ids = buildDayTaskIds(day);
    const saved = readDayTasks(day);
    ids.forEach((id) => { total += 1; if (saved[id]) done += 1; });
  }
  // Include course module completions
  const moduleMap = readModuleMap();
  CONFIG.courses.forEach((c) => {
    const modules = getCourseModules(c.key);
    total += modules.length;
    const checked = Object.values(moduleMap[c.key] || {}).filter(Boolean).length;
    done += checked;
  });
  if (total === 0) return 0;
  return Math.round((done / total) * 100);
}

function updateOverallProgressUI() {
  const pct = computeOverallProgress();
  const bar = $('#overall-progress');
  const text = $('#overall-progress-text');
  if (bar) bar.style.width = `${pct}%`;
  if (text) text.textContent = `${pct}%`;
}

// Dashboard: current day and today blocks
function renderDashboard() {
  const dayNum = getCurrentDayNumber();
  const start = getStartDate();
  const date = new Date(start.getTime() + (Math.max(0, dayNum - 1)) * 86400000);
  const title = $('#current-day-title');
  const dateEl = $('#today-date');
  if (title) title.textContent = dayNum > 0 ? `Day ${dayNum}` : 'Before Day 1';
  if (dateEl) dateEl.textContent = dayNum > 0 ? formatDate(date) : formatDate(getStartDate());

  const wrap = $('#today-blocks');
  if (!wrap) return;
  wrap.innerHTML = '';
  const dayIdx = dayNum > 0 ? dayNum : 1;
  const plan = STUDY_PLAN.find(p => p.day === dayIdx);
  const ids = buildDayTaskIds(dayIdx);
  const saved = readDayTasks(dayIdx);

  CONFIG.blocks.forEach((block) => {
    const blockEl = document.createElement('div');
    blockEl.className = 'block';
    const h = document.createElement('h3');
    h.textContent = block.title;
    blockEl.appendChild(h);
    if (plan) {
      const desc = document.createElement('p');
      desc.className = 'block-desc';
      const txt = block.id === 'b1' ? plan.block1 : block.id === 'b2' ? plan.block2 : plan.block3;
      desc.textContent = txt || '';
      blockEl.appendChild(desc);
    }
    const tasksEl = document.createElement('div');
    tasksEl.className = 'tasks';
    // Block-level checkbox
    {
      const id = `block-${block.id}`;
      const row = document.createElement('div'); row.className = 'task';
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!saved[id];
      cb.addEventListener('change', () => {
        const next = { ...readDayTasks(dayIdx), [id]: cb.checked };
        writeDayTasks(dayIdx, next); updateOverallProgressUI(); updateAggregates();
      });
      const label = document.createElement('label'); label.textContent = 'Block done';
      row.appendChild(cb); row.appendChild(label); tasksEl.appendChild(row);
    }
    for (let i = 1; i <= CONFIG.defaultSubtasksPerBlock; i += 1) {
      const id = `${block.id}:t${i}`;
      const row = document.createElement('div');
      row.className = 'task';
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!saved[id];
      cb.addEventListener('change', () => {
        const next = { ...readDayTasks(dayIdx), [id]: cb.checked };
        writeDayTasks(dayIdx, next);
        updateOverallProgressUI();
        updateAggregates();
      });
      const label = document.createElement('label');
      label.textContent = `Task ${i}`;
      row.appendChild(cb);
      row.appendChild(label);
      tasksEl.appendChild(row);
    }
    blockEl.appendChild(tasksEl);
    wrap.appendChild(blockEl);
  });

  // Weekly summary (target vs actual)
  const weeklyEl = document.getElementById('weekly-summary');
  if (weeklyEl) {
    const week = WEEKLY_TARGETS.find(w => dayIdx >= w.days[0] && dayIdx <= w.days[1]) || WEEKLY_TARGETS[WEEKLY_TARGETS.length - 1];
    // Actual for current week
    let total = 0; let done = 0;
    for (let d = week.days[0]; d <= week.days[1]; d += 1) {
      const ids = buildDayTaskIds(d);
      const savedW = readDayTasks(d);
      ids.forEach((id) => { total += 1; if (savedW[id]) done += 1; });
    }
    const actual = total ? Math.round((done / total) * 100) : 0;
    weeklyEl.textContent = `Weekly Target: ${week.target}% | Actual: ${actual}%`;
  }

  // Expected progress display
  if (plan) {
    const expected = document.createElement('div'); expected.className = 'small'; expected.textContent = `Expected: ${plan.expected}`;
    wrap.parentElement?.appendChild(expected);
  }
}

// Daily plan grid
function renderDailyGrid() {
  const grid = $('#days-grid');
  if (!grid) return;
  grid.innerHTML = '';
  const start = getStartDate();
  const todayNum = getCurrentDayNumber();
  for (let day = 1; day <= CONFIG.totalDays; day += 1) {
    const date = new Date(start.getTime() + (day - 1) * 86400000);
    const card = document.createElement('div');
    card.className = 'day-card';
    if (day === todayNum) card.classList.add('mark-current');
    const head = document.createElement('div'); head.className = 'day-head';
    const title = document.createElement('div'); title.className = 'day-title'; title.textContent = `Day ${day}`;
    const plan = STUDY_PLAN.find(p => p.day === day);
    const metaText = plan?.dateLabel || `${date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} (${date.toLocaleDateString(undefined, { weekday: 'short' })})`;
    const meta = document.createElement('div'); meta.className = 'day-meta'; meta.textContent = metaText;
    head.appendChild(title); head.appendChild(meta);
    const body = document.createElement('div'); body.className = 'day-body';

    CONFIG.blocks.forEach((block) => {
      const blockEl = document.createElement('div'); blockEl.className = 'block';
      const h = document.createElement('h3'); h.textContent = block.title; blockEl.appendChild(h);
      if (plan) {
        const desc = document.createElement('p'); desc.className = 'block-desc';
        const txt = block.id === 'b1' ? plan.block1 : block.id === 'b2' ? plan.block2 : plan.block3;
        desc.textContent = txt || '';
        blockEl.appendChild(desc);
        // If mentions a module like "Discrete Mod 4" add syllabus accordion reference
        const match = /(Discrete|AI|Embedded|DBMS|Networks)\s+Mod\s*(\d+)/i.exec(txt || '');
        if (match) {
          const name = match[1].toLowerCase();
          const mapName = name === 'networks' ? 'networks' : name === 'dbms' ? 'dbms' : name === 'embedded' ? 'embedded' : name === 'ai' ? 'ai' : 'discrete';
          const modIndex = Math.max(1, parseInt(match[2], 10));
          const course = COURSES_DATA[mapName];
          if (course && course.modules[modIndex - 1]) {
            const m = course.modules[modIndex - 1];
            const det = document.createElement('details');
            const sum = document.createElement('summary'); sum.textContent = `${course.name} — ${m.title} (${m.hours}h)`;
            const body = document.createElement('div');
            body.innerHTML = `
              <div class="small">${m.content || ''}</div>
              ${m.objectives ? `<h4>Objectives</h4><div class="small">${m.objectives}</div>` : ''}
              ${m.outcomes ? `<h4>Outcomes</h4><div class="small">${m.outcomes}</div>` : ''}
              ${m.books ? `<h4>Books</h4><ul class="list">${m.books.map(b => `<li>${b}</li>`).join('')}</ul>` : ''}
              <div class="small">See full course in Courses tab.</div>
            `;
            det.appendChild(sum); det.appendChild(body); blockEl.appendChild(det);
          }
        }
      }
      const tasks = document.createElement('div'); tasks.className = 'tasks';
      const saved = readDayTasks(day);
      // Block-level checkbox
      {
        const id = `block-${block.id}`;
        const row = document.createElement('div'); row.className = 'task';
        const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!saved[id];
        cb.addEventListener('change', () => {
          const next = { ...readDayTasks(day), [id]: cb.checked };
          writeDayTasks(day, next); updateOverallProgressUI(); updateAggregates();
        });
        const label = document.createElement('label'); label.textContent = 'Block done';
        row.appendChild(cb); row.appendChild(label); tasks.appendChild(row);
      }
      for (let i = 1; i <= CONFIG.defaultSubtasksPerBlock; i += 1) {
        const id = `${block.id}:t${i}`;
        const row = document.createElement('div'); row.className = 'task';
        const cb = document.createElement('input'); cb.type = 'checkbox'; cb.checked = !!saved[id];
        cb.addEventListener('change', () => {
          const next = { ...readDayTasks(day), [id]: cb.checked };
          writeDayTasks(day, next);
          updateOverallProgressUI();
          updateAggregates();
          markCompleteDays();
        });
        const label = document.createElement('label'); label.textContent = `Task ${i}`;
        row.appendChild(cb); row.appendChild(label); tasks.appendChild(row);
      }
      blockEl.appendChild(tasks);
      body.appendChild(blockEl);
    });

    const actions = document.createElement('div'); actions.className = 'day-actions';
    const expandBtn = document.createElement('button'); expandBtn.className = 'btn'; expandBtn.textContent = 'Expand / Collapse';
    expandBtn.addEventListener('click', () => { card.classList.toggle('active'); });
    const resetBtn = document.createElement('button'); resetBtn.className = 'btn danger'; resetBtn.textContent = 'Reset Day';
    resetBtn.addEventListener('click', () => { writeDayTasks(day, {}); renderDailyGrid(); renderDashboard(); updateOverallProgressUI(); updateAggregates(); });
    actions.appendChild(expandBtn); actions.appendChild(resetBtn);

    card.appendChild(head); card.appendChild(body); card.appendChild(actions);
    grid.appendChild(card);
  }

  // After rendering, mark complete days
  markCompleteDays();
}

function markCompleteDays() {
  const grid = document.getElementById('days-grid'); if (!grid) return;
  const cards = grid.querySelectorAll('.day-card');
  cards.forEach((card, i) => {
    const day = i + 1;
    const ids = buildDayTaskIds(day);
    const saved = readDayTasks(day);
    const allChecked = ids.length > 0 && ids.every(id => !!saved[id]);
    card.classList.toggle('mark-complete', allChecked);
  });
}

// Progress tracker: weekly milestones + course circles
function renderMilestones() {
  const wrap = $('#weekly-milestones');
  if (!wrap) return;
  wrap.innerHTML = '';
  WEEKLY_TARGETS.forEach((w) => {
    const div = document.createElement('div'); div.className = 'milestone';
    const label = document.createElement('div'); label.textContent = `Week ${w.week} (Days ${w.days[0]}–${w.days[1]})`;
    const val = document.createElement('div'); val.className = 'small'; val.id = `week-${w.week}-pct`;
    div.appendChild(label); div.appendChild(val); wrap.appendChild(div);
  });
}

function renderCourseCircles() {
  const wrap = $('#course-circles'); if (!wrap) return; wrap.innerHTML = '';
  CONFIG.courses.forEach((c) => {
    const div = document.createElement('div'); div.className = 'circle';
    const pct = document.createElement('strong'); pct.textContent = '0%';
    const label = document.createElement('span'); label.textContent = c.name;
    div.appendChild(pct); div.appendChild(label); wrap.appendChild(div);
  });
}

// Aggregate calculations (weekly, per course)
function updateAggregates() {
  // Weekly
  WEEKLY_TARGETS.forEach((w) => {
    const startDay = w.days[0];
    const endDay = w.days[1];
    let total = 0; let done = 0;
    for (let d = startDay; d <= endDay; d += 1) {
      const ids = buildDayTaskIds(d);
      const saved = readDayTasks(d);
      ids.forEach((id) => { total += 1; if (saved[id]) done += 1; });
    }
    const pct = total ? Math.round((done / total) * 100) : 0;
    const el = document.getElementById(`week-${w}-pct`);
    if (el) el.textContent = `Target: ${w.target}% | Actual: ${pct}%`;
  });

  // Course progress based on module completion in Courses tab
  const moduleMap = readModuleMap();
  CONFIG.courses.forEach((c, idx) => {
    const modules = getCourseModules(c.key);
    const checked = Object.values(moduleMap[c.key] || {}).filter(Boolean).length;
    const total = modules.length || 0;
    const pct = total ? Math.round((checked / total) * 100) : 0;
    const el = document.querySelectorAll('.circle strong')[idx];
    if (el) el.textContent = `${pct}%`;
  });
}

// Notes handling
function setupNotes() {
  const select = $('#notes-day-select'); const area = $('#daily-notes');
  if (!select || !area) return;
  select.innerHTML = '';
  for (let d = 1; d <= CONFIG.totalDays; d += 1) {
    const opt = document.createElement('option');
    opt.value = String(d); opt.textContent = `Day ${d}`; select.appendChild(opt);
  }
  const today = getCurrentDayNumber() || 1;
  select.value = String(today);
  area.value = readDayNotes(Number(select.value));
  select.addEventListener('change', () => { area.value = readDayNotes(Number(select.value)); });
  area.addEventListener('input', () => { writeDayNotes(Number(select.value), area.value); });
}

// Courses content placeholders
function renderCourses() {
  const accordions = (items) => items.map((m, idx) => `
    <details ${idx === 0 ? 'open' : ''}>
      <summary><strong>${m.title}</strong> — <span class="small">${m.hours || ''}</span></summary>
      <div class="small">${m.description || ''}</div>
      ${m.objectives?.length ? `<h4>Objectives</h4><ul class="list">${m.objectives.map(o => `<li>${o}</li>`).join('')}</ul>` : ''}
      ${m.content?.length ? `<h4>Content</h4><ul class="list">${m.content.map(c => `<li>${c}</li>`).join('')}</ul>` : ''}
      ${m.readings?.length ? `<h4>Readings</h4><ul class="list">${m.readings.map(r => `<li>${r}</li>`).join('')}</ul>` : ''}
    </details>
  `).join('');

  const setCourse = (id, data) => {
    const el = document.getElementById(id); if (!el) return;
    const html = `
      <h3>Modules</h3>
      ${accordions(data.modules)}
      <h3>Sample Past Questions</h3>
      <ul class="list">${data.pastQuestions.map(q => `<li>${q}</li>`).join('')}</ul>
    `;
    el.innerHTML = html;
    // Enhance: add checkboxes to module titles
    const courseKey = id.split('-')[1]; // embedded, discrete, ai, dbms, networks
    const map = readModuleMap();
    const detailsEls = el.querySelectorAll('details');
    detailsEls.forEach((det, idx) => {
      const cb = document.createElement('input'); cb.type = 'checkbox'; cb.style.marginLeft = '8px';
      cb.checked = !!(map[courseKey] && map[courseKey][idx]);
      cb.addEventListener('change', () => {
        const m = readModuleMap();
        if (!m[courseKey]) m[courseKey] = {};
        m[courseKey][idx] = cb.checked;
        writeModuleMap(m);
        updateAggregates();
      });
      const sum = det.querySelector('summary');
      if (sum) sum.appendChild(cb);
    });
  };

  // Syllabus samples (concise; can expand with full details later)
  setCourse('course-networks-content', {
    modules: [
      { title: '1. Networks/Internet', hours: '4h', description: 'Overview of the Internet, protocols, layered models.', content: ['Packet switching vs circuit', 'Delay, loss, throughput'], readings: ['Kurose & Ross, Ch1'] },
      { title: '2. Application Layer', hours: '6h', description: 'HTTP, DNS, sockets programming.', readings: ['Kurose & Ross, Ch2'] },
      { title: '3. Transport Layer', hours: '8h', description: 'UDP, TCP, congestion control.', readings: ['Kurose & Ross, Ch3'] },
      { title: '4. Network Layer', hours: '8h', description: 'IP, routing, OSPF, BGP.', readings: ['Kurose & Ross, Ch4'] },
      { title: '5. Link Layer & Wireless', hours: '8h', description: 'Ethernet, WiFi, ARP.', readings: ['Kurose & Ross, Ch6'] },
      { title: '6. Security', hours: '6h', description: 'Cryptography basics, TLS, IPSec, firewalls.', readings: ['Kurose & Ross, Ch8'] }
    ],
    pastQuestions: ['Explain Dijkstra routing with example.', 'TCP 3-way handshake timing.', 'Design ACL rules for given policy.']
  });

  setCourse('course-dbms-content', {
    modules: [
      { title: '1. Life-Cycle', hours: '15h', description: 'Database development process and requirements.', readings: ['Elmasri & Navathe, Ch1'] },
      { title: '2. Data Modeling', hours: '12h', description: 'ER/EER modeling and normalization.', readings: ['Elmasri & Navathe, Ch3-6'] },
      { title: '3. SQL & Scripting', hours: '12h', description: 'SQL, PL/SQL, stored procedures.', readings: ['Elmasri & Navathe, Ch8-10'] },
      { title: '4. Relational Algebra & Optimization', hours: '10h', description: 'RA operations, cost-based optimization.', readings: ['Elmasri & Navathe, Ch15'] },
      { title: '5. Transactions & Indexing', hours: '8h', description: 'ACID, locking, B+ trees.', readings: ['Elmasri & Navathe, Ch16-18'] }
    ],
    pastQuestions: ['Normalize to 3NF with justification.', 'Write SQL for complex join and window function.', 'Explain deadlocks and prevention.']
  });

  setCourse('course-embedded-content', {
    modules: [
      { title: '1. Intro to Embedded Systems', hours: '10h', description: 'Embedded vs general-purpose, constraints, MCU architecture.', readings: ['Lee & Seshia, Ch1'] },
      { title: '2. Microcontrollers & I/O', hours: '10h', description: 'GPIO, timers, interrupts.', readings: ['Lee & Seshia, Ch6-7'] },
      { title: '3. Arduino & Tooling', hours: '8h', description: 'Arduino IDE, prototyping, Tinkercad.', readings: ['Arduino Docs'] },
      { title: '4. Real-Time Systems', hours: '10h', description: 'Scheduling, re-entrancy, priority inversion.', readings: ['Lee & Seshia, Ch10'] }
    ],
    pastQuestions: ['Explain interrupt latency and mitigation.', 'Design a timing schedule for periodic tasks.', 'Compare microcontroller vs microprocessor.']
  });

  setCourse('course-ai-content', {
    modules: [
      { title: '1. Intro to AI', hours: '4h', description: 'Agents and environments.', readings: ['Russell & Norvig, Ch1'] },
      { title: '2. Uninformed Search', hours: '6h', description: 'BFS, DFS, UCS.', readings: ['Russell & Norvig, Ch3'] },
      { title: '3. Informed Search', hours: '6h', description: 'Greedy, A*, heuristics.', readings: ['Russell & Norvig, Ch4'] },
      { title: '4. CSPs & Adversarial', hours: '8h', description: 'Backtracking, AC-3, Minimax, Alpha-Beta.', readings: ['Russell & Norvig, Ch5-6'] },
      { title: '5. Probabilistic Models', hours: '8h', description: 'Bayes, Bayesian networks.', readings: ['Russell & Norvig, Ch13-14'] }
    ],
    pastQuestions: ['Explain AI apps for deaf (Q1).', 'Apply Bayes rule to classification (Q6).', 'Construct a CSP with AC-3.']
  });

  setCourse('course-discrete-content', {
    modules: [
      { title: '1. Logic', hours: '6h', description: 'Propositional and predicate logic.', readings: ['Rosen, Ch1'] },
      { title: '2. Proofs', hours: '8h', description: 'Direct, contradiction, induction.', readings: ['Rosen, Ch4-5'] },
      { title: '3. Sets & Functions', hours: '6h', description: 'Operations, bijections.', readings: ['Rosen, Ch2'] },
      { title: '4. Counting & Recurrence', hours: '8h', description: 'Permutations, combinations, recurrences.', readings: ['Rosen, Ch6-8'] },
      { title: '5. Graphs', hours: '6h', description: 'Graph theory basics.', readings: ['Rosen, Ch10'] }
    ],
    pastQuestions: ['Prove by induction a combinatorial identity.', 'Determine if relation is equivalence with proof.', 'Graph coloring example.']
  });
}

function readModuleMap() {
  try { const raw = localStorage.getItem(STORAGE.modules); return raw ? JSON.parse(raw) : {}; } catch { return {}; }
}
function writeModuleMap(map) { localStorage.setItem(STORAGE.modules, JSON.stringify(map)); }

function getCourseModules(courseKey) {
  switch (courseKey) {
    case 'networks':
      return [
        '1. Networks/Internet','2. Application Layer','3. Transport Layer','4. Network Layer','5. Link Layer & Wireless','6. Security'
      ];
    case 'dbms':
      return [
        '1. Life-Cycle','2. Data Modeling','3. SQL & Scripting','4. Relational Algebra & Optimization','5. Transactions & Indexing'
      ];
    case 'embedded':
      return [
        '1. Intro to Embedded Systems','2. Microcontrollers & I/O','3. Arduino & Tooling','4. Real-Time Systems'
      ];
    case 'ai':
      return [
        '1. Intro to AI','2. Uninformed Search','3. Informed Search','4. CSPs & Adversarial','5. Probabilistic Models'
      ];
    case 'discrete':
      return [
        '1. Logic','2. Proofs','3. Sets & Functions','4. Counting & Recurrence','5. Graphs'
      ];
    default:
      return [];
  }
}

// Resources list
function renderResources() {
  const list = $('#resources-list'); if (!list) return; list.innerHTML = '';
  const resources = [
    { name: 'Discrete Math Book (placeholder)', href: '#' },
    { name: 'DBMS Notes (placeholder)', href: '#' },
    { name: 'AI Tutorials (placeholder)', href: '#' },
    { name: 'Networking Past Papers (placeholder)', href: '#' },
    { name: 'Embedded Systems Guide (placeholder)', href: '#' }
  ];
  resources.forEach((r) => {
    const li = document.createElement('li');
    const a = document.createElement('a'); a.href = r.href; a.target = '_blank'; a.rel = 'noreferrer noopener'; a.textContent = r.name;
    li.appendChild(a); list.appendChild(li);
  });
}

// Utilities: reset, export
function setupUtilities() {
  const reset = $('#reset-btn'); const exportBtn = $('#export-btn');
  if (reset) {
    reset.addEventListener('click', () => {
      if (!confirm('Reset all progress and notes?')) return;
      localStorage.removeItem(STORAGE.allTasks);
      for (let d = 1; d <= CONFIG.totalDays; d += 1) { localStorage.removeItem(STORAGE.dayNotes(d)); }
      renderDashboard(); renderDailyGrid(); updateOverallProgressUI(); updateAggregates(); setupNotes();
    });
  }
  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      const data = {};
      for (let d = 1; d <= CONFIG.totalDays; d += 1) {
        data[`day${d}`] = {
          tasks: readDayTasks(d),
          notes: readDayNotes(d)
        };
      }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = 'gpa-notes-export.json'; a.click(); URL.revokeObjectURL(url);
    });
  }
}

// Theme toggle
function setupTheme() {
  // Theme toggle removed; default light
  document.documentElement.dataset.theme = 'light';
  localStorage.setItem(STORAGE.theme, 'light');
}

// Search across days and courses
function setupSearch() {
  const input = $('#search-input'); if (!input) return;
  input.addEventListener('input', () => {
    const q = input.value.trim().toLowerCase();
    // If query exists, ensure Daily Plan tab is active
    if (q.length > 0) {
      const dailyTab = document.getElementById('tab-daily');
      if (dailyTab) dailyTab.checked = true;
    }
    const cards = document.querySelectorAll('.day-card');
    cards.forEach((card) => {
      const text = card.textContent.toLowerCase();
      card.style.display = text.includes(q) ? '' : 'none';
    });
    // Filter course modules
    const courseSections = document.querySelectorAll('.course-content');
    courseSections.forEach((section) => {
      const details = section.querySelectorAll('details');
      let anyVisible = false;
      details.forEach((d) => {
        const t = d.textContent.toLowerCase();
        const show = q === '' || t.includes(q);
        d.style.display = show ? '' : 'none';
        if (show) anyVisible = true;
      });
      // If nothing matches, still keep section visible but with all accordions hidden
      section.style.display = '';
    });
  });
}

function initHeader() {
  setRandomQuote();
  startCountdown();
}

function initDashboard() {
  renderDashboard();
  updateOverallProgressUI();
}

function initDailyPlan() {
  renderDailyGrid();
  // Scroll to current day and open it
  const todayNum = getCurrentDayNumber();
  if (todayNum > 0) {
    const cards = document.querySelectorAll('.day-card');
    const card = cards[todayNum - 1];
    if (card) { card.classList.add('active'); card.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  }
}

function initProgressTracker() { renderMilestones(); renderCourseCircles(); updateAggregates(); setupNotes(); }

function initCourses() { renderCourses(); }

function initResources() { renderResources(); }

document.addEventListener('DOMContentLoaded', () => {
  migrateTasksIfNeeded();
  initHeader();
  initDashboard();
  initDailyPlan();
  initProgressTracker();
  initCourses();
  initResources();
  setupUtilities();
  setupTheme();
  setupSearch();
});


