#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { setTimeout as sleep } from 'node:timers/promises';
import process from 'node:process';
import { chromium } from 'playwright';

const SCRIPT_VERSION = 'v3-headless-selector-hardened';
const PORT = 4173;
const HOST = '127.0.0.1';
const BASE_URL = `http://${HOST}:${PORT}`;

const stageValues = ['off', 'pilot', 'featured', 'all'];
const loadingGateValues = ['false', 'true'];

const profiles = stageValues.flatMap((stage) =>
  loadingGateValues.map((loadingGate) => ({ stage, loadingGate }))
);

function npmCommand() {
  return process.platform === 'win32' ? 'npm.cmd' : 'npm';
}

async function waitForServer(timeoutMs = 30000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const res = await fetch(BASE_URL);
      if (res.ok) return;
    } catch {
      // retry
    }
    await sleep(350);
  }
  throw new Error(`Timed out waiting for ${BASE_URL}`);
}

async function stopServer(child) {
  if (!child || child.killed) return;
  if (process.platform === 'win32' && child.pid) {
    await new Promise((resolve) => {
      const killer = spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { stdio: 'ignore' });
      killer.on('exit', () => resolve());
      killer.on('error', () => resolve());
    });
    return;
  }
  child.kill('SIGTERM');
  await sleep(400);
}

function computePercentile(values, percentile) {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.max(0, Math.floor((percentile / 100) * sorted.length)));
  return Math.round(sorted[index] * 100) / 100;
}

async function sampleFrameStats(page, durationMs, mode = 'idle') {
  return page.evaluate(
    async ({ ms, sampleMode }) => {
      const samples = [];
      const longTasks = [];
      let finished = false;
      let observer;
      try {
        observer = new PerformanceObserver((list) => {
          list.getEntries().forEach((entry) => {
            longTasks.push(entry.duration);
          });
        });
        observer.observe({ entryTypes: ['longtask'] });
      } catch {
        // longtask unsupported
      }

      const buttons = Array.from(document.querySelectorAll('[aria-label^="View "]'));
      let hoverIndex = 0;
      const start = performance.now();
      let last = performance.now();

      while (performance.now() - start < ms) {
        const now = await new Promise((resolve) => requestAnimationFrame(resolve));
        samples.push(now - last);
        last = now;
        if (sampleMode === 'hover' && buttons.length > 0) {
          const prev = buttons[(hoverIndex + buttons.length - 1) % buttons.length];
          const next = buttons[hoverIndex % buttons.length];
          prev.dispatchEvent(new MouseEvent('mouseleave', { bubbles: true }));
          next.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
          hoverIndex += 1;
        }
      }

      if (observer) observer.disconnect();
      finished = true;
      if (!finished) return null;

      const clean = samples.slice(2); // drop early warm-up samples
      clean.sort((a, b) => a - b);
      const pick = (p) => {
        if (clean.length === 0) return null;
        const idx = Math.min(clean.length - 1, Math.max(0, Math.floor((p / 100) * clean.length)));
        return Math.round(clean[idx] * 100) / 100;
      };

      return {
        p50: pick(50),
        p95: pick(95),
        longTaskCountOver200ms: longTasks.filter((n) => n > 200).length,
      };
    },
    { ms: durationMs, sampleMode: mode }
  );
}

async function waitForPerfEvent(page, eventName, timeoutMs = 20000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const payload = await page.evaluate((name) => {
      const events = window.__PERF_EVENTS || [];
      for (let i = events.length - 1; i >= 0; i -= 1) {
        if (events[i].name === name) return events[i].payload;
      }
      return null;
    }, eventName);
    if (payload) return payload;
    await sleep(100);
  }
  return null;
}

async function collectDiagnostics(page) {
  const evaluateSnapshot = () =>
    page.evaluate(() => ({
      url: window.location.href,
      buttons: document.querySelectorAll('button').length,
      heroVisible: Boolean(document.querySelector('button[type="button"] svg')),
      hintBar: Boolean(document.querySelector('.hint-bar')),
      navWrap: Boolean(document.querySelector('.nav-wrap')),
      unsupportedPanel: document.body?.innerText?.includes('Best Viewed on Desktop') || false,
      canvasCount: document.querySelectorAll('canvas').length,
      shelfRoleButtons: document.querySelectorAll('.shelf-content [role="button"]').length,
      shelfAriaButtons: document.querySelectorAll('.shelf-content [aria-label^="View "]').length,
      perfEventNames: (window.__PERF_EVENTS || []).map((e) => e.name),
      bodyTextSnippet: document.body?.innerText?.slice(0, 600) || '',
    }));

  const maxAttempts = 4;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      return await evaluateSnapshot();
    } catch (error) {
      const message = error?.message || String(error);
      const transient =
        message.includes('Execution context was destroyed') ||
        message.includes('Cannot find context with specified id') ||
        message.includes('Most likely the page has been closed');
      if (!transient || attempt === maxAttempts) {
        return {
          diagnosticError: message,
          url: page.url(),
          note: 'Diagnostics snapshot unavailable due navigation/context churn.',
        };
      }
      await page.waitForLoadState('domcontentloaded', { timeout: 5000 }).catch(() => {});
      await sleep(250);
    }
  }

  return {
    diagnosticError: 'Unknown diagnostics failure',
    url: page.url(),
  };
}

async function waitForProductButtons(page, timeoutMs = 70000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const counts = await page.evaluate(() => ({
      aria: document.querySelectorAll('.shelf-content [aria-label^="View "]').length,
      role: document.querySelectorAll('.shelf-content [role="button"]').length,
      shelf: Boolean(document.querySelector('.shelf-content')),
    }));
    if (counts.aria > 0 || counts.role > 0) return counts;
    await sleep(250);
  }
  return null;
}

async function waitForStoreReady(page, timeoutMs = 60000) {
  await page.waitForFunction(
    () => {
      const hasHintBar = Boolean(document.querySelector('.hint-bar'));
      const hasNav = Boolean(document.querySelector('.nav-wrap'));
      const hasUnsupported = document.body?.innerText?.includes('Best Viewed on Desktop') || false;
      const events = window.__PERF_EVENTS || [];
      const hasEnterEvent = events.some((e) => e.name === 'time-to-enter-store');
      return hasHintBar || hasNav || hasUnsupported || hasEnterEvent;
    },
    undefined,
    { timeout: timeoutMs }
  );
}

async function collectResourceStats(page) {
  return page.evaluate(() => {
    const glbResources = performance
      .getEntriesByType('resource')
      .filter((entry) => entry.name.includes('.glb'));
    const bytes = glbResources.reduce((acc, entry) => acc + (entry.transferSize || 0), 0);
    return {
      glbRequests: glbResources.length,
      glbBytes: bytes,
    };
  });
}

async function runJourney(browser, mode = 'cold') {
  const context = await browser.newContext();
  const page = await context.newPage();
  const pageErrors = [];
  page.on('pageerror', (error) => {
    pageErrors.push(error?.message || String(error));
  });
  await page.goto(BASE_URL, { waitUntil: 'networkidle' });

  const enterButton = page.locator('button[type="button"]').first();
  try {
    await enterButton.click({ timeout: 20000, force: true });
  } catch {
    // Fallback click path for headless timing edge-cases.
    await page.evaluate(() => {
      const btn = document.querySelector('button[type="button"]');
      if (btn) btn.click();
    });
  }

  await waitForStoreReady(page, 70000);

  const enterStorePerf = await waitForPerfEvent(page, 'time-to-enter-store', 70000);
  const firstInteractivePerf = await waitForPerfEvent(page, 'time-to-first-interactive-3d', 70000);

  if (!enterStorePerf) {
    const diagnostics = await collectDiagnostics(page);
    throw new Error(
      `[perf-matrix] Missing time-to-enter-store event after entry click. Diagnostics: ${JSON.stringify(diagnostics)}`
    );
  }

  await page.waitForTimeout(1200);

  const unsupportedPanel = page.getByText('Best Viewed on Desktop');
  if (await unsupportedPanel.isVisible().catch(() => false)) {
    throw new Error(
      'Unsupported-device panel is visible during automated run. Ensure VITE_PERF_MATRIX_FORCE_3D=true is set for the perf matrix session.'
    );
  }

  const canvasCount = await page.evaluate(() => document.querySelectorAll('canvas').length);
  const resources = await collectResourceStats(page);

  const idleStats = await sampleFrameStats(page, 5000, 'idle');
  const hoverStats = await sampleFrameStats(page, 5000, 'hover');

  let focusStats = null;
  let unfocusStats = null;
  let warning = null;
  const appendWarning = (message) => {
    warning = warning ? `${warning} | ${message}` : message;
    console.warn(message);
  };

  const buttonCounts = await waitForProductButtons(page, 70000);
  if (!buttonCounts) {
    const diagnostics = await collectDiagnostics(page);
    appendWarning(
      `[perf-matrix] No product buttons found after shelf load timeout. ` +
      `Diagnostics: ${JSON.stringify(diagnostics)} | pageErrors: ${JSON.stringify(pageErrors)}`
    );
  } else {
    const buttonSelector =
      buttonCounts.aria > 0
        ? '.shelf-content [aria-label^="View "]'
        : '.shelf-content [role="button"]';
    const productButtons = page.locator(buttonSelector);
    const productButton = productButtons.first();
    await productButton.scrollIntoViewIfNeeded();
    await productButton.click({ timeout: 30000, force: true });
    focusStats = await sampleFrameStats(page, 2200, 'idle');
    let exitedFocus = false;

    // Strategy 1: explicit back button.
    const backButton = page.locator('button', { hasText: 'Back to Shelf' }).first();
    if (await backButton.count()) {
      await backButton.click({ timeout: 10000, force: true }).catch(() => {});
      exitedFocus = true;
    }

    // Strategy 2: click dim overlay/backdrop if still focused.
    if (!exitedFocus) {
      const dimOverlay = page.locator('.bg-cereal-brown\\/80').first();
      if (await dimOverlay.count()) {
        await dimOverlay.click({ timeout: 5000, force: true }).catch(() => {});
        exitedFocus = true;
      }
    }

    // Strategy 3: press Escape as a last resort.
    if (!exitedFocus) {
      await page.keyboard.press('Escape').catch(() => {});
    }

    const backButtonVisibleAfter = await backButton.isVisible().catch(() => false);
    if (backButtonVisibleAfter) {
      const diagnostics = await collectDiagnostics(page);
      appendWarning(
        `[perf-matrix] Could not reliably exit focused state after product click. ` +
          `Unfocus metrics omitted. Diagnostics: ${JSON.stringify(diagnostics)}`
      );
    } else {
      unfocusStats = await sampleFrameStats(page, 2200, 'idle');
    }
  }

  await context.close();

  return {
    mode,
    enterStoreMs: enterStorePerf?.durationMs ?? null,
    firstInteractiveMs: firstInteractivePerf?.durationMs ?? null,
    canvasCount,
    ...resources,
    idleP50: idleStats?.p50 ?? null,
    idleP95: idleStats?.p95 ?? null,
    hoverP95: hoverStats?.p95 ?? null,
    focusP95: focusStats?.p95 ?? null,
    unfocusP95: unfocusStats?.p95 ?? null,
    warning,
    pageErrors,
    longTasksOver200ms:
      (hoverStats?.longTaskCountOver200ms ?? 0) +
      (focusStats?.longTaskCountOver200ms ?? 0) +
      (unfocusStats?.longTaskCountOver200ms ?? 0),
  };
}

function formatRow(profile, cold, warm) {
  const warnings = [cold.warning, warm.warning].filter(Boolean);
  const pageErrors = [...(cold.pageErrors || []), ...(warm.pageErrors || [])];
  return {
    stage: profile.stage,
    loadingGate: profile.loadingGate,
    canvasCount: warm.canvasCount ?? cold.canvasCount,
    coldTTFI3D: cold.firstInteractiveMs,
    warmTTFI3D: warm.firstInteractiveMs,
    idleP95: warm.idleP95,
    hoverP95: warm.hoverP95,
    focusP95: warm.focusP95,
    unfocusP95: warm.unfocusP95,
    longTasksOver200ms: warm.longTasksOver200ms,
    glbRequests: warm.glbRequests,
    glbBytes: warm.glbBytes,
    parityPass: warnings.length > 0 ? 'automation-warning' : 'manual-check-required',
    warnings,
    pageErrors,
  };
}

function toMarkdownTable(rows) {
  const header =
    '| Stage | Loading Gate | Canvas Count | Cold TTFI 3D | Warm TTFI 3D | Idle p95 | Hover p95 | Focus p95 | Unfocus p95 | Long Tasks >200ms | GLB Requests | GLB Bytes | Parity Pass | Notes |\n' +
    '|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|\n';
  const body = rows
    .map(
      (r) =>
        `| ${r.stage} | ${r.loadingGate} | ${r.canvasCount ?? ''} | ${r.coldTTFI3D ?? ''} | ${r.warmTTFI3D ?? ''} | ${r.idleP95 ?? ''} | ${r.hoverP95 ?? ''} | ${r.focusP95 ?? ''} | ${r.unfocusP95 ?? ''} | ${r.longTasksOver200ms ?? ''} | ${r.glbRequests ?? ''} | ${r.glbBytes ?? ''} | ${r.parityPass} | ${r.warnings?.length ? 'See JSON warnings' : ''} |`
    )
    .join('\n');
  return `${header}${body}\n`;
}

async function runProfile(profile) {
  console.log(`\n[perf-matrix] Running stage=${profile.stage} loadingGate=${profile.loadingGate}\n`);

  const env = {
    ...process.env,
    VITE_SHARED_CANVAS_STAGE: profile.stage,
    VITE_ENABLE_PRE_ANIMATION_LOADING_GATE: profile.loadingGate,
    VITE_PERF_MATRIX_FORCE_3D: 'true',
  };

  const devServer = spawn(
    npmCommand(),
    ['run', 'dev', '--', '--host', HOST, '--port', String(PORT), '--strictPort'],
    {
      cwd: process.cwd(),
      env,
      stdio: 'inherit',
      shell: true,
    }
  );

  try {
    await waitForServer();
    const browser = await chromium.launch({ headless: true });
    const cold = await runJourney(browser, 'cold');
    const warm = await runJourney(browser, 'warm');
    await browser.close();
    return formatRow(profile, cold, warm);
  } finally {
    await stopServer(devServer);
    await sleep(500);
  }
}

async function main() {
  console.log(`[perf-matrix] Script ${SCRIPT_VERSION}`);
  console.log(`[perf-matrix] Using ${BASE_URL}`);
  const rows = [];
  for (const profile of profiles) {
    // eslint-disable-next-line no-await-in-loop
    const result = await runProfile(profile);
    rows.push(result);
  }

  const markdownTable = toMarkdownTable(rows);
  const json = JSON.stringify(rows, null, 2);

  writeFileSync('PERF_MATRIX_RESULTS.md', markdownTable, 'utf8');
  writeFileSync('PERF_MATRIX_RESULTS.json', json, 'utf8');

  console.log('\n[perf-matrix] Done.');
  console.log('[perf-matrix] Wrote PERF_MATRIX_RESULTS.md and PERF_MATRIX_RESULTS.json\n');
}

main().catch((error) => {
  console.error('\n[perf-matrix] Failed:', error);
  process.exit(1);
});
