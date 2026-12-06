import type {
  ArchitecturalValidationResult,
  ChallengeDefinition,
  ChallengeFile,
  CompilerDiagnostic,
  StructuralCheckResult,
  StructuralRuleSpec,
} from '@dp/shared';

export interface CppClassInfo {
  name: string;
  file: string;
  line: number;
  bases: string[];
  methods: string[];
  pureVirtualMethods: string[];
  hasVirtualDestructor: boolean;
  isAbstract: boolean;
}

export interface CppFileFacts {
  file: string;
  includes: string[];
  hasHeaderGuard: boolean;
  switchCount: number;
  dynamicCastCount: number;
  stringComparisonBranches: number;
  identifiers: Set<string>;
  classes: CppClassInfo[];
}

/**
 * Parses GCC/Clang stderr lines (`file:line:col: error|warning: msg`) into CompilerDiagnostic[].
 */
export function parseCppDiagnosticsOutput(output: string): CompilerDiagnostic[] {
  const diagnostics: CompilerDiagnostic[] = [];
  const regex = /^(.+?):(\d+):(\d+):\s+(fatal error|error|warning|note):\s+(.+)$/;
  for (const rawLine of output.split(/\r?\n/)) {
    const match = regex.exec(rawLine.trim());
    if (!match) continue;
    const [, rawFile, lineStr, colStr, kind, message] = match;
    if (kind === 'note' || !rawFile || !message) continue;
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

/**
 * Strips C/C++ comments and string/character literals while preserving newline line numbers.
 */
function stripCppCommentsAndStrings(code: string): {
  strippedCommentsOnly: string;
  strippedAll: string;
} {
  let commentsOnly = '';
  let all = '';
  let i = 0;
  const n = code.length;

  while (i < n) {
    const ch = code[i]!;
    const next = code[i + 1];

    if (ch === '/' && next === '/') {
      while (i < n && code[i] !== '\n') {
        i += 1;
      }
      continue;
    }

    if (ch === '/' && next === '*') {
      i += 2;
      while (i < n && !(code[i] === '*' && code[i + 1] === '/')) {
        if (code[i] === '\n') {
          commentsOnly += '\n';
          all += '\n';
        }
        i += 1;
      }
      i += 2;
      continue;
    }

    if (ch === '"' || ch === "'") {
      const quote = ch;
      commentsOnly += ch;
      all += ch;
      i += 1;
      while (i < n) {
        const cur = code[i]!;
        if (cur === '\\' && i + 1 < n) {
          commentsOnly += cur + code[i + 1]!;
          if (code[i + 1] === '\n') all += '\n';
          i += 2;
          continue;
        }
        commentsOnly += cur;
        if (cur === '\n') all += '\n';
        i += 1;
        if (cur === quote) {
          all += quote;
          break;
        }
      }
      continue;
    }

    commentsOnly += ch;
    all += ch;
    i += 1;
  }

  return { strippedCommentsOnly: commentsOnly, strippedAll: all };
}

function findMatchingBrace(text: string, openBraceIdx: number): number {
  let depth = 0;
  for (let i = openBraceIdx; i < text.length; i += 1) {
    if (text[i] === '{') depth += 1;
    else if (text[i] === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return text.length - 1;
}

function extractClassBodyFacts(
  className: string,
  body: string,
): { methods: string[]; pureVirtualMethods: string[]; hasVirtualDestructor: boolean } {
  const methods = new Set<string>();
  const pureVirtualMethods = new Set<string>();

  const destructorRegex = new RegExp(`virtual\\s+~${className}\\s*\\(\\s*\\)`);
  const hasVirtualDestructor = destructorRegex.test(body);

  // Match method declarations/definitions inside class body (skipping constructors/destructors/control keywords)
  const skip = new Set(['if', 'for', 'while', 'switch', 'catch', 'return', className]);
  const methodRegex = /(?:^|[;{}\n])\s*(?:[a-zA-Z_~][\w:<>\s*&]*?\s+)?([a-zA-Z_]\w*)\s*\([^;{}]*\)\s*(?:const)?\s*(?:override|final)?\s*(=\s*0\s*;|\{|;)/gm;
  let match: RegExpExecArray | null;
  while ((match = methodRegex.exec(body)) !== null) {
    const methodName = match[1];
    const ending = match[2] ?? '';
    if (!methodName || skip.has(methodName) || methodName.startsWith('~')) continue;
    methods.add(methodName);
    if (ending.includes('=') && ending.includes('0')) {
      pureVirtualMethods.add(methodName);
    }
  }

  return {
    methods: Array.from(methods),
    pureVirtualMethods: Array.from(pureVirtualMethods),
    hasVirtualDestructor,
  };
}

export function analyzeCppProject(files: readonly ChallengeFile[]): Map<string, CppFileFacts> {
  const factsMap = new Map<string, CppFileFacts>();

  for (const file of files) {
    if (!/\.(cpp|hpp|h|cc|cxx)$/i.test(file.path)) continue;

    const { strippedCommentsOnly, strippedAll } = stripCppCommentsAndStrings(file.content);

    const includes: string[] = [];
    const includeRegex = /^\s*#\s*include\s+["<]([^">]+)[">]/gm;
    let incMatch: RegExpExecArray | null;
    while ((incMatch = includeRegex.exec(strippedCommentsOnly)) !== null) {
      if (incMatch[1]) includes.push(incMatch[1]);
    }

    const hasHeaderGuard =
      !/\.(hpp|h)$/i.test(file.path) ||
      /^\s*#\s*pragma\s+once\b/m.test(strippedCommentsOnly) ||
      (/^\s*#\s*ifndef\s+\w+/m.test(strippedCommentsOnly) &&
        /^\s*#\s*define\s+\w+/m.test(strippedCommentsOnly));

    const switchMatches = strippedAll.match(/\bswitch\s*\(/g);
    const dynamicCastMatches = strippedAll.match(/\bdynamic_cast\s*</g);
    const stringBranchMatches = strippedCommentsOnly.match(/==\s*"[^"]*"|"[^"]*"\s*==/g);

    const identifiers = new Set<string>();
    const identRegex = /\b([A-Za-z_]\w*)\b/g;
    let idMatch: RegExpExecArray | null;
    while ((idMatch = identRegex.exec(strippedAll)) !== null) {
      if (idMatch[1]) identifiers.add(idMatch[1]);
    }

    const classes: CppClassInfo[] = [];
    const classHeaderRegex =
      /\b(?:class|struct)\s+([A-Za-z_]\w*)(?:\s+final)?(?:\s*:\s*([^\{;]+))?\s*\{/g;
    let clsMatch: RegExpExecArray | null;
    while ((clsMatch = classHeaderRegex.exec(strippedAll)) !== null) {
      const className = clsMatch[1];
      if (!className) continue;
      const openIdx = clsMatch.index + clsMatch[0].length - 1;
      const closeIdx = findMatchingBrace(strippedAll, openIdx);
      const body = strippedAll.slice(openIdx + 1, closeIdx);
      const line = strippedAll.slice(0, clsMatch.index).split('\n').length;

      const bases: string[] = [];
      if (clsMatch[2]) {
        for (const rawBase of clsMatch[2].split(',')) {
          const clean = rawBase
            .replace(/\b(public|protected|private|virtual)\b/g, '')
            .trim()
            .replace(/<.*>$/, '')
            .trim();
          if (clean) bases.push(clean);
        }
      }

      const bodyFacts = extractClassBodyFacts(className, body);
      classes.push({
        name: className,
        file: file.path,
        line,
        bases,
        methods: bodyFacts.methods,
        pureVirtualMethods: bodyFacts.pureVirtualMethods,
        hasVirtualDestructor: bodyFacts.hasVirtualDestructor,
        isAbstract: bodyFacts.pureVirtualMethods.length > 0,
      });
    }

    factsMap.set(file.path, {
      file: file.path,
      includes,
      hasHeaderGuard,
      switchCount: switchMatches ? switchMatches.length : 0,
      dynamicCastCount: dynamicCastMatches ? dynamicCastMatches.length : 0,
      stringComparisonBranches: stringBranchMatches ? stringBranchMatches.length : 0,
      identifiers,
      classes,
    });
  }

  return factsMap;
}

function evaluateCppRule(
  rule: StructuralRuleSpec,
  factsMap: Map<string, CppFileFacts>,
): StructuralCheckResult {
  const allClasses = Array.from(factsMap.values()).flatMap((f) => f.classes);

  switch (rule.kind) {
    case 'abstraction-exists': {
      const candidates = allClasses.filter(
        (cls) =>
          cls.isAbstract &&
          rule.requiredMethods.every((m) => cls.methods.includes(m)),
      );
      const primary =
        candidates.find((c) => !rule.fileHint || c.file === rule.fileHint) ?? candidates[0];

      if (!primary) {
        return {
          id: rule.id,
          label: rule.label,
          passed: false,
          severity: 'error',
          message: `Missing abstract C++ class with pure virtual method(s): ${rule.requiredMethods.join(', ')}. ${rule.description}`,
          evidenceFile: rule.fileHint,
        };
      }

      const implementors = allClasses.filter(
        (cls) => !cls.isAbstract && cls.bases.includes(primary.name),
      );

      if (implementors.length < rule.minImplementors) {
        return {
          id: rule.id,
          label: rule.label,
          passed: false,
          severity: 'error',
          message: `Found abstract class "${primary.name}", expected >= ${rule.minImplementors} concrete subclass(es); found ${implementors.length}.`,
          evidenceFile: primary.file,
          evidenceLine: primary.line,
        };
      }

      return {
        id: rule.id,
        label: rule.label,
        passed: true,
        severity: 'info',
        message: `Abstract C++ interface "${primary.name}" verified with ${implementors.length} concrete subclass(es).`,
        evidenceFile: primary.file,
        evidenceLine: primary.line,
      };
    }

    case 'no-concrete-coupling': {
      const facts = factsMap.get(rule.sourceFile);
      if (!facts) {
        return {
          id: rule.id,
          label: rule.label,
          passed: false,
          severity: 'error',
          message: `Expected C++ file ${rule.sourceFile} was not found.`,
          evidenceFile: rule.sourceFile,
        };
      }

      const foundForbidden = rule.forbiddenConcreteIdentifiers.filter((ident) =>
        facts.identifiers.has(ident),
      );

      if (foundForbidden.length > 0) {
        return {
          id: rule.id,
          label: rule.label,
          passed: false,
          severity: 'error',
          message: `${rule.sourceFile} references concrete implementation(s): ${foundForbidden.join(', ')}. ${rule.description}`,
          evidenceFile: rule.sourceFile,
        };
      }

      return {
        id: rule.id,
        label: rule.label,
        passed: true,
        severity: 'info',
        message: `${rule.sourceFile} has zero references to concrete classes (${rule.forbiddenConcreteIdentifiers.join(', ')}).`,
        evidenceFile: rule.sourceFile,
      };
    }

    case 'no-type-switching': {
      const facts = factsMap.get(rule.sourceFile);
      if (!facts) {
        return {
          id: rule.id,
          label: rule.label,
          passed: false,
          severity: 'error',
          message: `Expected C++ file ${rule.sourceFile} was not found.`,
          evidenceFile: rule.sourceFile,
        };
      }

      const branches =
        facts.switchCount + facts.dynamicCastCount + facts.stringComparisonBranches;
      if (branches > rule.maxSwitchOrStringBranching) {
        return {
          id: rule.id,
          label: rule.label,
          passed: false,
          severity: 'error',
          message: `${rule.sourceFile} contains ${facts.switchCount} switch(es), ${facts.dynamicCastCount} dynamic_cast(s), and ${facts.stringComparisonBranches} string comparison(s). ${rule.description}`,
          evidenceFile: rule.sourceFile,
        };
      }

      return {
        id: rule.id,
        label: rule.label,
        passed: true,
        severity: 'info',
        message: `${rule.sourceFile} uses polymorphic dispatch without switch/dynamic_cast branching.`,
        evidenceFile: rule.sourceFile,
      };
    }

    case 'runtime-setter-or-collection': {
      const target = allClasses.find(
        (c) => c.file === rule.targetFile && c.name === rule.targetClassName,
      );
      if (!target) {
        return {
          id: rule.id,
          label: rule.label,
          passed: false,
          severity: 'error',
          message: `C++ class "${rule.targetClassName}" not found in ${rule.targetFile}.`,
          evidenceFile: rule.targetFile,
        };
      }

      const missing = rule.methodNames.filter((m) => !target.methods.includes(m));
      if (missing.length > 0) {
        return {
          id: rule.id,
          label: rule.label,
          passed: false,
          severity: 'error',
          message: `Class "${rule.targetClassName}" is missing required method(s): ${missing.join(', ')}.`,
          evidenceFile: target.file,
          evidenceLine: target.line,
        };
      }

      return {
        id: rule.id,
        label: rule.label,
        passed: true,
        severity: 'info',
        message: `${rule.targetClassName} exposes ${rule.methodNames.join(', ')}.`,
        evidenceFile: target.file,
        evidenceLine: target.line,
      };
    }

    case 'abstract-creator-factory-method': {
      const creator = allClasses.find(
        (c) => c.file === rule.creatorFile && c.name === rule.creatorClassName,
      );
      if (!creator) {
        return {
          id: rule.id,
          label: rule.label,
          passed: false,
          severity: 'error',
          message: `Creator class "${rule.creatorClassName}" not found in ${rule.creatorFile}.`,
          evidenceFile: rule.creatorFile,
        };
      }

      if (!creator.pureVirtualMethods.includes(rule.factoryMethodName)) {
        return {
          id: rule.id,
          label: rule.label,
          passed: false,
          severity: 'error',
          message: `"${rule.creatorClassName}" must declare pure virtual factory method "${rule.factoryMethodName}() = 0".`,
          evidenceFile: creator.file,
          evidenceLine: creator.line,
        };
      }

      const concreteCreators = allClasses.filter(
        (c) => !c.isAbstract && c.bases.includes(rule.creatorClassName),
      );
      if (concreteCreators.length < rule.minConcreteCreators) {
        return {
          id: rule.id,
          label: rule.label,
          passed: false,
          severity: 'error',
          message: `Expected at least ${rule.minConcreteCreators} concrete subclasses of ${rule.creatorClassName}; found ${concreteCreators.length}.`,
          evidenceFile: creator.file,
          evidenceLine: creator.line,
        };
      }

      return {
        id: rule.id,
        label: rule.label,
        passed: true,
        severity: 'info',
        message: `Abstract C++ creator "${rule.creatorClassName}" with pure virtual "${rule.factoryMethodName}()" and ${concreteCreators.length} concrete creators verified.`,
        evidenceFile: creator.file,
        evidenceLine: creator.line,
      };
    }
  }
}

export function validateCppArchitecture(
  challenge: ChallengeDefinition,
  files: readonly ChallengeFile[],
): ArchitecturalValidationResult {
  const factsMap = analyzeCppProject(files);
  const checks: StructuralCheckResult[] = [];

  const headerFiles = Array.from(factsMap.values()).filter((f) => /\.(hpp|h)$/i.test(f.file));
  const missingGuards = headerFiles.filter((h) => !h.hasHeaderGuard);
  checks.push({
    id: 'cpp-header-guards',
    label: 'Header include guards (#pragma once / #ifndef)',
    passed: missingGuards.length === 0,
    severity: missingGuards.length === 0 ? 'info' : 'warning',
    message:
      missingGuards.length === 0
        ? 'All C++ header files declare include guards.'
        : `Missing include guard in: ${missingGuards.map((h) => h.file).join(', ')}.`,
    evidenceFile: missingGuards[0]?.file,
  });

  const abstractClasses = Array.from(factsMap.values())
    .flatMap((f) => f.classes)
    .filter((c) => c.isAbstract);
  const missingVirtualDtor = abstractClasses.filter((c) => !c.hasVirtualDestructor);
  checks.push({
    id: 'cpp-virtual-destructors',
    label: 'Polymorphic interfaces define virtual destructors',
    passed: missingVirtualDtor.length === 0,
    severity: missingVirtualDtor.length === 0 ? 'info' : 'error',
    message:
      missingVirtualDtor.length === 0
        ? 'All abstract C++ base classes define virtual destructors.'
        : `Abstract base class missing \`virtual ~ClassName() = default\`: ${missingVirtualDtor.map((c) => c.name).join(', ')}.`,
    evidenceFile: missingVirtualDtor[0]?.file,
    evidenceLine: missingVirtualDtor[0]?.line,
  });

  const rules = challenge.cpp?.structuralRules ?? challenge.structuralRules;
  for (const rule of rules) {
    checks.push(evaluateCppRule(rule, factsMap));
  }

  const passedCount = checks.filter((c) => c.passed).length;
  const score = checks.length > 0 ? Math.round((passedCount / checks.length) * 100) : 0;
  const hasErrorFailure = checks.some((c) => !c.passed && c.severity === 'error');

  return {
    passed: !hasErrorFailure,
    score,
    checks,
    compilerDiagnostics: [],
  };
}
