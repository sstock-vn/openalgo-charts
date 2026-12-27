/**
 * The published releases the compatibility gate holds the working tree to, and
 * a read-only way to get their files. Shared by `scripts/check-compat.mjs`
 * (declarations) and `scripts/generate-saved-documents.mjs` (saved documents).
 *
 * A release is fetched with `npm pack`, which asks the configured registry for
 * the immutable tarball and checks its integrity, then unpacked into a cache
 * outside the repository. Nothing is installed and nothing is published. The
 * cache is keyed by version, so a second run needs no network.
 */
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import { gunzipSync } from 'node:zlib';

/** This package's published name, read from package.json, so the gate follows a rename. */
const NAME = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')).name;

/**
 * Each published release of this package the declarations gate compares
 * against, and why (COMPATIBILITY.md, Versioning). 0.1.0 is the first release
 * under this name and 0.2.0 breaks its import paths, so there is none yet: from
 * 0.2.1 the release step adds the previous release here (CONTRIBUTING.md, Compatibility gate).
 */
export const BASELINES = [];

/** The package this one grew from, whose releases wrote documents a host may still hold. */
const LEGACY_NAME = 'openalgo-charts';

/**
 * Releases of that package whose saved documents (chart state, drawings,
 * widget layout, workspace, alerts) this one still loads: the second half of
 * the gate, tests/saved-documents.test.ts. Their declarations are not compared;
 * the API line restarted at 0.1.0.
 */
export const LEGACY_BASELINES = [
  { version: '2.5.1', why: `documents ${LEGACY_NAME} 2.5.1 saved` },
  { version: '2.6.0', why: `documents ${LEGACY_NAME} 2.6.0 saved` },
  { version: '2.6.4', why: `documents ${LEGACY_NAME} 2.6.4 saved` },
  { version: '2.6.5', why: `documents ${LEGACY_NAME} 2.6.5 saved` },
  { version: '2.6.6', why: `documents ${LEGACY_NAME} 2.6.6 saved` },
  { version: '2.7.2', why: `documents ${LEGACY_NAME} 2.7.2 saved` },
  { version: '2.7.3', why: `documents ${LEGACY_NAME} 2.7.3 saved` },
  { version: '2.7.4', why: `documents ${LEGACY_NAME} 2.7.4 saved` },
];

/** Every release whose saved documents are committed and loaded: the legacy ones, then this package's. */
export const DOCUMENT_RELEASES = [...LEGACY_BASELINES, ...BASELINES];

/** The package a release version belongs to: the two lines' version numbers do not meet. */
const packageOf = (version) => (LEGACY_BASELINES.some((b) => b.version === version) ? LEGACY_NAME : NAME);

const CACHE = process.env.OAC_COMPAT_CACHE ?? join(tmpdir(), 'openalgo-charts-compat');

/**
 * The unpacked `package/` directory of one published release, fetched on first use.
 *
 * @param {string} version an exact release version
 * @returns {string} an absolute path holding that release's package.json and dist/
 */
export function packedRelease(version) {
  if (!/^\d+\.\d+\.\d+$/.test(version)) throw new Error(`compat: "${version}" is not an exact release version`);
  const name = packageOf(version);
  // A legacy release keeps the cache key it always had; this package's are prefixed by its name.
  const home = join(CACHE, name === LEGACY_NAME ? version : `${name.replace('/', '+')}@${version}`);
  const done = join(home, 'package');
  if (existsSync(join(home, '.complete'))) return done;

  // Unpack beside the final place and rename, so a run stopped halfway, or two
  // runs at once, never leave a half-written release that looks complete.
  const staging = join(CACHE, `.${version}-${process.pid}`);
  rmSync(staging, { recursive: true, force: true });
  mkdirSync(staging, { recursive: true });
  try {
    // The version was checked above, so the one argument built from it is safe
    // on a shell, which Windows needs to run npm.cmd.
    execSync(`npm pack ${name}@${version} --pack-destination "${staging}" --silent`, { stdio: ['ignore', 'pipe', 'pipe'] });
    const tgz = readdirSync(staging).find((f) => f.endsWith('.tgz'));
    if (tgz === undefined) throw new Error(`npm pack ${name}@${version} wrote no tarball`);
    untar(gunzipSync(readFileSync(join(staging, tgz))), staging);
    const manifest = JSON.parse(readFileSync(join(staging, 'package', 'package.json'), 'utf8'));
    if (manifest.name !== name || manifest.version !== version) {
      throw new Error(`npm pack returned ${manifest.name}@${manifest.version}, not ${name}@${version}`);
    }
    writeFileSync(join(staging, '.complete'), `${version}\n`);
    rmSync(home, { recursive: true, force: true });
    mkdirSync(dirname(home), { recursive: true });
    renameSync(staging, home);
  } catch (error) {
    rmSync(staging, { recursive: true, force: true });
    if (existsSync(join(home, '.complete'))) return done; // another run finished first
    throw new Error(
      `compat: cannot fetch ${name}@${version} (${error.message.split('\n')[0]}). ` +
        'The gate needs the registry once per version; set OAC_COMPAT_CACHE to reuse an unpacked cache.',
    );
  }
  return done;
}

/**
 * Unpack a ustar archive, regular files only. A registry tarball has no links
 * and no device entries, and a name that would land outside `dest` is refused.
 *
 * @param {Buffer} buf the uncompressed archive
 * @param {string} dest
 */
function untar(buf, dest) {
  const root = resolve(dest);
  let offset = 0;
  let longName = null;
  while (offset + 512 <= buf.length) {
    const header = buf.subarray(offset, offset + 512);
    if (header.every((b) => b === 0)) break;
    const field = (at, length) =>
      header
        .subarray(at, at + length)
        .toString('utf8')
        .replace(/\0[\s\S]*$/, '');
    const prefix = field(345, 155);
    let name = prefix ? `${prefix}/${field(0, 100)}` : field(0, 100);
    const size = parseInt(field(124, 12).trim() || '0', 8);
    const type = String.fromCharCode(header[156] || 0x30);
    const body = buf.subarray(offset + 512, offset + 512 + size);
    offset += 512 + Math.ceil(size / 512) * 512;
    if (type === 'x') {
      longName = /\d+ path=([^\n]*)\n/.exec(body.toString('utf8'))?.[1] ?? null;
      continue;
    }
    if (type === 'g') continue;
    if (longName !== null) {
      name = longName;
      longName = null;
    }
    if (type !== '0' && type !== '7') continue;
    const target = resolve(root, name);
    if (!target.startsWith(root + sep)) throw new Error(`tarball entry "${name}" points outside the package`);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, body);
  }
}
