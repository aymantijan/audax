import test from 'node:test';
import assert from 'node:assert/strict';
import { poleOfPath, moduleOfPath, isModuleEnabled, withModule, POLES, MODULES } from '../src/utils/navigation.js';
import { searchIndex } from '../src/utils/global-search.js';

test('every URL lands in the right section', () => {
  assert.equal(poleOfPath('/today').key, 'today');
  assert.equal(poleOfPath('/goals').key, 'today');
  assert.equal(poleOfPath('/learning/course/abc').key, 'etudes');
  assert.equal(poleOfPath('/learning/readings/library').key, 'etudes');
  assert.equal(poleOfPath('/finance'), null); // Patrimoine paused (2026-12-06): out of the menus
  assert.equal(isModuleEnabled({}, 'finance'), false);
  assert.equal(poleOfPath('/trading/account/1'), null); // removed module
  assert.equal(poleOfPath('/businesses/x'), null); // removed module
  assert.equal(poleOfPath('/health').key, 'sante');
  assert.equal(poleOfPath('/habits').key, 'habitudes');
  assert.equal(poleOfPath('/settings'), null);
});

test('the longest route wins for the current page', () => {
  assert.equal(moduleOfPath('/learning/readings'), 'readings');
  assert.equal(moduleOfPath('/learning'), 'learning');
  assert.equal(moduleOfPath('/learning/course/1'), 'learning');
});

test('module switches: defaults, removed modules, toggling', () => {
  assert.equal(isModuleEnabled({}, 'focus'), false);
  assert.equal(isModuleEnabled({ enabledModules: { creative: true } }, 'creative'), true);
  assert.equal(isModuleEnabled({ enabledModules: { trading: true } }, 'trading'), false); // removed module
  const em = withModule({ enabledModules: { trading: true } }, 'focus', true);
  assert.deepEqual(em, { trading: true, focus: true }); // old flags are kept, just ignored
  assert.equal(isModuleEnabled({}, 'health'), true); // no flag: always on
});

test('Simple mode leaves the expert pages out of the menus', () => {
  assert.equal(isModuleEnabled({ uiLevel: 'simple' }, 'skills'), false);
  assert.equal(isModuleEnabled({ uiLevel: 'simple' }, 'timeline'), false);
  assert.equal(isModuleEnabled({ uiLevel: 'simple' }, 'habits'), true);
  assert.equal(isModuleEnabled({ uiLevel: 'expert' }, 'skills'), true);
  assert.equal(isModuleEnabled({}, 'skills'), true); // older accounts: expert
});

test('every section module exists', () => {
  for (const p of POLES) for (const k of p.modules) assert.ok(MODULES[k], k);
});

test('search ignores accents and puts pages and actions first', () => {
  const index = [
    { id: '1', label: 'Dépenses de septembre', domain: 'Finance' },
    { id: '2', label: 'Noter une dépense ou un revenu', domain: 'Action', kind: 'action' },
  ];
  const res = searchIndex(index, 'depense');
  assert.equal(res.length, 2);
  assert.equal(res[0].id, '2');
  assert.equal(searchIndex(index, '').length, 1); // empty query: quick actions
});
