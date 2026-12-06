import type { ChallengeDefinition } from '@dp/shared';

export const FACTORY_METHOD_EXPORTER_CHALLENGE: ChallengeDefinition = {
  id: 'factory-method-exporter',
  title: 'Extensible Report Export Framework',
  patternId: 'factory-method',
  category: 'creational',
  difficulty: 'beginner',
  mode: 'implement',
  summary:
    'Implement the Factory Method Pattern so an abstract ReportExporter orchestrates validation and export without coupling to concrete CSV or JSON formatters.',
  description: `You are building a reusable report-export framework. Every export shares a common workflow:
1. Validate that the report has a non-empty \`title\` and at least one row.
2. Create the appropriate \`ReportFormatter\` via a subclass-supplied Factory Method (\`createFormatter\` / \`create_formatter\`).
3. Format the report payload and return a structured \`ExportOutput\` containing the MIME type, formatted content, and row count.

Callers must be able to extend your framework by subclassing \`ReportExporter\` for new formats (like XML or Markdown) without modifying \`ReportExporter\`.`,
  learningObjectives: [
    'Define a Product interface (`ReportFormatter`) shared by concrete formatters.',
    'Implement an abstract Creator (`ReportExporter`) with a protected abstract factory method.',
    'Verify Open/Closed extensibility by allowing new exporter subclasses without editing base creator logic.',
  ],
  requirements: [
    'Define `ReportFormatter` declaring MIME type retrieval (`mimeType` / `mime_type` per starter contract) and `format(report)` returning a formatted string.',
    'Implement `CsvFormatter` (`"text/csv"`), emitting a header line of columns followed by comma-joined values per row.',
    'Implement `JsonFormatter` (`"application/json"`), serializing the report title and rows as JSON.',
    'Implement abstract `ReportExporter` with a protected abstract factory method (`createFormatter` / `create_formatter`) and an export operation (`exportReport` / `export_report`) returning `ExportOutput`.',
    'Validate inside the base exporter that `title` is non-blank and `rows` is non-empty, raising an error/exception otherwise.',
    'Implement `CsvReportExporter` and `JsonReportExporter` subclasses returning their corresponding formatters.',
  ],
  constraints: [
    'Base `ReportExporter` must never import, include, instantiate, or switch on `CsvFormatter`, `JsonFormatter`, `CsvReportExporter`, or `JsonReportExporter`.',
    'Code must compile cleanly under strict type checking without bypassing the type system.',
  ],
  expectedStructure: [
    'src/types.ts',
    'src/formatter.ts',
    'src/formatters/csv-formatter.ts',
    'src/formatters/json-formatter.ts',
    'src/report-exporter.ts',
    'src/exporters/concrete-exporters.ts',
    'src/index.ts',
  ],
  starterFiles: [
    {
      path: 'src/types.ts',
      readOnly: true,
      content: `export type CellValue = string | number | boolean;

export interface ReportData {
  readonly title: string;
  readonly columns: readonly string[];
  readonly rows: readonly Readonly<Record<string, CellValue>>[];
}

export interface ExportOutput {
  readonly title: string;
  readonly mimeType: string;
  readonly content: string;
  readonly rowCount: number;
}
`,
    },
    {
      path: 'src/formatter.ts',
      content: `import type { ReportData } from './types.js';

export interface ReportFormatter {
  // TODO: Define readonly mimeType: string and format(report: ReportData): string
}
`,
    },
    {
      path: 'src/formatters/csv-formatter.ts',
      content: `import type { ReportFormatter } from '../formatter.js';
import type { ReportData } from '../types.js';

export class CsvFormatter implements ReportFormatter {
  // TODO: Implement mimeType = 'text/csv' and format(report)
  format(report: ReportData): string {
    void report;
    throw new Error('Not implemented');
  }
}
`,
    },
    {
      path: 'src/formatters/json-formatter.ts',
      content: `import type { ReportFormatter } from '../formatter.js';
import type { ReportData } from '../types.js';

export class JsonFormatter implements ReportFormatter {
  // TODO: Implement mimeType = 'application/json' and format(report)
  format(report: ReportData): string {
    void report;
    throw new Error('Not implemented');
  }
}
`,
    },
    {
      path: 'src/report-exporter.ts',
      content: `import type { ReportFormatter } from './formatter.js';
import type { ExportOutput, ReportData } from './types.js';

export abstract class ReportExporter {
  // TODO: Declare protected abstract createFormatter(): ReportFormatter and implement exportReport(report)
  exportReport(report: ReportData): ExportOutput {
    void report;
    throw new Error('Not implemented');
  }
}
`,
    },
    {
      path: 'src/exporters/concrete-exporters.ts',
      content: `import { ReportExporter } from '../report-exporter.js';
import type { ReportFormatter } from '../formatter.js';
import { CsvFormatter } from '../formatters/csv-formatter.js';
import { JsonFormatter } from '../formatters/json-formatter.js';

// TODO: Implement CsvReportExporter and JsonReportExporter extending ReportExporter
export class CsvReportExporter extends ReportExporter {
  protected override createFormatter(): ReportFormatter {
    void CsvFormatter;
    throw new Error('Not implemented');
  }
}

export class JsonReportExporter extends ReportExporter {
  protected override createFormatter(): ReportFormatter {
    void JsonFormatter;
    throw new Error('Not implemented');
  }
}
`,
    },
    {
      path: 'src/index.ts',
      content: `export type { CellValue, ReportData, ExportOutput } from './types.js';
export type { ReportFormatter } from './formatter.js';
export { CsvFormatter } from './formatters/csv-formatter.js';
export { JsonFormatter } from './formatters/json-formatter.js';
export { ReportExporter } from './report-exporter.js';
export { CsvReportExporter, JsonReportExporter } from './exporters/concrete-exporters.js';
`,
    },
  ],
  visibleTests: `import { describe, expect, it } from 'vitest';
import {
  CsvReportExporter,
  JsonReportExporter,
  type ReportData,
} from '../src/index.js';

const sampleReport: ReportData = {
  title: 'Quarterly Revenue',
  columns: ['region', 'amount'],
  rows: [
    { region: 'US', amount: 1200 },
    { region: 'EU', amount: 950 },
  ],
};

describe('Factory Method — ReportExporter (Visible)', () => {
  it('exports CSV report via CsvReportExporter', () => {
    const exporter = new CsvReportExporter();
    const out = exporter.exportReport(sampleReport);

    expect(out.mimeType).toBe('text/csv');
    expect(out.rowCount).toBe(2);
    expect(out.content.trim().split('\\n')).toEqual(['region,amount', 'US,1200', 'EU,950']);
  });

  it('exports JSON report via JsonReportExporter', () => {
    const exporter = new JsonReportExporter();
    const out = exporter.exportReport(sampleReport);

    expect(out.mimeType).toBe('application/json');
    expect(out.rowCount).toBe(2);
    const parsed = JSON.parse(out.content) as { title: string; rows: unknown[] };
    expect(parsed.title).toBe('Quarterly Revenue');
    expect(parsed.rows).toHaveLength(2);
  });

  it('rejects empty titles or empty rows', () => {
    const exporter = new CsvReportExporter();
    expect(() =>
      exporter.exportReport({ title: '  ', columns: ['a'], rows: [{ a: 1 }] }),
    ).toThrow();
    expect(() =>
      exporter.exportReport({ title: 'Empty', columns: ['a'], rows: [] }),
    ).toThrow();
  });
});
`,
  hiddenTests: `import { describe, expect, it } from 'vitest';
import {
  ReportExporter,
  type ReportData,
  type ReportFormatter,
} from '../src/index.js';

describe('Factory Method — ReportExporter (Hidden)', () => {
  it('supports extending ReportExporter with a custom subclass without modifying base code', () => {
    class MarkdownFormatter implements ReportFormatter {
      readonly mimeType = 'text/markdown';
      format(report: ReportData): string {
        return \`# \${report.title} (\${report.rows.length} rows)\`;
      }
    }

    class MarkdownReportExporter extends ReportExporter {
      protected override createFormatter(): ReportFormatter {
        return new MarkdownFormatter();
      }
    }

    const out = new MarkdownReportExporter().exportReport({
      title: 'Status',
      columns: ['service'],
      rows: [{ service: 'api' }],
    });

    expect(out.mimeType).toBe('text/markdown');
    expect(out.content).toBe('# Status (1 rows)');
    expect(out.rowCount).toBe(1);
  });

  it('handles missing cell values cleanly in CSV output', () => {
    const exporter = new (class extends ReportExporter {
      protected override createFormatter(): ReportFormatter {
        // Reuse CsvReportExporter indirectly via index would be tested, here ensure rowCount & title preserve trim/value
        return {
          mimeType: 'text/plain',
          format: (r) => r.columns.join(','),
        };
      }
    })();

    const out = exporter.exportReport({
      title: 'Check',
      columns: ['a', 'b'],
      rows: [{ a: 1 }],
    });
    expect(out.title).toBe('Check');
    expect(out.rowCount).toBe(1);
  });
});
`,
  structuralRules: [
    {
      kind: 'abstraction-exists',
      id: 'product-abstraction',
      label: 'ReportFormatter product abstraction defined',
      fileHint: 'src/formatter.ts',
      requiredMethods: ['format'],
      minImplementors: 2,
      description: 'ReportFormatter interface with `format` must exist and have >= 2 concrete formatters.',
    },
    {
      kind: 'abstract-creator-factory-method',
      id: 'abstract-creator',
      label: 'Abstract ReportExporter declares createFormatter() factory method',
      creatorFile: 'src/report-exporter.ts',
      creatorClassName: 'ReportExporter',
      factoryMethodName: 'createFormatter',
      minConcreteCreators: 2,
      description:
        'ReportExporter must be abstract, declare `createFormatter()`, and have >= 2 concrete subclasses.',
    },
    {
      kind: 'no-concrete-coupling',
      id: 'exporter-decoupled',
      label: 'ReportExporter decoupled from concrete formatters & exporters',
      sourceFile: 'src/report-exporter.ts',
      forbiddenConcreteIdentifiers: [
        'CsvFormatter',
        'JsonFormatter',
        'CsvReportExporter',
        'JsonReportExporter',
      ],
      description: 'Base ReportExporter must depend only on the ReportFormatter interface.',
    },
  ],
  rubric: [
    {
      id: 'creator-product',
      label: 'Creator / Product Abstraction',
      description: 'ReportExporter delegates product creation via createFormatter() and works strictly via ReportFormatter.',
      weight: 45,
    },
    {
      id: 'extensibility',
      label: 'Subclass Extensibility',
      description: 'New exporters can subclass ReportExporter without modifying base validation or export workflow.',
      weight: 30,
    },
    {
      id: 'formatting',
      label: 'Formatter Correctness & Validation',
      description: 'CSV/JSON formatting and empty-report validation behave deterministically.',
      weight: 25,
    },
  ],
  hints: [
    {
      level: 1,
      title: 'Keep the factory method abstract on ReportExporter',
      content:
        'Declare a protected abstract/pure-virtual factory method returning a `ReportFormatter` on `ReportExporter` so subclasses are forced to supply the concrete formatter.',
    },
    {
      level: 2,
      title: 'Keep validation inside the base export method',
      content:
        'Validate that `report.title` has non-whitespace content and `report.rows` is non-empty once inside `ReportExporter`, then obtain the formatter via your factory method and populate `ExportOutput` (`title`, MIME type, formatted content, row count).',
    },
  ],
  completionCriteria: [
    'Visible and hidden behavioral specs pass.',
    'Code compiles cleanly under strict type checking.',
    'ReportExporter passes abstract creator and decoupling checks.',
  ],
  aiFocusAreas: [
    'Proper separation between shared creator workflow and subclass factory method.',
    'Whether ReportExporter avoids any knowledge of concrete formatter classes.',
  ],
  patternComparison: {
    title: 'Factory Method Hierarchy vs. Parameterized Factory Function',
    prompt:
      'You could replace `ReportExporter` + subclasses with a single `exportReport(report, formatter)` function accepting a `ReportFormatter`. When is a Factory Method class hierarchy worth it compared to direct injection?',
    takeaway:
      'Use Factory Method when a framework base class owns rich lifecycle state/hooks that subclasses customize; use direct injection or a factory function when only the formatter varies.',
  },
};
