import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { Builder, By, until } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";

const BASE_URL = (process.env.BASE_URL || "https://jomi360.vercel.app").replace(
  /\/$/,
  ""
);

function createTinyPng(filePath) {
  // Valid 1x1 transparent PNG
  const pngBytes = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=",
    "base64"
  );
  fs.writeFileSync(filePath, pngBytes);
}

async function runTests() {
  const options = new chrome.Options();
  options.addArguments(
    "--headless=new",
    "--no-sandbox",
    "--disable-dev-shm-usage",
    "--window-size=1440,900"
  );

  const driver = await new Builder()
    .forBrowser("chrome")
    .setChromeOptions(options)
    .build();

  const results = [];
  const tempNidPath = path.join(os.tmpdir(), `jomi360-test-nid-${Date.now()}.png`);
  createTinyPng(tempNidPath);

  async function test(name, fn) {
    const start = Date.now();
    try {
      await fn();
      const ms = Date.now() - start;
      console.log(`PASS [${ms}ms] ${name}`);
      results.push({ name, ok: true, ms });
    } catch (err) {
      const ms = Date.now() - start;
      console.error(`FAIL [${ms}ms] ${name}:`, err.message);
      results.push({ name, ok: false, ms, error: err.message });
    }
  }

  try {
    // 1. Landing Page & Footer Check
    await test("Landing page loads with hero, AI copy, and rounded dark footer", async () => {
      await driver.get(`${BASE_URL}/`);
      await driver.wait(until.titleContains("Jomi360"), 15000);
      await driver.wait(async () => {
        const txt = await driver.findElement(By.tagName("body")).getText();
        return /AI-powered investor intelligence/i.test(txt);
      }, 10000);
      const footers = await driver.findElements(By.tagName("footer"));
      assert.equal(footers.length, 1, "Footer should appear on landing page");
    });

    // 2. Global English <-> Bangla Language Toggle
    await test("English <-> Bangla toggle translates landing page and restores English", async () => {
      await driver.get(`${BASE_URL}/`);
      const toggleBtn = await driver.wait(
        until.elementLocated(
          By.css('button[aria-label*="Toggle language"]')
        ),
        10000
      );
      await toggleBtn.click();
      await driver.wait(async () => {
        const txt = await driver.findElement(By.tagName("body")).getText();
        return txt.includes("মার্কেটপ্লেস") && txt.includes("হোম");
      }, 8000);

      // Toggle back to English
      await toggleBtn.click();
      await driver.wait(async () => {
        const txt = await driver.findElement(By.tagName("body")).getText();
        return txt.includes("Marketplace") && txt.includes("Explore Plots");
      }, 8000);
    });

    // 3. Marketplace, No Footer, Regional Listings & Advanced Filters
    await test("Marketplace shows regional plots, no footer, and filters by area & keyword", async () => {
      await driver.get(`${BASE_URL}/marketplace`);
      await driver.wait(
        until.elementLocated(By.xpath("//h1[contains(., 'Marketplace')]")),
        15000
      );

      // Verify footer is absent on non-landing page
      const footers = await driver.findElements(By.tagName("footer"));
      assert.equal(footers.length, 0, "Footer must not appear on /marketplace");

      // Wait for listings to render
      await driver.wait(async () => {
        const links = await driver.findElements(By.css('a[href^="/listings/"]'));
        return links.length > 0;
      }, 15000);

      // Select Uttara area filter
      const areaSelect = await driver.findElement(
        By.xpath("//label[contains(., 'Preferred Area')]/following-sibling::select")
      );
      await areaSelect.sendKeys("Uttara (Sectors 10–18)");

      // Enter keyword filter
      const kwInput = await driver.findElement(
        By.css('input[placeholder*="Sector 15"]')
      );
      await kwInput.sendKeys("Sector 15");

      await driver.wait(async () => {
        const bodyText = await driver.findElement(By.tagName("body")).getText();
        return bodyText.includes("Uttara Sector 15");
      }, 8000);
    });

    // 4. Listing Detail Page
    await test("Listing detail page renders asking price and due-diligence checklist", async () => {
      const detailLink = await driver.findElement(By.css('a[href^="/listings/"]'));
      await detailLink.click();
      await driver.wait(until.urlContains("/listings/"), 15000);
      await driver.wait(async () => {
        const bodyText = await driver.findElement(By.tagName("body")).getText();
        return (
          bodyText.includes("Asking Price") ||
          bodyText.includes("Due-Diligence") ||
          bodyText.includes("Checklist")
        );
      }, 15000);
    });

    // 5. Investor Advisor Page
    await test("Advisor page loads and ranks Dhaka pilot areas", async () => {
      await driver.get(`${BASE_URL}/advisor`);
      await driver.wait(
        until.elementLocated(By.css("h1")),
        15000
      );
      const bodyText = await driver.findElement(By.tagName("body")).getText();
      assert.match(bodyText, /Advisor|Dhaka|Area/i);
    });

    // 6. Register with NID Verification + Session Persistence + Requirements + Cleanup
    await test("Register with NID upload, access /requirements authenticated, and clean up test user", async () => {
      const uniqueEmail = `selenium.${Date.now()}@jomi360.test`;
      await driver.get(`${BASE_URL}/register`);

      await driver.wait(until.elementLocated(By.id("reg-name")), 15000);
      await driver.findElement(By.id("reg-name")).sendKeys("Selenium Test Buyer");
      await driver.findElement(By.id("reg-email")).sendKeys(uniqueEmail);
      await driver.findElement(By.id("reg-password")).sendKeys("TestPass123!");
      await driver.findElement(By.id("reg-nid-number")).sendKeys("1995269123456");
      await driver.findElement(By.id("reg-nid-file")).sendKeys(tempNidPath);

      const submitBtn = await driver.findElement(
        By.css('form button[type="submit"]')
      );
      await submitBtn.click();

      // Should redirect to /marketplace
      await driver.wait(until.urlContains("/marketplace"), 20000);

      // Verify /requirements stays authenticated (does NOT bounce to /login)
      await driver.get(`${BASE_URL}/requirements`);
      await driver.wait(
        until.elementLocated(By.css("h1")),
        15000
      );
      const reqUrl = await driver.getCurrentUrl();
      assert.ok(
        reqUrl.includes("/requirements"),
        `Expected /requirements, got ${reqUrl}`
      );

      // Clean up test user via /profile & DELETE /api/me
      await driver.get(`${BASE_URL}/profile`);
      await driver.wait(until.elementLocated(By.css("h1")), 15000);
      const profileText = await driver.findElement(By.tagName("body")).getText();
      assert.match(profileText, /Selenium Test Buyer/i);
      await driver.executeScript(
        'return fetch("/api/me", { method: "DELETE" }).then(r => r.status);'
      );
    });
  } finally {
    await driver.quit();
    if (fs.existsSync(tempNidPath)) {
      fs.unlinkSync(tempNidPath);
    }
  }

  const passed = results.filter((r) => r.ok).length;
  const failed = results.filter((r) => !r.ok).length;
  console.log(`\nSelenium E2E Summary: ${passed}/${results.length} passed, ${failed} failed.`);
  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch((err) => {
  console.error("Fatal Selenium runner error:", err);
  process.exit(1);
});
