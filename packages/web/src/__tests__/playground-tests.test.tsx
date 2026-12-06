import '@testing-library/jest-dom/vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FileExplorer } from '../components/playground/FileExplorer';
import { extractVisibleTestNames, ResultsPane } from '../components/playground/ResultsPane';

describe('Design Patterns Playground Test Visibility', () => {
  it('extracts test names from both TypeScript Vitest and C++ test suites', () => {
    const tsCode = `
      describe('Strategy', () => {
        it('processes credit card payment cleanly', () => {});
        test("rejects negative amounts", () => {});
      });
    `;
    const cppCode = `
      DP_TEST("CreditCardPayment returns valid result") {
        DP_ASSERT_TRUE(true);
      }
      DP_TEST("PayPalPayment rejects malformed email") {
        DP_ASSERT_TRUE(true);
      }
    `;

    expect(extractVisibleTestNames(tsCode)).toEqual([
      'processes credit card payment cleanly',
      'rejects negative amounts',
    ]);
    expect(extractVisibleTestNames(cppCode)).toEqual([
      'CreditCardPayment returns valid result',
      'PayPalPayment rejects malformed email',
    ]);
  });

  it('shows read-only visible test files in FileExplorer and opens them on click', async () => {
    const user = userEvent.setup();
    const onSelectFile = vi.fn();

    render(
      <FileExplorer
        files={[{ path: 'src/index.ts', content: 'export {};' }]}
        testFiles={[{ path: 'tests/visible.test.ts', content: 'it("works", () => {});', readOnly: true }]}
        activeFile="src/index.ts"
        starterPaths={new Set(['src/index.ts'])}
        onSelectFile={onSelectFile}
        onCreateFile={vi.fn()}
        onDeleteFile={vi.fn()}
      />,
    );

    expect(screen.getByText('Tests (Read-Only)')).toBeInTheDocument();
    const testBtn = screen.getByRole('button', { name: 'tests/visible.test.ts' });
    await user.click(testBtn);
    expect(onSelectFile).toHaveBeenCalledWith('tests/visible.test.ts');
  });

  it('lists pending visible test cases in ResultsPane before running and opens inspector', async () => {
    const user = userEvent.setup();
    const onInspect = vi.fn();

    render(
      <ResultsPane
        activeTab="tests"
        onTabChange={vi.fn()}
        executionResult={null}
        validationResult={null}
        overallScore={null}
        passedAll={null}
        attempts={[]}
        reviews={[]}
        aiConfigured={false}
        reviewing={false}
        reviewError={null}
        visibleTestPath="tests/visible.test.ts"
        visibleTestsCode={`it('processes payment', () => {});\nit('validates positive amount', () => {});`}
        onInspectVisibleTests={onInspect}
        onRequestReview={vi.fn()}
        onOpenChatExport={vi.fn()}
        onOpenChatImport={vi.fn()}
        onCopyAttemptForChat={vi.fn()}
        onJumpToLocation={vi.fn()}
        onLoadAttempt={vi.fn()}
      />,
    );

    expect(screen.getByText('processes payment')).toBeInTheDocument();
    expect(screen.getByText('validates positive amount')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Inspect tests/visible.test.ts' }));
    expect(onInspect).toHaveBeenCalledTimes(1);
  });

  it('always displays runtime executionErrors when compilation succeeds with 0/0 tests', () => {
    render(
      <ResultsPane
        activeTab="tests"
        onTabChange={vi.fn()}
        executionResult={{
          language: 'cpp',
          runnerMode: 'docker',
          compilationSuccess: true,
          compilerDiagnostics: [],
          visible: { total: 0, passed: 0, failed: 0, tests: [] },
          timedOut: false,
          executionErrors: ['C++ test binary execution failed: spawnSync /tmp/runner EACCES'],
          stdout: '',
          stderr: '',
          durationMs: 400,
        }}
        validationResult={null}
        overallScore={20}
        passedAll={false}
        attempts={[]}
        reviews={[]}
        aiConfigured={false}
        reviewing={false}
        reviewError={null}
        onRequestReview={vi.fn()}
        onOpenChatExport={vi.fn()}
        onOpenChatImport={vi.fn()}
        onCopyAttemptForChat={vi.fn()}
        onJumpToLocation={vi.fn()}
        onLoadAttempt={vi.fn()}
      />,
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'C++ test binary execution failed: spawnSync /tmp/runner EACCES',
    );
  });
});
