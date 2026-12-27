// Applies backend/main.lua's patches to the installed Steam client the way Millennium
// does it: `transforms` only run inside the first match of `find`.
import { expect, test } from 'bun:test';
import { Glob } from 'bun';
import { existsSync } from 'node:fs';
import { homedir } from 'node:os';

const lua = await Bun.file(`${import.meta.dir}/../backend/main.lua`).text();
const local = (name: string) => lua.match(new RegExp(`local ${name} = \\[=\\[(.*?)\\]=\\]`))![1];
const panel = local('panel').replaceAll('#{{self}}', 'window.SELF').replace(/\\(\d)/g, '$$$1');

const steamui = `${homedir()}/.local/share/Steam/steamui`;
// there is no client to patch on machines without Steam, such as CI
const installed = existsSync(steamui);
const chunks = await Promise.all(
	[...(installed ? new Glob('chunk~*.js').scanSync(steamui) : [])].map((file) => Bun.file(`${steamui}/${file}`).text()),
);

for (const name of ['steam_field', 'shortcut_field']) {
	test.skipIf(!installed)(`${name} is patched`, () => {
		const find = new RegExp(local(name));
		const hits = chunks.filter((source) => find.test(source));
		expect(hits.length).toBe(1);

		const scope = hits[0].match(find)![0];
		const replaced = scope.replace(find, `$1,${panel}`);
		expect(replaced).not.toBe(scope);
		expect(replaced).toContain('window.SELF?.presets?.Panel');

		const patched = hits[0].replace(scope, () => replaced);
		expect(() => new Bun.Transpiler({ loader: 'js' }).scan(patched)).not.toThrow();
	});
}
