import path from 'node:path';

const nodeModulesDir = process.env.DP_RUNNER_NODE_MODULES || '/runner/node_modules';

export default {
  resolve: {
    alias: {
      vitest: path.join(nodeModulesDir, 'vitest', 'dist', 'index.js'),
    },
  },
  test: {
    environment: 'node',
    globals: false,
    pool: 'forks',
    isolate: true,
    fileParallelism: false,
    cache: false,
  },
};
