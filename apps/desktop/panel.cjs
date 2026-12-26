const { ipcRenderer } = require("electron")
const send = (key, value = "") => ipcRenderer.send("panel:change", key, value)
function add(parent, tag, text) {
  const el = document.createElement(tag)
  if (text) el.textContent = text
  parent.append(el)
  return el
}
function button(parent, text, click) {
  const el = add(parent, "button", text)
  el.type = "button"
  el.onclick = click
  return el
}
function choice(parent, label, values, value, change) {
  const select = add(add(parent, "label", label), "select")
  for (const [key, title] of Object.entries(values))
    add(select, "option", title).value = key
  select.value = value
  select.onchange = () => change(select.value)
  return select
}
function media(main, s) {
  add(main, "h1", "Media details")
  const form = add(main, "form")
  const name = add(add(form, "label", "Name"), "input")
  name.value = s.name
  name.required = true
  const project = choice(
    form,
    "Collection",
    Object.fromEntries(s.projects.map((p) => [p, p || "Global Media"])),
    s.project,
    () => {}
  )
  const actions = add(form, "div")
  button(actions, "Cancel", () => window.close())
  add(actions, "button", "Save").type = "submit"
  form.onsubmit = (e) => {
    e.preventDefault()
    if (name.value.trim())
      ipcRenderer.send("panel:save", name.value, project.value)
  }
  name.select()
}
function settings(main, s) {
  add(main, "h1", "Settings")
  function group(title) {
    add(main, "h2", title)
    return add(main, "section")
  }
  const general = group("General")
  choice(
    general,
    "Appearance",
    { system: "System", light: "Light", dark: "Dark" },
    s.theme,
    (v) => send("theme", v)
  )
  const library = group("Library")
  add(library, "p", s.root)
  const folders = add(library, "div")
  button(folders, "Show in File Explorer", () => send("reveal"))
  button(folders, "Choose folder", () => send("choose"))
  if (s.folderError) add(library, "p", s.folderError)
  const agent = group("Agents")
  choice(
    agent,
    "Default agent",
    { codex: "Codex", claude: "Claude Code" },
    s.provider,
    (v) => send("provider", v)
  )
  const models = { "": "Agent default", ...s.labels }
  choice(agent, "Default model", models, s.model, (v) => send("model", v))
  const custom = add(agent, "div")
  const model = add(custom, "input")
  model.placeholder = "Custom model ID"
  model.setAttribute("aria-label", model.placeholder)
  const apply = () => {
    if (/^[a-z0-9][a-z0-9._:/[\]-]{0,127}$/i.test(model.value.trim()))
      send("model", model.value.trim())
  }
  button(custom, "Use model", apply)
  model.onkeydown = (e) => {
    if (e.key === "Enter") apply()
  }
  choice(
    agent,
    "Reasoning",
    {
      "": "Automatic",
      ...Object.fromEntries(s.reasoning.options.map((v) => [v, v])),
    },
    s.reasoning.effort,
    (v) => send("effort", v)
  )
  choice(
    agent,
    "Permissions",
    {
      ask: "Ask first",
      edit: "Auto-accept edits",
      auto: "Auto",
      full: "Full access",
      ...(s.permissions === "quiet" && { quiet: "Edits only" }),
    },
    s.permissions,
    (v) => send("permissions", v)
  )
  add(
    agent,
    "p",
    "Changes apply to the next message. With full access, the agent can run commands and change any file on this computer without asking."
  )
  const tools = group("Tools")
  for (const [name, found] of Object.entries(s.tools))
    add(add(tools, "div", name), "small", found ? "Installed" : "Not found")
  button(add(tools, "div"), "Check again", () => send("tools"))
  const storage = group("Downloads")
  choice(
    storage,
    "Recycle unused downloads",
    { 7: "After 7 days", 30: "After 30 days", 90: "After 90 days", 0: "Never" },
    s.storage.days,
    (v) => send("storage.days", v)
  )
  for (const item of s.storage.items) {
    const row = add(storage, "div")
    button(row, item.name, () => send("storage.open", item.id))
    const action = (key, title) =>
      button(row, title, () => send("storage." + key, item.id))
    if (item.present) {
      if (item.inUse) add(row, "small", "In use")
      else if (item.keep) action("release", "Stop keeping")
      else {
        action("keep", "Keep")
        action("clear", "Recycle")
      }
    } else if (s.storage.pending === item.id) action("cancel", "Cancel")
    else {
      action("download", "Download again")
      action("forget", "Forget")
    }
  }
  if (s.storage.message) add(storage, "p", s.storage.message)
  const keys = group("Keyboard shortcuts")
  add(
    keys,
    "p",
    "Select a shortcut and press new keys. Backspace restores the default."
  )
  for (const item of s.shortcuts) {
    const input = button(add(keys, "div", item.label), item.keys, () => {})
    input.onkeydown = (e) => {
      if (["Tab", "Escape"].includes(e.key)) return
      e.preventDefault()
      if (["Control", "Shift", "Alt", "Meta"].includes(e.key) || e.metaKey)
        return
      const name =
        {
          ArrowLeft: "←",
          ArrowRight: "→",
          ArrowUp: "↑",
          ArrowDown: "↓",
          Space: " ",
          Enter: "Enter",
        }[e.code] || (e.key.length === 1 ? e.key.toUpperCase() : e.key)
      const chord =
        (e.ctrlKey ? "Ctrl+" : "") +
        (e.altKey ? "Alt+" : "") +
        (e.shiftKey ? "Shift+" : "") +
        (name === " " ? "Space" : name)
      if (!item.playback && !e.ctrlKey && !e.altKey && e.key !== "Backspace")
        return
      send("shortcut." + item.id, e.key === "Backspace" ? "" : chord)
    }
  }
  button(add(keys, "div"), "Restore defaults", () => send("shortcut.all"))
}
ipcRenderer.on("panel:state", (_, s) => {
  const main = document.querySelector("main")
  const scroll = window.scrollY
  const draft = main.querySelector("input")?.value
  main.replaceChildren()
  if (s.projects) media(main, s)
  else {
    document.documentElement.style.colorScheme =
      s.theme === "system" ? "light dark" : s.theme
    settings(main, s)
    if (draft) main.querySelector("input").value = draft
    window.scrollTo(0, scroll)
  }
})
window.addEventListener("keydown", (e) => {
  if (e.key === "Escape") window.close()
})
