import base64
import os
import tempfile
import time
import unittest
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import Select, WebDriverWait

BASE_URL = os.environ.get("BASE_URL", "https://jomi360.vercel.app").rstrip("/")
STEP_DELAY = float(os.environ.get("SELENIUM_STEP_DELAY", "1.5"))


def pause(multiplier: float = 1.0) -> None:
    if STEP_DELAY > 0:
        time.sleep(STEP_DELAY * multiplier)


def create_temp_nid_png() -> str:
    """Create a minimal valid 1x1 PNG file in temp storage for NID upload testing."""
    png_b64 = (
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
    )
    fd, path = tempfile.mkstemp(prefix="jomi360-test-nid-", suffix=".png")
    with os.fdopen(fd, "wb") as f:
        f.write(base64.b64decode(png_b64))
    return path


class Jomi360SeleniumTests(unittest.TestCase):
    driver: webdriver.Chrome
    temp_nid_path: str

    @classmethod
    def setUpClass(cls) -> None:
        options = Options()
        if os.environ.get("HEADLESS") == "1":
            options.add_argument("--headless=new")
        options.add_argument("--no-sandbox")
        options.add_argument("--disable-dev-shm-usage")
        options.add_argument("--window-size=1440,900")
        cls.driver = webdriver.Chrome(options=options)
        cls.temp_nid_path = create_temp_nid_png()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.driver.quit()
        if os.path.exists(cls.temp_nid_path):
            os.remove(cls.temp_nid_path)

    def test_01_landing_page_hero_and_footer(self) -> None:
        self.driver.get(f"{BASE_URL}/")
        WebDriverWait(self.driver, 15).until(EC.title_contains("Jomi360"))
        WebDriverWait(self.driver, 10).until(
            lambda d: "AI-powered investor intelligence" in d.find_element(By.TAG_NAME, "body").text
        )
        footers = self.driver.find_elements(By.TAG_NAME, "footer")
        self.assertEqual(len(footers), 1, "Footer should appear on landing page")
        pause()

    def test_02_global_english_bangla_toggle(self) -> None:
        self.driver.get(f"{BASE_URL}/")
        toggle_btn = WebDriverWait(self.driver, 10).until(
            EC.element_to_be_clickable(
                (By.CSS_SELECTOR, 'button[aria-label*="Toggle language"]')
            )
        )
        toggle_btn.click()
        WebDriverWait(self.driver, 8).until(
            lambda d: "মার্কেটপ্লেস" in d.find_element(By.TAG_NAME, "body").text
            and "হোম" in d.find_element(By.TAG_NAME, "body").text
        )
        pause()

        # Toggle back to English
        toggle_btn.click()
        WebDriverWait(self.driver, 8).until(
            lambda d: "Marketplace" in d.find_element(By.TAG_NAME, "body").text
            and "Explore Plots" in d.find_element(By.TAG_NAME, "body").text
        )
        pause()

    def test_03_marketplace_no_footer_and_filters(self) -> None:
        self.driver.get(f"{BASE_URL}/marketplace")
        WebDriverWait(self.driver, 15).until(
            EC.presence_of_element_located((By.XPATH, "//h1[contains(., 'Marketplace')]"))
        )
        footers = self.driver.find_elements(By.TAG_NAME, "footer")
        self.assertEqual(len(footers), 0, "Footer must not appear on /marketplace")

        WebDriverWait(self.driver, 15).until(
            lambda d: len(d.find_elements(By.CSS_SELECTOR, 'a[href^="/listings/"]')) > 0
        )

        area_select = self.driver.find_element(
            By.XPATH, "//label[contains(., 'Preferred Area')]/following-sibling::select"
        )
        Select(area_select).select_by_visible_text("Uttara (Sectors 10–18)")

        kw_input = self.driver.find_element(
            By.CSS_SELECTOR, 'input[placeholder*="Sector 15"]'
        )
        kw_input.send_keys("Sector 15")

        WebDriverWait(self.driver, 8).until(
            lambda d: "Uttara Sector 15" in d.find_element(By.TAG_NAME, "body").text
        )
        pause()

    def test_04_listing_detail_checklist(self) -> None:
        detail_link = self.driver.find_element(By.CSS_SELECTOR, 'a[href^="/listings/"]')
        detail_link.click()
        WebDriverWait(self.driver, 15).until(EC.url_contains("/listings/"))
        WebDriverWait(self.driver, 15).until(
            lambda d: any(
                k in d.find_element(By.TAG_NAME, "body").text
                for k in ("Asking Price", "Due-Diligence", "Checklist")
            )
        )
        pause()

    def test_05_advisor_page_loads(self) -> None:
        self.driver.get(f"{BASE_URL}/advisor")
        WebDriverWait(self.driver, 15).until(
            EC.presence_of_element_located((By.TAG_NAME, "h1"))
        )
        body_text = self.driver.find_element(By.TAG_NAME, "body").text
        self.assertRegex(body_text, r"Advisor|Dhaka|Area")
        pause()

    def test_06_register_with_nid_session_and_cleanup(self) -> None:
        unique_email = f"selenium.{int(time.time() * 1000)}@jomi360.test"
        self.driver.get(f"{BASE_URL}/register")

        WebDriverWait(self.driver, 15).until(
            EC.presence_of_element_located((By.ID, "reg-name"))
        )
        self.driver.find_element(By.ID, "reg-name").send_keys("Selenium Test Buyer")
        self.driver.find_element(By.ID, "reg-email").send_keys(unique_email)
        self.driver.find_element(By.ID, "reg-password").send_keys("TestPass123!")
        self.driver.find_element(By.ID, "reg-nid-number").send_keys("1995269123456")
        self.driver.find_element(By.ID, "reg-nid-file").send_keys(self.temp_nid_path)
        pause(0.8)

        self.driver.find_element(By.CSS_SELECTOR, 'form button[type="submit"]').click()
        WebDriverWait(self.driver, 20).until(EC.url_contains("/marketplace"))
        pause()

        # Verify /requirements stays authenticated
        self.driver.get(f"{BASE_URL}/requirements")
        WebDriverWait(self.driver, 15).until(
            EC.presence_of_element_located((By.TAG_NAME, "h1"))
        )
        self.assertIn("/requirements", self.driver.current_url)
        pause()

        # Verify /profile and delete test user
        self.driver.get(f"{BASE_URL}/profile")
        WebDriverWait(self.driver, 15).until(
            EC.presence_of_element_located((By.TAG_NAME, "h1"))
        )
        self.assertIn("Selenium Test Buyer", self.driver.find_element(By.TAG_NAME, "body").text)
        pause()
        self.driver.execute_script(
            'return fetch("/api/me", { method: "DELETE" }).then(r => r.status);'
        )


if __name__ == "__main__":
    unittest.main(verbosity=2)
