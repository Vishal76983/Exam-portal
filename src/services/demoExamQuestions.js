/**
 * Seeded Demo Question Sets for Existing ERP Examinations (EXM-401 .. EXM-414)
 *
 * Hydrated idempotently inside `hydrateTeacherScope(state)` ONLY when an
 * examination has no questions yet (`!Array.isArray(ex.questions) || ex.questions.length === 0`),
 * so teacher edits are never overwritten and marks always match each exam's `totalMarks`.
 */

const DEMO_EXAM_QUESTIONS = {
  // DS101 — Data Science – Mid-Semester Examination (50 marks, 7 questions)
  'EXM-401': [
    {
      id: 'exm401-q1',
      type: 'mcq',
      section: 'Descriptive Statistics',
      marks: 6,
      text: 'Which measure of central tendency is least affected by extreme outliers in a skewed dataset?',
      options: ['Arithmetic Mean', 'Median', 'Range', 'Standard Deviation'],
      correctAnswer: 'Median'
    },
    {
      id: 'exm401-q2',
      type: 'mcq',
      section: 'Probability & Sampling',
      marks: 6,
      text: 'In a normal distribution, approximately what percentage of observations fall within two standard deviations of the mean?',
      options: ['68%', '75%', '95%', '99.7%'],
      correctAnswer: '95%'
    },
    {
      id: 'exm401-q3',
      type: 'msq',
      section: 'Hypothesis Testing',
      marks: 8,
      text: 'Which statements about p-values in hypothesis testing are TRUE? (Select all that apply)',
      options: [
        'A smaller p-value provides stronger evidence against the null hypothesis',
        'A p-value is the probability that the null hypothesis is true',
        'At significance level alpha = 0.05, H0 is rejected when p < 0.05',
        'Statistical significance always guarantees practical business impact'
      ],
      correctAnswer: [
        'A smaller p-value provides stronger evidence against the null hypothesis',
        'At significance level alpha = 0.05, H0 is rejected when p < 0.05'
      ]
    },
    {
      id: 'exm401-q4',
      type: 'true_false',
      section: 'Probability & Sampling',
      marks: 6,
      text: 'Correlation between two numerical variables always implies a direct causal relationship.',
      options: ['True', 'False'],
      correctAnswer: 'False'
    },
    {
      id: 'exm401-q5',
      type: 'fill_blank',
      section: 'Descriptive Statistics',
      marks: 6,
      text: 'The difference between the third quartile (Q3) and first quartile (Q1) is called the ________ range.',
      correctAnswer: 'Interquartile',
      acceptedAnswers: ['interquartile', 'IQR', 'inter-quartile'],
      placeholder: 'Enter statistical term...'
    },
    {
      id: 'exm401-q6',
      type: 'descriptive',
      section: 'Hypothesis Testing',
      marks: 8,
      text: 'Explain the difference between a Type I error and a Type II error using an A/B testing example.',
      modelAnswer: 'Type I error (false positive) rejects a true null hypothesis, e.g., shipping a variant that actually had no lift. Type II error (false negative) fails to reject a false null hypothesis, missing a genuinely better variant.',
      evaluationGuidelines: '4 marks for accurate Type I/II definitions, 4 marks for clear A/B example.'
    },
    {
      id: 'exm401-q7',
      type: 'descriptive',
      section: 'Exploratory Data Analysis',
      marks: 10,
      text: 'Outline a structured 4-step EDA workflow you follow before modeling a raw tabular dataset.',
      modelAnswer: 'Inspect schema/missingness, compute univariate summary stats and distributions, check bivariate correlations/outliers, and validate data quality assumptions with visualizations.',
      evaluationGuidelines: '2.5 marks per well-explained EDA step.'
    }
  ],

  // DS102 — Data Science – Practical Assessment (50 marks, 7 questions)
  'EXM-402': [
    {
      id: 'exm402-q1',
      type: 'mcq',
      section: 'Pandas Indexing',
      marks: 6,
      text: 'Which Pandas indexer selects rows and columns strictly by integer position rather than label?',
      options: ['.loc[]', '.iloc[]', '.at[]', '.query()'],
      correctAnswer: '.iloc[]'
    },
    {
      id: 'exm402-q2',
      type: 'mcq',
      section: 'NumPy Operations',
      marks: 6,
      text: 'Which NumPy feature enables arithmetic between arrays of compatible shapes without explicit Python loops?',
      options: ['Pickling', 'Broadcasting', 'Tokenization', 'Recursion'],
      correctAnswer: 'Broadcasting'
    },
    {
      id: 'exm402-q3',
      type: 'msq',
      section: 'Data Cleaning',
      marks: 8,
      text: 'Which Pandas methods are commonly used to inspect or handle missing (NaN) values? (Select all that apply)',
      options: ['df.isna().sum()', 'df.fillna()', 'df.dropna()', 'df.sort_index()'],
      correctAnswer: ['df.isna().sum()', 'df.fillna()', 'df.dropna()']
    },
    {
      id: 'exm402-q4',
      type: 'true_false',
      section: 'Data Visualization',
      marks: 6,
      text: 'A histogram is generally more suitable than a pie chart for inspecting the distribution of a continuous numerical variable.',
      options: ['True', 'False'],
      correctAnswer: 'True'
    },
    {
      id: 'exm402-q5',
      type: 'fill_blank',
      section: 'Pandas Aggregation',
      marks: 6,
      text: 'In Pandas, the method used to split a DataFrame into groups before aggregating metrics is df.________().',
      correctAnswer: 'groupby',
      acceptedAnswers: ['group_by', 'GROUPBY'],
      placeholder: 'Enter Pandas method name...'
    },
    {
      id: 'exm402-q6',
      type: 'descriptive',
      section: 'Data Cleaning',
      marks: 8,
      text: 'Compare mean imputation vs. median imputation when handling missing values in a skewed numerical column.',
      modelAnswer: 'Median imputation resists distortion from extreme outliers, while mean imputation preserves the sample mean but shifts badly when strong skewness is present.',
      evaluationGuidelines: '4 marks for outlier sensitivity comparison, 4 marks for practical recommendation.'
    },
    {
      id: 'exm402-q7',
      type: 'descriptive',
      section: 'Cohort Pipelines',
      marks: 10,
      text: 'Describe the steps to build a monthly customer retention cohort table using Pandas `groupby()` and `pivot_table()`.',
      modelAnswer: 'Extract signup month per customer, compute order month index offset, group by cohort and month index counting unique users, pivot to a matrix, and divide each row by month-0 size.',
      evaluationGuidelines: 'Award marks for cohort key, period offset, unique user count, and normalization.'
    }
  ],

  // DS101 — Data Science – Live Unit Assessment (30 marks, 6 questions)
  'EXM-411': [
    {
      id: 'exm411-q1',
      type: 'mcq',
      section: 'Summary Statistics',
      marks: 5,
      text: 'Which value divides an ordered dataset into two equal halves?',
      options: ['Mean', 'Median', 'Mode', 'Variance'],
      correctAnswer: 'Median'
    },
    {
      id: 'exm411-q2',
      type: 'mcq',
      section: 'Distributions',
      marks: 5,
      text: 'When a distribution has a long tail extending to the right (high positive values), it is described as:',
      options: ['Left-skewed', 'Symmetric', 'Right-skewed (positively skewed)', 'Uniform'],
      correctAnswer: 'Right-skewed (positively skewed)'
    },
    {
      id: 'exm411-q3',
      type: 'msq',
      section: 'Data Types',
      marks: 5,
      text: 'Which of the following represent categorical variables? (Select all that apply)',
      options: ['Customer city', 'Order status (Pending/Shipped)', 'Transaction amount in INR', 'Payment method'],
      correctAnswer: ['Customer city', 'Order status (Pending/Shipped)', 'Payment method']
    },
    {
      id: 'exm411-q4',
      type: 'true_false',
      section: 'Probability',
      marks: 4,
      text: 'For any valid probability distribution, the sum of probabilities across all mutually exclusive outcomes equals 1.',
      options: ['True', 'False'],
      correctAnswer: 'True'
    },
    {
      id: 'exm411-q5',
      type: 'fill_blank',
      section: 'Spread Measures',
      marks: 5,
      text: 'The positive square root of the variance is known as the standard ________.',
      correctAnswer: 'deviation',
      acceptedAnswers: ['Deviation', 'standard deviation'],
      placeholder: 'Enter word...'
    },
    {
      id: 'exm411-q6',
      type: 'descriptive',
      section: 'Sampling',
      marks: 6,
      text: 'Briefly explain why random sampling reduces selection bias when estimating a population metric.',
      modelAnswer: 'Every member of the target population has a known, equal chance of selection, preventing systematic over-representation of specific subgroups.',
      evaluationGuidelines: '3 marks for equal probability, 3 marks for bias reduction.'
    }
  ],

  // DS102 — Data Science – End-Semester Preparatory Test (50 marks, 7 questions)
  'EXM-412': [
    {
      id: 'exm412-q1',
      type: 'mcq',
      section: 'Pandas Joins',
      marks: 6,
      text: 'Which parameter in `pd.merge()` preserves all rows from the left DataFrame even when no match exists on the right?',
      options: ["how='inner'", "how='left'", "how='right'", "how='cross'"],
      correctAnswer: "how='left'"
    },
    {
      id: 'exm412-q2',
      type: 'mcq',
      section: 'Visualization',
      marks: 6,
      text: 'Which Matplotlib/Seaborn plot best displays correlation strength across many numerical columns simultaneously?',
      options: ['Pie Chart', 'Heatmap', 'Stacked Bar Chart', 'ECDF Plot'],
      correctAnswer: 'Heatmap'
    },
    {
      id: 'exm412-q3',
      type: 'msq',
      section: 'Performance',
      marks: 8,
      text: 'Which practices improve memory efficiency and runtime of large Pandas workflows? (Select all that apply)',
      options: [
        'Using vectorized NumPy/Pandas column expressions',
        'Iterating over rows with nested Python for-loops',
        'Converting low-cardinality string columns to category dtype',
        'Loading only required columns via usecols'
      ],
      correctAnswer: [
        'Using vectorized NumPy/Pandas column expressions',
        'Converting low-cardinality string columns to category dtype',
        'Loading only required columns via usecols'
      ]
    },
    {
      id: 'exm412-q4',
      type: 'true_false',
      section: 'NumPy',
      marks: 6,
      text: 'All elements inside a single NumPy `ndarray` share a homogeneous data type (`dtype`).',
      options: ['True', 'False'],
      correctAnswer: 'True'
    },
    {
      id: 'exm412-q5',
      type: 'fill_blank',
      section: 'Pandas Inspection',
      marks: 6,
      text: 'To view summary statistics (count, mean, std, quartiles) for numeric columns in Pandas, call df.________().',
      correctAnswer: 'describe',
      acceptedAnswers: ['DESCRIBE', 'describe()'],
      placeholder: 'Enter Pandas method...'
    },
    {
      id: 'exm412-q6',
      type: 'descriptive',
      section: 'Data Leakage',
      marks: 8,
      text: 'What is data leakage during feature scaling, and how do you avoid it when preparing train/test splits?',
      modelAnswer: 'Fitting scalers/imputers on the full dataset leaks test statistics into training. Avoid it by splitting first and calling fit_transform only on training data, then transform on test data.',
      evaluationGuidelines: '4 marks for defining leakage, 4 marks for correct split-first workflow.'
    },
    {
      id: 'exm412-q7',
      type: 'descriptive',
      section: 'End-to-End Pipeline',
      marks: 10,
      text: 'Explain how you would validate and visualize monthly sales seasonality from a raw daily orders CSV file.',
      modelAnswer: 'Parse dates with pd.to_datetime, inspect missing dates/outliers, resample to monthly totals, plot time-series line charts with rolling averages, and compare year-over-year patterns.',
      evaluationGuidelines: 'Award marks for date parsing, cleaning, resampling, and visualization rationale.'
    }
  ],

  // WD101 — Web Development – Responsive UI Practical (50 marks, 7 questions)
  'EXM-413': [
    {
      id: 'exm413-q1',
      type: 'mcq',
      section: 'CSS Layout',
      marks: 6,
      text: 'Which CSS layout system is specifically designed for two-dimensional layouts (rows AND columns simultaneously)?',
      options: ['CSS Flexbox', 'CSS Grid', 'CSS Floats', 'Inline-block'],
      correctAnswer: 'CSS Grid'
    },
    {
      id: 'exm413-q2',
      type: 'mcq',
      section: 'Accessibility',
      marks: 6,
      text: 'What is the minimum WCAG 2.1 AA color contrast ratio required for normal body text?',
      options: ['2.0:1', '3.0:1', '4.5:1', '7.0:1'],
      correctAnswer: '4.5:1'
    },
    {
      id: 'exm413-q3',
      type: 'msq',
      section: 'Semantic HTML',
      marks: 8,
      text: 'Which elements are semantic HTML5 landmark elements? (Select all that apply)',
      options: ['<header>', '<nav>', '<main>', '<div>'],
      correctAnswer: ['<header>', '<nav>', '<main>']
    },
    {
      id: 'exm413-q4',
      type: 'true_false',
      section: 'Responsive Units',
      marks: 6,
      text: 'Using `rem` units scales typography relative to the root `<html>` font size.',
      options: ['True', 'False'],
      correctAnswer: 'True'
    },
    {
      id: 'exm413-q5',
      type: 'fill_blank',
      section: 'Responsive CSS',
      marks: 6,
      text: 'CSS ________ queries allow stylesheets to adapt layout rules based on viewport width or device features.',
      correctAnswer: 'media',
      acceptedAnswers: ['Media', '@media'],
      placeholder: 'Enter CSS feature name...'
    },
    {
      id: 'exm413-q6',
      type: 'descriptive',
      section: 'Accessibility',
      marks: 8,
      text: 'Explain why semantic `<button>` elements are preferred over clickable `<div>` elements for interactive controls.',
      modelAnswer: 'Native buttons provide keyboard focus, Enter/Space activation, proper screen-reader role announcements, and disabled-state handling automatically.',
      evaluationGuidelines: 'Award 2 marks each for focusability, keyboard activation, ARIA role, and disabled semantics.'
    },
    {
      id: 'exm413-q7',
      type: 'descriptive',
      section: 'Responsive Strategy',
      marks: 10,
      text: 'Describe a mobile-first responsive strategy for building a 3-column dashboard card grid that works from 360px to 1440px.',
      modelAnswer: 'Start with single-column grid layout for small viewports, add fluid padding/gaps, then progressively expand to 2 columns at tablet breakpoint and 3 columns at desktop using min-width media queries.',
      evaluationGuidelines: 'Award marks for mobile-first base, breakpoints, fluid sizing, and overflow safety.'
    }
  ],

  // PY102 — Python Programming – OOP Lab Test (40 marks, 6 questions)
  'EXM-414': [
    {
      id: 'exm414-q1',
      type: 'mcq',
      section: 'OOP Fundamentals',
      marks: 6,
      text: 'Which special method initializes a newly created Python class instance?',
      options: ['__init__', '__str__', '__call__', '__repr__'],
      correctAnswer: '__init__'
    },
    {
      id: 'exm414-q2',
      type: 'mcq',
      section: 'Decorators',
      marks: 6,
      text: 'Which standard library helper preserves the wrapped function name and docstring inside a decorator?',
      options: ['functools.wraps', 'itertools.chain', 'os.path.join', 'sys.exit'],
      correctAnswer: 'functools.wraps'
    },
    {
      id: 'exm414-q3',
      type: 'msq',
      section: 'OOP & Exceptions',
      marks: 8,
      text: 'Which statements about Python exception handling are TRUE? (Select all that apply)',
      options: [
        'Specific exception types should be caught before generic Exception',
        'The finally block runs whether an exception occurred or not',
        'Bare except: blocks are recommended in production code',
        'Custom exceptions should inherit from Exception'
      ],
      correctAnswer: [
        'Specific exception types should be caught before generic Exception',
        'The finally block runs whether an exception occurred or not',
        'Custom exceptions should inherit from Exception'
      ]
    },
    {
      id: 'exm414-q4',
      type: 'true_false',
      section: 'Context Managers',
      marks: 5,
      text: 'A class implements the context manager protocol in Python by defining `__enter__` and `__exit__` methods.',
      options: ['True', 'False'],
      correctAnswer: 'True'
    },
    {
      id: 'exm414-q5',
      type: 'fill_blank',
      section: 'Inheritance',
      marks: 5,
      text: 'Inside a subclass method, the built-in function ________() delegates a method call to its parent class.',
      correctAnswer: 'super',
      acceptedAnswers: ['super()', 'SUPER'],
      placeholder: 'Enter built-in function...'
    },
    {
      id: 'exm414-q6',
      type: 'descriptive',
      section: 'OOP Design',
      marks: 10,
      text: 'Explain encapsulation vs. polymorphism in Python with a brief real-world software example.',
      modelAnswer: 'Encapsulation bundles data and methods while exposing controlled interfaces (e.g., properties). Polymorphism lets different classes implement a shared interface (e.g., PaymentGateway.charge()) interchangeably.',
      evaluationGuidelines: '5 marks for encapsulation + example, 5 marks for polymorphism + example.'
    }
  ],

  // WD101 — Web Development – HTML & CSS Assessment (40 marks, 6 questions)
  'EXM-403': [
    {
      id: 'exm403-q1',
      type: 'mcq',
      section: 'HTML Basics',
      marks: 6,
      text: 'Which HTML attribute provides alternative text when an `<img>` fails to load or is read by a screen reader?',
      options: ['title', 'alt', 'src', 'aria-live'],
      correctAnswer: 'alt'
    },
    {
      id: 'exm403-q2',
      type: 'mcq',
      section: 'CSS Box Model',
      marks: 6,
      text: 'Which property value ensures `padding` and `border` are included inside an element’s specified `width`?',
      options: ['box-sizing: content-box', 'box-sizing: border-box', 'display: flex', 'overflow: hidden'],
      correctAnswer: 'box-sizing: border-box'
    },
    {
      id: 'exm403-q3',
      type: 'msq',
      section: 'CSS Flexbox',
      marks: 8,
      text: 'Which CSS properties control alignment along the main and cross axes of a flex container? (Select all that apply)',
      options: ['justify-content', 'align-items', 'gap', 'border-radius'],
      correctAnswer: ['justify-content', 'align-items', 'gap']
    },
    {
      id: 'exm403-q4',
      type: 'true_false',
      section: 'CSS Specificity',
      marks: 5,
      text: 'An ID selector (`#header`) has higher specificity than a class selector (`.header`).',
      options: ['True', 'False'],
      correctAnswer: 'True'
    },
    {
      id: 'exm403-q5',
      type: 'fill_blank',
      section: 'HTML Forms',
      marks: 5,
      text: 'To associate a `<label>` with an `<input id="email">`, set the label’s ________ attribute to `"email"`.',
      correctAnswer: 'for',
      acceptedAnswers: ['htmlFor', 'FOR'],
      placeholder: 'Enter HTML attribute...'
    },
    {
      id: 'exm403-q6',
      type: 'descriptive',
      section: 'Layout Comparison',
      marks: 10,
      text: 'Compare CSS Flexbox and CSS Grid and describe when you would choose each in a web application.',
      modelAnswer: 'Flexbox excels at 1D distribution (navbars, button groups, toolbars). Grid excels at 2D page layouts (dashboards, card matrices, full-page shell structures).',
      evaluationGuidelines: '5 marks for accurate comparison, 5 marks for appropriate use cases.'
    }
  ],

  // WD102 — Web Development – JavaScript Examination (50 marks, 7 questions)
  'EXM-404': [
    {
      id: 'exm404-q1',
      type: 'mcq',
      section: 'Event Loop',
      marks: 6,
      text: 'Which queue runs immediately after the call stack empties in the browser JavaScript Event Loop?',
      options: ['Macrotask Queue', 'Microtask Queue (Promises)', 'Render Queue', 'Idle Queue'],
      correctAnswer: 'Microtask Queue (Promises)'
    },
    {
      id: 'exm404-q2',
      type: 'mcq',
      section: 'Async JavaScript',
      marks: 6,
      text: 'Which Promise combinator waits for all promises to complete and returns each outcome (fulfilled or rejected)?',
      options: ['Promise.all()', 'Promise.race()', 'Promise.allSettled()', 'Promise.any()'],
      correctAnswer: 'Promise.allSettled()'
    },
    {
      id: 'exm404-q3',
      type: 'msq',
      section: 'Modern JS',
      marks: 8,
      text: 'Which statements about `const` and `let` are TRUE? (Select all that apply)',
      options: [
        'Both are block-scoped',
        'Variables declared with const cannot be reassigned',
        'Objects declared with const are deeply immutable',
        'Both reside in the Temporal Dead Zone before initialization'
      ],
      correctAnswer: [
        'Both are block-scoped',
        'Variables declared with const cannot be reassigned',
        'Both reside in the Temporal Dead Zone before initialization'
      ]
    },
    {
      id: 'exm404-q4',
      type: 'true_false',
      section: 'DOM Events',
      marks: 6,
      text: 'Event delegation leverages event bubbling so one listener on a parent can manage events from dynamic child elements.',
      options: ['True', 'False'],
      correctAnswer: 'True'
    },
    {
      id: 'exm404-q5',
      type: 'fill_blank',
      section: 'Fetch API',
      marks: 6,
      text: 'When fetching JSON from an API, you call `await response.________()` to parse the response body.',
      correctAnswer: 'json',
      acceptedAnswers: ['JSON', 'json()'],
      placeholder: 'Enter method name...'
    },
    {
      id: 'exm404-q6',
      type: 'descriptive',
      section: 'Closures',
      marks: 8,
      text: 'Explain what a JavaScript closure is and give one practical example (e.g., debounce or private counter).',
      modelAnswer: 'A closure lets an inner function retain access to variables in its outer lexical scope even after the outer function returns — e.g., storing a timer ID inside debounce().',
      evaluationGuidelines: '4 marks for clear definition, 4 marks for working example.'
    },
    {
      id: 'exm404-q7',
      type: 'descriptive',
      section: 'Error Handling',
      marks: 10,
      text: 'Explain why `fetch()` does not reject on HTTP 404/500 responses and show how to handle API errors reliably using `async/await`.',
      modelAnswer: 'fetch() only rejects on network failures. Always check response.ok and throw an Error with status details inside a try/catch block.',
      evaluationGuidelines: '5 marks for explaining response.ok, 5 marks for clean try/catch handling.'
    }
  ],

  // FSD101 — Full Stack Development – Project Assessment (100 marks, 10 questions)
  'EXM-405': [
    {
      id: 'exm405-q1',
      type: 'mcq',
      section: 'REST Architecture',
      marks: 8,
      text: 'Which HTTP status code is most appropriate when a POST request successfully creates a new database resource?',
      options: ['200 OK', '201 Created', '204 No Content', '409 Conflict'],
      correctAnswer: '201 Created'
    },
    {
      id: 'exm405-q2',
      type: 'mcq',
      section: 'Authentication',
      marks: 8,
      text: 'Which HTTP status code indicates the request lacks valid authentication credentials?',
      options: ['400 Bad Request', '401 Unauthorized', '403 Forbidden', '404 Not Found'],
      correctAnswer: '401 Unauthorized'
    },
    {
      id: 'exm405-q3',
      type: 'msq',
      section: 'API Security',
      marks: 10,
      text: 'Which practices harden a full-stack web API against common vulnerabilities? (Select all that apply)',
      options: [
        'Using parameterized queries / ORM bindings to prevent SQL injection',
        'Validating and sanitizing all inputs on the server side',
        'Storing plaintext user passwords in the database',
        'Enforcing role-based authorization on protected endpoints'
      ],
      correctAnswer: [
        'Using parameterized queries / ORM bindings to prevent SQL injection',
        'Validating and sanitizing all inputs on the server side',
        'Enforcing role-based authorization on protected endpoints'
      ]
    },
    {
      id: 'exm405-q4',
      type: 'msq',
      section: 'React Architecture',
      marks: 10,
      text: 'Which strategies keep a large React SPA fast and maintainable? (Select all that apply)',
      options: [
        'Code splitting routes with lazy loading',
        'Separating API/service logic from UI components',
        'Putting all app state inside a single giant component',
        'Using stable unique keys when rendering lists'
      ],
      correctAnswer: [
        'Code splitting routes with lazy loading',
        'Separating API/service logic from UI components',
        'Using stable unique keys when rendering lists'
      ]
    },
    {
      id: 'exm405-q5',
      type: 'true_false',
      section: 'HTTP Semantics',
      marks: 8,
      text: 'An HTTP `GET` request should be safe and idempotent without mutating server-side resources.',
      options: ['True', 'False'],
      correctAnswer: 'True'
    },
    {
      id: 'exm405-q6',
      type: 'true_false',
      section: 'Client Security',
      marks: 8,
      text: 'Client-side route guards alone are sufficient to enforce authorization without server-side checks.',
      options: ['True', 'False'],
      correctAnswer: 'False'
    },
    {
      id: 'exm405-q7',
      type: 'fill_blank',
      section: 'Browser Security',
      marks: 8,
      text: 'The browser security mechanism restricting cross-origin HTTP requests unless explicitly allowed by server headers is ________.',
      correctAnswer: 'CORS',
      acceptedAnswers: ['cors', 'Cross-Origin Resource Sharing'],
      placeholder: 'Enter acronym...'
    },
    {
      id: 'exm405-q8',
      type: 'descriptive',
      section: 'Database Design',
      marks: 12,
      text: 'Design a relational schema linking Users, Courses, Enrollments, and Submissions with primary and foreign keys.',
      modelAnswer: 'Users(id PK), Courses(id PK, teacher_id FK), Enrollments(id PK, user_id FK, course_id FK, batch), Submissions(id PK, assignment_id FK, student_id FK, score).',
      evaluationGuidelines: 'Award marks for normalized join tables, PK/FK integrity, and cardinality.'
    },
    {
      id: 'exm405-q9',
      type: 'descriptive',
      section: 'Testing & CI/CD',
      marks: 14,
      text: 'Outline a testing pyramid (unit, integration, end-to-end) for a full-stack examination portal and what each layer verifies.',
      modelAnswer: 'Unit tests validate pure helpers (grading, validation); integration tests verify API endpoints + DB transactions; E2E tests cover critical user journeys (login, exam attempt, publishing).',
      evaluationGuidelines: 'Award marks for clear separation, test focus, and CI execution order.'
    },
    {
      id: 'exm405-q10',
      type: 'descriptive',
      section: 'Deployment & Monitoring',
      marks: 14,
      text: 'Describe how you manage environment secrets, structured logging, and zero-downtime rollouts when deploying a production web app.',
      modelAnswer: 'Store secrets in env/secret manager (never in Git), emit structured JSON logs with correlation IDs, run health checks, and deploy via rolling or blue-green releases with rollback strategy.',
      evaluationGuidelines: 'Award marks for secrets hygiene, observability, and deployment safety.'
    }
  ],

  // PY101 — Python Programming – Programming Assessment (50 marks, 7 questions)
  'EXM-406': [
    {
      id: 'exm406-q1',
      type: 'mcq',
      section: 'Collections',
      marks: 6,
      text: 'What is the average-case time complexity of key lookup (`key in dict`) in a Python dictionary?',
      options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
      correctAnswer: 'O(1)'
    },
    {
      id: 'exm406-q2',
      type: 'mcq',
      section: 'Generators',
      marks: 6,
      text: 'Which keyword turns a regular Python function into a lazy generator?',
      options: ['return', 'yield', 'async', 'lambda'],
      correctAnswer: 'yield'
    },
    {
      id: 'exm406-q3',
      type: 'msq',
      section: 'Mutability',
      marks: 8,
      text: 'Which Python built-in types are immutable? (Select all that apply)',
      options: ['tuple', 'str', 'list', 'frozenset'],
      correctAnswer: ['tuple', 'str', 'frozenset']
    },
    {
      id: 'exm406-q4',
      type: 'true_false',
      section: 'Dictionaries',
      marks: 6,
      text: 'A Python list can be used directly as a dictionary key.',
      options: ['True', 'False'],
      correctAnswer: 'False'
    },
    {
      id: 'exm406-q5',
      type: 'fill_blank',
      section: 'File I/O',
      marks: 6,
      text: 'Using the ________ statement with `open()` guarantees the file handle is automatically closed after use.',
      correctAnswer: 'with',
      acceptedAnswers: ['WITH'],
      placeholder: 'Enter Python keyword...'
    },
    {
      id: 'exm406-q6',
      type: 'descriptive',
      section: 'Recursion',
      marks: 8,
      text: 'Explain the role of a base case in a recursive Python function and what happens if it is missing.',
      modelAnswer: 'A base case terminates recursion when the simplest subproblem is reached. Without it, recursion continues until Python raises a RecursionError.',
      evaluationGuidelines: '4 marks for base case purpose, 4 marks for stack overflow / RecursionError.'
    },
    {
      id: 'exm406-q7',
      type: 'descriptive',
      section: 'List Comprehensions',
      marks: 10,
      text: 'Compare list comprehensions vs. generator expressions in terms of memory usage and iteration behavior.',
      modelAnswer: 'List comprehensions materialize all elements eagerly in memory and support indexing/re-iteration. Generator expressions produce items lazily on demand with O(1) memory overhead and are single-pass.',
      evaluationGuidelines: '5 marks for memory comparison, 5 marks for reusability/use-case guidance.'
    }
  ],

  // JAVA101 — Java Programming – Practical Examination (50 marks, 7 questions)
  'EXM-407': [
    {
      id: 'exm407-q1',
      type: 'mcq',
      section: 'JVM Memory',
      marks: 6,
      text: 'Where are Java class metadata and method bytecode stored in Java 8 and later?',
      options: ['JVM Stack', 'Metaspace', 'Eden Space', 'PC Register'],
      correctAnswer: 'Metaspace'
    },
    {
      id: 'exm407-q2',
      type: 'mcq',
      section: 'Collections',
      marks: 6,
      text: 'Which `java.util` collection prevents duplicate elements and maintains insertion order?',
      options: ['HashSet', 'TreeSet', 'LinkedHashSet', 'ArrayList'],
      correctAnswer: 'LinkedHashSet'
    },
    {
      id: 'exm407-q3',
      type: 'msq',
      section: 'Concurrency',
      marks: 8,
      text: 'Which statements about `ConcurrentHashMap` (Java 8+) are TRUE? (Select all that apply)',
      options: [
        'It forbids null keys and null values',
        'It uses fine-grained CAS and per-bucket locking',
        'It locks the entire map on every read',
        'It is safe for concurrent multi-threaded access'
      ],
      correctAnswer: [
        'It forbids null keys and null values',
        'It uses fine-grained CAS and per-bucket locking',
        'It is safe for concurrent multi-threaded access'
      ]
    },
    {
      id: 'exm407-q4',
      type: 'true_false',
      section: 'OOP',
      marks: 6,
      text: 'In Java, a class can implement multiple interfaces while extending only one superclass.',
      options: ['True', 'False'],
      correctAnswer: 'True'
    },
    {
      id: 'exm407-q5',
      type: 'fill_blank',
      section: 'HashMap',
      marks: 6,
      text: 'When overriding `equals()` in Java, you should always override ________() to honor the hash-based collection contract.',
      correctAnswer: 'hashCode',
      acceptedAnswers: ['hashCode()', 'hashcode'],
      placeholder: 'Enter Java method...'
    },
    {
      id: 'exm407-q6',
      type: 'descriptive',
      section: 'Strings',
      marks: 8,
      text: 'Compare `String`, `StringBuilder`, and `StringBuffer` in terms of mutability and thread safety.',
      modelAnswer: 'String is immutable; StringBuilder is mutable and non-synchronized (fastest single-thread); StringBuffer is mutable and synchronized (thread-safe).',
      evaluationGuidelines: 'Award marks accurately for mutability and thread-safety differences.'
    },
    {
      id: 'exm407-q7',
      type: 'descriptive',
      section: 'OOP Design',
      marks: 10,
      text: 'Explain why preferring composition over deep inheritance hierarchies improves maintainability in enterprise Java.',
      modelAnswer: 'Composition reduces tight coupling, allows swapping behaviors at runtime (Strategy pattern), avoids fragile base-class bugs, and simplifies unit testing with mocks.',
      evaluationGuidelines: 'Award marks for coupling, flexibility, and testability points.'
    }
  ],

  // AIML101 — AI & Machine Learning – Unit Test (50 marks, 7 questions)
  'EXM-408': [
    {
      id: 'exm408-q1',
      type: 'mcq',
      section: 'Model Evaluation',
      marks: 6,
      text: 'Which evaluation metric is most informative on a heavily imbalanced binary classification dataset (e.g., 1% fraud)?',
      options: ['Accuracy alone', 'Precision-Recall / F1-Score', 'Mean Absolute Error', 'R-squared'],
      correctAnswer: 'Precision-Recall / F1-Score'
    },
    {
      id: 'exm408-q2',
      type: 'mcq',
      section: 'Learning Types',
      marks: 6,
      text: 'K-Means clustering is an example of which machine learning paradigm?',
      options: ['Supervised Learning', 'Unsupervised Learning', 'Reinforcement Learning', 'Rule-based Expert System'],
      correctAnswer: 'Unsupervised Learning'
    },
    {
      id: 'exm408-q3',
      type: 'msq',
      section: 'Regularization',
      marks: 8,
      text: 'Which techniques help reduce overfitting in machine learning models? (Select all that apply)',
      options: [
        'L1 / L2 Regularization',
        'Cross-validation and early stopping',
        'Removing all validation data',
        'Adding more representative training data'
      ],
      correctAnswer: [
        'L1 / L2 Regularization',
        'Cross-validation and early stopping',
        'Adding more representative training data'
      ]
    },
    {
      id: 'exm408-q4',
      type: 'true_false',
      section: 'Bias-Variance',
      marks: 6,
      text: 'High bias typically indicates a model is underfitting the underlying pattern in the data.',
      options: ['True', 'False'],
      correctAnswer: 'True'
    },
    {
      id: 'exm408-q5',
      type: 'fill_blank',
      section: 'Optimization',
      marks: 6,
      text: 'The iterative optimization algorithm that updates model weights opposite to the loss gradient is called gradient ________.',
      correctAnswer: 'descent',
      acceptedAnswers: ['Descent', 'gradient descent'],
      placeholder: 'Enter word...'
    },
    {
      id: 'exm408-q6',
      type: 'descriptive',
      section: 'Metrics',
      marks: 8,
      text: 'Explain the trade-off between Precision and Recall using a medical screening or spam filter example.',
      modelAnswer: 'High precision minimizes false positives; high recall minimizes false negatives. Medical screening prioritizes recall, while aggressive spam filters balance precision to avoid blocking vital emails.',
      evaluationGuidelines: '4 marks for definitions, 4 marks for clear domain example.'
    },
    {
      id: 'exm408-q7',
      type: 'descriptive',
      section: 'Validation',
      marks: 10,
      text: 'Why is k-fold cross-validation preferred over a single train/test split when evaluating models on small datasets?',
      modelAnswer: 'Single splits suffer high variance based on which samples fall into test. K-fold averages performance across k rotating folds so every observation is evaluated out-of-sample.',
      evaluationGuidelines: 'Award marks for variance reduction, full data utilization, and averaging.'
    }
  ],

  // CS101 — Cyber Security – Internal Assessment (40 marks, 6 questions)
  'EXM-409': [
    {
      id: 'exm409-q1',
      type: 'mcq',
      section: 'CIA Triad',
      marks: 6,
      text: 'Which pillar of the CIA triad ensures data is not altered by unauthorized parties in transit or at rest?',
      options: ['Confidentiality', 'Integrity', 'Availability', 'Non-repudiation'],
      correctAnswer: 'Integrity'
    },
    {
      id: 'exm409-q2',
      type: 'mcq',
      section: 'Cryptography',
      marks: 6,
      text: 'Which cryptographic approach uses a mathematically paired public key and private key?',
      options: ['Symmetric encryption', 'Asymmetric encryption', 'Plain hashing', 'Base64 encoding'],
      correctAnswer: 'Asymmetric encryption'
    },
    {
      id: 'exm409-q3',
      type: 'msq',
      section: 'Web Defense',
      marks: 8,
      text: 'Which defenses help protect web applications against OWASP Top 10 risks? (Select all that apply)',
      options: [
        'Parameterized SQL queries',
        'Multi-Factor Authentication (MFA)',
        'Hardcoding API secrets in frontend JS',
        'Output encoding to mitigate XSS'
      ],
      correctAnswer: [
        'Parameterized SQL queries',
        'Multi-Factor Authentication (MFA)',
        'Output encoding to mitigate XSS'
      ]
    },
    {
      id: 'exm409-q4',
      type: 'true_false',
      section: 'Encoding vs Encryption',
      marks: 5,
      text: 'Base64 encoding provides cryptographic confidentiality for sensitive passwords.',
      options: ['True', 'False'],
      correctAnswer: 'False'
    },
    {
      id: 'exm409-q5',
      type: 'fill_blank',
      section: 'Access Control',
      marks: 5,
      text: 'Granting users only the minimum permissions necessary to perform their job is the principle of least ________.',
      correctAnswer: 'privilege',
      acceptedAnswers: ['Privilege'],
      placeholder: 'Enter security principle...'
    },
    {
      id: 'exm409-q6',
      type: 'descriptive',
      section: 'Password Storage',
      marks: 10,
      text: 'Explain why modern systems store salted slow password hashes (e.g., bcrypt/Argon2) instead of plain SHA-256 hashes or encrypted passwords.',
      modelAnswer: 'Salts defeat rainbow tables and identical-password reuse; slow adaptive algorithms resist GPU brute-force attacks; hashing avoids reversible key compromise.',
      evaluationGuidelines: 'Award marks for salting, work factor/brute-force resistance, and irreversibility.'
    }
  ],

  // DB101 — Database Management – SQL Practical Examination (50 marks, 7 questions)
  'EXM-410': [
    {
      id: 'exm410-q1',
      type: 'mcq',
      section: 'SQL Clauses',
      marks: 6,
      text: 'Which SQL clause filters aggregated groups produced by `GROUP BY`?',
      options: ['WHERE', 'HAVING', 'ORDER BY', 'DISTINCT'],
      correctAnswer: 'HAVING'
    },
    {
      id: 'exm410-q2',
      type: 'mcq',
      section: 'Transactions',
      marks: 6,
      text: 'Which ACID property guarantees that a transaction either completes entirely or leaves no partial changes?',
      options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'],
      correctAnswer: 'Atomicity'
    },
    {
      id: 'exm410-q3',
      type: 'msq',
      section: 'Indexes',
      marks: 8,
      text: 'Which statements about relational B-Tree indexes are TRUE? (Select all that apply)',
      options: [
        'They accelerate selective WHERE lookups and JOINs',
        'They add write overhead on INSERT/UPDATE/DELETE operations',
        'Every column in a table should always be indexed individually',
        'Composite index column order matters for prefix lookups'
      ],
      correctAnswer: [
        'They accelerate selective WHERE lookups and JOINs',
        'They add write overhead on INSERT/UPDATE/DELETE operations',
        'Composite index column order matters for prefix lookups'
      ]
    },
    {
      id: 'exm410-q4',
      type: 'true_false',
      section: 'Normalization',
      marks: 6,
      text: 'Third Normal Form (3NF) eliminates transitive dependencies of non-key attributes on candidate keys.',
      options: ['True', 'False'],
      correctAnswer: 'True'
    },
    {
      id: 'exm410-q5',
      type: 'fill_blank',
      section: 'SQL Constraints',
      marks: 6,
      text: 'A ________ key enforces referential integrity by referencing the primary key of another table.',
      correctAnswer: 'foreign',
      acceptedAnswers: ['Foreign', 'foreign key'],
      placeholder: 'Enter key type...'
    },
    {
      id: 'exm410-q6',
      type: 'descriptive',
      section: 'Joins',
      marks: 8,
      text: 'Explain the difference between `INNER JOIN` and `LEFT JOIN` with a Students & Submissions example.',
      modelAnswer: 'INNER JOIN returns only students who have at least one submission. LEFT JOIN returns all students, filling submission columns with NULL for students who have not submitted yet.',
      evaluationGuidelines: '4 marks for clear conceptual contrast, 4 marks for accurate example.'
    },
    {
      id: 'exm410-q7',
      type: 'descriptive',
      section: 'Query Optimization',
      marks: 10,
      text: 'Describe three practical techniques to diagnose and speed up a slow SQL analytical query on a multi-million row table.',
      modelAnswer: 'Inspect the execution plan for full table scans, add covering/composite indexes aligned to filter and join columns, avoid SELECT *, and ensure SARGable predicates.',
      evaluationGuidelines: 'Award marks for execution plan inspection, indexing, and query rewriting.'
    }
  ]
};

/**
 * Idempotently populates `ex.questions` for existing demo examinations that
 * currently have zero questions, without touching schedules, statuses, batches,
 * totalMarks, or user-edited questions.
 */
export function hydrateDemoExamQuestions(state) {
  if (!state || !Array.isArray(state.erpExaminations)) return state;
  state.erpExaminations.forEach((ex) => {
    const hasQuestions = Array.isArray(ex.questions) && ex.questions.length > 0;
    const seeded = DEMO_EXAM_QUESTIONS[ex.id];
    if (!hasQuestions && Array.isArray(seeded) && seeded.length > 0) {
      ex.questions = JSON.parse(JSON.stringify(seeded));
      ex.mode = ex.mode || 'Online';
    }
  });
  return state;
}

export { DEMO_EXAM_QUESTIONS };
