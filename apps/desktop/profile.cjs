const fs = require("node:fs")
const { join, resolve, isAbsolute, relative } = require("node:path")
const { randomUUID } = require("node:crypto")
function verifyTree(src, dst, filter) {
  for (const name of fs.readdirSync(src)) {
    const file = join(src, name),
      other = join(dst, name)
    if (!filter(file)) continue
    const stat = fs.lstatSync(file),
      target = fs.lstatSync(other)
    if (stat.isDirectory() && target.isDirectory())
      verifyTree(file, other, filter)
    else if (
      !stat.isFile() ||
      !target.isFile() ||
      stat.size !== target.size ||
      (stat.size < 16 * 1024 * 1024 &&
        !fs.readFileSync(file).equals(fs.readFileSync(other)))
    )
      throw Error("Copy verification failed for " + name)
  }
}
function importProfile(old, next, fallback, copy) {
  const config = join(old, "library.json")
  const root = fs.existsSync(config)
    ? JSON.parse(fs.readFileSync(config, "utf8")).root
    : fallback
  if (
    !isAbsolute(root) ||
    !fs.statSync(root).isDirectory() ||
    fs.existsSync(next) ||
    fs.existsSync(copy) ||
    fs.existsSync(join(old, "SingletonLock"))
  )
    throw Error("Close Chop and choose unused destinations.")
  const stage = next + "-" + randomUUID(),
    temp = copy + "-" + randomUUID()
  for (const dir of [root, old])
    for (const to of [stage, temp]) {
      const rel = relative(dir, to)
      if (!isAbsolute(rel) && !rel.startsWith(".."))
        throw Error("Nested destination")
    }
  let copied = false
  try {
    const filter = (file) => {
      if (fs.lstatSync(file).isSymbolicLink())
        throw Error("Linked directories require manual import")
      return true
    }
    fs.cpSync(root, temp, { recursive: true, filter })
    const include = (file) =>
      ![
        "Cache",
        "GPUCache",
        "Code Cache",
        "lockfile",
        "SingletonCookie",
        "SingletonSocket",
      ].includes(relative(old, file)) && filter(file)
    fs.cpSync(old, stage, { recursive: true, filter: include })
    verifyTree(old, stage, include)
    verifyTree(root, temp, filter)
    fs.writeFileSync(
      join(stage, "library.json"),
      JSON.stringify({ root: copy })
    )
    fs.renameSync(temp, copy)
    copied = true
    fs.renameSync(stage, next)
  } finally {
    if (copied && !fs.existsSync(next)) fs.renameSync(copy, temp)
    for (const dir of [stage, temp])
      fs.rmSync(dir, { recursive: true, force: true })
  }
}
function resolveProfile(app, testing) {
  if (testing || app.commandLine.hasSwitch("user-data-dir")) return
  const dir = join(app.getPath("appData"), "Doodle Desk")
  const imported = join(dir, "Imported")
  app.setPath("userData", fs.existsSync(imported) ? imported : dir)
}
function offerImport(app, testing) {
  if (testing || app.commandLine.hasSwitch("user-data-dir")) return false
  const { dialog } = require("electron")
  const old = join(app.getPath("appData"), "Chop"),
    dir = app.getPath("userData"),
    next = join(dir, "Imported"),
    flag = join(dir, "setup-complete")
  if (dir.endsWith("Imported") || fs.existsSync(flag)) return false
  if (
    fs.existsSync(old) &&
    dialog.showMessageBoxSync({
      type: "question",
      title: "Doodle Desk",
      buttons: ["Start fresh", "Copy library and drafts"],
      defaultId: 0,
      cancelId: 0,
      message: "Bring your Chop projects into Doodle Desk?",
      detail:
        "Close Chop first. Copying requires space for all media in Videos. Doodle Desk will restart after copying. Originals stay in place.",
    }) === 1
  ) {
    try {
      if (process.platform === "win32") {
        const tasks = require("node:child_process").execFileSync(
          join(process.env.SystemRoot, "System32", "tasklist.exe"),
          ["/FI", "IMAGENAME eq Chop.exe", "/FO", "CSV", "/NH"],
          { windowsHide: true, encoding: "utf8" }
        )
        if (/"Chop\.exe"/i.test(tasks))
          throw Error("Close Chop before copying.")
      }
      const base = join(app.getPath("videos"), "Doodle Desk")
      const destination = fs.existsSync(base)
        ? base + " - Import " + randomUUID()
        : base
      importProfile(old, next, join(app.getPath("videos"), "Chop"), destination)
      app.relaunch()
    } catch (e) {
      dialog.showErrorBox(
        "Could not copy Chop data",
        e.message + " Restart Doodle Desk to retry."
      )
    }
    app.quit()
    return true
  }
  fs.writeFileSync(flag, "1")
  return false
}
module.exports = { resolveProfile, importProfile, offerImport }
