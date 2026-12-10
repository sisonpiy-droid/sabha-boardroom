import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const EDGE_PATHS = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
];

function findBrowser() {
  for (const p of EDGE_PATHS) {
    if (fs.existsSync(p)) return p;
  }
  throw new Error("No Chromium/Edge binary found.");
}

async function waitForWsUrl(port) {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      const targets = await res.json();
      const page = targets.find((t) => t.type === "page");
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Timed out waiting for CDP target.");
}

function createCdpClient(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let nextId = 1;
    const pending = new Map();
    const exceptions = [];

    ws.onopen = () => resolve({ send, close: () => ws.close(), exceptions });
    ws.onerror = (err) => reject(err);
    ws.onmessage = (evt) => {
      const msg = JSON.parse(String(evt.data));
      if (msg.method === "Runtime.exceptionThrown") {
        exceptions.push(msg.params?.exceptionDetails?.text || "Runtime exception");
      }
      if (msg.id && pending.has(msg.id)) {
        const { res, rej } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) rej(new Error(msg.error.message));
        else res(msg.result);
      }
    };

    function send(method, params = {}) {
      const id = nextId++;
      return new Promise((res, rej) => {
        pending.set(id, { res, rej });
        ws.send(JSON.stringify({ id, method, params }));
      });
    }
  });
}

async function main() {
  const args = process.argv.slice(2);
  const mode = args[0] || "arch";
  const targetUrl = args[1];
  const outPath = args[2];
  const width = Number(args[3] || 1440);
  const height = Number(args[4] || 900);
  const port = 9333 + Math.floor(Math.random() * 400);

  const browserBin = findBrowser();
  const userDataDir = path.join(process.env.TMPDIR || process.env.TEMP || "C:/Temp", `cdp-sabha-${port}`);
  fs.mkdirSync(userDataDir, { recursive: true });

  const child = spawn(
    browserBin,
    [
      "--headless=new",
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      "--no-first-run",
      "--no-default-browser-check",
      `--window-size=${width},${height}`,
      "about:blank",
    ],
    { stdio: "ignore" },
  );

  try {
    const wsUrl = await waitForWsUrl(port);
    const cdp = await createCdpClient(wsUrl);
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");

    await cdp.send("Page.navigate", { url: targetUrl });
    await new Promise((r) => setTimeout(r, 2200));

    if (mode === "arch") {
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width,
        height: 1200,
        deviceScaleFactor: 2,
        mobile: false,
      });
      await new Promise((r) => setTimeout(r, 350));
      const dims = await cdp.send("Runtime.evaluate", {
        expression: `JSON.stringify({ w: document.body.offsetWidth, h: Math.ceil(document.body.getBoundingClientRect().height) })`,
        returnByValue: true,
      });
      const { w, h } = JSON.parse(dims.result.value);
      const finalW = Math.max(width, w);
      const finalH = h + 16;
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width: finalW,
        height: finalH,
        deviceScaleFactor: 2,
        mobile: false,
      });
      await new Promise((r) => setTimeout(r, 350));
      const shot = await cdp.send("Page.captureScreenshot", {
        format: "png",
        clip: { x: 0, y: 0, width: finalW, height: finalH, scale: 1 },
      });
      fs.writeFileSync(outPath, Buffer.from(shot.data, "base64"));
      console.log(`Saved arch PNG ${outPath} (${finalW}x${finalH} @2x)`);
    } else if (mode === "verify") {
      await cdp.send("Emulation.setDeviceMetricsOverride", {
        width,
        height,
        deviceScaleFactor: 2,
        mobile: width < 600,
      });
      await new Promise((r) => setTimeout(r, 900));

      // Check overflow and stuck opacity=0 elements
      const audit = await cdp.send("Runtime.evaluate", {
        expression: `JSON.stringify((() => {
          const overflow = document.documentElement.scrollWidth - window.innerWidth;
          const stuckZero = [...document.querySelectorAll('h1,h2,h3,button')].filter(el => {
            const st = getComputedStyle(el);
            const r = el.getBoundingClientRect();
            return r.width > 0 && r.height > 0 && parseFloat(st.opacity) < 0.2;
          }).length;
          return { title: document.title, overflow, stuckZero, scrollH: document.body.scrollHeight };
        })())`,
        returnByValue: true,
      });
      console.log("DOM Audit (initial):", audit.result.value);

      const shot1 = await cdp.send("Page.captureScreenshot", { format: "png" });
      fs.writeFileSync(outPath, Buffer.from(shot1.data, "base64"));
      console.log(`Saved landing PNG ${outPath}`);

      // If desktop verify, click first scenario chip + Convene Council + wait + Skip to Verdict + capture verdict screenshot!
      if (width >= 1000 && args[5]) {
        await cdp.send("Runtime.evaluate", {
          expression: `(() => {
            const btns = [...document.querySelectorAll('button')];
            const sc = btns.find(b => b.textContent && b.textContent.includes('3,000 kirana'));
            if (sc) sc.click();
          })()`,
        });
        await new Promise((r) => setTimeout(r, 350));
        await cdp.send("Runtime.evaluate", {
          expression: `(() => {
            const btns = [...document.querySelectorAll('button')];
            const go = btns.find(b => b.textContent && b.textContent.includes('Convene Council'));
            if (go) go.click();
          })()`,
        });
        await new Promise((r) => setTimeout(r, 2200));

        // Capture live debate stage screenshot if arg[6] provided
        if (args[6]) {
          const shotLive = await cdp.send("Page.captureScreenshot", { format: "png" });
          fs.writeFileSync(args[6], Buffer.from(shotLive.data, "base64"));
          console.log(`Saved live debate PNG ${args[6]}`);
        }

        // Click Skip to Verdict
        await cdp.send("Runtime.evaluate", {
          expression: `(() => {
            const btns = [...document.querySelectorAll('button')];
            const skip = btns.find(b => b.textContent && b.textContent.includes('Skip to Verdict'));
            if (skip) skip.click();
          })()`,
        });
        await new Promise((r) => setTimeout(r, 900));

        const postAudit = await cdp.send("Runtime.evaluate", {
          expression: `JSON.stringify((() => {
            const text = document.body.innerText;
            return {
              hasVerdict: text.includes('Weighted Option Scores') && text.includes('Pillar Scorecard'),
              hasPdfBtn: text.includes('Download Verdict PDF'),
              overflow: document.documentElement.scrollWidth - window.innerWidth,
            };
          })())`,
          returnByValue: true,
        });
        console.log("DOM Audit (post-verdict):", postAudit.result.value);

        await cdp.send("Runtime.evaluate", { expression: "window.scrollTo(0, 620)" });
        await new Promise((r) => setTimeout(r, 400));
        const shot2 = await cdp.send("Page.captureScreenshot", { format: "png" });
        fs.writeFileSync(args[5], Buffer.from(shot2.data, "base64"));
        console.log(`Saved verdict PNG ${args[5]}`);
      }
      console.log("Runtime exceptions:", cdp.exceptions.length, cdp.exceptions);
    }

    cdp.close();
  } finally {
    child.kill();
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // ignore cleanup
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
