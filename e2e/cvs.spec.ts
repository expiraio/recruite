import { test, expect } from "@playwright/test";

const testEmail = process.env.PLAYWRIGHT_TEST_EMAIL;
const testPassword = process.env.PLAYWRIGHT_TEST_PASSWORD;
const hasCredentials = !!testEmail && !!testPassword;

async function login(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(testEmail!);
  await page.getByLabel("Mot de passe").fill(testPassword!);
  await page.getByRole("button", { name: /Se connecter|Connexion/ }).click();
  await expect(page).toHaveURL(/\/(dashboard|dashboard\/cvs)/, { timeout: 15000 });
  if (!page.url().includes("/dashboard/cvs")) {
    await page.goto("/dashboard/cvs");
  }
  await expect(page.getByRole("heading", { name: "Mes CV" })).toBeVisible({ timeout: 10000 });
}

test.describe("Mes CV (dashboard)", () => {
  test("after login, Mes CV page loads and shows title", async ({ page }) => {
    test.skip(!hasCredentials, "Set PLAYWRIGHT_TEST_EMAIL and PLAYWRIGHT_TEST_PASSWORD to run this test");
    await login(page);
  });

  test("from Mes CV can open a CV view then editor when at least one CV exists", async ({ page }) => {
    test.skip(!hasCredentials, "Set PLAYWRIGHT_TEST_EMAIL and PLAYWRIGHT_TEST_PASSWORD to run this test");

    await login(page);

    const cvViewLinks = page.locator('a[href^="/dashboard/cvs/"]:not([href*="/edit"])');
    const count = await cvViewLinks.count();
    test.skip(count === 0, "No CV in list; create a CV first to run this test");

    await cvViewLinks.first().click();
    await expect(page).toHaveURL(/\/dashboard\/cvs\/[^/]+$/, { timeout: 10000 });

    await page.getByRole("link", { name: /Éditer|Ouvrir l'éditeur/ }).click();
    await expect(page).toHaveURL(/\/dashboard\/cvs\/[^/]+\/edit/, { timeout: 10000 });
    await expect(page.getByRole("link", { name: "Voir le CV" })).toBeVisible({ timeout: 5000 });
  });

  test("can create a new CV from modal when under limit", async ({ page }) => {
    test.skip(!hasCredentials, "Set PLAYWRIGHT_TEST_EMAIL and PLAYWRIGHT_TEST_PASSWORD to run this test");

    await login(page);

    const createBtn = page.getByRole("button", { name: /Créer un nouveau CV/ });
    await expect(createBtn).toBeVisible({ timeout: 5000 });
    if (await createBtn.isDisabled()) {
      test.skip(true, "At 5 CV limit; cannot create another");
    }

    await createBtn.click();
    const dialog = page.getByRole("dialog", { name: /Choisir un modèle/ });
    await expect(dialog).toBeVisible({ timeout: 5000 });
    await expect(dialog.getByText("Choisir un modèle")).toBeVisible();

    await expect(dialog.getByText(/Chargement des modèles/)).toBeHidden({ timeout: 15000 });
    const firstTemplate = dialog.locator("ul li button").first();
    await expect(firstTemplate).toBeVisible({ timeout: 5000 });
    await firstTemplate.click();

    await expect(page).toHaveURL(/\/dashboard\/cvs\/[^/]+$/, { timeout: 15000 });
    await expect(page.getByRole("link", { name: /Éditer|Ouvrir l'éditeur/ })).toBeVisible({ timeout: 5000 });
  });

  test("editor save shows success toast", async ({ page }) => {
    test.skip(!hasCredentials, "Set PLAYWRIGHT_TEST_EMAIL and PLAYWRIGHT_TEST_PASSWORD to run this test");

    await login(page);

    const cvViewLinks = page.locator('a[href^="/dashboard/cvs/"]:not([href*="/edit"])');
    if ((await cvViewLinks.count()) === 0) {
      test.skip(true, "No CV in list");
    }
    await cvViewLinks.first().click();
    await expect(page).toHaveURL(/\/dashboard\/cvs\/[^/]+$/, { timeout: 10000 });
    await page.getByRole("link", { name: /Éditer|Ouvrir l'éditeur/ }).click();
    await expect(page).toHaveURL(/\/dashboard\/cvs\/[^/]+\/edit/, { timeout: 10000 });

    await page.getByRole("button", { name: /Enregistrer/ }).click();
    await expect(page.getByText("Modifications enregistrées")).toBeVisible({ timeout: 10000 });
  });

  test("CV view PDF download triggers file download", async ({ page }) => {
    test.skip(!hasCredentials, "Set PLAYWRIGHT_TEST_EMAIL and PLAYWRIGHT_TEST_PASSWORD to run this test");

    await login(page);

    const cvViewLinks = page.locator('a[href^="/dashboard/cvs/"]:not([href*="/edit"])');
    if ((await cvViewLinks.count()) === 0) {
      test.skip(true, "No CV in list");
    }
    await cvViewLinks.first().click();
    await expect(page).toHaveURL(/\/dashboard\/cvs\/[^/]+$/, { timeout: 10000 });

    const pdfBtn = page.getByRole("button", { name: /Télécharger en PDF/ });
    await expect(pdfBtn).toBeVisible({ timeout: 5000 });
    const [download] = await Promise.all([
      page.waitForEvent("download", { timeout: 30000 }),
      pdfBtn.click(),
    ]);
    expect(download.suggestedFilename()).toMatch(/\.pdf$/i);
    const path = await download.path();
    expect(path).toBeTruthy();
    if (path) {
      const fs = await import("fs");
      const stat = fs.statSync(path);
      expect(stat.size).toBeGreaterThan(0);
    }
  });

  test("can delete a CV from Mes CV list", async ({ page }) => {
    test.skip(!hasCredentials, "Set PLAYWRIGHT_TEST_EMAIL and PLAYWRIGHT_TEST_PASSWORD to run this test");

    await login(page);

    const cvViewLinks = page.locator('a[href^="/dashboard/cvs/"]:not([href*="/edit"])');
    const initialCount = await cvViewLinks.count();
    test.skip(initialCount === 0, "No CV in list; create a CV first to run this test");

    await page.getByRole("button", { name: "Supprimer ce CV" }).first().click();
    const dialog = page.getByRole("dialog", { name: /Supprimer ce CV/ });
    await expect(dialog).toBeVisible({ timeout: 5000 });
    await dialog.getByRole("button", { name: "Supprimer" }).click();

    await expect(page.getByText("CV supprimé.")).toBeVisible({ timeout: 10000 });
    await expect(dialog).toBeHidden({ timeout: 5000 });
    const afterCount = await page.locator('a[href^="/dashboard/cvs/"]:not([href*="/edit"])').count();
    expect(afterCount).toBe(initialCount - 1);
  });
});
