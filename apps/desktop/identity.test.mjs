import test from "node:test"
import assert from "node:assert/strict"
import {mkdtempSync,writeFileSync,mkdirSync,readFileSync,rmSync,existsSync} from "node:fs"
import {tmpdir} from "node:os"
import {join} from "node:path"
import {importProfile} from "./profile.cjs"
test("import a snapshot without replacing either library",t=>{
const base=mkdtempSync(join(tmpdir(),"desk-"))
t.after(()=>rmSync(base,{recursive:true,force:true}))
const old=join(base,"old"),next=join(base,"next"),lib=join(base,"custom"),copy=join(base,"copy")
mkdirSync(old);mkdirSync(lib)
writeFileSync(join(lib,"draft"),"original")
writeFileSync(join(old,"library.json"),JSON.stringify({root:lib}))
writeFileSync(join(old,"SingletonLock"),"locked")
assert.throws(()=>importProfile(old,next,lib,copy))
assert.equal(existsSync(next),false)
rmSync(join(old,"SingletonLock"))
importProfile(old,next,lib,copy)
assert.equal(JSON.parse(readFileSync(join(next,"library.json"))).root,copy)
assert.equal(readFileSync(join(copy,"draft"),"utf8"),"original")
assert.throws(()=>importProfile(old,next,lib,copy))
})
