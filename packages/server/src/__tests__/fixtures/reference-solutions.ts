import type { ChallengeFile } from '@dp/shared';

export const STRATEGY_PAYMENT_SOLUTION: ChallengeFile[] = [
  {
    path: 'src/types.ts',
    content: `export interface PaymentRequest {
  readonly amount: number;
  readonly currency: string;
  readonly metadata?: Readonly<Record<string, string>>;
}

export interface PaymentResult {
  readonly success: boolean;
  readonly method: string;
  readonly amount: number;
  readonly currency: string;
  readonly transactionId: string;
  readonly message: string;
}
`,
  },
  {
    path: 'src/payment-strategy.ts',
    content: `import type { PaymentRequest, PaymentResult } from './types.js';

export interface PaymentStrategy {
  readonly methodName: string;
  pay(request: PaymentRequest): PaymentResult;
}
`,
  },
  {
    path: 'src/strategies/credit-card-payment.ts',
    content: `import type { PaymentStrategy } from '../payment-strategy.js';
import type { PaymentRequest, PaymentResult } from '../types.js';

export interface CreditCardConfig {
  readonly cardNumber: string;
  readonly cardHolder: string;
}

export class CreditCardPayment implements PaymentStrategy {
  readonly methodName = 'credit-card';

  constructor(private readonly config: CreditCardConfig) {}

  pay(request: PaymentRequest): PaymentResult {
    const digits = this.config.cardNumber.replace(/[\\s-]/g, '');
    if (!/^\\d{12,19}$/.test(digits)) {
      throw new Error('Invalid credit card number');
    }
    if (this.config.cardHolder.trim().length === 0) {
      throw new Error('Card holder name is required');
    }
    const last4 = digits.slice(-4);
    return {
      success: true,
      method: this.methodName,
      amount: request.amount,
      currency: request.currency,
      transactionId: \`cc-\${last4}-\${Math.round(request.amount * 100)}\`,
      message: \`Charged \${request.amount} \${request.currency} to card ending in \${last4}\`,
    };
  }
}
`,
  },
  {
    path: 'src/strategies/paypal-payment.ts',
    content: `import type { PaymentStrategy } from '../payment-strategy.js';
import type { PaymentRequest, PaymentResult } from '../types.js';

export interface PayPalConfig {
  readonly email: string;
}

export class PayPalPayment implements PaymentStrategy {
  readonly methodName = 'paypal';

  constructor(private readonly config: PayPalConfig) {}

  pay(request: PaymentRequest): PaymentResult {
    const email = this.config.email.trim();
    const parts = email.split('@');
    if (parts.length !== 2 || !parts[0] || !parts[1] || !parts[1].includes('.')) {
      throw new Error('Invalid PayPal email address');
    }
    return {
      success: true,
      method: this.methodName,
      amount: request.amount,
      currency: request.currency,
      transactionId: \`pp-\${Math.round(request.amount * 100)}\`,
      message: \`Charged \${request.amount} \${request.currency} via PayPal (\${email})\`,
    };
  }
}
`,
  },
  {
    path: 'src/payment-processor.ts',
    content: `import type { PaymentStrategy } from './payment-strategy.js';
import type { PaymentRequest, PaymentResult } from './types.js';

export class PaymentProcessor {
  private strategy: PaymentStrategy;

  constructor(strategy: PaymentStrategy) {
    this.strategy = strategy;
  }

  setStrategy(strategy: PaymentStrategy): void {
    this.strategy = strategy;
  }

  process(request: PaymentRequest): PaymentResult {
    if (!Number.isFinite(request.amount) || request.amount <= 0) {
      throw new Error('Payment amount must be a finite positive number');
    }
    const normalizedCurrency = request.currency.trim().toUpperCase();
    if (!/^[A-Z]{3}$/.test(normalizedCurrency)) {
      throw new Error('Currency must be a valid 3-letter ISO code');
    }
    return this.strategy.pay({
      amount: request.amount,
      currency: normalizedCurrency,
      metadata: request.metadata,
    });
  }
}
`,
  },
  {
    path: 'src/index.ts',
    content: `export type { PaymentRequest, PaymentResult } from './types.js';
export type { PaymentStrategy } from './payment-strategy.js';
export { CreditCardPayment } from './strategies/credit-card-payment.js';
export type { CreditCardConfig } from './strategies/credit-card-payment.js';
export { PayPalPayment } from './strategies/paypal-payment.js';
export type { PayPalConfig } from './strategies/paypal-payment.js';
export { PaymentProcessor } from './payment-processor.js';
`,
  },
];

export const OBSERVER_MARKET_FEED_SOLUTION: ChallengeFile[] = [
  {
    path: 'src/types.ts',
    content: `export interface PriceTick {
  readonly symbol: string;
  readonly price: number;
  readonly timestamp: number;
}

export interface PublishReport {
  readonly delivered: number;
  readonly failed: number;
  readonly errors: readonly string[];
}
`,
  },
  {
    path: 'src/contracts.ts',
    content: `import type { PriceTick, PublishReport } from './types.js';

export interface MarketObserver {
  onTick(tick: PriceTick): void;
}

export interface MarketSubject {
  subscribe(observer: MarketObserver): void;
  unsubscribe(observer: MarketObserver): void;
  publish(tick: PriceTick): PublishReport;
}
`,
  },
  {
    path: 'src/market-feed.ts',
    content: `import type { MarketObserver, MarketSubject } from './contracts.js';
import type { PriceTick, PublishReport } from './types.js';

export class MarketFeed implements MarketSubject {
  private readonly observers = new Set<MarketObserver>();

  subscribe(observer: MarketObserver): void {
    this.observers.add(observer);
  }

  unsubscribe(observer: MarketObserver): void {
    this.observers.delete(observer);
  }

  publish(tick: PriceTick): PublishReport {
    if (tick.symbol.trim().length === 0) {
      throw new Error('Tick symbol is required');
    }
    if (!Number.isFinite(tick.price) || tick.price <= 0) {
      throw new Error('Tick price must be positive and finite');
    }

    let delivered = 0;
    let failed = 0;
    const errors: string[] = [];

    for (const observer of [...this.observers]) {
      try {
        observer.onTick(tick);
        delivered += 1;
      } catch (err) {
        failed += 1;
        errors.push(err instanceof Error ? err.message : String(err));
      }
    }

    return { delivered, failed, errors };
  }
}
`,
  },
  {
    path: 'src/observers/price-alert-observer.ts',
    content: `import type { MarketObserver } from '../contracts.js';
import type { PriceTick } from '../types.js';

export class PriceAlertObserver implements MarketObserver {
  private readonly alerts: PriceTick[] = [];

  constructor(
    private readonly symbol: string,
    private readonly threshold: number,
  ) {}

  getAlerts(): readonly PriceTick[] {
    return [...this.alerts];
  }

  onTick(tick: PriceTick): void {
    if (tick.symbol.toUpperCase() === this.symbol.toUpperCase() && tick.price >= this.threshold) {
      this.alerts.push(tick);
    }
  }
}
`,
  },
  {
    path: 'src/observers/audit-log-observer.ts',
    content: `import type { MarketObserver } from '../contracts.js';
import type { PriceTick } from '../types.js';

export class AuditLogObserver implements MarketObserver {
  private readonly entries: PriceTick[] = [];

  getEntries(): readonly PriceTick[] {
    return [...this.entries];
  }

  onTick(tick: PriceTick): void {
    this.entries.push(tick);
  }
}
`,
  },
  {
    path: 'src/index.ts',
    content: `export type { PriceTick, PublishReport } from './types.js';
export type { MarketObserver, MarketSubject } from './contracts.js';
export { MarketFeed } from './market-feed.js';
export { PriceAlertObserver } from './observers/price-alert-observer.js';
export { AuditLogObserver } from './observers/audit-log-observer.js';
`,
  },
];

export const FACTORY_METHOD_EXPORTER_SOLUTION: ChallengeFile[] = [
  {
    path: 'src/types.ts',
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
  readonly mimeType: string;
  format(report: ReportData): string;
}
`,
  },
  {
    path: 'src/formatters/csv-formatter.ts',
    content: `import type { ReportFormatter } from '../formatter.js';
import type { ReportData } from '../types.js';

export class CsvFormatter implements ReportFormatter {
  readonly mimeType = 'text/csv';

  format(report: ReportData): string {
    const header = report.columns.join(',');
    const lines = report.rows.map((row) =>
      report.columns.map((col) => String(row[col] ?? '')).join(','),
    );
    return [header, ...lines].join('\\n');
  }
}
`,
  },
  {
    path: 'src/formatters/json-formatter.ts',
    content: `import type { ReportFormatter } from '../formatter.js';
import type { ReportData } from '../types.js';

export class JsonFormatter implements ReportFormatter {
  readonly mimeType = 'application/json';

  format(report: ReportData): string {
    return JSON.stringify({ title: report.title, rows: report.rows });
  }
}
`,
  },
  {
    path: 'src/report-exporter.ts',
    content: `import type { ReportFormatter } from './formatter.js';
import type { ExportOutput, ReportData } from './types.js';

export abstract class ReportExporter {
  protected abstract createFormatter(): ReportFormatter;

  exportReport(report: ReportData): ExportOutput {
    if (report.title.trim().length === 0) {
      throw new Error('Report title is required');
    }
    if (report.rows.length === 0) {
      throw new Error('Report must contain at least one row');
    }
    const formatter = this.createFormatter();
    return {
      title: report.title,
      mimeType: formatter.mimeType,
      content: formatter.format(report),
      rowCount: report.rows.length,
    };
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

export class CsvReportExporter extends ReportExporter {
  protected override createFormatter(): ReportFormatter {
    return new CsvFormatter();
  }
}

export class JsonReportExporter extends ReportExporter {
  protected override createFormatter(): ReportFormatter {
    return new JsonFormatter();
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
];

export const STRATEGY_SHIPPING_REFACTOR_SOLUTION: ChallengeFile[] = [
  {
    path: 'src/types.ts',
    content: `export interface PackageDetails {
  readonly weightKg: number;
  readonly distanceKm: number;
}

export interface ShippingQuote {
  readonly carrier: string;
  readonly cost: number;
}
`,
  },
  {
    path: 'src/shipping-strategy.ts',
    content: `import type { PackageDetails } from './types.js';

export interface ShippingStrategy {
  readonly carrierName: string;
  calculate(pkg: PackageDetails): number;
}
`,
  },
  {
    path: 'src/strategies.ts',
    content: `import type { ShippingStrategy } from './shipping-strategy.js';
import type { PackageDetails } from './types.js';

export class StandardShipping implements ShippingStrategy {
  readonly carrierName = 'standard';
  calculate(pkg: PackageDetails): number {
    return 5 + pkg.weightKg * 1.5;
  }
}

export class ExpressShipping implements ShippingStrategy {
  readonly carrierName = 'express';
  calculate(pkg: PackageDetails): number {
    return 15 + pkg.weightKg * 3 + (pkg.distanceKm > 500 ? 10 : 0);
  }
}

export class OvernightShipping implements ShippingStrategy {
  readonly carrierName = 'overnight';
  calculate(pkg: PackageDetails): number {
    return 30 + pkg.weightKg * 5 + pkg.distanceKm * 0.05;
  }
}
`,
  },
  {
    path: 'src/shipping-calculator.ts',
    content: `import type { ShippingStrategy } from './shipping-strategy.js';
import type { PackageDetails, ShippingQuote } from './types.js';

export class ShippingCalculator {
  constructor(private strategy: ShippingStrategy) {}

  setStrategy(strategy: ShippingStrategy): void {
    this.strategy = strategy;
  }

  quote(pkg: PackageDetails): ShippingQuote {
    if (!Number.isFinite(pkg.weightKg) || pkg.weightKg <= 0) {
      throw new Error('Weight must be positive');
    }
    if (!Number.isFinite(pkg.distanceKm) || pkg.distanceKm < 0) {
      throw new Error('Distance cannot be negative');
    }
    const rawCost = this.strategy.calculate(pkg);
    return {
      carrier: this.strategy.carrierName,
      cost: Number(rawCost.toFixed(2)),
    };
  }
}
`,
  },
  {
    path: 'src/index.ts',
    content: `export type { PackageDetails, ShippingQuote } from './types.js';
export type { ShippingStrategy } from './shipping-strategy.js';
export { StandardShipping, ExpressShipping, OvernightShipping } from './strategies.js';
export { ShippingCalculator } from './shipping-calculator.js';
`,
  },
];
