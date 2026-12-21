import test from "node:test"
import assert from "node:assert/strict"

import { mountWarmHover } from "../js/warm-hover.js"
test("a host can supply timing without sharing state across documents", () => {
  const scope = {}
  let left = 0
  const calls = []
  const node = {
    getBoundingClientRect: () => ({left, right:left+20, top:0,bottom:20,width:20,height:20}),
    animate: (_,options) => { calls.push(options); return { cancel() {} } }
  }
  mountWarmHover(node,scope,"tip",false)()
  left = 10
  mountWarmHover(node,{},"tip",false)()
  assert.equal(calls.length,0)
  mountWarmHover(node,scope,"tip",false,{duration:123,easing:"linear",windowMs:10000})()
  assert.deepEqual(calls,[{duration:123,easing:"linear"}])
  left = 15
  mountWarmHover(node,scope,"tip",true)()
  assert.equal(calls.length,1)
})
