const { join, delimiter, relative, isAbsolute, sep } = require("node:path")
const { existsSync } = require("node:fs")
const { homedir } = require("node:os")
const win = process.platform === "win32"
const mediaBin = join(__dirname, "node_modules/@cherrystudio/ffmpeg-win32-x64")

function toolPath(home = homedir(), env = process.env) {
  return [
    env.PATH,
    join(home, ".local/bin"),
    join(home, ".bun/bin"),
    ...(win
      ? [
          join(home, "AppData/Roaming/npm"),
          join(home, "AppData/Local/Programs/OpenAI/Codex/bin"),
        ]
      : ["/opt/homebrew/bin", "/usr/local/bin"]),
  ]
    .filter(Boolean)
    .join(delimiter)
}

function findTool(name, path = toolPath()) {
  for (const folder of path.split(delimiter)) {
    if (!isAbsolute(folder)) continue
    const file = join(folder, win ? name + ".exe" : name)
    if (existsSync(file)) return file
    // npm shims are batch scripts. Invoke the installed entry point directly
    // so prompts and project names never pass through cmd.exe.
    if (win && ["codex", "claude"].includes(name)) {
      const entry = join(
        folder,
        "node_modules",
        name === "codex"
          ? "@openai/codex/bin/codex.js"
          : "@anthropic-ai/claude-code/cli.js"
      )
      if (existsSync(entry)) return entry
    }
  }
}
function agent(name, args) {
  const file = win ? findTool(name) : name
  if (!file) throw Object.assign(Error("Agent unavailable"), { code: "ENOENT" })
  if (file.endsWith(".js")) {
    args.unshift(file)
    return findTool("node") || "node"
  }
  return file
}
function stopTree(child, signal) {
  if (!win) return process.kill(-child.pid, signal)
  if (child.pid && child.exitCode === null && !child.signalCode)
    require("node:child_process").execFile(
      join(process.env.SystemRoot, "System32/taskkill.exe"),
      ["/PID", String(child.pid), "/T", "/F"],
      { windowsHide: true },
      () => {}
    )
}
function inside(dir, file) {
  const path = relative(dir, file)
  return path !== ".." && !path.startsWith(".." + sep) && !isAbsolute(path)
}
module.exports = { toolPath, findTool, agent, stopTree, inside, mediaBin }
