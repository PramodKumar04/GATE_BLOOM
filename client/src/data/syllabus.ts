export type Priority = 'High' | 'Medium' | 'Low';

export interface Concept { id: string; name: string; topicId: string; subjectId: string }
export interface Topic { id: string; name: string; concepts: Concept[] }
export interface Subject {
  id: string;
  name: string;
  short: string;
  icon: string;
  estHours: number;
  priority: Priority;
  color: string;
  topics: Topic[];
}

const slug = (s: string) =>
  s.toLowerCase().replace(/'/g, '').replace(/\+/g, 'plus').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

type Raw = {
  name: string; short: string; icon: string; estHours: number; priority: Priority; color: string;
  topics: Record<string, string[]>;
};

const RAW: Raw[] = [
  {
    name: 'Engineering Mathematics', short: 'Maths', icon: 'sigma', estHours: 95, priority: 'High', color: '#e58fb0',
    topics: {
      'Discrete Mathematics': ['Propositional logic', 'Predicate logic', 'Logical equivalences', 'Quantifiers', 'Sets', 'Relations', 'Equivalence relations', 'Partial orders', 'Posets', 'Lattices', 'Functions', 'Combinatorics', 'Permutations', 'Combinations', 'Counting principles', 'Pigeonhole principle', 'Recurrence relations', 'Generating functions', 'Graph theory', 'Graph connectivity', 'Trees', 'Spanning trees', 'Graph traversal', 'Graph coloring', 'Matching', 'Planar graphs', 'Group theory basics'],
      'Linear Algebra': ['Matrices', 'Matrix operations', 'Determinants', 'Rank', 'Linear equations', 'Gaussian elimination', 'Eigenvalues', 'Eigenvectors', 'Matrix diagonalization', 'Vector spaces', 'Linear independence', 'Orthogonality'],
      Calculus: ['Limits', 'Continuity', 'Differentiation', 'Derivatives', 'Maxima and minima', 'Integration', 'Definite integrals', 'Fundamental theorem of calculus', 'Partial derivatives'],
      'Probability and Statistics': ['Probability axioms', 'Conditional probability', 'Bayes theorem', 'Random variables', 'Discrete distributions', 'Continuous distributions', 'Expectation', 'Variance', 'Standard deviation', 'Covariance', 'Correlation', 'Joint distributions', 'Conditional distributions', 'Markov chains basics'],
    },
  },
  {
    name: 'Digital Logic', short: 'DL', icon: 'circuit', estHours: 40, priority: 'Medium', color: '#c79be0',
    topics: {
      'Number Systems & Representation': ['Number systems', 'Binary arithmetic', 'Signed numbers', "Two's complement", 'Fixed-point representation', 'Floating-point representation'],
      'Boolean Algebra & Minimization': ['Boolean algebra', 'Boolean functions', 'Boolean simplification', 'Karnaugh maps', 'Logic minimization'],
      'Combinational Circuits': ['Logic gates', 'Combinational circuits', 'Multiplexers', 'Demultiplexers', 'Encoders', 'Decoders', 'Adders', 'Subtractors', 'Comparators'],
      'Sequential Circuits': ['Sequential circuits', 'Flip-flops', 'Latches', 'Counters', 'Registers', 'Shift registers'],
      'Finite State Machines': ['FSMs', 'Mealy machines', 'Moore machines'],
    },
  },
  {
    name: 'Computer Organization & Architecture', short: 'COA', icon: 'cpu', estHours: 75, priority: 'High', color: '#f0a98c',
    topics: {
      'Instruction Set Architecture': ['Instruction sets', 'Instruction formats', 'Addressing modes', 'Assembly basics', 'RISC and CISC'],
      'CPU & Control Unit': ['CPU organization', 'ALU', 'Datapath', 'Control unit', 'Hardwired control', 'Microprogrammed control', 'Instruction execution'],
      Pipelining: ['Pipelining', 'Pipeline hazards', 'Data hazards', 'Control hazards', 'Structural hazards', 'Pipeline performance'],
      'Memory Hierarchy & Cache': ['Cache memory', 'Cache mapping', 'Direct mapping', 'Associative mapping', 'Set-associative mapping', 'Cache replacement', 'Cache write policies', 'Main memory', 'Memory hierarchy', 'Virtual memory basics'],
      'I/O & Performance': ['I/O organization', 'Interrupts', 'DMA', 'Bus architecture', 'Performance calculations'],
    },
  },
  {
    name: 'Programming & Data Structures', short: 'PDS', icon: 'code', estHours: 70, priority: 'High', color: '#8fbf97',
    topics: {
      'C Programming': ['C programming fundamentals', 'Data types', 'Operators', 'Control flow', 'Functions', 'Recursion', 'Pointers', 'Arrays', 'Strings', 'Structures', 'Unions', 'Memory allocation'],
      'Linked Lists': ['Linked lists', 'Singly linked lists', 'Doubly linked lists', 'Circular linked lists'],
      'Stacks & Queues': ['Stacks', 'Queues', 'Circular queues', 'Deques'],
      'Trees & Heaps': ['Trees', 'Binary trees', 'Binary search trees', 'AVL trees', 'Tree traversal', 'Heaps', 'Priority queues'],
      Hashing: ['Hashing', 'Hash tables', 'Hash collisions'],
      'Graphs & Disjoint Sets': ['Graphs', 'Graph representations', 'BFS', 'DFS', 'Disjoint sets', 'Union-Find'],
    },
  },
  {
    name: 'Algorithms', short: 'Algo', icon: 'workflow', estHours: 85, priority: 'High', color: '#e58fb0',
    topics: {
      'Analysis of Algorithms': ['Algorithm analysis', 'Time complexity', 'Space complexity', 'Asymptotic notation', 'Big O', 'Big Omega', 'Big Theta', 'Recurrence analysis', 'Master theorem'],
      'Sorting & Searching': ['Sorting algorithms', 'Bubble sort', 'Selection sort', 'Insertion sort', 'Merge sort', 'Quick sort', 'Heap sort', 'Counting sort', 'Radix sort', 'Searching', 'Binary search'],
      'Design Paradigms': ['Greedy algorithms', 'Dynamic programming', 'Divide and conquer', 'Backtracking', 'Branch and bound'],
      'Graph Algorithms': ['Graph algorithms', 'BFS', 'DFS', 'Topological sorting', 'Minimum spanning trees', "Kruskal's algorithm", "Prim's algorithm", 'Shortest path algorithms', "Dijkstra's algorithm", 'Bellman-Ford algorithm', 'Floyd-Warshall algorithm'],
      'String Matching': ['String matching', 'KMP', 'Rabin-Karp'],
      'Complexity Classes': ['NP-completeness', 'P', 'NP', 'NP-hard', 'NP-complete', 'Reductions'],
    },
  },
  {
    name: 'Theory of Computation', short: 'TOC', icon: 'infinity', estHours: 60, priority: 'High', color: '#b3a0e6',
    topics: {
      'Regular Languages': ['Regular languages', 'Finite automata', 'DFA', 'NFA', 'DFA minimization', 'Regular expressions', 'Regular grammar', 'Pumping lemma for regular languages'],
      'Context-Free Languages': ['Context-free languages', 'Context-free grammars', 'CFG derivations', 'Parse trees', 'Ambiguous grammars', 'Grammar simplification', 'CNF', 'GNF', 'Pushdown automata', 'CFL pumping lemma'],
      'Turing Machines & Decidability': ['Turing machines', 'Decidability', 'Undecidability', 'Recursive languages', 'Recursively enumerable languages', 'Halting problem', 'Complexity basics'],
    },
  },
  {
    name: 'Compiler Design', short: 'CD', icon: 'filecode', estHours: 45, priority: 'Medium', color: '#f4ad86',
    topics: {
      'Lexical Analysis': ['Compiler phases', 'Lexical analysis', 'Tokens', 'Lexemes', 'Regular expressions', 'Finite automata'],
      'Syntax Analysis & Parsing': ['Syntax analysis', 'CFG', 'Parsing', 'FIRST', 'FOLLOW', 'LL(1)', 'Predictive parsing', 'Recursive descent parsing', 'Shift-reduce parsing', 'LR parsing', 'SLR', 'CLR', 'LALR'],
      'Semantic Analysis & SDT': ['Syntax-directed translation', 'Semantic analysis', 'Type checking', 'Symbol tables'],
      'Intermediate Code': ['Intermediate representations', 'Three-address code', 'Quadruples', 'Triples', 'DAGs'],
      'Runtime, Optimization & Code Generation': ['Runtime environments', 'Memory allocation', 'Code optimization', 'Common subexpression elimination', 'Dead code elimination', 'Constant folding', 'Loop optimization', 'Register allocation', 'Code generation'],
    },
  },
  {
    name: 'Operating Systems', short: 'OS', icon: 'layers', estHours: 80, priority: 'High', color: '#c79be0',
    topics: {
      'Processes & Threads': ['OS fundamentals', 'System calls', 'Processes', 'Process states', 'Process creation', 'Threads', 'Multithreading', 'Context switching'],
      'CPU Scheduling': ['Process scheduling', 'FCFS', 'SJF', 'SRTF', 'Round Robin', 'Priority scheduling'],
      'IPC & Synchronization': ['IPC', 'Shared memory', 'Message passing', 'Synchronization', 'Critical sections', 'Mutex', 'Semaphores', 'Monitors'],
      Deadlocks: ['Deadlocks', 'Deadlock prevention', 'Deadlock avoidance', "Banker's algorithm", 'Deadlock detection'],
      'Memory Management': ['Memory management', 'Paging', 'Segmentation', 'Page tables', 'TLB', 'Virtual memory', 'Demand paging', 'Page replacement', 'FIFO', 'LRU', 'Optimal', 'Thrashing'],
      'File Systems & I/O': ['File systems', 'File allocation', 'Directory structures', 'Disk scheduling', 'I/O management'],
    },
  },
  {
    name: 'Database Management Systems', short: 'DBMS', icon: 'database', estHours: 70, priority: 'High', color: '#8fbf97',
    topics: {
      'Foundations & Keys': ['DBMS architecture', 'Database models', 'Relational model', 'Constraints', 'Keys'],
      'Query Languages': ['Relational algebra', 'Relational calculus basics', 'SQL', 'Joins', 'Nested queries', 'Aggregation', 'Grouping'],
      'Functional Dependencies & Normalization': ['Functional dependencies', 'Attribute closure', "Armstrong's axioms", 'Normalization', '1NF', '2NF', '3NF', 'BCNF', 'Decomposition', 'Lossless decomposition', 'Dependency preservation'],
      'Transactions & Concurrency': ['Transactions', 'ACID', 'Serializability', 'Conflict serializability', 'View serializability', 'Recoverability', 'Deadlocks', 'Concurrency control', 'Locking', 'Two-phase locking', 'Timestamp protocols', 'Recovery', 'Logging'],
      'Indexing & Query Processing': ['Indexing', 'B-trees', 'B+ trees', 'Hash indexing', 'Query processing', 'Query optimization'],
    },
  },
  {
    name: 'Computer Networks', short: 'CN', icon: 'network', estHours: 70, priority: 'High', color: '#f0a98c',
    topics: {
      'Network Fundamentals': ['Network fundamentals', 'Network architecture', 'OSI model', 'TCP/IP model', 'Physical layer'],
      'Data Link Layer': ['Data link layer', 'Error detection', 'CRC', 'Flow control', 'Stop-and-wait', 'Sliding window', 'ARQ', 'MAC protocols', 'Ethernet', 'Switching', 'VLAN basics'],
      'Network Layer': ['Network layer', 'IPv4', 'IPv6 basics', 'IP addressing', 'Subnetting', 'CIDR', 'Routing', 'Routing algorithms', 'Distance vector', 'Link state', 'ARP', 'ICMP', 'NAT'],
      'Transport Layer': ['Transport layer', 'UDP', 'TCP', 'TCP handshake', 'Congestion control', 'Flow control', 'Socket basics'],
      'Application Layer & Security': ['DNS', 'HTTP', 'HTTPS', 'SMTP', 'FTP', 'DHCP', 'Network security basics'],
    },
  },
  {
    name: 'General Aptitude', short: 'GA', icon: 'brain', estHours: 40, priority: 'Medium', color: '#b3a0e6',
    topics: {
      'Verbal Aptitude': ['English grammar', 'Vocabulary', 'Sentence completion', 'Sentence correction', 'Reading comprehension', 'Verbal reasoning'],
      'Quantitative Aptitude': ['Percentages', 'Ratios', 'Proportions', 'Averages', 'Profit and loss', 'Simple interest', 'Compound interest', 'Time and work', 'Time and distance', 'Number systems', 'Algebra', 'Probability basics', 'Permutations and combinations', 'Geometry', 'Data interpretation'],
      'Analytical Aptitude': ['Logical reasoning', 'Series', 'Patterns', 'Puzzles', 'Deduction', 'Analytical reasoning'],
      'Spatial Aptitude': ['Visualization', 'Spatial reasoning', 'Rotation', 'Shapes', 'Geometric patterns'],
    },
  },
];

export const SUBJECTS: Subject[] = RAW.map((r) => {
  const subjectId = slug(r.short);
  return {
    id: subjectId,
    name: r.name,
    short: r.short,
    icon: r.icon,
    estHours: r.estHours,
    priority: r.priority,
    color: r.color,
    topics: Object.entries(r.topics).map(([tName, cs]) => {
      const topicId = `${subjectId}.${slug(tName)}`;
      return {
        id: topicId,
        name: tName,
        concepts: cs.map((c) => ({ id: `${topicId}.${slug(c)}`, name: c, topicId, subjectId })),
      };
    }),
  };
});

export const ALL_CONCEPTS: Concept[] = SUBJECTS.flatMap((s) => s.topics.flatMap((t) => t.concepts));
export const CONCEPT_BY_ID = new Map(ALL_CONCEPTS.map((c) => [c.id, c]));
export const SUBJECT_BY_ID = new Map(SUBJECTS.map((s) => [s.id, s]));
export const TOPIC_BY_ID = new Map(SUBJECTS.flatMap((s) => s.topics).map((t) => [t.id, t]));
export const TOTAL_CONCEPTS = ALL_CONCEPTS.length;

export const subjectName = (id?: string) => (id ? SUBJECT_BY_ID.get(id)?.name ?? '' : '');
export const subjectShort = (id?: string) => (id ? SUBJECT_BY_ID.get(id)?.short ?? '' : '');
export const conceptName = (id?: string) => (id ? CONCEPT_BY_ID.get(id)?.name ?? '' : '');
