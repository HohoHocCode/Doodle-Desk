import {test} from "node:test"
import assert from "node:assert/strict"
import {createRequire} from "node:module"
const require=createRequire(import.meta.url)
const {catalog,validate}=require("./skills/registry.cjs")
test("50 distinct skills, bounded input and valid IDs",()=>{
assert.equal(catalog.length,50)
assert.equal(new Set(catalog.map(s=>s.name)).size,50)
for(const skill of catalog)assert.equal(validate({id:skill.id}).id,skill.id)
for (const data of [{id:51},{id:0},{id:"1"},{id:1,start:-1},{id:1,strength:101}])assert.throws(()=>validate(data))
})
