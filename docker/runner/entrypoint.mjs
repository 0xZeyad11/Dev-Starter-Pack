import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const WORKSPACE_SRC = process.env.DP_WORKSPACE_DIR || '/workspace';
const JOB_DIR = process.env.DP_JOB_DIR || '/tmp/job';
const NODE_MODULES_DIR = process.env.DP_RUNNER_NODE_MODULES || '/runner/node_modules';
const JOB_PHASE = process.env.JOB_PHASE === 'hidden' ? 'hidden' : 'visible';
const JOB_LANGUAGE = process.env.JOB_LANGUAGE === 'cpp' ? 'cpp' : 'typescript';

function parseTscDiagnostics(output) {
  const diagnostics = [];
  const regex = /^(.+)\((\d+),(\d+)\):\s+(error|warning)\s+TS(\d+):\s+(.+)$/;
  for (const rawLine of output.split(/\r?\n/)) {
    const match = regex.exec(rawLine.trim());
    if (!match) continue;
    const [, rawFile, lineStr, colStr, severity, codeStr, message] = match;
    const normalizedFile = rawFile
      .replace(/\\/g, '/')
      .replace(/^.*\/dp-job-[^/]+\//, '')
      .replace(/^.*\/job\//, '');
    diagnostics.push({
      file: normalizedFile,
      line: Number(lineStr),
      column: Number(colStr),
      code: Number(codeStr),
      message,
      severity: severity === 'warning' ? 'warning' : 'error',
    });
  }
  return diagnostics;
}

function parseCppDiagnostics(output) {
  const diagnostics = [];
  const regex = /^(.+?):(\d+):(\d+):\s+(fatal error|error|warning|note):\s+(.+)$/;
  for (const rawLine of output.split(/\r?\n/)) {
    const match = regex.exec(rawLine.trim());
    if (!match) continue;
    const [, rawFile, lineStr, colStr, kind, message] = match;
    if (kind === 'note') continue;
    const normalizedFile = rawFile
      .replace(/\\/g, '/')
      .replace(/^.*\/dp-job-[^/]+\//, '')
      .replace(/^.*\/job\//, '');
    diagnostics.push({
      file: normalizedFile,
      line: Number(lineStr),
      column: Number(colStr),
      code: 0,
      message,
      severity: kind === 'warning' ? 'warning' : 'error',
    });
  }
  return diagnostics;
}

async function collectCppSources(dirPath) {
  const results = [];
  try {
    const entries = await fs.readdir(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      const full = path.join(dirPath, entry.name);
      if (entry.isDirectory()) {
        results.push(...(await collectCppSources(full)));
      } else if (/\.(cpp|cc|cxx)$/i.test(entry.name)) {
        results.push(full);
      }
    }
  } catch {
    // Ignore missing directory
  }
  return results;
}

function findCppCompiler() {
  for (const candidate of ['g++', 'clang++']) {
    const probe = spawnSync(candidate, ['--version'], { encoding: 'utf8', timeout: 2000 });
    if (probe.status === 0) return candidate;
  }
  return null;
}

function emitResult(payload) {
  process.stdout.write('\n__DP_RESULT_START__\n');
  process.stdout.write(JSON.stringify(payload));
  process.stdout.write('\n__DP_RESULT_END__\n');
}

async function runTypeScriptJob(startedAt) {
  const targetNodeModules = path.join(JOB_DIR, 'node_modules');
  let hasNodeModulesLink = false;
  try {
    await fs.symlink(NODE_MODULES_DIR, targetNodeModules, 'junction');
    hasNodeModulesLink = true;
  } catch {
    // Symlink creation may be disallowed on Windows without elevated privileges;
    // fall back to explicit paths mapping in tsconfig.runner.json and Vitest alias.
  }

  const tscBin = path.join(NODE_MODULES_DIR, 'typescript', 'bin', 'tsc');
  let tsconfigPath = path.join(JOB_DIR, 'tsconfig.json');
  if (!hasNodeModulesLink) {
    const runnerTsconfigPath = path.join(JOB_DIR, 'tsconfig.runner.json');
    const vitestTypes = path
      .join(NODE_MODULES_DIR, 'vitest', 'dist', 'index.d.ts')
      .replace(/\\/g, '/');
    await fs.writeFile(
      runnerTsconfigPath,
      JSON.stringify(
        {
          extends: './tsconfig.json',
          compilerOptions: {
            baseUrl: '.',
            paths: {
              vitest: [vitestTypes],
            },
          },
        },
        null,
        2,
      ),
      'utf8',
    );
    tsconfigPath = runnerTsconfigPath;
  }

  const tscRun = spawnSync(
    process.execPath,
    [tscBin, '--noEmit', '--pretty', 'false', '-p', tsconfigPath],
    {
      cwd: JOB_DIR,
      encoding: 'utf8',
      timeout: 10000,
    },
  );

  const tscCombined = `${tscRun.stdout ?? ''}\n${tscRun.stderr ?? ''}`.trim();
  const diagnostics = parseTscDiagnostics(tscCombined);
  const compilationSuccess = tscRun.status === 0;

  if (!compilationSuccess) {
    emitResult({
      compilationSuccess: false,
      compilerDiagnostics: diagnostics,
      tests: [],
      total: 0,
      passed: 0,
      failed: 0,
      executionErrors: diagnostics.length === 0 && tscCombined ? [tscCombined] : [],
      stdout: tscRun.stdout ?? '',
      stderr: tscRun.stderr ?? '',
      durationMs: Date.now() - startedAt,
    });
    return;
  }

  const testFile = path.join(JOB_DIR, 'tests', `${JOB_PHASE}.test.ts`);
  const reportFile =
    process.env.DP_REPORT_FILE || path.join(os.tmpdir(), `vitest-report-${JOB_PHASE}.json`);
  const vitestBin = path.join(NODE_MODULES_DIR, 'vitest', 'vitest.mjs');
  const vitestConfig =
    process.env.DP_VITEST_CONFIG || path.join(path.dirname(NODE_MODULES_DIR), 'vitest.config.mjs');

  const vitestRun = spawnSync(
    process.execPath,
    [
      vitestBin,
      'run',
      testFile,
      '--config',
      vitestConfig,
      '--reporter=json',
      `--outputFile=${reportFile}`,
    ],
    {
      cwd: JOB_DIR,
      encoding: 'utf8',
      timeout: 12000,
      env: {
        ...process.env,
        HOME: '/tmp',
        TMPDIR: '/tmp',
        NO_COLOR: '1',
      },
    },
  );

  const tests = [];
  const executionErrors = [];
  let passed = 0;
  let failed = 0;
  let total = 0;

  try {
    const rawReport = await fs.readFile(reportFile, 'utf8');
    const report = JSON.parse(rawReport);
    for (const suite of report.testResults ?? []) {
      if (
        suite.status === 'failed' &&
        (!suite.assertionResults || suite.assertionResults.length === 0)
      ) {
        if (suite.message) executionErrors.push(String(suite.message));
      }
      for (const assertion of suite.assertionResults ?? []) {
        const status =
          assertion.status === 'passed'
            ? 'passed'
            : assertion.status === 'skipped' || assertion.status === 'pending'
              ? 'skipped'
              : 'failed';
        total += 1;
        if (status === 'passed') passed += 1;
        if (status === 'failed') failed += 1;
        tests.push({
          name: assertion.fullName || assertion.title || 'Unnamed test',
          status,
          durationMs: typeof assertion.duration === 'number' ? assertion.duration : undefined,
          errorMessage:
            Array.isArray(assertion.failureMessages) && assertion.failureMessages.length > 0
              ? assertion.failureMessages.join('\n')
              : undefined,
        });
      }
    }
  } catch (err) {
    executionErrors.push(
      `Failed to parse Vitest JSON report: ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  emitResult({
    compilationSuccess: true,
    compilerDiagnostics: diagnostics,
    tests,
    total,
    passed,
    failed,
    executionErrors,
    stdout: vitestRun.stdout ?? '',
    stderr: vitestRun.stderr ?? '',
    durationMs: Date.now() - startedAt,
  });
}

async function runCppJob(startedAt) {
  const compiler = findCppCompiler();
  if (!compiler) {
    emitResult({
      runnerError:
        'No C++ compiler (g++ or clang++) found in execution environment. Build and run with Docker (`npm run docker:build`) or install g++ / clang++ locally.',
      compilationSuccess: false,
      compilerDiagnostics: [],
      tests: [],
      total: 0,
      passed: 0,
      failed: 0,
      executionErrors: ['No C++ compiler (g++ or clang++) available.'],
      stdout: '',
      stderr: '',
      durationMs: Date.now() - startedAt,
    });
    return;
  }

  const srcCppFiles = await collectCppSources(path.join(JOB_DIR, 'src'));
  const testCppFile = path.join(JOB_DIR, 'tests', `${JOB_PHASE}.test.cpp`);
  const ext = process.platform === 'win32' ? '.exe' : '';
  const binaryPath = path.join(os.tmpdir(), `runner-${JOB_PHASE}-${Date.now()}${ext}`);
  const reportFile =
    process.env.DP_REPORT_FILE || path.join(os.tmpdir(), `cpp-report-${JOB_PHASE}.json`);

  const compileArgs = [
    '-std=c++20',
    '-O0',
    '-Wall',
    '-Wextra',
    '-fdiagnostics-color=never',
    '-I',
    path.join(JOB_DIR, 'src'),
    '-I',
    path.join(JOB_DIR, 'tests'),
    ...srcCppFiles,
    testCppFile,
    '-o',
    binaryPath,
  ];

  const compileRun = spawnSync(compiler, compileArgs, {
    cwd: JOB_DIR,
    encoding: 'utf8',
    timeout: 12000,
  });

  const compileErrText = compileRun.error ? compileRun.error.message : '';
  const compileOutput = `${compileRun.stdout ?? ''}\n${compileRun.stderr ?? ''}\n${compileErrText}`.trim();
  const diagnostics = parseCppDiagnostics(compileOutput);

  if (compileRun.status !== 0) {
    emitResult({
      compilationSuccess: false,
      compilerDiagnostics: diagnostics,
      tests: [],
      total: 0,
      passed: 0,
      failed: 0,
      executionErrors:
        diagnostics.length === 0 && compileOutput ? [compileOutput] : compileErrText ? [compileErrText] : [],
      stdout: compileRun.stdout ?? '',
      stderr: compileRun.stderr ?? '',
      durationMs: Date.now() - startedAt,
    });
    return;
  }

  await fs.chmod(binaryPath, 0o755).catch(() => {});

  const execRun = spawnSync(binaryPath, [], {
    cwd: JOB_DIR,
    encoding: 'utf8',
    timeout: 10000,
    env: {
      ...process.env,
      DP_REPORT_FILE: reportFile,
    },
  });

  await fs.rm(binaryPath, { force: true }).catch(() => {});

  const tests = [];
  const executionErrors = [];
  let passed = 0;
  let failed = 0;
  let total = 0;

  try {
    const rawReport = await fs.readFile(reportFile, 'utf8');
    const report = JSON.parse(rawReport);
    for (const tc of report.tests ?? []) {
      const status = tc.status === 'passed' ? 'passed' : 'failed';
      total += 1;
      if (status === 'passed') passed += 1;
      if (status === 'failed') failed += 1;
      tests.push({
        name: String(tc.name || 'Unnamed test'),
        status,
        durationMs: typeof tc.durationMs === 'number' ? tc.durationMs : undefined,
        errorMessage: tc.errorMessage ? String(tc.errorMessage) : undefined,
      });
    }
  } catch (err) {
    executionErrors.push(
      `Failed to read C++ test report: ${err instanceof Error ? err.message : String(err)}`,
    );
  }

  if (execRun.error) {
    executionErrors.push(`C++ test binary execution failed: ${execRun.error.message}`);
  }
  if (execRun.signal) {
    executionErrors.push(`C++ test binary terminated with signal ${execRun.signal}.`);
  }

  emitResult({
    compilationSuccess: true,
    compilerDiagnostics: diagnostics,
    tests,
    total,
    passed,
    failed,
    executionErrors,
    stdout: execRun.stdout ?? '',
    stderr: execRun.stderr ?? '',
    durationMs: Date.now() - startedAt,
  });
}

async function main() {
  const startedAt = Date.now();
  if (path.resolve(WORKSPACE_SRC) !== path.resolve(JOB_DIR)) {
    await fs.rm(JOB_DIR, { recursive: true, force: true });
    await fs.cp(WORKSPACE_SRC, JOB_DIR, { recursive: true });
  }

  if (JOB_LANGUAGE === 'cpp') {
    await runCppJob(startedAt);
  } else {
    await runTypeScriptJob(startedAt);
  }
}

main().catch((err) => {
  emitResult({
    compilationSuccess: false,
    compilerDiagnostics: [],
    tests: [],
    total: 0,
    passed: 0,
    failed: 0,
    executionErrors: [err instanceof Error ? err.message : String(err)],
    stdout: '',
    stderr: '',
    durationMs: 0,
  });
  process.exitCode = 1;
});
