/* node tools/check_school.cjs _site   (offline, no credentials) */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');

async function check() {
  const root = path.resolve(process.argv[2] || '_site');
  const js = fs.readFileSync(path.join(root, 'static/school.js'), 'utf8');
  const sandbox = {window: {}};
  vm.runInNewContext(js, sandbox);
  const study = sandbox.window.KazeSchool;
  await study.ready;
  assert.equal(study.count, 43);
  const examples = [
    'Odborná esej', 'Píšu reflexi', 'Případová studie', 'Zkrať odstavec', 'Formátování dokumentu',
    'Metoda studie', 'Poznámky pod čarou', 'Zkontroluj odpověď AI', 'Vzájemné hodnocení', 'Chci psát sama',
    'Vyřeš klauzuru', 'Ústavní stížnost', 'Ověř zdroje', 'Platnost úsudku', 'Nosné důvody soudu',
    'Test proporcionality', 'Zápis z jednání', 'Seminární otázky', 'Ekonomie', 'Vyber téma', 'Krátký projev',
    'Jeden snímek', 'Skupinový úkol', 'Nerozumím', 'Zkoušej mě', 'Vyber správnou možnost', 'Pracovní list',
    'Nauč mě všechno', 'Časová osa', 'Excel', 'Plán výuky', 'Převod jednotek', 'Termín zkoušky',
    'Anglické slovíčko', 'Přelož', 'E-mail klientovi', 'Interní report', 'Můžu to říct takto?',
    'Slovníček', 'Write a short paragraph', 'Simulace rozhovoru', 'Vyjednávání', 'E-mail vyučujícímu',
  ];
  const book = fs.readFileSync(path.join(root, 'skola/Postupy.txt'), 'utf8');
  const headings = [...book.matchAll(/^\d\d\. (.+)$/gm)];
  assert.equal(examples.length, study.count);
  for (const [i, example] of examples.entries()) {
    const id = i + 1, title = headings[i][0];
    assert.ok(study.select(example).includes(id), example);
    assert.equal(study.select('Postup ' + id)[0], id);
    assert.equal(study.select(headings[i][1])[0], id);
    assert.ok(study.system.includes(title));
    const seen = new Set();
    assert.ok(study.context([id], seen).includes(title));
    assert.equal(study.context([id], seen), '');
  }
  assert.equal(study.select('Co k večeři?').length, 0);
  assert.equal(study.select('', [{ name: '01-klauzura.pdf' }])[0], 11);
  assert.deepEqual([...study.select('Zkrať esej a ověř citace')], [4, 1, 13]);
  assert.ok(!study.select('test proporcionality').includes(27));
  console.log('Checked 43 routes, names, IDs, attachment names, combinations and replay.');
}
check().catch(error => { console.error(error); process.exitCode = 1; });
