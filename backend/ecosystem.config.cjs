// Run with: pm2 start ecosystem.config.cjs   (or: pm2 reload mistri-backend)
// Cluster mode spreads requests over one worker per CPU core.
module.exports = {
  apps: [
    {
      name: 'mistri-backend',
      script: 'server.js',
      instances: 'max',
      exec_mode: 'cluster',
      max_memory_restart: '500M',
      env: { NODE_ENV: 'production' },
    },
  ],
};
