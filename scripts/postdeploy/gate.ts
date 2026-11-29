import { securityGate } from './core';
const tool = process.argv[2];
if (tool !== 'testssl' && tool !== 'zap') throw new Error('Expected testssl or zap');
const dir = `postdeploy-reports/${tool}`;
const code = Number((await Bun.file(`${dir}/exit-code.txt`).text()).trim());
const result = securityGate(tool, await Bun.file(`${dir}/report.json`).json(), code);
await Bun.write(`${dir}/summary.json`, JSON.stringify({ tool, scannerExitCode: code, findings: result.findings.length, blocking: result.blocking }, null, 2));
console.log(`${tool}: ${result.findings.length} findings; ${result.blocking.length} high/critical findings`);
process.exitCode = result.blocking.length ? 2 : 0;
