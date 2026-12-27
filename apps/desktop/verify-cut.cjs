const { setTimeout: delay } = require("node:timers/promises")

// Inspect the same opaque player used by the editor. No preload, filesystem
// integration or user-facing window is needed to execute the composition.
async function verifyCut(record) {
  const { BrowserWindow } = require("electron")
  const win = new BrowserWindow({
    show: false,
    width: 540,
    height: 540,
    webPreferences: {
      sandbox: true,
      nodeIntegration: false,
      contextIsolation: true,
      backgroundThrottling: false,
      offscreen: true,
    },
  })
  const wc = win.webContents
  wc.setAudioMuted(true)
  wc.setWindowOpenHandler(() => ({ action: "deny" }))
  wc.on("will-navigate", (event) => event.preventDefault())
  let timer
  async function inspect() {
    await wc.loadURL("chop://" + record.video.id + "/player.html")
    const frame = wc.mainFrame.framesInSubtree.find((f) =>
      f.url.endsWith("/index.html")
    )
    if (!frame) throw Error("The composition did not load.")
    const warnings = []
    let visible = false
    for (const part of [0.08, 0.5, 0.94]) {
      const time = Number(record.video.duration) * part
      await wc.executeJavaScript(
        'document.querySelector("hyperframes-player").seek(' + time + ")"
      )
      await delay(100)
      const check = await frame.executeJavaScript(`(async()=>{
       const stage=document.querySelector("[data-composition-id]")
       if(!stage) return {error:"Missing stage."}
       await Promise.all([...stage.querySelectorAll("img")].map(img=>img.decode().catch(()=>{})))
       if(window.__deskErrors?.length)return {error:window.__deskErrors[0]}
       if([...stage.querySelectorAll("img")].some(img=>!img.naturalWidth)) return {error:"An image could not be decoded."}
       if([...stage.querySelectorAll("video,audio")].some(el=>el.error))return {error:"A media track failed to load."}
       const all=[stage,...stage.querySelectorAll("*")].filter(el=>!el.matches("script,style,link,meta,source"))
       const shown=all.filter(el=>{
         const rect=el.getBoundingClientRect(),s=getComputedStyle(el)
         if(!rect.width||!rect.height||s.visibility==="hidden"||s.opacity==="0"||rect.bottom<=0||rect.right<=0||rect.top>=innerHeight||rect.left>=innerWidth)return false
         return el.matches("video,img,svg,canvas")||s.backgroundImage!=="none"||[...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim())
       })
       return {visible:!!shown.length,overflow:shown.some(el=>el.matches(".clip")&&el.scrollWidth>el.clientWidth+2&&el.textContent.trim())}
     })()`)
      if (check.error) throw Error(String(check.error).slice(0, 240))
      visible ||= check.visible
      if (check.overflow)
        warnings.push("Check text width at " + time.toFixed(1) + "s.")
    }
    if (!visible)
      warnings.push(
        "No visible content at the three sampled times. Check the preview."
      )
    return warnings
  }
  try {
    return await Promise.race([
      inspect(),
      new Promise((_, reject) => {
        timer = setTimeout(
          () => reject(Error("Preview verification timed out.")),
          15000
        )
      }),
    ])
  } finally {
    clearTimeout(timer)
    if (!win.isDestroyed()) win.destroy()
  }
}
module.exports = { verifyCut }
