import type {
  ArchitecturalValidationResult,
  ChallengeDefinition,
  ChallengeFile,
  StructuralCheckResult,
  StructuralRuleSpec,
  SupportedLanguage,
} from '@dp/shared';
import { validateCppArchitecture } from './cpp-analyzer.js';
import {
  analyzeTypeScriptProject,
  type AnalyzedProject,
} from './ts-analyzer.js';

function evaluateRule(rule: StructuralRuleSpec, project: AnalyzedProject): StructuralCheckResult {
  switch (rule.kind) {
    case 'abstraction-exists': {
      // Match either an interface/type alias OR an abstract class with requiredMethods
      const matchingInterfaces = project.interfaces.filter((iface) =>
        rule.requiredMethods.every((m) => iface.methods.includes(m)),
      );
      const matchingAbstractClasses = project.classes.filter(
        (cls) =>
          cls.isAbstract &&
          rule.requiredMethods.every((m) => cls.methods.some((cm) => cm.name === m)),
      );

      // Prefer ones in fileHint if provided, otherwise accept any matching abstraction
      const primaryAbstraction =
        matchingInterfaces.find((i) => !rule.fileHint || i.file === rule.fileHint) ??
        matchingAbstractClasses.find((c) => !rule.fileHint || c.file === rule.fileHint) ??
        matchingInterfaces[0] ??
        matchingAbstractClasses[0];

      if (!primaryAbstraction) {
        return {
          id: rule.id,
          label: rule.label,
          passed: false,
          severity: 'error',
          message: `Missing required abstraction with method(s): ${rule.requiredMethods.join(', ')}. ${rule.description}`,
          evidenceFile: rule.fileHint,
        };
      }

      const abstractionName = primaryAbstraction.name;
      // Accept explicit `implements`/`extends` OR structural implementations having all requiredMethods
      const implementors = project.classes.filter(
        (cls) =>
          !cls.isAbstract &&
          cls.name !== abstractionName &&
          (cls.implementsNames.includes(abstractionName) ||
            cls.extendsName === abstractionName ||
            rule.requiredMethods.every((m) => cls.methods.some((cm) => cm.name === m))),
      );

      if (implementors.length < rule.minImplementors) {
        return {
          id: rule.id,
          label: rule.label,
          passed: false,
          severity: 'error',
          message: `Found abstraction "${abstractionName}", but expected at least ${rule.minImplementors} concrete implementation(s); found ${implementors.length}.`,
          evidenceFile: primaryAbstraction.file,
          evidenceLine: primaryAbstraction.line,
        };
      }

      return {
        id: rule.id,
        label: rule.label,
        passed: true,
        severity: 'info',
        message: `Abstraction "${abstractionName}" found with ${implementors.length} concrete implementation(s).`,
        evidenceFile: primaryAbstraction.file,
        evidenceLine: primaryAbstraction.line,
      };
    }

    case 'no-concrete-coupling': {
      const facts = project.fileFacts.get(rule.sourceFile);
      if (!facts) {
        return {
          id: rule.id,
          label: rule.label,
          passed: false,
          severity: 'error',
          message: `Expected source file ${rule.sourceFile} was not found.`,
          evidenceFile: rule.sourceFile,
        };
      }

      const foundForbidden: string[] = [];
      for (const ident of rule.forbiddenConcreteIdentifiers) {
        const imported = facts.imports.some((imp) => imp.importedNames.includes(ident));
        const instantiated = facts.newExpressions.includes(ident);
        const referenced = facts.identifiersUsed.has(ident);
        if (imported || instantiated || referenced) {
          foundForbidden.push(ident);
        }
      }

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
        message: `${rule.sourceFile} has no references to concrete implementations (${rule.forbiddenConcreteIdentifiers.join(', ')}).`,
        evidenceFile: rule.sourceFile,
      };
    }

    case 'no-type-switching': {
      const facts = project.fileFacts.get(rule.sourceFile);
      if (!facts) {
        return {
          id: rule.id,
          label: rule.label,
          passed: false,
          severity: 'error',
          message: `Expected source file ${rule.sourceFile} was not found.`,
          evidenceFile: rule.sourceFile,
        };
      }

      const branches = facts.switchCount + facts.stringComparisonBranches;
      if (branches > rule.maxSwitchOrStringBranching) {
        return {
          id: rule.id,
          label: rule.label,
          passed: false,
          severity: 'error',
          message: `${rule.sourceFile} contains ${facts.switchCount} switch statement(s) and ${facts.stringComparisonBranches} string-literal branch check(s). ${rule.description}`,
          evidenceFile: rule.sourceFile,
        };
      }

      return {
        id: rule.id,
        label: rule.label,
        passed: true,
        severity: 'info',
        message: `${rule.sourceFile} delegates polymorphically without conditional type switching.`,
        evidenceFile: rule.sourceFile,
      };
    }

    case 'runtime-setter-or-collection': {
      const targetClass = project.classes.find(
        (c) => c.file === rule.targetFile && c.name === rule.targetClassName,
      );
      if (!targetClass) {
        return {
          id: rule.id,
          label: rule.label,
          passed: false,
          severity: 'error',
          message: `Class "${rule.targetClassName}" not found in ${rule.targetFile}.`,
          evidenceFile: rule.targetFile,
        };
      }

      const missing = rule.methodNames.filter(
        (req) => !targetClass.methods.some((m) => m.name === req),
      );
      if (missing.length > 0) {
        return {
          id: rule.id,
          label: rule.label,
          passed: false,
          severity: 'error',
          message: `Class "${rule.targetClassName}" is missing required method(s): ${missing.join(', ')}.`,
          evidenceFile: targetClass.file,
          evidenceLine: targetClass.line,
        };
      }

      return {
        id: rule.id,
        label: rule.label,
        passed: true,
        severity: 'info',
        message: `${rule.targetClassName} exposes ${rule.methodNames.join(', ')}.`,
        evidenceFile: targetClass.file,
        evidenceLine: targetClass.line,
      };
    }

    case 'abstract-creator-factory-method': {
      const creator = project.classes.find(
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

      if (!creator.isAbstract) {
        return {
          id: rule.id,
          label: rule.label,
          passed: false,
          severity: 'error',
          message: `"${rule.creatorClassName}" must be declared abstract so subclasses supply the concrete product.`,
          evidenceFile: creator.file,
          evidenceLine: creator.line,
        };
      }

      const factoryMethod = creator.methods.find((m) => m.name === rule.factoryMethodName);
      if (!factoryMethod || !factoryMethod.isAbstract) {
        return {
          id: rule.id,
          label: rule.label,
          passed: false,
          severity: 'error',
          message: `"${rule.creatorClassName}" must declare an abstract factory method "${rule.factoryMethodName}()".`,
          evidenceFile: creator.file,
          evidenceLine: creator.line,
        };
      }

      const concreteCreators = project.classes.filter(
        (c) => !c.isAbstract && c.extendsName === rule.creatorClassName,
      );
      if (concreteCreators.length < rule.minConcreteCreators) {
        return {
          id: rule.id,
          label: rule.label,
          passed: false,
          severity: 'error',
          message: `Expected at least ${rule.minConcreteCreators} concrete subclasses extending ${rule.creatorClassName}; found ${concreteCreators.length}.`,
          evidenceFile: creator.file,
          evidenceLine: creator.line,
        };
      }

      return {
        id: rule.id,
        label: rule.label,
        passed: true,
        severity: 'info',
        message: `Abstract creator "${rule.creatorClassName}" with abstract "${rule.factoryMethodName}()" and ${concreteCreators.length} concrete creators verified.`,
        evidenceFile: creator.file,
        evidenceLine: creator.line,
      };
    }
  }
}

export function validateArchitecture(
  challenge: ChallengeDefinition,
  files: readonly ChallengeFile[],
  language: SupportedLanguage = 'typescript',
): ArchitecturalValidationResult {
  if (language === 'cpp') {
    return validateCppArchitecture(challenge, files);
  }
  const project = analyzeTypeScriptProject(files);
  const checks: StructuralCheckResult[] = [];

  const errorDiagnostics = project.diagnostics.filter((d) => d.severity === 'error');
  checks.push({
    id: 'strict-typescript-compilation',
    label: 'Strict TypeScript compilation',
    passed: errorDiagnostics.length === 0,
    severity: errorDiagnostics.length === 0 ? 'info' : 'error',
    message:
      errorDiagnostics.length === 0
        ? 'All learner TypeScript files compile under strict mode with zero errors.'
        : `Found ${errorDiagnostics.length} strict TypeScript error(s).`,
    evidenceFile: errorDiagnostics[0]?.file,
    evidenceLine: errorDiagnostics[0]?.line,
  });

  let totalAny = 0;
  let totalSuppressions = 0;
  for (const facts of project.fileFacts.values()) {
    totalAny += facts.explicitAnyCount;
    totalSuppressions += facts.tsIgnoreCount;
  }

  checks.push({
    id: 'type-safety-hygiene',
    label: 'Type safety hygiene (no `any` or `@ts-ignore`)',
    passed: totalAny === 0 && totalSuppressions === 0,
    severity: totalAny === 0 && totalSuppressions === 0 ? 'info' : 'warning',
    message:
      totalAny === 0 && totalSuppressions === 0
        ? 'Zero explicit `any` types or compiler suppression directives found.'
        : `Detected ${totalAny} explicit \`any\` usage(s) and ${totalSuppressions} suppression comment(s).`,
  });

  for (const rule of challenge.structuralRules) {
    checks.push(evaluateRule(rule, project));
  }

  const errorChecks = checks.filter((c) => c.severity === 'error' || !c.passed);
  const totalWeight = checks.length;
  const passedCount = checks.filter((c) => c.passed).length;
  const score = totalWeight > 0 ? Math.round((passedCount / totalWeight) * 100) : 0;

  const hasFailingErrorCheck = errorChecks.some((c) => !c.passed && c.severity === 'error');

  return {
    passed: errorDiagnostics.length === 0 && !hasFailingErrorCheck,
    score,
    checks,
    compilerDiagnostics: project.diagnostics,
  };
}
