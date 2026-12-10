// Question bank (SEED_DATA §7). 12 MCQs (4 easy, 4 medium, 4 hard) and 2 short tasks per exam skill,
// and 6 interview questions per role family.

export type Mcq = { q: string; o: [string, string, string, string]; a: 0 | 1 | 2 | 3; d: 1 | 2 | 3 }
export type Task = { q: string; keywords: string[] }

export const EXAM_BANK: Record<string, { mcq: Mcq[]; tasks: Task[] }> = {
  React: {
    mcq: [
      {
        q: 'What does the dependency array of useEffect control?',
        o: [
          'When the effect re-runs',
          'Which props the component receives',
          'The order hooks are called in',
          'Which state variables are memoised',
        ],
        a: 0,
        d: 1,
      },
      {
        q: 'Which hook stores a value that persists across renders without causing a re-render when it changes?',
        o: ['useState', 'useRef', 'useMemo', 'useReducer'],
        a: 1,
        d: 1,
      },
      {
        q: 'Why should list items rendered with map() have a key prop?',
        o: [
          'Keys are required for CSS selectors',
          'Keys let React match items between renders',
          'Keys make items focusable',
          'Keys enable server-side rendering',
        ],
        a: 1,
        d: 1,
      },
      {
        q: 'In JSX, how do you pass a CSS class to a DOM element?',
        o: ['class="x"', 'className="x"', 'cssClass="x"', 'styleName="x"'],
        a: 1,
        d: 1,
      },
      {
        q: 'What does React.memo do to a function component?',
        o: [
          'Caches its state between unmounts',
          'Skips re-rendering when its props are shallowly equal',
          'Runs it only on the server',
          'Memoises every function defined inside it',
        ],
        a: 1,
        d: 2,
      },
      {
        q: 'Calling setCount(count + 1) twice in the same click handler, starting from 0, leaves count at:',
        o: ['2', '1', '0', 'It throws an error'],
        a: 1,
        d: 2,
      },
      {
        q: 'Which is the correct way to update state that depends on the previous state?',
        o: [
          'setCount(count++)',
          'setCount(prev => prev + 1)',
          'count = count + 1',
          'this.setState(count + 1)',
        ],
        a: 1,
        d: 2,
      },
      {
        q: 'What does useCallback return?',
        o: [
          'The result of calling the function',
          'A memoised function that keeps its identity while dependencies are unchanged',
          'A promise',
          'A ref object',
        ],
        a: 1,
        d: 2,
      },
      {
        q: 'A component re-renders on every keystroke in a sibling input. What is the most likely cause?',
        o: [
          'The input state lives in a shared parent and the component is not memoised',
          'The component uses useRef',
          'The key prop is missing on the input',
          'The component is a class component',
        ],
        a: 0,
        d: 3,
      },
      {
        q: 'What problem does a stale closure in useEffect typically cause?',
        o: [
          'The effect reads an outdated value of state or props',
          'The effect runs twice in production',
          'The component cannot unmount',
          'The DOM is updated synchronously',
        ],
        a: 0,
        d: 3,
      },
      {
        q: 'In React 18+, what does startTransition do?',
        o: [
          'Animates the next render',
          'Marks an update as non-urgent so urgent updates can interrupt it',
          'Delays rendering until data loads',
          'Batches only updates inside promises',
        ],
        a: 1,
        d: 3,
      },
      {
        q: 'Why can reading a ref value during render cause bugs?',
        o: [
          'Refs are undefined during render',
          'Mutating or reading refs during render is not tracked, so the UI can show stale values',
          'Refs force a re-render',
          'Refs only exist on class components',
        ],
        a: 1,
        d: 3,
      },
    ],
    tasks: [
      {
        q: 'A product list of 5,000 rows feels slow when a filter input changes. Describe how you would find the cause and two changes you would make.',
        keywords: ['profiler', 'memo', 'virtualis', 'debounce', 'key', 'usememo'],
      },
      {
        q: 'Write a custom hook useDebounce(value, delay) that returns the value only after it stops changing for delay ms. Explain the cleanup.',
        keywords: ['useeffect', 'settimeout', 'cleartimeout', 'return', 'usestate'],
      },
    ],
  },
  TypeScript: {
    mcq: [
      {
        q: 'What is the type of x in: const x = [1, 2, 3]?',
        o: ['number[]', '[1, 2, 3]', 'Array<any>', 'readonly number[]'],
        a: 0,
        d: 1,
      },
      {
        q: 'Which keyword declares a type that may be one of several types?',
        o: ['A union type with |', 'An intersection with &', 'The extends keyword', 'The keyof operator'],
        a: 0,
        d: 1,
      },
      {
        q: 'What does the ? after a property name in an interface mean?',
        o: [
          'The property is readonly',
          'The property is optional',
          'The property can be null only',
          'The property is private',
        ],
        a: 1,
        d: 1,
      },
      {
        q: 'Which type should you prefer over any for a value whose type you do not know yet?',
        o: ['object', 'never', 'unknown', 'void'],
        a: 2,
        d: 1,
      },
      {
        q: 'What does keyof { a: string; b: number } produce?',
        o: ['string | number', '"a" | "b"', '["a", "b"]', 'object'],
        a: 1,
        d: 2,
      },
      {
        q: 'What does Partial<User> do?',
        o: [
          'Makes every property of User optional',
          'Removes optional properties',
          'Picks the first property',
          'Makes every property readonly',
        ],
        a: 0,
        d: 2,
      },
      {
        q: 'How do you narrow a value of type string | number to string inside an if block?',
        o: ['if (typeof v === "string")', 'if (v instanceof String)', 'if (v as string)', 'if (v is string)'],
        a: 0,
        d: 2,
      },
      {
        q: 'What does "as const" do to an object literal?',
        o: [
          'Freezes it at runtime',
          'Infers literal, readonly types for its properties',
          'Converts it to a class',
          'Removes its type',
        ],
        a: 1,
        d: 2,
      },
      {
        q: 'In a discriminated union, what makes exhaustive checking possible in a switch?',
        o: [
          'Assigning the value to a variable of type never in the default branch',
          'Using any in the default branch',
          'Adding a try/catch',
          'Using optional chaining',
        ],
        a: 0,
        d: 3,
      },
      {
        q: 'What does the conditional type T extends string ? "s" : "o" evaluate to for T = string | number?',
        o: ['"s"', '"o"', '"s" | "o"', 'never'],
        a: 2,
        d: 3,
      },
      {
        q: 'Which utility type extracts the resolved type of a Promise-returning function F?',
        o: ['ReturnType<F>', 'Awaited<ReturnType<F>>', 'Parameters<F>', 'InstanceType<F>'],
        a: 1,
        d: 3,
      },
      {
        q: 'Why is a type predicate (v is Foo) useful on a function?',
        o: [
          'It changes the runtime type of v',
          'It lets callers narrow v to Foo when the function returns true',
          'It makes v readonly',
          'It enables decorators',
        ],
        a: 1,
        d: 3,
      },
    ],
    tasks: [
      {
        q: 'Write a generic function groupBy<T, K extends string>(items: T[], key: (t: T) => K) that returns Record<K, T[]>. Explain the types.',
        keywords: ['generic', 'record', 'reduce', 'extends', 'return'],
      },
      {
        q: 'An API returns { status: "ok", data } or { status: "error", message }. Model it as a type and show how a caller handles both cases safely.',
        keywords: ['union', 'status', 'narrow', 'switch', 'never'],
      },
    ],
  },
  'Node.js': {
    mcq: [
      {
        q: 'Which module system does a .mjs file use?',
        o: ['CommonJS', 'ES modules', 'AMD', 'UMD'],
        a: 1,
        d: 1,
      },
      {
        q: 'What does npm ci do differently from npm install?',
        o: [
          'Installs exactly from the lockfile and fails if it disagrees with package.json',
          'Upgrades all packages',
          'Skips devDependencies always',
          'Installs globally',
        ],
        a: 0,
        d: 1,
      },
      {
        q: 'Which global object holds environment variables in Node.js?',
        o: ['window.env', 'process.env', 'global.vars', 'os.env'],
        a: 1,
        d: 1,
      },
      {
        q: 'What does the fs/promises readFile function return?',
        o: [
          'A Buffer synchronously',
          'A Promise that resolves to the file contents',
          'A stream',
          'Nothing; it uses a callback',
        ],
        a: 1,
        d: 1,
      },
      {
        q: 'Why is a long synchronous loop in a request handler a problem in Node.js?',
        o: [
          'It leaks memory',
          'It blocks the event loop so no other request is served',
          'It disables garbage collection',
          'It crashes the process',
        ],
        a: 1,
        d: 2,
      },
      {
        q: 'Which runs first: a resolved Promise callback or a setTimeout(fn, 0) callback?',
        o: [
          'setTimeout callback',
          'The Promise callback (microtask)',
          'They run in random order',
          'Both at the same time',
        ],
        a: 1,
        d: 2,
      },
      {
        q: 'What is the main benefit of streaming a large file to an HTTP response instead of reading it fully first?',
        o: [
          'Lower memory use and faster first byte',
          'It encrypts the file',
          'It compresses automatically',
          'It avoids HTTP headers',
        ],
        a: 0,
        d: 2,
      },
      {
        q: 'Which status code should an API return when a request body fails validation?',
        o: ['200', '302', '400 or 422', '500'],
        a: 2,
        d: 2,
      },
      {
        q: 'What does the cluster module or running several processes behind a load balancer solve?',
        o: ['Using more than one CPU core', 'Reducing package size', 'Type checking', 'Faster npm installs'],
        a: 0,
        d: 3,
      },
      {
        q: 'An unhandled promise rejection in recent Node.js versions by default:',
        o: [
          'Is silently ignored',
          'Terminates the process',
          'Retries the promise',
          'Logs a warning and continues forever',
        ],
        a: 1,
        d: 3,
      },
      {
        q: 'What is backpressure in Node.js streams?',
        o: [
          'Slowing a fast writer when the reader cannot keep up',
          'A type of HTTP error',
          'Compression of buffers',
          'Retrying failed writes',
        ],
        a: 0,
        d: 3,
      },
      {
        q: 'Which approach keeps a secret like a database password out of source control?',
        o: [
          'Hard-code it in config.js',
          'Read it from an environment variable or secrets manager',
          'Put it in package.json',
          'Commit it in a .env file',
        ],
        a: 1,
        d: 3,
      },
    ],
    tasks: [
      {
        q: 'Your Express API slows down under load and CPU sits at 100% on one core. Describe how you would find the cause and fix it.',
        keywords: ['profile', 'event loop', 'async', 'worker', 'cluster', 'cache'],
      },
      {
        q: 'Write a function that retries an async call up to 3 times with exponential backoff. Explain when you would not retry.',
        keywords: ['async', 'await', 'settimeout', 'retry', 'catch', 'idempotent'],
      },
    ],
  },
  Go: {
    mcq: [
      {
        q: 'How do you declare and initialise a variable x to 5 inside a function in Go?',
        o: ['let x = 5', 'x := 5', 'var x == 5', 'x = int(5) only'],
        a: 1,
        d: 1,
      },
      {
        q: 'How does Go signal an error from a function?',
        o: [
          'Exceptions with try/catch',
          'Returning an error value, usually as the last result',
          'Global errno',
          'Panicking every time',
        ],
        a: 1,
        d: 1,
      },
      {
        q: 'What does the defer keyword do?',
        o: [
          'Runs a call when the surrounding function returns',
          'Runs a call in a new goroutine',
          'Delays compilation',
          'Marks a function as deprecated',
        ],
        a: 0,
        d: 1,
      },
      { q: 'Which keyword starts a goroutine?', o: ['async', 'go', 'spawn', 'thread'], a: 1, d: 1 },
      {
        q: 'What happens when you send on an unbuffered channel with no receiver ready?',
        o: [
          'The send blocks until a receiver is ready',
          'The value is dropped',
          'It panics',
          'It returns false',
        ],
        a: 0,
        d: 2,
      },
      {
        q: 'Which type do you use to wait for a group of goroutines to finish?',
        o: ['sync.Mutex', 'sync.WaitGroup', 'context.Context', 'time.Ticker'],
        a: 1,
        d: 2,
      },
      {
        q: 'What is the zero value of a map declared with var m map[string]int?',
        o: [
          'An empty usable map',
          'nil, and writing to it panics',
          'A map with one key',
          'It does not compile',
        ],
        a: 1,
        d: 2,
      },
      {
        q: 'How does a type satisfy an interface in Go?',
        o: [
          'By declaring implements',
          'By having all the interface methods; no declaration needed',
          'By embedding the interface',
          'By registering it at init',
        ],
        a: 1,
        d: 2,
      },
      {
        q: 'What does context.WithTimeout give you?',
        o: [
          'A context that is cancelled after a duration, so work can stop',
          'A faster scheduler',
          'A retry policy',
          'A mutex with a timeout',
        ],
        a: 0,
        d: 3,
      },
      {
        q: 'Two goroutines increment the same int without synchronisation. What is the result?',
        o: [
          'Always correct',
          'A data race with an unpredictable result',
          'A compile error',
          'Automatic locking',
        ],
        a: 1,
        d: 3,
      },
      {
        q: "Why might appending to a slice inside a function not change the caller's slice length?",
        o: [
          'Slices are copied by value as a header; the new length is local unless returned',
          'append is not allowed in functions',
          'Slices are immutable',
          'Go garbage-collects the new element',
        ],
        a: 0,
        d: 3,
      },
      {
        q: 'Which statement waits on several channel operations and proceeds with whichever is ready?',
        o: ['switch', 'select', 'for range', 'wait'],
        a: 1,
        d: 3,
      },
    ],
    tasks: [
      {
        q: 'Write a function that fetches 20 URLs concurrently with at most 5 in flight, and collects errors. Describe the approach.',
        keywords: ['goroutine', 'channel', 'waitgroup', 'semaphore', 'error', 'context'],
      },
      {
        q: 'A payments ledger must never double-apply a transaction when a client retries. Describe how you would design the Go service and database writes.',
        keywords: ['idempotency', 'transaction', 'unique', 'key', 'retry', 'lock'],
      },
    ],
  },
  SQL: {
    mcq: [
      {
        q: 'Which clause filters rows before grouping?',
        o: ['HAVING', 'WHERE', 'ORDER BY', 'LIMIT'],
        a: 1,
        d: 1,
      },
      {
        q: 'Which join returns only rows with matching keys in both tables?',
        o: ['LEFT JOIN', 'INNER JOIN', 'FULL OUTER JOIN', 'CROSS JOIN'],
        a: 1,
        d: 1,
      },
      {
        q: 'What does COUNT(*) count?',
        o: ['Non-null values in the first column', 'All rows in the group', 'Distinct rows only', 'Columns'],
        a: 1,
        d: 1,
      },
      {
        q: 'Which keyword removes duplicate rows from a result?',
        o: ['UNIQUE', 'DISTINCT', 'GROUP', 'ONLY'],
        a: 1,
        d: 1,
      },
      {
        q: 'Which clause filters groups after aggregation?',
        o: ['WHERE', 'HAVING', 'ON', 'FILTER BY'],
        a: 1,
        d: 2,
      },
      {
        q: 'A LEFT JOIN from stores to sales returns NULL sales columns for some stores. What does that mean?',
        o: [
          'Those stores have no matching sales rows',
          'The join is broken',
          'The sales table is empty',
          'NULL means zero sales of value 0',
        ],
        a: 0,
        d: 2,
      },
      {
        q: 'What does an index on a column usually speed up?',
        o: ['Inserts', 'Lookups and filters on that column', 'Schema changes', 'Backups'],
        a: 1,
        d: 2,
      },
      {
        q: 'What is the result of NULL = NULL in SQL?',
        o: ['TRUE', 'FALSE', 'UNKNOWN (NULL)', 'An error'],
        a: 2,
        d: 2,
      },
      {
        q: 'Which window function gives each row its position within a partition, with ties sharing a rank and gaps after?',
        o: ['ROW_NUMBER()', 'RANK()', 'DENSE_RANK()', 'NTILE()'],
        a: 1,
        d: 3,
      },
      {
        q: 'What does SUM(sales) OVER (PARTITION BY store ORDER BY day) compute?',
        o: [
          'Total sales per store on one row',
          'A running total of sales per store by day',
          'The average per day',
          'Sales of the previous day',
        ],
        a: 1,
        d: 3,
      },
      {
        q: 'Which isolation problem lets a transaction read data another transaction has not committed?',
        o: ['Phantom read', 'Dirty read', 'Lost update', 'Deadlock'],
        a: 1,
        d: 3,
      },
      {
        q: 'A query uses WHERE LOWER(email) = $1 and ignores the index on email. Why?',
        o: [
          'Indexes do not work on text',
          'Applying a function to the column prevents using a plain index on it',
          'LOWER is slow',
          'Parameters disable indexes',
        ],
        a: 1,
        d: 3,
      },
    ],
    tasks: [
      {
        q: 'Tables orders(id, store_id, ordered_at, amount) and stores(id, city). Write a query for the top 3 stores by revenue in each city for last month.',
        keywords: ['join', 'sum', 'group by', 'rank', 'partition', 'where'],
      },
      {
        q: 'A daily stock report takes 9 minutes. Describe how you would find why and make it faster.',
        keywords: ['explain', 'index', 'plan', 'aggregate', 'partition', 'materialized'],
      },
    ],
  },
  Python: {
    mcq: [
      { q: 'What is the output of len("miyo")?', o: ['3', '4', '5', 'An error'], a: 1, d: 1 },
      { q: 'Which data type is immutable?', o: ['list', 'dict', 'tuple', 'set'], a: 2, d: 1 },
      {
        q: 'How do you open a file so it is closed automatically?',
        o: ['open(f).close()', 'with open(f) as fh:', 'file(f)', 'try open(f)'],
        a: 1,
        d: 1,
      },
      {
        q: 'What does [x * 2 for x in range(3)] produce?',
        o: ['[0, 2, 4]', '[2, 4, 6]', '[0, 1, 2]', '(0, 2, 4)'],
        a: 0,
        d: 1,
      },
      {
        q: 'What is the risk of def f(items=[]):?',
        o: [
          'None; it is the standard style',
          'The default list is shared between calls',
          'It raises SyntaxError',
          'items becomes a tuple',
        ],
        a: 1,
        d: 2,
      },
      {
        q: 'In pandas, which method groups rows and aggregates them?',
        o: ['df.merge()', 'df.groupby().agg()', 'df.pivot_longer()', 'df.reduce()'],
        a: 1,
        d: 2,
      },
      {
        q: 'What does a generator function use instead of return to produce values lazily?',
        o: ['emit', 'yield', 'async', 'next'],
        a: 1,
        d: 2,
      },
      {
        q: 'Which statement about dict key lookup is true?',
        o: ['It is O(n) on average', 'It is O(1) on average', 'Keys must be strings', 'Keys can be lists'],
        a: 1,
        d: 2,
      },
      {
        q: 'Why does CPU-bound work not speed up with threads in CPython?',
        o: [
          'Threads are not supported',
          'The global interpreter lock lets one thread run Python bytecode at a time',
          'Threads use too much memory',
          'Python compiles threads away',
        ],
        a: 1,
        d: 3,
      },
      {
        q: 'What does @functools.lru_cache do?',
        o: [
          'Logs function calls',
          'Memoises results for repeated arguments',
          'Runs the function in a thread',
          'Retries on failure',
        ],
        a: 1,
        d: 3,
      },
      {
        q: 'In pandas, why is df.apply(row_func, axis=1) often slow on large frames?',
        o: [
          'It runs Python code per row instead of vectorised operations',
          'It copies the frame to disk',
          'It sorts the frame first',
          'It disables indexes',
        ],
        a: 0,
        d: 3,
      },
      {
        q: 'What does "is" compare in Python?',
        o: ['Values', 'Object identity', 'Types only', 'Hashes'],
        a: 1,
        d: 3,
      },
    ],
    tasks: [
      {
        q: 'You get a 2 GB CSV of daily sales per store. Describe how you would compute weekly revenue per store without running out of memory.',
        keywords: ['chunk', 'pandas', 'groupby', 'dtype', 'stream', 'parquet'],
      },
      {
        q: 'Write a function that returns the n most common words in a text, ignoring case and punctuation. Explain your choice of data structure.',
        keywords: ['counter', 'lower', 'split', 'most_common', 'regex', 'dict'],
      },
    ],
  },
  AWS: {
    mcq: [
      {
        q: 'Which AWS service stores objects such as images and backups?',
        o: ['EC2', 'S3', 'RDS', 'Lambda'],
        a: 1,
        d: 1,
      },
      {
        q: 'What is an IAM role mainly used for?',
        o: [
          'Billing alerts',
          'Granting temporary permissions to services or users without long-lived keys',
          'DNS routing',
          'Storing logs',
        ],
        a: 1,
        d: 1,
      },
      {
        q: 'Which service gives managed relational databases?',
        o: ['DynamoDB', 'RDS', 'S3', 'SQS'],
        a: 1,
        d: 1,
      },
      {
        q: 'What does an Availability Zone represent?',
        o: [
          'A billing account',
          'One or more isolated data centres within a region',
          'A VPC subnet type',
          'A content delivery edge',
        ],
        a: 1,
        d: 1,
      },
      {
        q: 'Which design makes a web tier resilient to one AZ failing?',
        o: [
          'One large instance',
          'Instances in at least two AZs behind a load balancer',
          'A bigger EBS volume',
          'Two regions with no load balancer',
        ],
        a: 1,
        d: 2,
      },
      {
        q: 'What is the main use of an SQS queue between two services?',
        o: [
          'Decoupling and buffering work so producers and consumers scale independently',
          'Storing files',
          'Running containers',
          'Encrypting traffic',
        ],
        a: 0,
        d: 2,
      },
      {
        q: 'Which pricing option usually lowers cost most for steady, always-on compute you commit to for 1 to 3 years?',
        o: ['On-Demand', 'Savings Plans or Reserved Instances', 'Spot only', 'Dedicated hosts always'],
        a: 1,
        d: 2,
      },
      {
        q: 'A private subnet instance needs to download OS updates from the internet. What do you add?',
        o: [
          'An internet gateway attached to the instance',
          'A NAT gateway in a public subnet and a route to it',
          'A public IP on the instance only',
          'An S3 endpoint',
        ],
        a: 1,
        d: 2,
      },
      {
        q: 'Which is the least-privilege way for a Lambda function to read one S3 bucket?',
        o: [
          'Attach AdministratorAccess',
          'An execution role with s3:GetObject on that bucket ARN',
          'Hard-code access keys in the code',
          'Make the bucket public',
        ],
        a: 1,
        d: 3,
      },
      {
        q: 'Your cloud bill doubled with flat traffic. Which is the fastest first step?',
        o: [
          'Delete random resources',
          'Use Cost Explorer grouped by service and usage type to find the change',
          'Move to another region',
          'Turn off CloudTrail',
        ],
        a: 1,
        d: 3,
      },
      {
        q: 'What does S3 lifecycle configuration help with?',
        o: [
          'Moving or expiring objects by age to cut storage cost',
          'Encrypting buckets',
          'Replicating IAM users',
          'Load balancing',
        ],
        a: 0,
        d: 3,
      },
      {
        q: 'Which pattern protects a database from a traffic spike of repeated identical reads?',
        o: [
          'Scale storage',
          'Add a cache such as ElastiCache in front of hot reads',
          'Disable backups',
          'Use larger EBS volumes',
        ],
        a: 1,
        d: 3,
      },
    ],
    tasks: [
      {
        q: 'Design a setup for a web app that must survive one Availability Zone going down. Name the services and how traffic flows.',
        keywords: ['load balancer', 'multi-az', 'auto scaling', 'rds', 'subnet', 'health check'],
      },
      {
        q: 'The monthly AWS bill grew 40% while traffic stayed flat. Describe how you would find the cause and three ways to cut it.',
        keywords: ['cost explorer', 'tags', 'reserved', 'savings plan', 'rightsizing', 'lifecycle'],
      },
    ],
  },
  Kubernetes: {
    mcq: [
      {
        q: 'What is the smallest deployable unit in Kubernetes?',
        o: ['Container', 'Pod', 'Node', 'Service'],
        a: 1,
        d: 1,
      },
      {
        q: 'Which object keeps a set number of identical pods running and handles rolling updates?',
        o: ['Deployment', 'ConfigMap', 'Ingress', 'Namespace'],
        a: 0,
        d: 1,
      },
      {
        q: 'Which command lists pods in the current namespace?',
        o: ['kubectl get pods', 'kubectl list pods', 'kubectl pods', 'kubectl show pods'],
        a: 0,
        d: 1,
      },
      {
        q: 'What does a Service of type ClusterIP provide?',
        o: [
          'A stable internal address for a set of pods',
          'A public load balancer',
          'Persistent storage',
          'A cron schedule',
        ],
        a: 0,
        d: 1,
      },
      {
        q: 'A pod shows CrashLoopBackOff. What is the first thing to check?',
        o: [
          'kubectl logs for the container, including --previous',
          'The cluster DNS',
          'Node disk size',
          'The Ingress class',
        ],
        a: 0,
        d: 2,
      },
      {
        q: 'What is the difference between a readiness probe and a liveness probe?',
        o: [
          'Readiness controls traffic; liveness restarts a stuck container',
          'They are the same',
          'Liveness controls traffic; readiness restarts',
          'Readiness is only for jobs',
        ],
        a: 0,
        d: 2,
      },
      {
        q: 'Where should you store a database password used by a pod?',
        o: [
          'In the image',
          'In a Secret mounted or injected as an env var',
          'In a ConfigMap in plain text',
          'In the pod name',
        ],
        a: 1,
        d: 2,
      },
      {
        q: 'What do resource requests influence?',
        o: [
          'Pod scheduling onto nodes with enough capacity',
          'Image pull speed',
          'DNS names',
          'Log retention',
        ],
        a: 0,
        d: 2,
      },
      {
        q: 'Pods get OOMKilled under load. Which change addresses the root cause most directly?',
        o: [
          'Delete the namespace',
          'Profile memory use and set memory requests and limits to match, or fix the leak',
          'Add more replicas only',
          'Remove the liveness probe',
        ],
        a: 1,
        d: 3,
      },
      {
        q: 'What does a HorizontalPodAutoscaler scale on by default?',
        o: ['Disk usage', 'CPU utilisation relative to requests', 'Number of nodes', 'Network policies'],
        a: 1,
        d: 3,
      },
      {
        q: 'How do you achieve a zero-downtime rollout of a Deployment?',
        o: [
          'Recreate strategy',
          'RollingUpdate with readiness probes and maxUnavailable set to 0',
          'Scale to zero first',
          'Delete old pods manually',
        ],
        a: 1,
        d: 3,
      },
      {
        q: 'What does a PodDisruptionBudget protect against?',
        o: [
          'Too many pods being evicted at once during voluntary disruptions like node drains',
          'Image vulnerabilities',
          'Network outages',
          'Etcd corruption',
        ],
        a: 0,
        d: 3,
      },
    ],
    tasks: [
      {
        q: 'A service has 5% failed requests during every deploy. Describe what you would check and change in the Deployment and probes.',
        keywords: ['readiness', 'rolling', 'maxunavailable', 'prestop', 'graceful', 'probe'],
      },
      {
        q: 'Describe how you would move a team from weekly manual releases to many deploys a day on Kubernetes.',
        keywords: ['ci', 'pipeline', 'gitops', 'canary', 'rollback', 'automated'],
      },
    ],
  },
}

export const INTERVIEW_BANK: Record<string, string[]> = {
  ENGINEERING: [
    'Walk us through a feature you shipped recently. What was your part and what did you measure after release?',
    'Tell us about a production bug you found and fixed. How did you find the root cause?',
    'Describe a technical trade-off you made under time pressure. What would you change now?',
    "How do you review a teammate's pull request? Give a recent example.",
    'Tell us about a time you made a slow page or service faster. What numbers changed?',
    'How do you decide what to test and what not to test?',
  ],
  DATA: [
    'Tell us about an analysis that changed a business decision. What was the decision?',
    'Describe how you check that a dataset is correct before you trust it.',
    'Walk us through a dashboard you built. Who used it and what did they do with it?',
    "Tell us about a time your numbers disagreed with someone else's. How did you resolve it?",
    'Describe a pipeline or query you made faster. What did you measure?',
    'How do you explain a statistical result to someone without a data background?',
  ],
  DESIGN: [
    'Walk us through a project from research to shipped screens. What did research change?',
    'Tell us about a design decision you defended with evidence.',
    'Describe how you work with engineers when a design is hard to build.',
    'Tell us about a usability test that surprised you.',
    'How do you keep a design system consistent across teams?',
    'Describe a design you would redo now, and why.',
  ],
  PRODUCT: [
    'Tell us about a product decision you made with incomplete data.',
    'Describe how you prioritised a roadmap with more requests than capacity.',
    'Walk us through a launch that did not go to plan. What did you learn?',
    'How do you decide a feature is done?',
    'Tell us about a metric you moved and how.',
    'Describe how you handle disagreement with engineering on scope.',
  ],
  QA: [
    'Describe the test suite you are proudest of. What does it catch?',
    'Tell us about a bug that reached production despite tests. What changed after?',
    'How do you decide which tests to automate first?',
    'Walk us through how you deal with flaky tests.',
    'Describe how you test an API end to end.',
    'Tell us how you work with developers when you find a serious bug late.',
  ],
  DEVOPS: [
    'Walk us through an outage you handled. What was the root cause and what did you change?',
    'Describe how you made deploys faster or safer. What numbers changed?',
    'Tell us about a cloud cost you reduced and how.',
    'How do you design alerting so the on-call team is not flooded?',
    'Describe your approach to infrastructure as code reviews.',
    'Tell us about a migration you led and how you avoided downtime.',
  ],
  HEALTHCARE: [
    'Tell us about a study or dataset you managed from start to lock.',
    'Describe how you handle a data query from a site that keeps coming back.',
    'How do you make sure patient data stays private in your daily work?',
    'Tell us about a deadline you met under audit pressure.',
    'Describe a process you improved and the result.',
    'How do you train a new coordinator on your team?',
  ],
  OPERATIONS: [
    'Tell us about a shift or operation you ran. What numbers did you track?',
    'Describe a time you improved accuracy or speed on the floor.',
    'How do you handle a team member who keeps missing targets?',
    'Tell us about a safety issue you dealt with.',
    'Describe how you plan for a peak day with fewer people than you need.',
    'Tell us about a system you rolled out to a team that resisted it.',
  ],
  LANGUAGE: [
    'Tell us about a localisation project you delivered on a tight schedule.',
    'Describe how you check translation quality at scale.',
    'How do you handle terms that have no direct equivalent?',
    'Tell us about a vendor or translator you had to manage closely.',
    'Describe a process change that cut turnaround time.',
    'How do you handle a client who disputes a translation?',
  ],
  OTHER: [
    'Tell us about a piece of work you are proud of and why.',
    'Describe a problem you solved recently and how.',
    'Tell us about a time you disagreed with your manager.',
    'How do you plan your week?',
    'Describe something you learned in the last six months.',
    'Tell us about a mistake you made and what you changed after.',
  ],
}
