import { chromium } from "playwright-core";
import { mkdir } from "node:fs/promises";

const base = process.env.SHOT_BASE || "http://localhost:3001";
const out = "/opt/cursor/artifacts";
await mkdir(out, { recursive: true });

const browser = await chromium.launch({
  executablePath: "/usr/local/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});

const phone = { width: 390, height: 844 };
const desktop = { width: 1440, height: 900 };

async function pageOf(size) {
  const page = await browser.newPage({
    viewport: size,
    deviceScaleFactor: 1,
    timezoneId: "America/New_York",
  });
  await page.addInitScript(() => {
    const style = document.createElement("style");
    style.textContent = ".cursor{display:none!important}";
    document.addEventListener("DOMContentLoaded", () => document.head.appendChild(style));
  });
  return page;
}

async function pin(page, selector, fraction) {
  await page.evaluate(({ selector, fraction }) => {
    const el = document.querySelector(selector);
    if (!el) return;
    const total = Math.max(el.offsetHeight - window.innerHeight, 0);
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo(0, top + total * fraction);
  }, { selector, fraction });
  await page.waitForTimeout(450);
}

async function login(page, email, password, next) {
  await page.goto(`${base}/login?hour=13`, { waitUntil: "networkidle" });
  await page.fill("input[name=email]", email);
  await page.fill("input[name=password]", password);
  await page.click("button[type=submit]");
  await page.waitForURL(/\/(portal|admin)/);
  if (next) {
    await page.goto(next, { waitUntil: "networkidle" });
    await page.waitForTimeout(300);
  }
}

const shots = [];

async function save(page, name) {
  const file = `${out}/${name}.png`;
  await page.screenshot({ path: file });
  shots.push(file);
  console.log(file);
}

for (const [label, size] of [["phone", phone], ["desktop", desktop]]) {
  const page = await pageOf(size);

  await page.goto(`${base}/?hour=13&at=0`, { waitUntil: "networkidle" });
  await page.waitForTimeout(250);
  await save(page, `${label}-hero-open`);

  await page.goto(`${base}/?hour=13&at=1`, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  await save(page, `${label}-hero-powered`);

  await pin(page, "#calm", 0.92);
  await save(page, `${label}-chaos`);

  await page.evaluate(() => document.getElementById("playground")?.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(200);
  await page.getByRole("button", { name: "Run it" }).click();
  await page.waitForTimeout(900);
  await save(page, `${label}-playground`);

  await page.evaluate(() => document.getElementById("calculator")?.scrollIntoView({ block: "center" }));
  await page.waitForTimeout(250);
  await save(page, `${label}-calculator`);

  await pin(page, ".story", 0.9);
  await save(page, `${label}-story`);

  await page.evaluate(() => window.scrollTo(0, 0));
  await page.getByRole("button", { name: "Talk to Aim" }).click();
  await page.waitForTimeout(700);
  await save(page, `${label}-assistant`);

  await login(page, "jordan@northline.example", "Northline-2026");
  await save(page, `${label}-portal`);

  await page.goto(`${base}/portal/pay/nl-dec?hour=13`, { waitUntil: "networkidle" });
  await page.waitForTimeout(250);
  await save(page, `${label}-pay`);

  await login(page, "owner@aimautomation.demo", "AimOwner-2026", `${base}/admin?hour=13`);
  await save(page, `${label}-admin`);

  await page.close();
}

await browser.close();
console.log("COUNT", shots.length);
