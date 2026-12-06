import fs from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import ts from 'typescript';
import type { ChallengeFile, CompilerDiagnostic } from '@dp/shared';

const require = createRequire(import.meta.url);
const TS_LIB_DIR = path.dirname(require.resolve('typescript'));
const libFileCache = new Map<string, string>();

function readTsLibFile(fileName: string): string | undefined {
  const cached = libFileCache.get(fileName);
  if (cached !== undefined) return cached;
  const fullPath = path.join(TS_LIB_DIR, path.basename(fileName));
  if (!fs.existsSync(fullPath)) return undefined;
  const content = fs.readFileSync(fullPath, 'utf8');
  libFileCache.set(fileName, content);
  return content;
}

export interface AnalyzedInterface {
  name: string;
  file: string;
  line: number;
  methods: string[];
  properties: string[];
}

export interface AnalyzedClass {
  name: string;
  file: string;
  line: number;
  isAbstract: boolean;
  extendsName?: string;
  implementsNames: string[];
  methods: Array<{ name: string; isAbstract: boolean; isProtected: boolean }>;
  properties: string[];
  typeNode?: ts.Type;
}

export interface AnalyzedFileFacts {
  file: string;
  imports: Array<{ moduleSpecifier: string; importedNames: string[] }>;
  identifiersUsed: Set<string>;
  newExpressions: string[];
  switchCount: number;
  stringComparisonBranches: number;
  explicitAnyCount: number;
  tsIgnoreCount: number;
}

export interface AnalyzedProject {
  program: ts.Program;
  checker: ts.TypeChecker;
  diagnostics: CompilerDiagnostic[];
  interfaces: AnalyzedInterface[];
  classes: AnalyzedClass[];
  fileFacts: Map<string, AnalyzedFileFacts>;
}

const VIRTUAL_ROOT = '/virtual';

function normalizeVirtualPath(filePath: string): string {
  const norm = filePath.replace(/\\/g, '/').replace(/^\/+/, '');
  if (norm.startsWith('virtual/')) return `/${norm}`;
  return `${VIRTUAL_ROOT}/${norm}`;
}

function toRelativeLearnerPath(filePath: string): string {
  const norm = filePath.replace(/\\/g, '/');
  if (norm.startsWith(`${VIRTUAL_ROOT}/`)) {
    return norm.slice(`${VIRTUAL_ROOT}/`.length);
  }
  return norm;
}

export function analyzeTypeScriptProject(files: readonly ChallengeFile[]): AnalyzedProject {
  const fileMap = new Map<string, string>();
  const rootNames: string[] = [];

  for (const file of files) {
    if (!file.path.endsWith('.ts')) continue;
    const vPath = normalizeVirtualPath(file.path);
    fileMap.set(vPath, file.content);
    rootNames.push(vPath);
  }

  const compilerOptions: ts.CompilerOptions = {
    target: ts.ScriptTarget.ES2022,
    module: ts.ModuleKind.NodeNext,
    moduleResolution: ts.ModuleResolutionKind.NodeNext,
    lib: ['lib.es2022.d.ts'],
    strict: true,
    noUncheckedIndexedAccess: true,
    noImplicitOverride: true,
    noFallthroughCasesInSwitch: true,
    esModuleInterop: true,
    skipLibCheck: true,
    noEmit: true,
  };

  const defaultHost = ts.createCompilerHost(compilerOptions, true);

  const host: ts.CompilerHost = {
    ...defaultHost,
    fileExists(fileName: string): boolean {
      const norm = fileName.replace(/\\/g, '/');
      if (fileMap.has(norm)) return true;
      if (norm.endsWith('.js') && fileMap.has(norm.slice(0, -3) + '.ts')) return true;
      if (!norm.startsWith(VIRTUAL_ROOT)) {
        return readTsLibFile(norm) !== undefined;
      }
      return false;
    },
    readFile(fileName: string): string | undefined {
      const norm = fileName.replace(/\\/g, '/');
      if (fileMap.has(norm)) return fileMap.get(norm);
      if (norm.endsWith('.js') && fileMap.has(norm.slice(0, -3) + '.ts')) {
        return fileMap.get(norm.slice(0, -3) + '.ts');
      }
      if (!norm.startsWith(VIRTUAL_ROOT)) {
        return readTsLibFile(norm);
      }
      return undefined;
    },
    getSourceFile(fileName: string, languageVersion: ts.ScriptTarget): ts.SourceFile | undefined {
      const norm = fileName.replace(/\\/g, '/');
      const content =
        fileMap.get(norm) ??
        (norm.endsWith('.js') ? fileMap.get(norm.slice(0, -3) + '.ts') : undefined) ??
        readTsLibFile(norm);
      if (content === undefined) return undefined;
      return ts.createSourceFile(norm, content, languageVersion, true);
    },
    getDefaultLibFileName(): string {
      return path.join(TS_LIB_DIR, 'lib.es2022.d.ts').replace(/\\/g, '/');
    },
    getCurrentDirectory(): string {
      return VIRTUAL_ROOT;
    },
    resolveModuleNames(moduleNames: string[], containingFile: string): (ts.ResolvedModule | undefined)[] {
      return moduleNames.map((modName) => {
        if (modName.startsWith('.')) {
          const baseDir = path.posix.dirname(containingFile.replace(/\\/g, '/'));
          let target = path.posix.normalize(path.posix.join(baseDir, modName));
          if (target.endsWith('.js')) target = target.slice(0, -3) + '.ts';
          else if (!target.endsWith('.ts')) target = `${target}.ts`;

          if (fileMap.has(target)) {
            return {
              resolvedFileName: target,
              extension: ts.Extension.Ts,
              isExternalLibraryImport: false,
            };
          }
        }
        return undefined;
      });
    },
  };

  const program = ts.createProgram(rootNames, compilerOptions, host);
  const checker = program.getTypeChecker();

  const rawDiagnostics = [
    ...program.getSyntacticDiagnostics(),
    ...program.getSemanticDiagnostics(),
  ];

  const diagnostics: CompilerDiagnostic[] = rawDiagnostics
    .filter((d) => !d.file || d.file.fileName.startsWith(VIRTUAL_ROOT))
    .map((d) => {
      const file = d.file ? toRelativeLearnerPath(d.file.fileName) : 'project';
      let line = 0;
      let column = 0;
      if (d.file && d.start !== undefined) {
        const pos = d.file.getLineAndCharacterOfPosition(d.start);
        line = pos.line + 1;
        column = pos.character + 1;
      }
      return {
        file,
        line,
        column,
        code: d.code,
        message: ts.flattenDiagnosticMessageText(d.messageText, '\n'),
        severity: d.category === ts.DiagnosticCategory.Warning ? 'warning' : 'error',
      };
    });

  const interfaces: AnalyzedInterface[] = [];
  const classes: AnalyzedClass[] = [];
  const fileFacts = new Map<string, AnalyzedFileFacts>();

  for (const vPath of rootNames) {
    const sf = program.getSourceFile(vPath);
    if (!sf) continue;
    const relPath = toRelativeLearnerPath(vPath);

    const tsIgnoreMatches = sf.text.match(/@ts-(ignore|expect-error|nocheck)/g);
    const facts: AnalyzedFileFacts = {
      file: relPath,
      imports: [],
      identifiersUsed: new Set<string>(),
      newExpressions: [],
      switchCount: 0,
      stringComparisonBranches: 0,
      explicitAnyCount: 0,
      tsIgnoreCount: tsIgnoreMatches ? tsIgnoreMatches.length : 0,
    };

    const visit = (node: ts.Node): void => {
      if (ts.isImportDeclaration(node) && ts.isStringLiteral(node.moduleSpecifier)) {
        const importedNames: string[] = [];
        const clause = node.importClause;
        if (clause?.name) importedNames.push(clause.name.text);
        if (clause?.namedBindings) {
          if (ts.isNamedImports(clause.namedBindings)) {
            for (const elem of clause.namedBindings.elements) {
              importedNames.push(elem.name.text);
            }
          } else if (ts.isNamespaceImport(clause.namedBindings)) {
            importedNames.push(clause.namedBindings.name.text);
          }
        }
        facts.imports.push({
          moduleSpecifier: node.moduleSpecifier.text,
          importedNames,
        });
      }

      if (ts.isInterfaceDeclaration(node)) {
        const methods: string[] = [];
        const properties: string[] = [];
        for (const member of node.members) {
          if (ts.isMethodSignature(member) && member.name) {
            methods.push(member.name.getText(sf));
          } else if (ts.isPropertySignature(member) && member.name) {
            properties.push(member.name.getText(sf));
          }
        }
        const pos = sf.getLineAndCharacterOfPosition(node.getStart(sf));
        interfaces.push({
          name: node.name.text,
          file: relPath,
          line: pos.line + 1,
          methods,
          properties,
        });
      }

      if (ts.isTypeAliasDeclaration(node) && ts.isTypeLiteralNode(node.type)) {
        const methods: string[] = [];
        const properties: string[] = [];
        for (const member of node.type.members) {
          if (ts.isMethodSignature(member) && member.name) {
            methods.push(member.name.getText(sf));
          } else if (ts.isPropertySignature(member) && member.name) {
            properties.push(member.name.getText(sf));
          }
        }
        if (methods.length > 0) {
          const pos = sf.getLineAndCharacterOfPosition(node.getStart(sf));
          interfaces.push({
            name: node.name.text,
            file: relPath,
            line: pos.line + 1,
            methods,
            properties,
          });
        }
      }

      if (ts.isClassDeclaration(node) && node.name) {
        const isAbstract = Boolean(
          node.modifiers?.some((m) => m.kind === ts.SyntaxKind.AbstractKeyword),
        );
        let extendsName: string | undefined;
        const implementsNames: string[] = [];

        for (const heritage of node.heritageClauses ?? []) {
          if (heritage.token === ts.SyntaxKind.ExtendsKeyword) {
            const first = heritage.types[0];
            if (first) extendsName = first.expression.getText(sf);
          } else if (heritage.token === ts.SyntaxKind.ImplementsKeyword) {
            for (const t of heritage.types) {
              implementsNames.push(t.expression.getText(sf));
            }
          }
        }

        const methods: AnalyzedClass['methods'] = [];
        const properties: string[] = [];
        for (const member of node.members) {
          if (ts.isMethodDeclaration(member) && member.name) {
            const mAbstract = Boolean(
              member.modifiers?.some((m) => m.kind === ts.SyntaxKind.AbstractKeyword),
            );
            const mProtected = Boolean(
              member.modifiers?.some((m) => m.kind === ts.SyntaxKind.ProtectedKeyword),
            );
            methods.push({
              name: member.name.getText(sf),
              isAbstract: mAbstract,
              isProtected: mProtected,
            });
          } else if (ts.isPropertyDeclaration(member) && member.name) {
            properties.push(member.name.getText(sf));
          }
        }

        const pos = sf.getLineAndCharacterOfPosition(node.getStart(sf));
        classes.push({
          name: node.name.text,
          file: relPath,
          line: pos.line + 1,
          isAbstract,
          extendsName,
          implementsNames,
          methods,
          properties,
          typeNode: checker.getTypeAtLocation(node),
        });
      }

      if (ts.isNewExpression(node)) {
        facts.newExpressions.push(node.expression.getText(sf));
      }

      if (ts.isSwitchStatement(node)) {
        facts.switchCount += 1;
      }

      if (
        ts.isBinaryExpression(node) &&
        (node.operatorToken.kind === ts.SyntaxKind.EqualsEqualsEqualsToken ||
          node.operatorToken.kind === ts.SyntaxKind.EqualsEqualsToken) &&
        (ts.isStringLiteral(node.left) || ts.isStringLiteral(node.right))
      ) {
        facts.stringComparisonBranches += 1;
      }

      if (node.kind === ts.SyntaxKind.AnyKeyword) {
        facts.explicitAnyCount += 1;
      }

      if (ts.isIdentifier(node)) {
        facts.identifiersUsed.add(node.text);
      }

      ts.forEachChild(node, visit);
    };

    visit(sf);
    fileFacts.set(relPath, facts);
  }

  return {
    program,
    checker,
    diagnostics,
    interfaces,
    classes,
    fileFacts,
  };
}
