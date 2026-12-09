export function assert(cond, msg = 'Assertion failed') {
  if (!cond) {
    throw new Error(msg);
  }
}

export function assertEqual(actual, expected, msg) {
  if (actual !== expected) {
    throw new Error(
      `${msg || 'assertEqual failed'}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
    );
  }
}

export function assertDeepEqual(actual, expected, msg) {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) {
    throw new Error(`${msg || 'assertDeepEqual failed'}: expected ${b}, got ${a}`);
  }
}

export function runSuite(name, tests) {
  let passed = 0;
  for (const [label, fn] of Object.entries(tests)) {
    fn();
    passed += 1;
  }
  console.log(`[PASS] ${name}: ${passed}/${Object.keys(tests).length} tests`);
}
