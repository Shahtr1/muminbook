import { dirname, isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import frontendConfig from './eslint.config';
import { isAllowedPackageImport } from '../../scripts/workspace-boundaries.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const packagesDirectory = resolve(root, 'packages');
const workspaceImports = {
  create(context) {
    const filename = context.physicalFilename;
    const parts = relative(packagesDirectory, filename).split(/[\\/]/);
    const isNestedWorkspace = parts[0] === 'platform' || parts[1] === 'server';
    const source = parts.slice(0, isNestedWorkspace ? 3 : 2).join('/');
    const scope = resolve(packagesDirectory, source);
    function check(specifier) {
      if (!specifier) return;
      const name =
        specifier.type === 'TemplateLiteral' &&
        specifier.expressions.length === 0
          ? specifier.quasis[0].value.cooked
          : specifier.value;
      if (typeof name !== 'string') return;
      let permitted = true;

      if (name.startsWith('@muminbook/')) {
        permitted = isAllowedPackageImport(source, name);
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
      'packages/{admin,explorer,suhuf}/src/**/*.{ts,tsx}',
      'packages/{admin,explorer,suhuf}/server/src/**/*.{ts,tsx}',
      'packages/sada/src/**/*.{ts,tsx}',
    ],
    plugins: { workspace: { rules: { imports: workspaceImports } } },
    rules: { 'workspace/imports': 'error' },
  },
];
