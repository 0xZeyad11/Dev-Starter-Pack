import { describe, expect, it } from 'vitest';
import { ChallengeDefinitionSchema, PatternDocumentationSchema } from '@dp/shared';
import {
  ALL_CHALLENGES,
  ALL_PATTERNS,
  PATTERN_MAP,
  toPublicChallenge,
} from '../index.js';

describe('@dp/content integrity', () => {
  it('validates all 22 GoF design patterns against PatternDocumentationSchema', () => {
    expect(ALL_PATTERNS).toHaveLength(22);

    const ids = new Set<string>();
    for (const pattern of ALL_PATTERNS) {
      const parsed = PatternDocumentationSchema.parse(pattern);
      expect(ids.has(parsed.id)).toBe(false);
      ids.add(parsed.id);

      for (const related of parsed.relatedPatterns) {
        expect(PATTERN_MAP.has(related)).toBe(true);
      }

      const nodeIds = new Set(parsed.umlDiagram.nodes.map((n) => n.id));
      for (const rel of parsed.umlDiagram.relationships) {
        expect(nodeIds.has(rel.from)).toBe(true);
        expect(nodeIds.has(rel.to)).toBe(true);
      }
    }
  });

  it('has expected category counts (5 Creational, 7 Structural, 10 Behavioral)', () => {
    expect(ALL_PATTERNS.filter((p) => p.category === 'creational')).toHaveLength(5);
    expect(ALL_PATTERNS.filter((p) => p.category === 'structural')).toHaveLength(7);
    expect(ALL_PATTERNS.filter((p) => p.category === 'behavioral')).toHaveLength(10);
  });

  it('validates all 23 challenges and guarantees every one of the 22 patterns has at least one challenge', () => {
    expect(ALL_CHALLENGES).toHaveLength(23);

    const challengeIds = new Set<string>();
    const coveredPatterns = new Set<string>();
    for (const challenge of ALL_CHALLENGES) {
      const parsed = ChallengeDefinitionSchema.parse(challenge);
      expect(challengeIds.has(parsed.id)).toBe(false);
      challengeIds.add(parsed.id);
      expect(PATTERN_MAP.has(parsed.patternId)).toBe(true);
      coveredPatterns.add(parsed.patternId);

      expect(parsed.cpp).toBeDefined();

      const pub = toPublicChallenge(parsed);
      expect('hiddenTests' in pub).toBe(false);
      expect(pub.cpp && 'hiddenTests' in pub.cpp).toBe(false);
      expect(JSON.stringify(pub)).not.toContain('(Hidden)');
      expect(JSON.stringify(pub)).not.toContain('CryptoPayment');
    }

    for (const pattern of ALL_PATTERNS) {
      expect(coveredPatterns.has(pattern.id)).toBe(true);
    }
  });

  it('does not leak solutions into starter files', () => {
    const strategyStarter = ALL_CHALLENGES.find((c) => c.id === 'strategy-payment');
    expect(strategyStarter).toBeDefined();
    const processorFile = strategyStarter?.starterFiles.find(
      (f) => f.path === 'src/payment-processor.ts',
    );
    expect(processorFile?.content).toContain("throw new Error('Not implemented')");
  });

  it('keeps challenge prose language-agnostic across all 23 challenges', () => {
    const forbiddenPatterns: Array<{ label: string; regex: RegExp }> = [
      { label: 'TypeScript mention', regex: /\bTypeScript\b/i },
      { label: 'JavaScript mention', regex: /\bJavaScript\b/i },
      { label: 'JS/TS mention', regex: /\bJS\/TS\b/i },
      { label: 'C++ mention', regex: /\bC\+\+/i },
      { label: 'Language file extension', regex: /\.(ts|js|hpp|cpp)\b/i },
      { label: 'any types phrase', regex: /\bany`?\s+types\b/i },
      {
        label: 'Language-specific API or syntax',
        regex:
          /@ts-ignore|\bRecord<|\bWeakMap\b|\bObject\.freeze\b|\bObject\.entries\b|\bObject\.fromEntries\b|\bNumber\.isFinite\b|\bNumber\.isInteger\b|\bSymbol\.iterator\b|\bIterable<|\bJSON\.parse\b|\binstanceof\b|\bimport type\b|\bexpect\(|\bfunction\*|\bVitest\b|\bReact\b|\bExpress\b/,
      },
    ];

    for (const challenge of ALL_CHALLENGES) {
      const proseText = [
        challenge.summary,
        challenge.description,
        ...challenge.learningObjectives,
        ...challenge.requirements,
        ...challenge.constraints,
        ...challenge.hints.flatMap((h) => [h.title, h.content]),
        ...challenge.completionCriteria,
        ...challenge.aiFocusAreas,
        challenge.patternComparison.title,
        challenge.patternComparison.prompt,
        challenge.patternComparison.takeaway,
      ].join('\n');

      for (const { label, regex } of forbiddenPatterns) {
        const match = regex.exec(proseText);
        expect(
          match,
          `Challenge "${challenge.id}" leaked ${label}: "${match?.[0] ?? ''}"`,
        ).toBeNull();
      }
    }
  });
});
