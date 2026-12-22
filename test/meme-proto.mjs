import { chromium } from "playwright-core";
import fs from "fs";
const dir = process.env.HOME + "/workspace/christmas-gift-draw";
const b64 = f => "data:image/jpeg;base64," + fs.readFileSync(dir+"/src/memes/"+f).toString("base64");
const memes = { black: b64("black-question.jpg"), cat: b64("speechless-cat.jpg"), fox: b64("tibetan-fox.jpg") };
const snow = Array.from({length:60},(_,i)=>`<i style="left:${(i*37)%100}%;width:${3+(i%5)}px;height:${3+(i%5)}px;animation-duration:${7+(i%7)}s;animation-delay:-${i%9}s"></i>`).join("");
const lights = ["#f87171","#fbbf24","#4ade80","#60a5fa","#f472b6"].map(c=>`<i style="background:${c};box-shadow:0 0 12px ${c}"></i>`).join("").repeat(4);
function page(title, sub, body){
 return `<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><style>
 *{box-sizing:border-box;margin:0;padding:0}
 body{font-family:"PingFang TC","Microsoft JhengHei",system-ui,sans-serif;background:radial-gradient(1200px 800px at 50% -10%,#14532d 0%,#052e16 55%,#02170b 100%);color:#fef9ec;min-height:100vh;overflow:hidden}
 .snow{position:fixed;inset:0;pointer-events:none;z-index:1}.snow i{position:absolute;top:-10px;background:#fff;border-radius:50%;opacity:.8;animation:fall linear infinite}
 @keyframes fall{to{transform:translateY(110vh) translateX(4vw)}}
 .lights{position:fixed;top:0;left:0;right:0;height:26px;z-index:2;display:flex;justify-content:space-around;pointer-events:none}
 .lights i{width:10px;height:10px;border-radius:50%;margin-top:10px}
 main{position:relative;z-index:3;max-width:1300px;margin:0 auto;padding:44px 18px;text-align:center}
 h1{font-size:52px;letter-spacing:4px;color:#fbbf24;text-shadow:0 2px 14px rgba(251,191,36,.45);margin-bottom:4px}
 .proj-big{font-size:58px;font-weight:900;line-height:1.3}
 .hint{font-size:26px;color:#d6e9d8;margin-top:4px}
 .meme{border-radius:22px;box-shadow:0 14px 44px rgba(0,0,0,.55);object-fit:cover}
 .single{height:52vh;aspect-ratio:1;margin-top:20px}
 .duo{display:flex;gap:28px;justify-content:center;margin-top:20px}.duo img{height:50vh;aspect-ratio:1}
 .trio{display:flex;gap:24px;justify-content:center;margin-top:22px}.trio img{height:46vh;aspect-ratio:1}
 .dots{margin-top:16px;font-size:20px;letter-spacing:10px;color:#fbbf24}
 .tag{position:fixed;left:18px;top:40px;z-index:9;background:rgba(0,0,0,.45);border:1px solid rgba(251,191,36,.6);color:#fbbf24;font-size:20px;font-weight:700;padding:8px 16px;border-radius:999px}
 .tree{position:fixed;bottom:0;left:2vw;z-index:2;font-size:110px;line-height:1}
 .deer{position:fixed;bottom:0;right:2vw;z-index:2;font-size:88px;line-height:1}
 .ground{position:fixed;bottom:0;left:0;right:0;height:42px;z-index:1;background:linear-gradient(180deg,rgba(255,255,255,0),rgba(255,255,255,.92));border-radius:50% 50% 0 0/100% 100% 0 0}
 </style></head><body><div class="lights">${lights}</div><div class="snow">${snow}</div>
 <main><h1>聖誕交換禮物</h1><p class="proj-big">${title}</p>${sub?`<p class="hint">${sub}</p>`:""}${body}</main>
 <div class="tree">🎄</div><div class="deer">🦌🎁</div><div class="ground"></div></body></html>`;
}
const shots = [
 ["meme-proto-a-carousel.png", page("壞禮物拆完了！","展示最搞笑的 3 份",
   `<div class="tag">A 輪播・每 2.5 秒淡入淡出換張</div><img class="meme single" src="${memes.black}"><div class="dots">● ○ ○</div>`)],
 ["meme-proto-b-bad-done.png", page("壞禮物拆完了！","展示最搞笑的 3 份",
   `<div class="tag">B 拆完畫面・黑人問號</div><img class="meme single" src="${memes.black}">`)],
 ["meme-proto-b-ended.png", page("Merry Christmas 🎄","謝謝大家！",
   `<div class="tag">B 結束畫面・無言小貓＋藏狐</div><div class="duo"><img class="meme" src="${memes.cat}"><img class="meme" src="${memes.fox}"></div>`)],
 ["meme-proto-c-trio.png", page("Merry Christmas 🎄","謝謝大家！",
   `<div class="tag">C 三張並排</div><div class="trio"><img class="meme" src="${memes.black}"><img class="meme" src="${memes.cat}"><img class="meme" src="${memes.fox}"></div>`)],
];
const browser = await chromium.launch({ executablePath: "/home/hatch/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome" });
const p = await browser.newPage({ viewport:{width:1600,height:900} });
for (const [name, html] of shots){
  await p.setContent(html, {waitUntil:"load"});
  await p.waitForTimeout(600);
  await p.screenshot({ path: dir+"/screenshots/"+name });
  console.log(name);
}
await browser.close();
