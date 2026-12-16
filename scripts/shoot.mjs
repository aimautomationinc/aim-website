import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const out = "/opt/cursor/artifacts";
await mkdir(out, { recursive: true });

const browser = await chromium.launch({
  executablePath: "/usr/local/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

async function shoot(name, url, width, height, run) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: 1,
    timezoneId: "America/New_York",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(url, { waitUntil: "networkidle" });
  await page.addStyleTag({ content: ".cursor{display:none!important}" });
  await page.waitForTimeout(300);
  if (run) await run(page);
  await page.addStyleTag({ content: ".cursor{display:none!important}" });
  await page.screenshot({ path: `${out}/${name}.png` });
  await page.close();
  if (errors.length) console.log(name, errors.join(" | "));
  else console.log("shot", name);
}

async function login(page, email, password) {
  await page.goto("http://localhost:3000/login?hour=13", { waitUntil: "networkidle" });
  await page.fill("input[name=email]", email);
  await page.fill("input[name=password]", password);
  await page.click("button[type=submit]");
  await page.waitForURL(/\/(portal|admin)/);
  await page.waitForTimeout(500);
}

await shoot("home-desktop", "http://localhost:3000/?hour=13&at=0", 1440, 900);
await shoot("home-desktop-built", "http://localhost:3000/?hour=13&at=1", 1440, 900);
await shoot("home-mobile", "http://localhost:3000/?hour=13&at=0", 390, 844);
await shoot("home-mobile-built", "http://localhost:3000/?hour=13&at=1", 390, 844);

await shoot("portal-desktop", "http://localhost:3000/login?hour=13", 1440, 1100, async (page) => {
  await login(page, "jordan@northline.example", "Northline-2026");
});
await shoot("portal-mobile", "http://localhost:3000/login?hour=13", 390, 844, async (page) => {
  await login(page, "jordan@northline.example", "Northline-2026");
});
await shoot("pay-desktop", "http://localhost:3000/login?hour=13", 1440, 900, async (page) => {
  await login(page, "jordan@northline.example", "Northline-2026");
  await page.goto("http://localhost:3000/portal/pay/nl-dec?hour=13", { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
});
await shoot("pay-mobile", "http://localhost:3000/login?hour=13", 390, 844, async (page) => {
  await login(page, "jordan@northline.example", "Northline-2026");
  await page.goto("http://localhost:3000/portal/pay/nl-dec?hour=13", { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
});

await browser.close();
