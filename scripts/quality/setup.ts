import { chmod, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
const tools = {
  lychee: { version: '0.24.2', url: 'https://github.com/lycheeverse/lychee/releases/download/lychee-v0.24.2/lychee-x86_64-unknown-linux-gnu.tar.gz', sha256: '1f4e0ef7f6554a6ed33dd7ac144fb2e1bbed98598e7af973042fc5cd43951c9a', archive: true },
  'osv-scanner': { version: '2.7.1', url: 'https://github.com/google/osv-scanner/releases/download/v2.7.1/osv-scanner_linux_amd64', sha256: 'fb7dab19a8bd9bbe5c3189f09d4b7ee1820c9553a23bac202648a56efd2f6ee8', archive: false },
};
if (process.platform !== 'linux' || process.arch !== 'x64') throw new Error('Pinned quality binaries currently support Linux x86_64');
await mkdir('.tools/quality', { recursive: true });
const requested = process.argv.slice(2);
for (const [name, tool] of Object.entries(tools)) {
  if (requested.length && !requested.includes(name)) continue;
  const target = resolve('.tools/quality', name);
  const stamp = target + '.version';
  if (await Bun.file(target).exists() && await Bun.file(stamp).exists() && (await Bun.file(stamp).text()).trim() === tool.version) continue;
  const response = await fetch(tool.url, { signal: AbortSignal.timeout(120000) });
  if (!response.ok) throw new Error(`Download ${name}: HTTP ${response.status}`);
  const data = new Uint8Array(await response.arrayBuffer());
  const hash = new Bun.CryptoHasher('sha256').update(data).digest('hex');
  if (hash !== tool.sha256) throw new Error(`Checksum mismatch for ${name}`);
  if (tool.archive) {
    const archive = target + '.tar.gz';
    await Bun.write(archive, data);
    const child = Bun.spawn(['tar', '-xzf', archive, '-C', '.tools/quality', '--strip-components=1', 'lychee-x86_64-unknown-linux-gnu/lychee'], { stdout: 'inherit', stderr: 'inherit' });
    if (await child.exited) throw new Error(`Extracting ${name} failed`);
  } else await Bun.write(target, data);
  await chmod(target, 0o755);
  await Bun.write(stamp, tool.version + '\n');
  console.log(`Installed project-local ${name} ${tool.version}`);
}
if (requested.some(name => !(name in tools))) throw new Error('Unknown quality tool');

if (!requested.length) {
  const lint = Bun.spawn([process.execPath, 'install', '--cwd', '.quality/lint', '--frozen-lockfile'], { stdout: 'inherit', stderr: 'inherit' });
  if (await lint.exited) throw new Error('Installing isolated lint runtime failed');
}
