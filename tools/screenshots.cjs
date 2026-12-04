// Capture README screenshots from the generated example memos.
// Usage: NODE_PATH=~/workspace/makefun/pw-shots/node_modules node tools/screenshots.cjs
const { chromium } = require('playwright-core');
const path = require('node:path');
const fs = require('node:fs');
const { execSync } = require('node:child_process');

// This machine's Chromium refuses to start without the Hatch WebGL domain policy.
const policyFile = `${process.env.HOME}/workspace/makefun/pw-shots/webgl-policy.txt`;
const policySha = execSync(`sha256sum ${policyFile}`).toString().split(' ')[0];

const root = path.resolve(__dirname, '..');
const outDir = path.join(root, 'docs', 'screenshots');
fs.mkdirSync(outDir, { recursive: true });

const shots = [
  { file: 'examples/bb84-memo.html', name: 'bb84-verdict.png', scrollTo: null },
  { file: 'examples/bb84-memo.html', name: 'bb84-risk-factors.png', scrollTo: 'Risk factors' },
  { file: 'examples/bonk-memo.html', name: 'bonk-verdict.png', scrollTo: null },
  { file: 'examples/jup-memo.html', name: 'jup-comparables.png', scrollTo: 'comparables' },
];

(async () => {
  const browser = await chromium.launch({
    executablePath: '/opt/meta-chromium/chrome',
    args: [
      '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--hide-scrollbars',
      `--hatch-webgl-allowed-domains-file=${policyFile}`,
      `--hatch-webgl-allowed-domains-sha256=${policySha}`,
    ],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 1.5 });
  for (const shot of shots) {
    await page.goto(`file://${path.join(root, shot.file)}`, { waitUntil: 'load' });
    await page.waitForTimeout(250);
    if (shot.scrollTo) {
      await page.evaluate((needle) => {
        const el = [...document.querySelectorAll('h2')].find((h) => h.textContent.includes(needle));
        if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 16);
      }, shot.scrollTo);
      await page.waitForTimeout(250);
    }
    await page.screenshot({ path: path.join(outDir, shot.name) });
    console.log('saved', shot.name);
  }
  await browser.close();
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
