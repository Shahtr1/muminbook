import { dirname, isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import frontendConfig from './eslint.config';

const root = fileURLToPath(new URL('../../', import.meta.url));
const packagesDirectory = resolve(root, 'packages');
const muminbookPackage = /^@muminbook\/([^/]+)(?:\/(.*))?$/;

const allowedPackages: Record<string, string[]> = {
  'frontend/src': ['core', 'explorer', 'suhuf', 'web'],
  'backend/src': ['core', 'explorer-server', 'server', 'suhuf-server'],
  'explorer/src': ['core', 'web'],
  'explorer/server': ['core', 'server'],
  'suhuf/src': ['core', 'web'],
  'suhuf/server': ['core', 'server'],
  'platform/web/src': ['core'],
  'platform/server/src': ['core'],
  'platform/core/src': [],
};

const workspaceImports = {
  create(context) {
    const filename = context.physicalFilename;
    const parts = relative(packagesDirectory, filename).split(/[\\/]/);
    const source = parts.slice(0, parts[0] === 'platform' ? 3 : 2).join('/');
    const allowed = allowedPackages[source];
    if (!allowed) return {};

    const scope = resolve(packagesDirectory, source);
    function check(specifier) {
      if (!specifier) return;
      const name =
        specifier.type === 'TemplateLiteral' &&
        specifier.expressions.length === 0
          ? specifier.quasis[0].value.cooked
          : specifier.value;
      if (typeof name !== 'string') return;
      const dependency = name.match(muminbookPackage);
      let permitted = true;

      if (dependency) {
        const [, owner, entry] = dependency;
        permitted =
          allowed.includes(owner) &&
          (!['explorer', 'explorer-server', 'suhuf', 'suhuf-server'].includes(
            owner
          ) ||
            !entry);
      } else if (name.startsWith('@/')) {
        permitted = source === 'frontend/src' || source === 'backend/src';
      } else if (name.startsWith('.') || isAbsolute(name)) {
        const target = relative(scope, resolve(dirname(filename), name));
        permitted =
          target !== '..' &&
          !target.startsWith('../') &&
          !target.startsWith('..\\') &&
          !isAbsolute(target);
      }

      if (!permitted) {
        context.report({
          node: specifier,
          message: `Import "${name}" crosses the ${source} boundary. Use an allowed workspace's public exports.`,
        });
      }
    }

    return {
      ImportDeclaration: (node) => check(node.source),
      ExportNamedDeclaration: (node) => check(node.source),
      ExportAllDeclaration: (node) => check(node.source),
      ImportExpression: (node) => check(node.source),
      TSImportType: (node) => check(node.source ?? node.argument?.literal),
      TSExternalModuleReference: (node) => check(node.expression),
      CallExpression: (node) => {
        if (
          node.callee.type === 'Identifier' &&
          node.callee.name === 'require'
        ) {
          check(node.arguments[0]);
        }
      },
    };
  },
};

export default [
  ...frontendConfig,
  {
    files: [
      'packages/{frontend,backend}/src/**/*.{ts,tsx}',
      'packages/platform/{web,server,core}/src/**/*.{ts,tsx}',
      'packages/{explorer,suhuf}/{src,server}/**/*.{ts,tsx}',
    ],
    plugins: { workspace: { rules: { imports: workspaceImports } } },
    rules: { 'workspace/imports': 'error' },
  },
];
