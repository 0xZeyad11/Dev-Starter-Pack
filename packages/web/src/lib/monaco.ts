import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';
import jsonWorker from 'monaco-editor/esm/vs/language/json/json.worker?worker';
import tsWorker from 'monaco-editor/esm/vs/language/typescript/ts.worker?worker';

export const CPP_LANGUAGE_CONFIG: monaco.languages.LanguageConfiguration = {
  comments: {
    lineComment: '//',
    blockComment: ['/*', '*/'],
  },
  brackets: [
    ['{', '}'],
    ['[', ']'],
    ['(', ')'],
  ],
  autoClosingPairs: [
    { open: '[', close: ']' },
    { open: '{', close: '}' },
    { open: '(', close: ')' },
    { open: "'", close: "'", notIn: ['string', 'comment'] },
    { open: '"', close: '"', notIn: ['string'] },
  ],
  surroundingPairs: [
    { open: '{', close: '}' },
    { open: '[', close: ']' },
    { open: '(', close: ')' },
    { open: '"', close: '"' },
    { open: "'", close: "'" },
  ],
  folding: {
    markers: {
      start: /^\s*#pragma\s+region\b/,
      end: /^\s*#pragma\s+endregion\b/,
    },
  },
};

export const CPP_MONARCH_LANGUAGE: monaco.languages.IMonarchLanguage = {
  defaultToken: '',
  tokenPostfix: '.cpp',
  brackets: [
    { token: 'delimiter.curly', open: '{', close: '}' },
    { token: 'delimiter.parenthesis', open: '(', close: ')' },
    { token: 'delimiter.square', open: '[', close: ']' },
    { token: 'delimiter.angle', open: '<', close: '>' },
  ],
  controlKeywords: [
    'if',
    'else',
    'for',
    'while',
    'do',
    'switch',
    'case',
    'default',
    'break',
    'continue',
    'return',
    'goto',
    'try',
    'catch',
    'throw',
    'co_await',
    'co_return',
    'co_yield',
  ],
  keywords: [
    'alignas',
    'alignof',
    'and',
    'and_eq',
    'asm',
    'auto',
    'bitand',
    'bitor',
    'bool',
    'char',
    'char8_t',
    'char16_t',
    'char32_t',
    'class',
    'compl',
    'concept',
    'const',
    'consteval',
    'constexpr',
    'constinit',
    'const_cast',
    'decltype',
    'delete',
    'double',
    'dynamic_cast',
    'enum',
    'explicit',
    'export',
    'extern',
    'false',
    'final',
    'float',
    'friend',
    'inline',
    'int',
    'long',
    'mutable',
    'namespace',
    'new',
    'noexcept',
    'not',
    'not_eq',
    'nullptr',
    'operator',
    'or',
    'or_eq',
    'override',
    'private',
    'protected',
    'public',
    'register',
    'reinterpret_cast',
    'requires',
    'short',
    'signed',
    'sizeof',
    'static',
    'static_assert',
    'static_cast',
    'struct',
    'template',
    'this',
    'thread_local',
    'true',
    'typedef',
    'typeid',
    'typename',
    'union',
    'unsigned',
    'using',
    'virtual',
    'void',
    'volatile',
    'wchar_t',
    'xor',
    'xor_eq',
  ],
  stlTypes: [
    'string',
    'string_view',
    'wstring',
    'vector',
    'map',
    'unordered_map',
    'set',
    'unordered_set',
    'multimap',
    'multiset',
    'array',
    'deque',
    'list',
    'forward_list',
    'stack',
    'queue',
    'priority_queue',
    'pair',
    'tuple',
    'optional',
    'variant',
    'any',
    'span',
    'unique_ptr',
    'shared_ptr',
    'weak_ptr',
    'function',
    'ostream',
    'istream',
    'iostream',
    'stringstream',
    'ostringstream',
    'istringstream',
    'size_t',
    'ptrdiff_t',
    'int8_t',
    'int16_t',
    'int32_t',
    'int64_t',
    'uint8_t',
    'uint16_t',
    'uint32_t',
    'uint64_t',
    'exception',
    'runtime_error',
    'invalid_argument',
    'logic_error',
    'out_of_range',
    'domain_error',
    'monostate',
    'nullopt_t',
  ],
  operators: [
    '=',
    '>',
    '<',
    '!',
    '~',
    '?',
    ':',
    '==',
    '<=',
    '>=',
    '!=',
    '&&',
    '||',
    '++',
    '--',
    '+',
    '-',
    '*',
    '/',
    '&',
    '|',
    '^',
    '%',
    '<<',
    '>>',
    '+=',
    '-=',
    '*=',
    '/=',
    '&=',
    '|=',
    '^=',
    '%=',
    '<<=',
    '>>=',
    '<=>',
    '->',
    '::',
  ],
  symbols: /[=><!~?:&|+\-*/^%]+/,
  escapes: /\\(?:[0abfnrtv\\"']|x[0-9A-Fa-f]{1,4}|u[0-9A-Fa-f]{4}|U[0-9A-Fa-f]{8})/,
  integersuffix: /(?:[uU](?:ll|LL|l|L)|(?:ll|LL|l|L)?[uU]?)/,
  floatsuffix: /[fFlL]?/,
  tokenizer: {
    root: [
      [/(?:u8|u|U|L)?R"([^ ()\\\t]*)\(/, { token: 'string.raw.begin', next: '@raw.$1' }],
      [/^\s*#\s*include\b/, { token: 'keyword.directive.include', next: '@include' }],
      [/^\s*#\s*[a-zA-Z_]\w*/, 'keyword.directive'],
      { include: '@whitespace' },
      [/\[\s*\[/, { token: 'annotation', next: '@annotation' }],
      [/[a-zA-Z_]\w*(?=\s*::)/, 'namespace'],
      [
        /[A-Z][a-zA-Z0-9_]*[a-z][a-zA-Z0-9_]*/,
        {
          cases: {
            '@keywords': 'keyword',
            '@default': 'type.identifier',
          },
        },
      ],
      [
        /[a-zA-Z_]\w*(?=\s*\()/,
        {
          cases: {
            '@controlKeywords': 'keyword.control',
            '@keywords': 'keyword',
            '@stlTypes': 'type',
            '@default': 'function',
          },
        },
      ],
      [
        /[a-zA-Z_]\w*/,
        {
          cases: {
            '@controlKeywords': 'keyword.control',
            '@keywords': 'keyword',
            '@stlTypes': 'type',
            '@default': 'identifier',
          },
        },
      ],
      [/[{}()<>[\]]/, '@brackets'],
      [
        /@symbols/,
        {
          cases: {
            '@operators': 'operator',
            '@default': '',
          },
        },
      ],
      [/\d*\d+[eE](?:[-+]?\d+)?@floatsuffix/, 'number.float'],
      [/\d*\.\d+(?:[eE][-+]?\d+)?@floatsuffix/, 'number.float'],
      [/0[xX][0-9a-fA-F']*[0-9a-fA-F]@integersuffix/, 'number.hex'],
      [/0[0-7']*[0-7]@integersuffix/, 'number.octal'],
      [/0[bB][0-1']*[0-1]@integersuffix/, 'number.binary'],
      [/\d[\d']*\d@integersuffix/, 'number'],
      [/\d@integersuffix/, 'number'],
      [/[;,.]/, 'delimiter'],
      [/"([^"\\]|\\.)*$/, 'string.invalid'],
      [/"/, 'string', '@string'],
      [/'[^\\']'/, 'string'],
      [/(')(@escapes)(')/, ['string', 'string.escape', 'string']],
      [/'/, 'string.invalid'],
    ],
    whitespace: [
      [/[ \t\r\n]+/, ''],
      [/\/\*\*(?!\/)/, 'comment.doc', '@doccomment'],
      [/\/\*/, 'comment', '@comment'],
      [/\/\/.*\\$/, 'comment', '@linecomment'],
      [/\/\/.*$/, 'comment'],
    ],
    comment: [
      [/[^/*]+/, 'comment'],
      [/\*\//, 'comment', '@pop'],
      [/[/*]/, 'comment'],
    ],
    linecomment: [
      [/.*[^\\]$/, 'comment', '@pop'],
      [/[^]+/, 'comment'],
    ],
    doccomment: [
      [/[^/*]+/, 'comment.doc'],
      [/\*\//, 'comment.doc', '@pop'],
      [/[/*]/, 'comment.doc'],
    ],
    string: [
      [/[^\\"]+/, 'string'],
      [/@escapes/, 'string.escape'],
      [/\\./, 'string.escape.invalid'],
      [/"/, 'string', '@pop'],
    ],
    raw: [
      [/[^)]+/, 'string.raw'],
      [/\)$S2"/, { token: 'string.raw.end', next: '@pop' }],
      [/\)/, 'string.raw'],
    ],
    annotation: [
      { include: '@whitespace' },
      [/using|alignas/, 'keyword'],
      [/[a-zA-Z0-9_]+/, 'annotation'],
      [/[,:]/, 'delimiter'],
      [/[()]/, '@brackets'],
      [/\]\s*\]/, { token: 'annotation', next: '@pop' }],
    ],
    include: [
      [
        /(\s*)(<)([^<>]*)(>)/,
        [
          '',
          'keyword.directive.include.begin',
          'string.include.identifier',
          { token: 'keyword.directive.include.end', next: '@pop' },
        ],
      ],
      [
        /(\s*)(")([^"]*)(")/,
        [
          '',
          'keyword.directive.include.begin',
          'string.include.identifier',
          { token: 'keyword.directive.include.end', next: '@pop' },
        ],
      ],
      [/$/, '', '@pop'],
    ],
  },
};

let initialized = false;

export function ensureMonacoConfigured(): typeof monaco {
  if (initialized) return monaco;
  initialized = true;

  const globalObj = self as unknown as {
    MonacoEnvironment?: {
      getWorker: (_moduleId: string, label: string) => Worker;
    };
  };

  globalObj.MonacoEnvironment = {
    getWorker(_moduleId: string, label: string) {
      if (label === 'json') return new jsonWorker();
      if (label === 'typescript' || label === 'javascript') return new tsWorker();
      return new editorWorker();
    },
  };

  loader.config({ monaco });

  monaco.languages.typescript.typescriptDefaults.setCompilerOptions({
    target: monaco.languages.typescript.ScriptTarget.ESNext,
    module: monaco.languages.typescript.ModuleKind.ESNext,
    moduleResolution: monaco.languages.typescript.ModuleResolutionKind.NodeJs,
    allowNonTsExtensions: true,
    strict: true,
    noUncheckedIndexedAccess: true,
    esModuleInterop: true,
    noEmit: true,
  });

  monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({
    noSemanticValidation: false,
    noSyntaxValidation: false,
  });

  monaco.languages.register({
    id: 'cpp',
    extensions: ['.cpp', '.cc', '.cxx', '.hpp', '.hh', '.hxx', '.h'],
    aliases: ['C++', 'Cpp', 'cpp'],
  });
  monaco.languages.setLanguageConfiguration('cpp', CPP_LANGUAGE_CONFIG);
  monaco.languages.setMonarchTokensProvider('cpp', CPP_MONARCH_LANGUAGE);

  monaco.editor.defineTheme('dp-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'keyword.control', foreground: 'BB9AF7' },
      { token: 'keyword.directive', foreground: 'BB9AF7' },
      { token: 'keyword.directive.include', foreground: 'BB9AF7' },
      { token: 'keyword', foreground: '7AA2F7' },
      { token: 'type', foreground: '2AC3DE' },
      { token: 'type.identifier', foreground: '2AC3DE' },
      { token: 'namespace', foreground: '2AC3DE' },
      { token: 'function', foreground: '7AA2F7' },
      { token: 'string', foreground: '9ECE6A' },
      { token: 'string.include.identifier', foreground: '9ECE6A' },
      { token: 'string.raw', foreground: '9ECE6A' },
      { token: 'string.escape', foreground: 'E0AF68' },
      { token: 'annotation', foreground: 'E0AF68' },
      { token: 'number', foreground: 'FF9E64' },
      { token: 'comment', foreground: '7882B0', fontStyle: 'italic' },
      { token: 'operator', foreground: '89DDFF' },
      { token: 'delimiter', foreground: 'A9B1D6' },
    ],
    colors: {
      'editor.background': '#16161e',
      'editor.foreground': '#c0caf5',
      'editor.lineHighlightBackground': '#1f2335',
      'editorLineNumber.foreground': '#737eae',
      'editorLineNumber.activeForeground': '#c0caf5',
      'editorGutter.background': '#16161e',
      'editorWidget.background': '#1f2335',
      'editorWidget.border': '#3b4261',
      'editorCursor.foreground': '#7aa2f7',
      'editor.selectionBackground': '#364a82',
    },
  });

  monaco.editor.defineTheme('dp-gruvbox-black', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'keyword.control', foreground: 'FB4934' },
      { token: 'keyword.directive', foreground: 'FE8019' },
      { token: 'keyword.directive.include', foreground: 'FE8019' },
      { token: 'keyword', foreground: 'FB4934' },
      { token: 'type', foreground: 'FABD2F' },
      { token: 'type.identifier', foreground: 'FABD2F' },
      { token: 'namespace', foreground: '8EC07C' },
      { token: 'function', foreground: 'B8BB26' },
      { token: 'string', foreground: 'B8BB26' },
      { token: 'string.include.identifier', foreground: '8EC07C' },
      { token: 'string.raw', foreground: 'B8BB26' },
      { token: 'string.escape', foreground: 'FE8019' },
      { token: 'annotation', foreground: 'D3869B' },
      { token: 'number', foreground: 'D3869B' },
      { token: 'comment', foreground: '928374', fontStyle: 'italic' },
      { token: 'operator', foreground: '8EC07C' },
      { token: 'delimiter', foreground: 'D5C4A1' },
    ],
    colors: {
      'editor.background': '#1d2021',
      'editor.foreground': '#ebdbb2',
      'editor.lineHighlightBackground': '#282828',
      'editorLineNumber.foreground': '#928374',
      'editorLineNumber.activeForeground': '#fabd2f',
      'editorGutter.background': '#1d2021',
      'editorWidget.background': '#32302f',
      'editorWidget.border': '#504945',
      'editorCursor.foreground': '#fabd2f',
      'editor.selectionBackground': '#504024',
    },
  });

  return monaco;
}

export function getModelUri(filePath: string): monaco.Uri {
  const clean = filePath.replace(/^\/+/, '');
  return monaco.Uri.parse(`file:///${clean}`);
}
