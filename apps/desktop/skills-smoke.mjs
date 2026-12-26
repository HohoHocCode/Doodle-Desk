import { _electron as electron, expect } from "@playwright/test"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

delete process.env.ELECTRON_RUN_AS_NODE
const profile = mkdtempSync(join(tmpdir(), "desk-skills-"))
const app = await electron.launch({
  cwd: import.meta.dirname,
  executablePath: process.env.CHOP_APP || (await import("electron")).default,
  args: [
    ...(process.env.CHOP_APP ? [] : ["."]),
    "--chop-test",
    "--user-data-dir=" + profile,
  ],
})
try {
  const page = await app.firstWindow()
  await app.evaluate(({ BrowserWindow }) => {
    const win = BrowserWindow.getAllWindows()[0]
    win.setSize(940, 620)
    win.webContents.focus()
  })
  page.setDefaultTimeout(9000)
  page.on("pageerror", (e) => console.error(e.message))
  const button = (name) => page.getByRole("button", { name, exact: true })
  const shot = async (name) => {
    if (process.env.CHOP_SHOTS) {
      await page.waitForTimeout(450)
      await page.screenshot({
        path: join(process.env.CHOP_SHOTS, name + ".png"),
      })
    }
  }
  await button("Open sample project").press("Enter")
  await expect(button("Edit timeline")).toBeVisible()
  if (!(await button("Editing skills").isVisible()))
    await button("Toggle sidebar").click()
  await button("Editing skills").click()
  await expect(page.locator(".skill-card")).toHaveCount(50)
  for (const theme of ["dark", "light"]) {
    await app.evaluate(
      ({ BrowserWindow }, theme) =>
        BrowserWindow.getAllWindows()[0].webContents.send(
          "chop:preferences",
          "theme",
          theme
        ),
      theme
    )
    await shot("skills-" + theme)
    expect(
      await page
        .locator(".skills-body")
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1)
    ).toBe(true)
  }
  await button("Plan an edit").press("Enter")
  await button("Vertical 9:16").click()
  await button("Remember plan").click()
  await page.getByTitle("All skills").click()
  await button("Plan an edit").click()
  await expect(button("Vertical 9:16")).toHaveAttribute("aria-pressed", "true")
  await button("Forget plan").click()
  await page.getByTitle("All skills").click()
  await page.getByLabel("Search skills").fill("zzzz")
  await expect(page.locator(".skill-card")).toHaveCount(0)
  await page.getByLabel("Search skills").fill("titles")
  await page
    .locator(".skill-card")
    .filter({ hasText: "Titles" })
    .first()
    .press("Enter")
  await page.locator(".skills textarea").fill("New intro")
  await button("Preview skill").click()
  await expect(button("Save as new cut")).toBeVisible()
  const iframe = page
    .frameLocator('iframe[title="Skill preview"]')
    .frameLocator("iframe")
  await expect(iframe.getByText("New intro")).toBeAttached()
  await shot("desk-preview")
  await button("Discard preview").click()
  await button("Preview skill").click()
  await button("Save as new cut").click()
  await expect(page.locator(".skills")).toHaveCount(0)
  await expect(
    page
      .frameLocator(".composition")
      .frameLocator("iframe")
      .getByText("New intro")
  ).toBeAttached()
  if (process.env.CHOP_RENDER_TEST) {
    await page.evaluate(() =>
      window.chop.progress((_, state) => {
        if (state.exportError) globalThis.skillError = state.exportError
      })
    )
    await button("Export").click()
    await expect
      .poll(
        () =>
          page.evaluate(
            () =>
              globalThis.skillError ||
              document.querySelector(".receipt")?.textContent
          ),
        { timeout: 180000 }
      )
      .toBeTruthy()
    expect(await page.evaluate(() => globalThis.skillError)).toBeFalsy()
    await expect(page.locator(".receipt")).toContainText("Exported")
    console.log("Exported and decoded saved title skill MP4")
  }
  await button("Edit timeline").click()
  await page
    .locator(".track-clip")
    .filter({ hasText: "New intro" })
    .first()
    .click()
  await button("Set motion key").press("Enter")
  await expect(page.getByTitle("Remove motion key")).toHaveCount(1)
  await page.getByTitle("Remove motion key").click()
  await expect(page.getByTitle("Remove motion key")).toHaveCount(0)
  await button("Undo edit").click()
  await expect(page.getByTitle("Remove motion key")).toHaveCount(1)
  await button("Done").click()
  console.log("Passed motion key creation, deletion and undo")
  await page.reload()
  await expect(
    page
      .locator("aside")
      .getByText(/Sample · Titles/)
      .first()
  ).toBeVisible()
  if (!(await button("Editing skills").isVisible()))
    await button("Toggle sidebar").click()
  await button("Editing skills").click()
  await page
    .locator(".skill-card")
    .filter({ hasText: "Quality control" })
    .click()
  await button("Preview skill").press("Enter")
  await expect(page.locator(".skill-notes")).toContainText("Source decoded")
  await page.keyboard.press("Escape")
  await expect(page.locator(".skills")).toHaveCount(0)
  console.log(
    "Passed 50-skill browser, preview, discard, save, restore and quality checks"
  )
} finally {
  await app.close()
  rmSync(profile, { recursive: true, force: true, maxRetries: 4 })
}
