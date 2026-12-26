const { BrowserWindow, ipcMain } = require("electron")
const { join } = require("node:path")
let preferences
function panel(owner, title, width, height, testing, initial) {
  const window = new BrowserWindow({
    parent: owner,
    title,
    width,
    height,
    minWidth: 410,
    minHeight: 300,
    show: false,
    autoHideMenuBar: true,
    useContentSize: true,
    webPreferences: {
      preload: join(__dirname, "panel.cjs"),
      sandbox: true,
      contextIsolation: true,
      backgroundThrottling: !testing,
      offscreen: testing,
    },
  })
  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }))
  window.webContents.on("will-navigate", (e) => e.preventDefault())
  window.webContents.once("did-finish-load", () => {
    window.webContents.send("panel:state", initial())
    if (!testing) window.show()
  })
  window.loadFile(join(__dirname, "panel.html"))
  return window
}

let latest
exports.settings = (owner, action, state, testing) => {
  latest = state
  if (action === "close") return preferences?.close()
  if (preferences) {
    preferences.webContents.send("panel:state", state)
    if (action === "show" && !testing) preferences.show()
  } else if (action === "show") {
    preferences = panel(owner, "Settings", 600, 620, testing, () => latest)
    preferences.once("closed", () => {
      preferences = undefined
    })
  }
}
ipcMain.on("panel:change", (event, key, value) => {
  if (
    event.sender !== preferences?.webContents ||
    event.senderFrame !== event.sender.mainFrame
  )
    return
  preferences
    .getParentWindow()
    ?.webContents.send("chop:preferences", key, value)
})
exports.details = (owner, options, testing) =>
  new Promise((resolve) => {
    const window = panel(
      owner,
      "Media details",
      440,
      300,
      testing,
      () => options
    )
    function save(event, title, to) {
      if (
        event.sender !== window.webContents ||
        event.senderFrame !== event.sender.mainFrame
      )
        return
      if (
        !options.projects.includes(to) ||
        typeof title !== "string" ||
        !title.trim()
      )
        return
      resolve({ title: title.trim(), to })
      window.close()
    }
    ipcMain.on("panel:save", save)
    window.once("closed", () => {
      ipcMain.removeListener("panel:save", save)
      resolve(null)
    })
  })
