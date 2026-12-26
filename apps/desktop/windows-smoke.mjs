import { _electron as electron, expect } from "@playwright/test"
import { mkdtempSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"

delete process.env.ELECTRON_RUN_AS_NODE
const profile = mkdtempSync(join(tmpdir(), "chop-windows-"))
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
  await page.getByRole("button", { name: "Skip setup" }).press("Enter")
  const entry = page.locator(".entry")
  await expect(entry).toBeFocused()
  await page.keyboard.type("My Windows draft")
  await expect(page.evaluate(() => window.chop.tools())).resolves.toMatchObject(
    { FFmpeg: true, FFprobe: true }
  )
  const opened = app.waitForEvent("window", { timeout: 8000 })
  await page.keyboard.press("Control+,")
  const settings = await opened
  settings.setDefaultTimeout(5000)
  await expect(
    settings.getByRole("heading", { name: "Settings" })
  ).toBeVisible()
  for (const theme of ["light", "dark"]) {
    await settings.getByLabel("Appearance").selectOption(theme)
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme)
    await expect(settings.locator("html")).toHaveCSS("color-scheme", theme)
    if (process.env.CHOP_SHOTS)
      await settings.screenshot({
        path: join(
          process.env.CHOP_SHOTS,
          "windows-settings-" + theme + ".png"
        ),
      })
  }
  await settings.getByLabel("Permissions").selectOption("ask")
  await expect
    .poll(() => page.evaluate(() => localStorage.permissions))
    .toBe("ask")
  await settings
    .getByRole("button", { name: "Ctrl+K", exact: true })
    .press("Control+j")
  await expect(
    settings.getByRole("button", { name: "Ctrl+J", exact: true })
  ).toBeVisible()
  await settings.keyboard.down("Escape")
  await page.reload()
  await expect(entry).toHaveText("My Windows draft")
  await page.keyboard.press("Control+j")
  await page.keyboard.type("Welcome to Doodle Desk")
  await page.keyboard.press("Enter")
  await expect(
    page.getByRole("button", { name: "Open sample project" })
  ).toBeVisible()
  await page.getByRole("button", { name: "Back to editor" }).click()
  const details = app.waitForEvent("window", { timeout: 8000 })
  const result = page.evaluate(() =>
    window.chop.mediaDetails("Clip", "", ["", "Project A"])
  )
  const editor = await details
  editor.setDefaultTimeout(5000)
  await editor.getByLabel("Name").fill("New clip")
  await editor.getByLabel("Collection").selectOption("Project A")
  await editor.keyboard.down("Enter")
  expect(await result).toEqual({ title: "New clip", to: "Project A" })
  await expect(entry).toHaveText("My Windows draft")
  expect(
    await app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows().every((w) => !w.isVisible())
    )
  ).toBe(true)
  console.log(
    "Passed Windows settings, shortcuts, draft restoration and media details"
  )
} finally {
  await app.close()
  rmSync(profile, { recursive: true, force: true, maxRetries: 4 })
}
