// Run with PLAYWRIGHT_MODULE pointing to playwright/index.mjs and optionally CHROME_PATH.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined})
try {
  const page=await browser.newPage({viewport:{width:1280,height:800},acceptDownloads:true})
  const errors=[]
  page.on('pageerror',err=>errors.push(err.message))
  await page.route('https://board.test/**',async route=>{
    const path=new URL(route.request().url()).pathname
    if(path==='/') {
      await route.fulfill({contentType:'text/html',body:'<main></main><script type="module">import {mountBoard} from "/board.js"; window.mount=()=>mountBoard(document.querySelector("main"), {key:"test-notebook",load:async k=>JSON.parse(localStorage.getItem(k)),save:async(k,v)=>localStorage.setItem(k,JSON.stringify(v))});await mount()</script>'})
    } else {
      await route.fulfill({contentType:path.endsWith('.js')?'text/javascript':'text/css',body:await readFile(new URL('../public'+path,import.meta.url))})
    }
  })
  await page.goto('https://board.test/')
  const surface=page.getByRole('application')
  await surface.waitFor()
  const at=([x,y])=>surface.evaluate((s,[x,y])=>{const p=new DOMPoint(x,y).matrixTransform(s.getScreenCTM());return[p.x,p.y]},[x,y])
  const record=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('test-notebook')))
  async function drag(a,b){await page.mouse.move(...await at(a));await page.mouse.down();await page.mouse.move(...await at(b),{steps:8});await page.mouse.up()}
  await drag([100,160],[400,160])
  await page.waitForFunction(()=>JSON.parse(localStorage.getItem('test-notebook'))?.pages[0].objects.length===1)
  await page.getByRole('button',{name:'Erase',exact:true}).click()
  await drag([245,150],[245,170])
  assert.equal((await record()).pages[0].objects.length,2)
  await page.getByRole('button',{name:'Undo',exact:true}).click()
  assert.equal((await record()).pages[0].objects.length,1)
  await page.getByRole('button',{name:'Redo',exact:true}).click()
  assert.equal((await record()).pages[0].objects.length,2)
  await page.getByRole('button',{name:'Shapes',exact:true}).click()
  await page.getByLabel('Shape',{exact:true}).selectOption('Triangle')
  await drag([220,220],[350,300])
  assert.equal((await record()).pages[0].objects.at(-1).tool,'Triangle')
  await page.getByRole('button',{name:'Text',exact:true}).click()
  await page.mouse.click(...await at([400,200]))
  await page.getByLabel('Text to insert').fill('Science विज्ञान')
  await page.getByRole('button',{name:'Insert',exact:true}).click()
  assert.equal((await record()).pages[0].objects.at(-1).value,'Science विज्ञान')
  await page.getByRole('button',{name:'Selection properties',exact:true}).click()
  await page.getByLabel('Bold',{exact:true}).check()
  assert.equal((await record()).pages[0].objects.at(-1).bold,true)
  await page.getByRole('button',{name:'Teaching tools',exact:true}).click()
  await page.getByRole('button',{name:'Geometry',exact:true}).click()
  await page.getByLabel('Instrument',{exact:true}).selectOption('Ruler')
  await page.getByRole('button',{name:'Draw along edge'}).click()
  assert.equal((await record()).pages[0].objects.at(-1).w,200)
  await page.getByRole('button',{name:'Pages',exact:true}).click()
  await page.getByRole('button',{name:'Add page'}).click()
  assert.equal((await record()).pages.length,2)
  await page.getByLabel('Page name',{exact:true}).fill('Exercises')
  await page.getByLabel('Page name',{exact:true}).press('Tab')
  await page.reload()
  await surface.waitFor()
  assert.match(await page.locator('.ob-page-name').innerText(),/Exercises/)
  await page.getByRole('button',{name:'Pages',exact:true}).click()
  await page.getByRole('button',{name:'Page 1',exact:true}).click()
  await page.getByRole('button',{name:'File',exact:true}).click()
  for(const [action,extension] of [['Export SVG','.svg'],['Export PNG','.png'],['Export JPEG','.jpeg'],['Download editable backup','.omniboard']]){
    await page.getByRole('button',{name:extension==='.omniboard'?'File menu':'Export menu',exact:true}).click()
    const event=page.waitForEvent('download',{timeout:6000})
    await page.getByRole('button',{name:action,exact:true}).click()
    assert.ok((await event).suggestedFilename().endsWith(extension))
  }
  await page.setViewportSize({width:390,height:720})
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
  assert.deepEqual(errors,[])
  console.log('Passed desktop drawing, erase, history, shapes, Unicode text, property edit, ruler, page creation, reload, four downloads and mobile overflow checks.')
} finally {await browser.close()}
