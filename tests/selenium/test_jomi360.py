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


def create_temp_png(prefix: str = "jomi360-test-") -> str:
    """Create a minimal valid 1x1 PNG file in temp storage for upload testing."""
    png_b64 = (
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII="
    )
    fd, path = tempfile.mkstemp(prefix=prefix, suffix=".png")
    with os.fdopen(fd, "wb") as f:
        f.write(base64.b64decode(png_b64))
    return path


class Jomi360FullSeleniumSuite(unittest.TestCase):
    driver: webdriver.Chrome
    temp_png_path: str

    @classmethod
    def setUpClass(cls) -> None:
        options = Options()
        if os.environ.get("HEADLESS") == "1":
            options.add_argument("--headless=new")
        options.add_argument("--no-sandbox")
        options.add_argument("--disable-dev-shm-usage")
        options.add_argument("--window-size=1440,900")
        cls.driver = webdriver.Chrome(options=options)
        cls.temp_png_path = create_temp_png()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.driver.quit()
        if os.path.exists(cls.temp_png_path):
            os.remove(cls.temp_png_path)

    def _clear_session(self) -> None:
        self.driver.execute_script(
            'return fetch("/api/auth/logout", { method: "POST" }).catch(() => {});'
        )
        self.driver.delete_all_cookies()

    def _delete_current_account(self) -> None:
        self.driver.execute_script(
            'return fetch("/api/me", { method: "DELETE" }).then(r => r.status);'
        )
        self.driver.delete_all_cookies()

    # 1. Landing Page, AI Copy, & Rounded Dark Footer
    def test_01_landing_page_hero_and_footer(self) -> None:
        self.driver.get(f"{BASE_URL}/")
        WebDriverWait(self.driver, 15).until(EC.title_contains("Jomi360"))
        WebDriverWait(self.driver, 10).until(
            lambda d: "AI-powered investor intelligence" in d.find_element(By.TAG_NAME, "body").text
        )
        footers = self.driver.find_elements(By.TAG_NAME, "footer")
        self.assertEqual(len(footers), 1, "Footer should appear on landing page")
        pause()

    # 2. Global English <-> Bangla Toggle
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

        toggle_btn.click()
        WebDriverWait(self.driver, 8).until(
            lambda d: "Marketplace" in d.find_element(By.TAG_NAME, "body").text
            and "Explore Plots" in d.find_element(By.TAG_NAME, "body").text
        )
        pause()

    # 3. Marketplace: No Footer, Regional Plots, Advanced Filters, Sorting & View Modes
    def test_03_marketplace_filters_sort_cluster_views(self) -> None:
        self.driver.get(f"{BASE_URL}/marketplace")
        WebDriverWait(self.driver, 15).until(
            EC.presence_of_element_located((By.XPATH, "//h1[contains(., 'Marketplace')]"))
        )
        self.assertEqual(len(self.driver.find_elements(By.TAG_NAME, "footer")), 0)

        WebDriverWait(self.driver, 15).until(
            lambda d: len(d.find_elements(By.CSS_SELECTOR, 'a[href^="/listings/"]')) > 0
        )

        # Area + Keyword filters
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

        # Reset filters & test List / Map / Split toggle
        self.driver.find_element(By.XPATH, "//button[normalize-space()='Reset']").click()
        self.driver.find_element(By.XPATH, "//button[contains(., 'List')]").click()
        pause(0.6)
        self.driver.find_element(By.XPATH, "//button[contains(., 'Map')]").click()
        pause(0.6)
        self.driver.find_element(By.XPATH, "//button[contains(., 'Split')]").click()
        pause()

    # 4. Plot Detail: Real View / Map Toggle, Surroundings, Seller Card, AI Placeholder
    def test_04_plot_detail_visuals_surroundings_seller_ai(self) -> None:
        detail_link = self.driver.find_element(By.CSS_SELECTOR, 'a[href^="/listings/"]')
        detail_link.click()
        WebDriverWait(self.driver, 15).until(EC.url_contains("/listings/"))
        WebDriverWait(self.driver, 15).until(
            lambda d: "listed by" in d.find_element(By.TAG_NAME, "body").text.lower()
        )
        body_lower = self.driver.find_element(By.TAG_NAME, "body").text.lower()
        self.assertIn("in-depth land description", body_lower)
        self.assertIn("surrounding area & nearby infrastructure", body_lower)
        self.assertIn("ai paper checkup", body_lower)
        self.assertIn("coming soon", body_lower)
        self.assertIn("buyer due-diligence checklist", body_lower)
        self.assertNotIn("pilot reference desk", body_lower)
        pause()

        # Toggle to Interactive Map and back to Satellite / Plot View
        self.driver.find_element(By.XPATH, "//button[contains(., 'Interactive Map')]").click()
        pause(0.7)
        self.driver.find_element(By.XPATH, "//button[contains(., 'Satellite / Plot View')]").click()
        pause()

    # 5. Advisor Flow: Run Area-to-Plot Ranking
    def test_05_advisor_ranking_flow(self) -> None:
        self.driver.get(f"{BASE_URL}/advisor")
        WebDriverWait(self.driver, 15).until(
            EC.presence_of_element_located((By.TAG_NAME, "h1"))
        )
        submit_btn = WebDriverWait(self.driver, 10).until(
            EC.element_to_be_clickable((By.CSS_SELECTOR, 'form button[type="submit"]'))
        )
        submit_btn.click()
        WebDriverWait(self.driver, 15).until(
            lambda d: "Step 1 · Ranked Dhaka Areas" in d.find_element(By.TAG_NAME, "body").text
        )
        pause()

    # 6. Admin Protection (Unauthenticated Redirect)
    def test_06_admin_requires_auth(self) -> None:
        self.driver.get(f"{BASE_URL}/admin")
        WebDriverWait(self.driver, 15).until(EC.url_contains("/login"))
        self.assertIn("/login", self.driver.current_url)
        pause(0.8)

    # 7. Buyer Register (with NID) -> Direct Message -> Enquiries Inbox -> Report -> Requirements -> Profile/Login/Delete
    def test_07_buyer_full_e2e_flow(self) -> None:
        unique_email = f"selenium.buyer.{int(time.time() * 1000)}@jomi360.test"
        pw = "TestPass123!"

        # Register Buyer with NID
        self.driver.get(f"{BASE_URL}/register")
        WebDriverWait(self.driver, 15).until(
            EC.presence_of_element_located((By.ID, "reg-name"))
        )
        self.driver.find_element(By.ID, "reg-name").send_keys("Selenium Buyer")
        self.driver.find_element(By.ID, "reg-email").send_keys(unique_email)
        self.driver.find_element(By.ID, "reg-password").send_keys(pw)
        self.driver.find_element(By.ID, "reg-nid-number").send_keys("1995269123456")
        self.driver.find_element(By.ID, "reg-nid-file").send_keys(self.temp_png_path)
        pause(0.6)

        self.driver.find_element(By.CSS_SELECTOR, 'form button[type="submit"]').click()
        WebDriverWait(self.driver, 20).until(EC.url_contains("/marketplace"))
        pause()

        # Non-admin user visiting /admin should see 403
        self.driver.get(f"{BASE_URL}/admin")
        WebDriverWait(self.driver, 15).until(
            lambda d: "403" in d.find_element(By.TAG_NAME, "body").text
        )
        pause(0.6)

        # Open a plot, send Direct Message to seller, and report plot
        self.driver.get(f"{BASE_URL}/marketplace")
        WebDriverWait(self.driver, 15).until(
            lambda d: len(d.find_elements(By.CSS_SELECTOR, 'a[href^="/listings/"]')) > 0
        )
        self.driver.find_element(By.CSS_SELECTOR, 'a[href^="/listings/"]').click()
        WebDriverWait(self.driver, 15).until(EC.url_contains("/listings/"))

        msg_box = WebDriverWait(self.driver, 10).until(
            EC.presence_of_element_located((By.CSS_SELECTOR, "form textarea"))
        )
        msg_box.send_keys("Hello, is this plot available for a site visit this Friday?")
        self.driver.find_element(
            By.XPATH, "//button[contains(., 'Send Direct Message')]"
        ).click()
        WebDriverWait(self.driver, 15).until(
            lambda d: "Your Messages to This Seller" in d.find_element(By.TAG_NAME, "body").text
        )
        pause()

        # Report plot flow
        self.driver.find_element(
            By.XPATH, "//button[contains(., 'Report or flag suspicious listing')]"
        ).click()
        report_input = WebDriverWait(self.driver, 10).until(
            EC.presence_of_element_located(
                (By.CSS_SELECTOR, 'input[placeholder*="Describe duplicate"]')
            )
        )
        report_input.send_keys("Selenium E2E test report check")
        self.driver.find_element(By.XPATH, "//button[normalize-space()='Submit Flag']").click()
        WebDriverWait(self.driver, 10).until(
            lambda d: "Report recorded" in d.find_element(By.TAG_NAME, "body").text
        )
        pause()

        # Verify Enquiries Inbox shows Sellers Texted + Total Chats + Sent Message
        self.driver.get(f"{BASE_URL}/enquiries")
        WebDriverWait(self.driver, 15).until(
            lambda d: "Sellers Texted:" in d.find_element(By.TAG_NAME, "body").text
        )
        inbox_text = self.driver.find_element(By.TAG_NAME, "body").text
        self.assertIn("Total Chats:", inbox_text)
        self.assertIn("site visit this Friday", inbox_text)
        pause()

        # Buyer Requirements CRUD (including 150000000 BDT validation fix!)
        self.driver.get(f"{BASE_URL}/requirements")
        WebDriverWait(self.driver, 15).until(
            EC.presence_of_element_located((By.ID, "req-title"))
        )
        self.driver.find_element(By.ID, "req-title").send_keys("Selenium Uttara Dream Plot")
        bmax = self.driver.find_element(By.ID, "req-bmax")
        bmax.clear()
        bmax.send_keys("150000000")
        self.driver.find_element(By.CSS_SELECTOR, 'form button[type="submit"]').click()
        WebDriverWait(self.driver, 15).until(
            lambda d: "Selenium Uttara Dream Plot" in d.find_element(By.TAG_NAME, "body").text
        )
        pause()

        # Profile & Privacy + Logout + Login back in + Delete test buyer
        self.driver.get(f"{BASE_URL}/profile")
        WebDriverWait(self.driver, 15).until(
            lambda d: "Selenium Buyer" in d.find_element(By.TAG_NAME, "body").text
        )
        pause(0.8)

        self._clear_session()
        self.driver.get(f"{BASE_URL}/login")
        WebDriverWait(self.driver, 15).until(
            EC.presence_of_element_located((By.ID, "login-id"))
        )
        self.driver.find_element(By.ID, "login-id").send_keys(unique_email)
        self.driver.find_element(By.ID, "login-pw").send_keys(pw)
        self.driver.find_element(By.CSS_SELECTOR, 'form button[type="submit"]').click()
        WebDriverWait(self.driver, 15).until(EC.url_contains("/marketplace"))
        pause(0.6)

        self._delete_current_account()

    # 8. Seller Register (with NID) -> Seller Onboarding -> Submit Listing with Photo & Detailed Description -> Cleanup
    def test_08_seller_onboarding_and_listing_with_photo(self) -> None:
        unique_email = f"selenium.seller.{int(time.time() * 1000)}@jomi360.test"

        self.driver.get(f"{BASE_URL}/register")
        WebDriverWait(self.driver, 15).until(
            EC.presence_of_element_located((By.ID, "reg-name"))
        )
        self.driver.find_element(By.ID, "reg-name").send_keys("Selenium Seller")
        self.driver.find_element(By.ID, "reg-email").send_keys(unique_email)
        self.driver.find_element(By.ID, "reg-password").send_keys("SellerPass123!")
        self.driver.find_element(
            By.XPATH, "//button[contains(., 'Seller / Landowner')]"
        ).click()
        self.driver.find_element(By.ID, "reg-nid-number").send_keys("1990269998877")
        self.driver.find_element(By.ID, "reg-nid-file").send_keys(self.temp_png_path)
        pause(0.6)

        self.driver.find_element(By.CSS_SELECTOR, 'form button[type="submit"]').click()
        WebDriverWait(self.driver, 20).until(EC.url_contains("/seller"))
        pause()

        # Submit Land Listing with Photo & Detailed Description
        title_input = WebDriverWait(self.driver, 15).until(
            EC.presence_of_element_located(
                (By.CSS_SELECTOR, 'input[placeholder*="South-Facing Plot"]')
            )
        )
        title_input.send_keys("Selenium 5 Katha Plot — Uttara Sector 15")
        self.driver.find_element(
            By.CSS_SELECTOR, 'input[placeholder*="Dhour / Sector 15"]'
        ).send_keys("Sector 15")

        # Upload Land Photo
        photo_input = self.driver.find_element(
            By.CSS_SELECTOR, 'input[accept*="image/jpeg"]'
        )
        photo_input.send_keys(self.temp_png_path)
        WebDriverWait(self.driver, 8).until(
            lambda d: "1/4 added" in d.find_element(By.TAG_NAME, "body").text
        )

        # Detailed Description
        desc_box = self.driver.find_element(
            By.CSS_SELECTOR, 'textarea[placeholder*="in-depth details"]'
        )
        desc_box.send_keys(
            "South-facing 5 katha residential plot with 25 ft paved road, electricity & water ready, RS & BS Khatian clear."
        )
        pause(0.8)

        self.driver.find_element(
            By.XPATH, "//button[contains(., 'Submit Listing for Review')]"
        ).click()
        WebDriverWait(self.driver, 15).until(
            lambda d: "Selenium 5 Katha Plot" in d.find_element(By.TAG_NAME, "body").text
        )
        pause()

        # Check Onboarding tab
        self.driver.find_element(By.XPATH, "//button[contains(., 'Onboarding')]").click()
        WebDriverWait(self.driver, 10).until(
            lambda d: "Save Seller Onboarding Details" in d.find_element(By.TAG_NAME, "body").text
        )
        pause(0.8)

        self._delete_current_account()


if __name__ == "__main__":
    unittest.main(verbosity=2)
