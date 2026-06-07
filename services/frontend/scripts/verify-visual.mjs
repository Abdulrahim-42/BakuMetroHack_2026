import { chromium } from "@playwright/test";

async function checkViewport(viewport) {
  console.log(`checking ${viewport.width}x${viewport.height}`);
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport });
  const errors = [];

  page.on("console", (message) => {
    if (message.type() === "error") {
      errors.push(message.text());
    }
  });
  page.on("pageerror", (error) => errors.push(error.message));

  await page.goto("http://localhost:3000/statistics", {
    waitUntil: "domcontentloaded",
    timeout: 20000,
  });

  if ((await page.locator("canvas").count()) === 0) {
    const modelButton = page.getByRole("button", { name: /2\.5D Model/i });
    if ((await modelButton.count()) > 0) {
      await modelButton.first().click();
    }
  }

  await page.waitForSelector("canvas", { timeout: 15000 });
  await page.waitForTimeout(1800);

  const result = await page.evaluate(() => {
    const canvas = document.querySelector("canvas");
    const rect = canvas.getBoundingClientRect();
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    const width = gl.drawingBufferWidth;
    const height = gl.drawingBufferHeight;
    const sampleWidth = Math.min(width, 180);
    const sampleHeight = Math.min(height, 120);
    const pixels = new Uint8Array(sampleWidth * sampleHeight * 4);

    gl.readPixels(
      Math.floor((width - sampleWidth) / 2),
      Math.floor((height - sampleHeight) / 2),
      sampleWidth,
      sampleHeight,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      pixels,
    );

    let nonBlack = 0;
    const colors = new Set();

    for (let index = 0; index < pixels.length; index += 4) {
      const r = pixels[index];
      const g = pixels[index + 1];
      const b = pixels[index + 2];
      const a = pixels[index + 3];

      if (a && (r > 8 || g > 8 || b > 8)) {
        nonBlack += 1;
      }

      if (a) {
        colors.add(`${r >> 4}-${g >> 4}-${b >> 4}`);
      }
    }

    return {
      width,
      height,
      rect: { width: rect.width, height: rect.height },
      nonBlack,
      colorBuckets: colors.size,
      heading: document.querySelector("h1")?.textContent || "",
      station: document.querySelector(".station-block h2")?.textContent || "",
    };
  });

  const screenshot = await page.screenshot({ fullPage: true });
  await browser.close();

  return {
    viewport,
    errors,
    screenshotBytes: screenshot.length,
    ...result,
  };
}

const desktop = await checkViewport({ width: 1440, height: 900 });
const mobile = await checkViewport({ width: 390, height: 840 });
const result = { desktop, mobile };

console.log(JSON.stringify(result, null, 2));

if (desktop.errors.length || mobile.errors.length) {
  process.exit(1);
}

if (desktop.nonBlack < 500 || mobile.nonBlack < 300) {
  process.exit(2);
}

if (desktop.colorBuckets < 8 || mobile.colorBuckets < 8) {
  process.exit(3);
}
