/** Run the scanner in a loopback-only Linux network namespace, including browser background traffic. */
import { resolve } from 'node:path';
import { userInfo } from 'node:os';
if (process.platform !== 'linux') throw new Error('Offline scanner requires Linux network namespaces (unshare and ip).');
const args = process.argv.slice(2);
const scanCommand = args[0] === '--interactions'
  ? [process.execPath, '--bun', resolve('node_modules/@playwright/test/cli.js'), 'test', 'tests/wcag.spec.ts', 'tests/accessibility.spec.ts', 'tests/behavior.spec.ts', 'tests/contact.spec.ts', '--workers=2', ...args.slice(1)]
  : [process.execPath, resolve('scripts/accessibility/scan.ts'), ...args];
// Hosted CI may prohibit unprivileged user namespaces. Only its network setup
// needs sudo; runuser drops back to the job user before executing project code.
const scanEnvironment = ['PATH', 'SITE_DIR', 'A11Y_REPORT_DIR', 'PLAYWRIGHT_BROWSERS_PATH'].flatMap(key => process.env[key] ? [`${key}=${process.env[key]}`] : []);
const command = process.env.A11Y_NETNS_MODE === 'sudo'
  ? ['sudo', '-n', 'unshare', '--net', 'sh', '-c',
      'ip link set lo up && scan_user="$1" && shift && exec runuser -u "$scan_user" -- env A11Y_NETWORK_ISOLATED=1 IBM_TELEMETRY_DISABLED=true "$@"',
      'a11y-offline', userInfo().username, '/usr/bin/env', ...scanEnvironment, ...scanCommand]
  : ['unshare', '--user', '--map-root-user', '--net', 'sh', '-c',
      'ip link set lo up && export A11Y_NETWORK_ISOLATED=1 && exec "$@"',
      'a11y-offline', ...scanCommand];
const child = Bun.spawn(command, { stdin: 'inherit', stdout: 'inherit', stderr: 'inherit', env: { ...process.env, IBM_TELEMETRY_DISABLED: 'true' } });
for (const signal of ['SIGINT', 'SIGTERM'] as const) process.on(signal, () => child.kill(signal));
const code = await child.exited;
if (code === 1) console.error(`Accessibility scan exited ${code}. If unshare was denied, enable unprivileged user/network namespaces for this runner; no scan was certified offline.`);
process.exitCode = code;
