// PR gate: validate gallery.json + every entry folder. Dependency-free node.
// Rules mirror README.md: license allowlist, 25 MB scene cap, 512 KB thumb cap,
// slug/folder/manifest consistency.
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const LICENSES = ['CC0-1.0', 'CC-BY-4.0', 'MIT'];
const SCENE_CAP = 25 * 1024 * 1024;
const THUMB_CAP = 512 * 1024;
const SLUG_RE = /^[a-z0-9][a-z0-9-]*$/;
const SKIP_DIRS = new Set(['.git', '.github', 'scripts', 'node_modules']);

let failures = 0;
/** @param {boolean} ok @param {string} label */
function check(ok, label) {
	console.log((ok ? 'PASS ' : 'FAIL ') + label);
	if (!ok) failures++;
}

let gallery;
try {
	gallery = JSON.parse(fs.readFileSync(path.join(ROOT, 'gallery.json'), 'utf8'));
} catch (e) {
	check(false, 'gallery.json parses: ' + e.message);
	process.exit(1);
}
check(gallery.version === 1, 'gallery.json version is 1');
check(Array.isArray(gallery.entries), 'gallery.json has an entries array');

const seen = new Set();
for (const entry of gallery.entries ?? []) {
	const tag = `entry "${entry.slug}"`;
	check(SLUG_RE.test(entry.slug ?? ''), `${tag}: slug is lowercase letters/digits/dashes`);
	check(!seen.has(entry.slug), `${tag}: slug is unique`);
	seen.add(entry.slug);
	check(!!entry.title && String(entry.title).length <= 80, `${tag}: title present (max 80 chars)`);
	check(!!entry.author, `${tag}: author present`);
	check(LICENSES.includes(entry.license), `${tag}: license one of ${LICENSES.join('/')}`);
	check((entry.description ?? '').length <= 300, `${tag}: description max 300 chars`);

	const remote = /^https:\/\/raw\.githubusercontent\.com\//.test(entry.scene ?? '');
	if (remote) {
		check(true, `${tag}: scene is an absolute raw.githubusercontent URL (size not checked)`);
	} else {
		check((entry.scene ?? '').startsWith(entry.slug + '/'), `${tag}: scene path lives in the slug folder`);
		const scenePath = path.join(ROOT, entry.scene ?? '');
		const exists = fs.existsSync(scenePath);
		check(exists, `${tag}: scene file exists`);
		if (exists) {
			const size = fs.statSync(scenePath).size;
			check(size <= SCENE_CAP, `${tag}: scene ${size} B <= 25 MB`);
			check(entry.bytes === size, `${tag}: bytes field (${entry.bytes}) matches the file (${size})`);
		}
	}
	const thumbPath = path.join(ROOT, entry.thumb ?? '');
	const thumbOk = !!entry.thumb && fs.existsSync(thumbPath);
	check(thumbOk, `${tag}: thumb exists`);
	if (thumbOk) check(fs.statSync(thumbPath).size <= THUMB_CAP, `${tag}: thumb <= 512 KB`);

	const metaPath = path.join(ROOT, entry.slug ?? '', 'entry.json');
	let meta = null;
	try {
		meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
	} catch {}
	check(!!meta, `${tag}: entry.json parses`);
	if (meta) {
		check(meta.title === entry.title, `${tag}: entry.json title matches gallery.json`);
		check(meta.license === entry.license, `${tag}: entry.json license matches gallery.json`);
		check(meta.author === entry.author, `${tag}: entry.json author matches gallery.json`);
	}
}

// no orphan folders — every scene folder must be listed
for (const dir of fs.readdirSync(ROOT, { withFileTypes: true })) {
	if (!dir.isDirectory() || SKIP_DIRS.has(dir.name)) continue;
	check(seen.has(dir.name), `folder "${dir.name}" is listed in gallery.json`);
}

console.log(failures === 0 ? 'ALL PASS' : failures + ' FAILURES');
process.exit(failures === 0 ? 0 : 1);
