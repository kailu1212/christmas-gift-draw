import { chromium } from "playwright-core";
const BASE="http://localhost:8787", PIN="testpin1234";
const exe="/home/hatch/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome";
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let pass=0,fail=0; const ok=(c,l)=>{console.log((c?"PASS ":"FAIL ")+l);c?pass++:fail++;};
const api=async(p,b={},host=false)=>{const r=await fetch(BASE+p,{method:"POST",headers:{"content-type":"application/json",...(host?{"x-host-pin":PIN}:{})},body:JSON.stringify(b)});return r.json();};
await api("/api/host/reset",{},true);
const browser=await chromium.launch({executablePath:exe});
const proj=await (await browser.newContext({viewport:{width:1600,height:900}})).newPage();
await proj.goto(BASE+"/#projection");
const phones=[];
for(const name of ["文凱","阿文","小明","小華"]){
  const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
  const page=await ctx.newPage(); await page.goto(BASE+"/");
  await page.fill("#joinName",name); await page.click("#joinBtn"); await sleep(600);
  phones.push(page);
}
const hostCtx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
const host=await hostCtx.newPage(); host.on("dialog",d=>d.accept());
await host.goto(BASE+"/#host"); await host.fill("#pinInput",PIN); await host.click("#pinBtn"); await sleep(800);
// 好禮物抽完（主持人代抽跑完接龍）
await host.click("#randomFirst"); await sleep(800);
for(let i=0;i<4;i++){
  if(await host.locator("#releaseBtn").count()) await host.click("#releaseBtn");
  await sleep(400);
  if(await host.locator("#proxyBtn").count()) await host.click("#proxyBtn");
  await sleep(1600);
  if(await host.locator("#confirmBtn").count()) await host.click("#confirmBtn");
  await sleep(600);
}
await sleep(1500);
let t=await proj.locator("body").innerText();
ok(t.includes("好禮物抽完了"),"好禮物抽完、壞禮物未開始：投影顯示好禮物抽完了");
await proj.screenshot({path:"screenshots/proj-good-done-wait-bad.png"});
// 壞禮物開放→一鍵分配→倒數→拆完
await host.click("#startBad"); await sleep(800);
await host.click("#assignBtn"); await sleep(800);
await host.click("#countdownBtn"); await sleep(9000);
t=await proj.locator("body").innerText();
ok(t.includes("壞禮物拆完了"),"拆完顯示壞禮物拆完了");
ok(!t.includes("好禮物抽完了")&&!t.includes("好禮物已抽"),"拆完不顯示好禮物那行與進度");
await proj.screenshot({path:"screenshots/proj-bad-done-only.png"});
// 結束活動
await host.click("#endBtnBad");
await sleep(1500);
t=await proj.locator("body").innerText();
ok(t.includes("Merry Christmas")&&!t.includes("好禮物"),"結束畫面只有 Merry Christmas＋輪播");
await proj.screenshot({path:"screenshots/proj-ended-only.png"});
console.log(`${pass} pass / ${fail} fail`);
await browser.close(); process.exit(fail?1:0);
