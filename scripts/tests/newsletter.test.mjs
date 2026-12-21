import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

// Exercise the real event handlers with no browser storage or network access.
const source = readFileSync('src/components/subscription/newsletter.js','utf8').replace(/^import .*$/m,'')
class Element {
  handlers = {}
  children = []
  addEventListener(key, handler) { this.handlers[key] = handler }
  setAttribute() {}
  removeAttribute() {}
  focus() {}
  remove() {}
  appendChild(child) { this.children.push(child) }
  replaceChildren() { this.children = [] }
}
class Form extends Element {
  action = 'https://app.kit.com/forms/10046716/subscriptions'
  submit = {textContent:'Get the report'}
  email = {value:'reader@example.com',form:this}
  elements = {namedItem:()=>this.email}
  response = new Element()
  parentElement = {querySelector:()=>this.response}
  closest() { return this.parentElement }
  querySelector() { return this.submit }
  reset() { this.email.value = '' }
}
function setup(result, status=200) {
  const view = new Element()
  const doc = new Element()
  const form = new Form()
  const requests = []
  const template = {content:{querySelector:()=>({dataset:{market:'cat'}})}}
  doc.createElement = () => new Element()
  doc.getElementById = id => id==='tni-email-dialog-template' ? template : null
  doc.querySelector = () => null
  const events = []
  view.scrollY = 0
  view.matchMedia = () => ({matches:false})
  view.gtag = (_,action,data)=>events.push({action,data})
  let trial = false
  vm.runInNewContext(source,{
    document:doc, window:view, HTMLFormElement:Form, performance, location:new URL('https://site.test/cat/'),
    setTimeout,clearTimeout,URL,AbortController,FormData:class extends Map {constructor(){super()}},
    prepareTrial:()=>{trial=true;throw Error('Unexpected Lab account creation')},
    fetch:async(url,options)=>{
      requests.push({url,options})
      if(!status) throw Error('Offline')
      return {ok:status===200,status,json:async()=>result}
    },
  })
  const submit=()=>{
    let prevented=false
    doc.handlers.input({target:form.email})
    doc.handlers.submit({target:form,preventDefault(){prevented=true}})
    return prevented
  }
  return {form,requests,events,submit,trial:()=>trial}
}
const flushed=()=>new Promise(resolve=>setImmediate(resolve))

test('one Kit submission opens the relevant report without starting a Lab trial',async()=>{
  const sim=setup({status:'success'})
  sim.submit()
  sim.submit()
  await flushed()
  assert.equal(sim.requests.length,1)
  const {url,options}=sim.requests[0]
  assert.equal(url,sim.form.action)
  assert.equal(options.body.get('email_address'),'reader@example.com')
  assert.equal(options.body.get('host'),'https://site.test/cat/')
  assert.equal(sim.trial(),false)
  assert.ok(sim.form.hidden)
  const [link,files,trial]=sim.form.response.children
  assert.equal(link.href,'/data/tni-recovery-report.html?asset=cat')
  assert.equal(files.children.length,2)
  assert.match(trial.textContent,/Optional/)
  link.handlers.click()
  assert.deepEqual(sim.events.map(e=>e.action),['newsletter_start','newsletter_submit','newsletter_accepted','newsletter_report_open'])
  assert.doesNotMatch(JSON.stringify(sim.events),/@example/)
})
for (const [status,reason] of [[422,'invalid'],[429,'limited'],[0,'unconfirmed']]){
  test('Kit '+reason+' leaves a retry path and never records acceptance',async()=>{
    const sim=setup({},status)
    sim.submit()
    await flushed()
    assert.equal(sim.form.submit.disabled,false)
    assert.equal(sim.form.email.readOnly,false)
    assert.equal(sim.trial(),false)
    assert.equal(sim.events.at(-1).data.reason,reason)
    assert.equal(sim.events.some(e=>e.action==='newsletter_accepted'),false)
    if(!status){
      assert.equal(sim.submit(),false)
      assert.equal(sim.requests.length,1)
    }
  })
}
test('Kit verification remains a separate step',async()=>{
  const sim=setup({status:'quarantined',url:'https://app.kit.com/check'})
  sim.submit()
  await flushed()
  assert.equal(sim.form.response.children[0].href,'https://app.kit.com/check')
  assert.equal(sim.events.at(-1).action,'newsletter_verification')
  assert.equal(sim.trial(),false)
})

test('the phone teaser waits for reading and counts a form view only after expansion',()=>{
  const doc = new Element(), view = new Element(), teaser = new Element(), slide = new Element()
  let attached = false, clock = 0
  const details = {}, events = []
  const elements = {'.tni-kit-teaser':teaser,'#tni-kit-details':details,'.tni-kit-close':new Element(),input:new Element()}
  slide.querySelector = key => elements[key]
  const template = {content:{querySelector:()=>({dataset:{market:'nvda'}}),firstElementChild:{cloneNode:()=>slide}}}
  doc.getElementById = key => key==='tni-email-dialog-template'?template:null
  doc.body = {appendChild(){attached=true}}
  doc.querySelector = () => null
  view.scrollY = 0
  view.matchMedia = () => ({matches:true})
  view.gtag = (_,name)=>events.push(name)
  vm.runInNewContext(source,{document:doc,window:view,performance:{now:()=>clock},clearTimeout(){},setTimeout(){}})
  clock=5000
  view.scrollY=400
  view.handlers.scroll()
  assert.equal(attached,false)
  doc.hidden=true
  doc.handlers.visibilitychange()
  clock=70000
  doc.hidden=false
  doc.handlers.visibilitychange()
  assert.equal(attached,false)
  clock+=15000
  view.handlers.scroll()
  assert.ok(attached && details.hidden)
  assert.deepEqual(events,['newsletter_teaser_view'])
  teaser.handlers.click()
  assert.equal(details.hidden,false)
  assert.deepEqual(events,['newsletter_teaser_view','newsletter_expand','newsletter_view'])
})
