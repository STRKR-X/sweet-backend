const path = require('node:path');

const app = (name) => ({
  name: `sweet-${name}`,
  cwd: path.join(__dirname, 'apps', name),
  script: 'dist/main.js',
  env: { NODE_ENV: 'production' },
});

module.exports = {
  apps: [
    app('api-gateway'),
    app('clients-service'),
    app('products-service'),
    app('production-service'),
    app('finance-service'),
    app('sales-service'),
    app('employees-service'),
  ],
};
