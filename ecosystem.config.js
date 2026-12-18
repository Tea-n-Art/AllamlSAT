module.exports = {
  apps: [{
    name:        'allaml-sat',
    script:      'server.js',
    cwd:         'C:\\AllamlSAT',
    watch:       false,
    autorestart: true,
    max_restarts: 10,
    env: {
      NODE_ENV: 'production',
      PORT:     '7001'
    },
    log_file:    'C:\\AllamlSAT\\logs\\combined.log',
    out_file:    'C:\\AllamlSAT\\logs\\out.log',
    error_file:  'C:\\AllamlSAT\\logs\\error.log',
    time:        true
  }]
};
