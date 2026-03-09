// Launcher that clears CLAUDECODE before starting the orchestrator
delete process.env.CLAUDECODE;
process.env.DATA_DIR = process.env.DATA_DIR || process.cwd();
process.env.ANTHROPIC_BASE_URL = process.env.ANTHROPIC_BASE_URL || 'http://localhost:9212';

import('./src/orchestrator.js');
