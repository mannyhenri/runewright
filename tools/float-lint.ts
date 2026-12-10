// The float lint rule: fails the build if a floating-point operation appears in a simulation
// package. Run with `node tools/float-lint.ts` (or `npm run lint`). Exit code 1 on any finding.
//
// A simulation package is one whose package.json says `runewright.kind: "simulation"`.
// In those packages every number must stay a whole number, so anything that could produce a
// fraction or lose precision is forbidden: `/` and `*` on numbers, `**`, fractional literals,
// most of Math, the float typed arrays, and the clock. Big-integer arithmetic is allowed.
//
// One exception exists: the lines marked `// exact:` in the files listed in EXACT_KERNEL,
// which hold the few primitives proven to give exact whole-number results.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

export const RULES: Record<string, string> = {
  'float-literal': 'number literals must be whole numbers no larger than 2^53',
  division: '`/` on numbers gives fractions; use divInt, div or mulDiv from the fixed package',
  multiplication: '`*` on numbers can lose precision; use Math.imul, mulInt, mul or mulDiv',
  exponent: '`**` on numbers is floating point',
  'math-member': 'only Math.imul, Math.clz32, Math.abs, Math.min and Math.max are allowed',
  'float-global': 'floating-point globals are not allowed',
  'float-method': 'floating-point methods are not allowed',
  'number-member': 'only Number.isInteger, isSafeInteger, MAX_SAFE_INTEGER and MIN_SAFE_INTEGER are allowed',
  clock: 'the simulation must not read the clock',
  'exact-marker': '`// exact:` is only allowed in the exact-arithmetic kernel',
};

/** The only files where `// exact:` lines may bypass the rules. */
export const EXACT_KERNEL = ['packages/fixed/src/exact.ts'];

const MATH_ALLOWED = new Set(['imul', 'clz32', 'abs', 'min', 'max']);
const NUMBER_ALLOWED = new Set(['isInteger', 'isSafeInteger', 'MAX_SAFE_INTEGER', 'MIN_SAFE_INTEGER']);
const FLOAT_GLOBALS = new Set(['Float16Array', 'Float32Array', 'Float64Array', 'parseFloat', 'NaN', 'Infinity']);
const FLOAT_METHODS = new Set([
  'toFixed', 'toPrecision', 'toExponential',
  'getFloat16', 'getFloat32', 'getFloat64', 'setFloat16', 'setFloat32', 'setFloat64',
]);
const CLOCKS = new Set(['Date', 'performance']);
const EXACT_MARK = /\/\/\s*exact:/;

const K = ts.SyntaxKind;
const OPERATORS = new Map<ts.SyntaxKind, string>([
  [K.SlashToken, 'division'],
  [K.SlashEqualsToken, 'division'],
  [K.AsteriskToken, 'multiplication'],
  [K.AsteriskEqualsToken, 'multiplication'],
  [K.AsteriskAsteriskToken, 'exponent'],
  [K.AsteriskAsteriskEqualsToken, 'exponent'],
]);

export interface Violation {
  file: string;
  line: number;
  column: number;
  rule: string;
  message: string;
}

export interface LintResult {
  packages: string[];
  files: string[];
  violations: Violation[];
  /** Lines in the kernel that use the exact-arithmetic exception. */
  exactLines: { file: string; line: number; text: string }[];
}

const OPTIONS: ts.CompilerOptions = {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  lib: ['lib.es2023.d.ts'],
  types: [],
  strict: true,
  noEmit: true,
  skipLibCheck: true,
  allowImportingTsExtensions: true,
};

const slashed = (p: string): string => p.split(sep).join('/');

/** Names of the packages marked as simulation packages, sorted. */
export function simulationPackages(root: string): string[] {
  const dir = join(root, 'packages');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((name) => {
      const manifest = join(dir, name, 'package.json');
      return existsSync(manifest) && JSON.parse(readFileSync(manifest, 'utf8')).runewright?.kind === 'simulation';
    })
    .sort();
}

function sourceFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const found: string[] = [];
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) found.push(...sourceFiles(path));
    else if (/\.(ts|tsx|mts|cts|js|mjs|cjs)$/.test(name)) found.push(path);
  }
  return found;
}

/** True when the identifier is only a member or property name, not a use of a global. */
function isMemberName(node: ts.Identifier): boolean {
  const p = node.parent;
  if (ts.isPropertyAccessExpression(p)) return p.name === node;
  if (ts.isQualifiedName(p)) return p.right === node;
  return (
    (ts.isPropertyAssignment(p) || ts.isPropertySignature(p) || ts.isPropertyDeclaration(p) ||
      ts.isMethodDeclaration(p) || ts.isMethodSignature(p)) && p.name === node
  );
}

function checkFile(source: ts.SourceFile, file: string, checker: ts.TypeChecker, result: LintResult): void {
  const lines = source.text.split('\n');
  const inKernel = EXACT_KERNEL.includes(file);
  const exempt = new Set<number>();
  lines.forEach((text, i) => {
    if (!EXACT_MARK.test(text)) return;
    if (inKernel) {
      exempt.add(i + 1);
      result.exactLines.push({ file, line: i + 1, text: text.trim() });
    } else {
      result.violations.push({ file, line: i + 1, column: text.search(EXACT_MARK) + 1, rule: 'exact-marker', message: RULES['exact-marker'] });
    }
  });

  const report = (node: ts.Node, rule: string, detail = ''): void => {
    const { line, character } = source.getLineAndCharacterOfPosition(node.getStart(source));
    if (exempt.has(line + 1)) return;
    result.violations.push({ file, line: line + 1, column: character + 1, rule, message: RULES[rule] + (detail ? ` (${detail})` : '') });
  };

  const isBigInt = (node: ts.Expression): boolean => {
    const type = checker.getTypeAtLocation(node);
    const parts = type.isUnion() ? type.types : [type];
    return parts.length > 0 && parts.every((t) => (t.flags & ts.TypeFlags.BigIntLike) !== 0);
  };

  const visit = (node: ts.Node): void => {
    if (ts.isNumericLiteral(node)) {
      if (!Number.isSafeInteger(Number(node.text)) || /[.eE]/.test(node.getText(source)) && !/^0[xX]/.test(node.getText(source))) {
        report(node, 'float-literal', node.getText(source));
      }
    } else if (ts.isBinaryExpression(node)) {
      const rule = OPERATORS.get(node.operatorToken.kind);
      if (rule && !(isBigInt(node.left) && isBigInt(node.right))) report(node.operatorToken, rule);
    } else if (ts.isIdentifier(node) && !isMemberName(node)) {
      const name = node.text;
      const p = node.parent;
      const member = ts.isPropertyAccessExpression(p) && p.expression === node ? p.name.text : null;
      if (name === 'Math') {
        if (member === null || !MATH_ALLOWED.has(member)) report(node, 'math-member', member ? `Math.${member}` : 'Math');
      } else if (name === 'Number') {
        const called = ts.isCallExpression(p) && p.expression === node;
        if (!called && (member === null || !NUMBER_ALLOWED.has(member))) {
          report(node, 'number-member', member ? `Number.${member}` : 'Number');
        }
      } else if (FLOAT_GLOBALS.has(name)) {
        report(node, 'float-global', name);
      } else if (CLOCKS.has(name)) {
        report(node, 'clock', name);
      }
    } else if (ts.isPropertyAccessExpression(node) && FLOAT_METHODS.has(node.name.text)) {
      report(node.name, 'float-method', node.name.text);
    } else if (ts.isElementAccessExpression(node) && ts.isStringLiteralLike(node.argumentExpression) &&
      FLOAT_METHODS.has(node.argumentExpression.text)) {
      report(node.argumentExpression, 'float-method', node.argumentExpression.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
}

function emptyResult(): LintResult {
  return { packages: [], files: [], violations: [], exactLines: [] };
}

/** Checks every source file of every simulation package under root. */
export function lintSimulation(root: string): LintResult {
  const base = resolve(root);
  const result = emptyResult();
  result.packages = simulationPackages(base);
  const paths = result.packages.flatMap((name) => sourceFiles(join(base, 'packages', name, 'src')));
  const program = ts.createProgram(paths, OPTIONS);
  const checker = program.getTypeChecker();
  for (const path of paths) {
    const file = slashed(relative(base, path));
    result.files.push(file);
    const source = program.getSourceFile(path);
    if (!source) throw new Error(`float-lint could not read ${file}`);
    checkFile(source, file, checker, result);
  }
  sortViolations(result);
  return result;
}

const libCache = new Map<string, ts.SourceFile | undefined>();

/** Checks one piece of source text as if it were a file in a simulation package. */
export function lintText(code: string, file = 'packages/snippet/src/snippet.ts'): LintResult {
  const result = emptyResult();
  const virtual = resolve('/', file);
  const host = ts.createCompilerHost(OPTIONS);
  const readDisk = host.getSourceFile.bind(host);
  host.getSourceFile = (name, version) => {
    if (resolve(name) === virtual) return ts.createSourceFile(name, code, version, true);
    if (!libCache.has(name)) libCache.set(name, readDisk(name, version));
    return libCache.get(name);
  };
  const exists = host.fileExists.bind(host);
  host.fileExists = (name) => resolve(name) === virtual || exists(name);
  const program = ts.createProgram([virtual], OPTIONS, host);
  const source = program.getSourceFile(virtual);
  if (!source) throw new Error('float-lint could not read the snippet');
  result.files.push(file);
  checkFile(source, file, program.getTypeChecker(), result);
  sortViolations(result);
  return result;
}

function sortViolations(result: LintResult): void {
  result.violations.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line || a.column - b.column));
}

function main(argv: string[]): number {
  const at = argv.indexOf('--root');
  const root = at >= 0 ? argv[at + 1] : join(fileURLToPath(import.meta.url), '..', '..');
  const result = lintSimulation(root);
  for (const v of result.violations) console.error(`${v.file}:${v.line}:${v.column}  ${v.rule}  ${v.message}`);
  const summary =
    `float-lint: ${result.violations.length} violations in ${result.files.length} files of ` +
    `${result.packages.length} simulation packages (${result.exactLines.length} exact-kernel lines)`;
  if (result.violations.length > 0) {
    console.error(summary);
    return 1;
  }
  console.log(summary);
  return 0;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = main(process.argv.slice(2));
}
