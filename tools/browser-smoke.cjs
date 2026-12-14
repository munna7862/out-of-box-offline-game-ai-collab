/* Development smoke only: the game itself has no Playwright dependency. */
'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');
const levels = require('../levels/levels');
const quirks = require('../src/quirks');
const { solve } = require('./solve');

const entry = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
const exactButton = (page, name) => page.getByRole('button', { name, exact: true });
const cardName = (id) => quirks.byId[id].villager;
const bench = (page, laneName, i, value = 'Empty') =>
  exactButton(page, laneName + ', bench ' + (i + 1) + ': ' + value);

async function keyboard(button) {
  await button.focus();
  await button.press('Enter');
}
async function seat(page, id, lane, i, useTouch = false) {
  const down = useTouch ? (b) => b.tap() : keyboard;
  await down(exactButton(page, cardName(id)));
  await down(bench(page, lane, i));
}
async function selectStreet(page, i) {
  await keyboard(page.getByRole('button', { name: new RegExp('^Street ' + (i + 1) + ':') }));
  assert.equal(await page.locator('#street-title').innerText(), levels[i].title);
}
async function expectHeadlines(page, level) {
  assert.deepEqual(await page.locator('#edition .print').allTextContents(), level.branches.map(b => b.target));
  assert.equal(await page.locator('#edition .headline.hit').count(), level.branches.length);
}
async function setup(browser, mobile = false) {
  const ctx = await browser.newContext({
    offline: true,
    reducedMotion: 'reduce',
    ...(mobile ? { viewport: { width: 360, height: 800 }, hasTouch: true, isMobile: true } : {}),
  });
  const page = await ctx.newPage();
  const errors = [];
  const network = [];
  page.on('pageerror', err => errors.push(err.message));
  page.on('request', req => {
    if (/^(https?|wss?):/i.test(req.url())) network.push(req.url());
  });
  await page.goto(entry);
  await page.locator('#street-title').waitFor({ state: 'visible' });
  return { ctx, page, errors, network };
}
function assertLocal(session) {
  assert.deepEqual(session.errors, [], 'no uncaught browser errors');
  assert.deepEqual(session.network, [], 'no network requests while playing');
}
async function main() {
  const executablePath = process.env.WHISPER_CHROMIUM_PATH || undefined;
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    const desktop = await setup(browser);
    const { page } = desktop;
    await seat(page, 'bram', 'Main lane', 0);
    await seat(page, 'ilse', 'Main lane', 1);
    await keyboard(exactButton(page, 'Send whisper'));
    assert.equal(await page.locator('#edition .print').innerText(), 'A DUCK');
    assert.equal(await page.locator('#edition .headline.miss').count(), 1);
    assert.equal(await page.locator('#frames li').count(), 2);
    assert.match(await page.locator('#frames').innerText(), /Bram found no rhyme/);

    await keyboard(exactButton(page, 'Grandma Ilse'));
    await keyboard(bench(page, 'Main lane', 0, cardName('bram')));
    assert.equal(await page.locator('#edition').isVisible(), false, 'old headline invalidated on seating edit');
    await keyboard(exactButton(page, 'Undo seating'));
    await bench(page, 'Main lane', 0, cardName('bram')).waitFor();
    await keyboard(exactButton(page, 'Clear benches'));
    await seat(page, 'ilse', 'Main lane', 0);
    await seat(page, 'bram', 'Main lane', 1);
    await keyboard(exactButton(page, 'Step'));
    assert.equal(await page.locator('#frames li').count(), 1);
    assert.equal(await page.locator('#edition').isVisible(), false);
    await keyboard(exactButton(page, 'Previous frame'));
    assert.equal(await page.locator('#frames li').count(), 0);
    await keyboard(exactButton(page, 'Next frame'));
    await keyboard(exactButton(page, 'Next frame'));
    await expectHeadlines(page, levels[0]);
    assert.equal(await page.getByRole('button', { name: /Street 1:.*cleared/ }).count(), 1);
    await keyboard(exactButton(page, 'Next street'));
    assert.equal(await page.locator('#street-title').innerText(), levels[1].title);

    for (let i = 1; i < levels.length; i++) {
      const l = levels[i];
      await selectStreet(page, i);
      const winner = solve(l).solutions[0];
      assert(winner, 'the level has a winning plan');
      for (let b = 0; b < winner.shared.length; b++) {
        if (winner.shared[b]) await seat(page, winner.shared[b], 'Shared lane', b);
      }
      for (let k = 0; k < winner.branches.length; k++) {
        for (let b = 0; b < winner.branches[k].length; b++) {
          const id = winner.branches[k][b];
          if (id) await seat(page, id, l.branches.length === 1 ? 'Main lane' : l.branches[k].crier, b);
        }
      }
      await keyboard(exactButton(page, 'Send whisper'));
      await expectHeadlines(page, l);
    }
    // Re-selecting the current street intentionally preserves its solved seating.
    await selectStreet(page, 4);
    await expectHeadlines(page, levels[4]);
    await keyboard(exactButton(page, 'Clear benches'));
    assert.equal(await page.locator('#edition').isVisible(), false);
    await seat(page, 'bram', 'Shared lane', 0);
    await seat(page, 'ilse', levels[4].branches[0].crier, 0);
    await seat(page, 'nell', levels[4].branches[0].crier, 1);
    await seat(page, 'bea', levels[4].branches[1].crier, 0);
    await seat(page, 'hal', levels[4].branches[1].crier, 1);
    await keyboard(exactButton(page, 'Send whisper'));
    assert.equal(await page.locator('#edition .headline.hit').count(), 1);
    assert.equal(await page.locator('#edition .headline.miss').count(), 1);
    assert.equal(await page.locator('#edition .headline.miss .print').innerText(), 'A DUKE TOWED THE BOAT');
    assertLocal(desktop);
    await desktop.ctx.close();

    const mobile = await setup(browser, true);
    await seat(mobile.page, 'ilse', 'Main lane', 0, true);
    await seat(mobile.page, 'bram', 'Main lane', 1, true);
    await exactButton(mobile.page, 'Send whisper').tap();
    await expectHeadlines(mobile.page, levels[0]);
    assert.equal(await mobile.page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true,
      '360 px layout has no horizontal viewport overflow');
    assertLocal(mobile);
    await mobile.ctx.close();
    console.log('Whisper Lane file:// smoke: keyboard, touch, all five street wins, failure comic, stepping, undo, fork, and zero network requests passed.');
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
