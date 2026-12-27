// Draws the sample videos and the printable worksheet. They are our own work,
// made from code, so there is nobody else's copyright in them.
//
//   node tools/media/make.js            needs Edge or Chrome, and ffmpeg
//   FFMPEG=/path/to/ffmpeg node tools/media/make.js
//
// The videos have no sound: every idea is written on screen in both languages.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const out = fileURLToPath(new URL('../../content/media/', import.meta.url));
const font = (p) => readFileSync(new URL(`../../node_modules/${p}`, import.meta.url)).toString('base64');
const face = (family, weight, file, range) => `@font-face{font-family:${family};font-weight:${weight};src:url(data:font/woff2;base64,${font(file)});unicode-range:${range}}`;
const KN = 'U+0951-0952,U+0964-0965,U+0C80-0CF3,U+200C-200D,U+25CC', LA = 'U+0000-00FF,U+2000-200B,U+2014,U+2212';
const fonts = [
  face('Tamma', 700, '@fontsource/baloo-tamma-2/files/baloo-tamma-2-kannada-700-normal.woff2', KN), face('Tamma', 700, '@fontsource/baloo-tamma-2/files/baloo-tamma-2-latin-700-normal.woff2', LA),
  face('Anek', '100 800', '@fontsource-variable/anek-kannada/files/anek-kannada-kannada-wght-normal.woff2', KN), face('Anek', '100 800', '@fontsource-variable/anek-kannada/files/anek-kannada-latin-wght-normal.woff2', LA),
].join('');

const FPS = 12;
const film = (scenes, draw) => ({
  seconds: scenes.reduce((s, x) => s + x.for, 0),
  html: `<style>${fonts}body{margin:0;width:854px;height:480px;background:#f4f6fa;font-family:Anek;color:#1b2a5b;overflow:hidden}svg{display:block}
    /* Words go at the top: the play controls cover the bottom. */#top{height:104px;display:flex;flex-direction:column;justify-content:center;overflow:hidden}#kn{font:700 25px/1.3 Tamma;margin:0 24px}#en{font:500 19px/1.3 Anek;margin:2px 24px 0;color:#525d85}</style>
    <div id="top"><div id="kn"></div><div id="en"></div></div><svg id="s" width="854" height="376" viewBox="0 0 854 376"></svg>
    <script>const scenes=${JSON.stringify(scenes)};const draw=${draw};
    const ease=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
    window.frame=t=>{let i=0,at=0;while(i<scenes.length-1&&t>=at+scenes[i].for)at+=scenes[i++].for;const u=t-at;
      s.innerHTML=draw(t,i,u,ease);kn.textContent=scenes[i].kn;en.textContent=scenes[i].en;const o=Math.min(1,u/.4);kn.style.opacity=en.style.opacity=o}</script>`,
});

const water = film([
  { for: 7, kn: 'ಸೂರ್ಯನ ಶಾಖ ಕೆರೆಯ ನೀರನ್ನು ಬಿಸಿ ಮಾಡುತ್ತದೆ.', en: 'The sun warms the water in the kere.' },
  { for: 8, kn: 'ನೀರು ಆವಿಯಾಗಿ ಮೇಲೇರುತ್ತದೆ. ಇದು ಆವಿಯಾಗುವಿಕೆ.', en: 'Water turns to vapour and rises. This is evaporation. (Real vapour cannot be seen.)' },
  { for: 8, kn: 'ಎತ್ತರದಲ್ಲಿ ಆವಿ ತಂಪಾಗಿ ಪುಟ್ಟ ಹನಿಗಳಾಗುತ್ತದೆ. ಇದು ಸಾಂದ್ರೀಕರಣ.', en: 'High up it cools into tiny drops. This is condensation. The drops make a cloud.' },
  { for: 8, kn: 'ಹನಿಗಳು ಸೇರಿ ಭಾರವಾದಾಗ ಮಳೆಯಾಗಿ ಬೀಳುತ್ತವೆ.', en: 'When the drops grow heavy, they fall as rain.' },
  { for: 8, kn: 'ಮಳೆನೀರು ಕೆರೆ ಸೇರುತ್ತದೆ. ಸ್ವಲ್ಪ ನೆಲದೊಳಗೆ ಇಳಿದು ಬಾವಿಗಳನ್ನು ತುಂಬುತ್ತದೆ.', en: 'Rain fills the kere. Some of it seeps into the ground and fills the wells.' },
  { for: 5, kn: 'ಪಯಣ ಮತ್ತೆ ಶುರು!', en: 'And the journey begins again.' },
], `(t,i,u,ease)=>{
  const K='#1b2a5b',Y='#f2b41b',B='#8ec5e8',M='#a9713f',G='#2e7d4f';
  const st='stroke="'+K+'" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
  const drop=(x,y,k=1,o=1)=>'<path opacity="'+o+'" transform="translate('+x+' '+y+') scale('+k+')" d="M0 0q-6 9 0 13q6-4 0-13" fill="'+B+'" '+st.replace('"3"','"2"')+'/>';
  const cloudAt=(x,y,k,f,o)=>'<path opacity="'+o+'" transform="translate('+x+' '+y+') scale('+k+')" d="M12 34a12 12 0 0 1 2-24 18 18 0 0 1 34-2 13 13 0 0 1 6 26z" fill="'+f+'" stroke="'+K+'" stroke-width="'+3/k+'"/>';
  const low=i===0?0:i===1?6*ease(u/8):i<4?6:i===4?6-6*ease(u/6):0;
  const heavy=i<2?0:i===2?ease(u/6):i===3?1:i===4?1-ease(u/3):0;
  let h='<rect width="854" height="376" fill="'+(i===3?'#d6deec':'#e4ebf7')+'"/>';
  const sun=i===3?.35:1;let rays='';for(let k=0;k<10;k++){const a=k*Math.PI/5+t*.25,r1=50,r2=62+5*Math.sin(t*3+k);rays+='<path d="M'+(100+r1*Math.cos(a))+' '+(84+r1*Math.sin(a))+'L'+(100+r2*Math.cos(a))+' '+(84+r2*Math.sin(a))+'" '+st+'/>'}
  h+='<g opacity="'+sun+'"><circle cx="100" cy="84" r="38" fill="'+Y+'" '+st+'/>'+rays+'</g>';
  if(i===0)for(let k=0;k<3;k++){const z=(u*.5+k/3)%1;h+='<path opacity="'+Math.sin(z*Math.PI)+'" d="M'+(140+k*34+z*50)+' '+(120+z*96)+'l14 26" stroke="'+Y+'" stroke-width="7" stroke-linecap="round"/>'}
  h+='<path d="M560 292L664 128l58 86 34-38 98 116z" fill="'+G+'" '+st+'/>';
  h+='<path d="M-6 288H70Q90 344 235 344T400 288H860V384H-6z" fill="'+M+'" '+st+'/>';
  let w='M'+(74+low)+' '+(294+low);for(let x=0;x<8;x++){const X=74+low+x*(320-2*low)/8,d=(320-2*low)/16;w+='q'+d/1+' '+(4*Math.sin(t*2+x))+' '+2*d+' 0'}
  h+='<path d="'+w+'Q380 341 235 341T'+(74+low)+' '+(294+low)+'z" fill="'+B+'" '+st+'/>';
  h+='<path d="M470 291v62h44v-62" fill="#fff" '+st+'/><path d="M463 291h58v-15h-58z" fill="#fff" '+st+'/><path d="M476 276v-34h32v34M492 242v20" fill="none" '+st+'/>';
  const well=i<4?10:i===4?10+30*ease(u/7):40;h+='<rect x="472" y="'+(352-well)+'" width="40" height="'+well+'" fill="'+B+'"/>';
  if(i===1||i===5)for(let k=0;k<11;k++){const z=(u*.28+k/11)%1,x=110+(k*67)%250+Math.sin(z*7+k)*10+z*z*120;h+='<circle cx="'+x+'" cy="'+(290-z*200)+'" r="'+(5+3*z)+'" fill="none" '+st.replace('"3"','"2.5"')+' stroke-dasharray="3 6" opacity="'+Math.sin(z*Math.PI)*Math.min(1,u)+'"/>'}
  if(i===2)for(let k=0;k<26;k++){const a=k*2.4,r=8+(k*13)%46,z=ease((u-.1*(k%9))/2.4),o=1-ease((u-3.5)/2.5);h+='<circle cx="'+(470+Math.cos(a)*r*2.4*(2.2-1.2*z))+'" cy="'+(92+Math.sin(a)*r*.7*(2.2-1.2*z))+'" r="'+(2+2*z)+'" fill="'+B+'" '+st.replace('"3"','"1.5"')+' opacity="'+z*o+'"/>'}
  const drift=i===3?20*ease(u/8):i>3?20:0;
  const c=i<2?0:i===2?ease((u-3)/3):i<5?1:1-.5*ease(u/4);
  if(c>0){const f=heavy>.6?'#b9c4d8':'#fff';h+=cloudAt(360+drift,40,3.1,f,c)+cloudAt(480+drift,24,3.7,f,c)}
  if(i===3||i===4&&u<3)for(let k=0;k<30;k++){const z=(t*.75+k*.618)%1,x=390+drift+(k*83)%270;const g=x<400?290:x>570&&x<760?250:288;h+=z*200+150<g?drop(x-z*14,150+z*200,.95,i===4?1-u/3:Math.min(1,u)):''}
  if(i===4){for(let k=0;k<4;k++){const z=(u*.35+k/4)%1;h+=drop(660-z*200+(k%2)*8,220+z*66,.9,Math.sin(z*Math.PI))}
    for(let k=0;k<5;k++){const z=(u*.3+k/5)%1;h+='<path opacity="'+Math.sin(z*Math.PI)+'" d="M'+(330+z*130)+' '+(326+z*22)+'l12 3" stroke="'+B+'" stroke-width="6" stroke-linecap="round"/>'}}
  return h}`);

const fractions = film([
  { for: 5, kn: 'ಇದು ಒಂದು ಪೂರ್ಣ ಹೋಳಿಗೆ.', en: 'This is one whole holige.' },
  { for: 7, kn: '8 ಸಮ ಭಾಗ ಮಾಡೋಣ. ಎಲ್ಲಾ ಭಾಗಗಳೂ ಒಂದೇ ಅಳತೆ.', en: 'Cut it into 8 equal parts. Every part is the same size.' },
  { for: 7, kn: '3 ಭಾಗ ತೆಗೆದುಕೊಳ್ಳೋಣ. ಇದು ಹೋಳಿಗೆಯ 3/8.', en: 'Take 3 parts. That is 3/8 of the holige.' },
  { for: 8, kn: 'ಮೇಲಿನ ಸಂಖ್ಯೆ ಅಂಶ: ತೆಗೆದುಕೊಂಡ ಭಾಗಗಳು. ಕೆಳಗಿನದು ಛೇದ: ಒಟ್ಟು ಭಾಗಗಳು.', en: 'Top: the numerator, parts we took. Bottom: the denominator, parts in all.' },
  { for: 8, kn: '1/2 ಮತ್ತು 1/8: ಭಾಗಗಳು ಹೆಚ್ಚಾದಷ್ಟೂ ಪ್ರತಿ ಭಾಗ ಚಿಕ್ಕದು.', en: '1/2 and 1/8: with more parts, each part is smaller.' },
  { for: 8, kn: '1/2, 2/4, 4/8: ಹೆಸರು ಬೇರೆ, ಪ್ರಮಾಣ ಒಂದೇ.', en: '1/2, 2/4, 4/8: different names, the same amount.' },
], `(t,i,u,ease)=>{
  const K='#1b2a5b',Y='#f2b41b',W='#fff',R='#c2253b',st='stroke="'+K+'" stroke-width="3" stroke-linejoin="round"';
  const slice=(cx,cy,r,k,n,f,push=0)=>{const a=j=>j/n*2*Math.PI-Math.PI/2,m=a(k+.5),x=cx+push*Math.cos(m),y=cy+push*Math.sin(m),p=j=>(x+r*Math.cos(a(j)))+' '+(y+r*Math.sin(a(j)));return '<path d="M'+x+' '+y+'L'+p(k)+'A'+r+' '+r+' 0 0 1 '+p(k+1)+'Z" fill="'+f+'" '+st+'/>'};
  const pie=(cx,cy,r,n,on,push=0)=>Array.from({length:n},(_,k)=>slice(cx,cy,r,k,n,k<on?Y:W,k<on?push:0)).join('');
  const frac=(x,y,a,b,z=60,o=1)=>'<g opacity="'+o+'" font-family="Tamma" font-weight="700" font-size="'+z+'" text-anchor="middle" fill="'+K+'"><text x="'+x+'" y="'+(y-z*.22)+'">'+a+'</text><path d="M'+(x-z*.42)+' '+y+'h'+z*.84+'" stroke="'+K+'" stroke-width="'+z*.08+'" stroke-linecap="round"/><text x="'+x+'" y="'+(y+z*.86)+'">'+b+'</text></g>';
  if(i===0){const k=ease(u/1.2);return '<circle cx="427" cy="190" r="'+150*k+'" fill="'+Y+'" '+st+'/>'}
  if(i===1){let h='<circle cx="427" cy="190" r="150" fill="'+Y+'" '+st+'/>';for(let k=0;k<4;k++){const z=ease((u-.6-k*1.1)/.8),a=[0,2,1,3][k]*Math.PI/4+Math.PI/2;h+=z>0?'<path d="M'+(427-150*Math.cos(a))+' '+(190-150*Math.sin(a))+'L'+(427-150*Math.cos(a)+300*Math.cos(a)*z)+' '+(190-150*Math.sin(a)+300*Math.sin(a)*z)+'" '+st+'/>':''}return h}
  if(i===2){const n=Math.min(3,Math.floor(Math.max(0,u-.4)/1.1)+(u>.4?1:0));return pie(300,190,146,8,n,18)+frac(620,180,n||'','8',96,ease(u/1))}
  if(i===3){const a=ease((u-.3)/.6),b=ease((u-3.4)/.6);return pie(250,190,146,8,3,18)+frac(560,180,'3','8',96)
    +'<g opacity="'+a+'"><path d="M612 128h40" stroke="'+R+'" stroke-width="5" stroke-linecap="round"/><text x="666" y="138" font-family="Tamma" font-size="32" fill="'+K+'">ಅಂಶ</text></g><g opacity="'+b+'"><path d="M612 232h40" stroke="'+R+'" stroke-width="5" stroke-linecap="round"/><text x="666" y="242" font-family="Tamma" font-size="32" fill="'+K+'">ಛೇದ</text></g>'}
  if(i===4){const o=ease((u-2)/.8);return pie(235,150,120,2,1,12*ease(u/1.5))+frac(235,318,1,2,40)+'<g opacity="'+o+'">'+pie(620,150,120,8,1,12)+frac(620,318,1,8,40)+'</g>'}
  let h='';[1,2,4].forEach((k,r)=>{const o=ease((u-r*1.6)/.8),y=24+r*114,n=2*k,w=640/n;h+='<g opacity="'+o+'">'+Array.from({length:n},(_,j)=>'<rect x="'+(60+j*w)+'" y="'+y+'" width="'+w+'" height="82" fill="'+(j<k?Y:W)+'" '+st+'/>').join('')+frac(770,y+41,k,n,36)+'</g>'});
  const o=ease((u-5)/.8);return h+'<path opacity="'+o+'" d="M380 10v346" stroke="'+R+'" stroke-width="6" stroke-dasharray="4 13" stroke-linecap="round"/>'}`);

const bar = (n) => `<svg viewBox="0 0 304 34" preserveAspectRatio="none" width="100%" height="34"><g fill="#fff" stroke="#1b2a5b" stroke-width="1.6">${Array.from({ length: n }, (_, i) => `<rect x="${2 + (i * 300) / n}" y="2" width="${300 / n}" height="30"/>`).join('')}</g></svg>`;
const pie = (n, on) => { const a = (k) => (k / n) * 2 * Math.PI - Math.PI / 2, q = (k) => `${50 + 44 * Math.cos(a(k))} ${50 + 44 * Math.sin(a(k))}`; return `<svg viewBox="0 0 100 100" width="92"><g stroke="#1b2a5b" stroke-width="1.8" stroke-linejoin="round">${Array.from({ length: n }, (_, k) => `<path d="M50 50L${q(k)}A44 44 0 0 1 ${q(k + 1)}Z" fill="${k < on ? '#c9d2e4' : '#fff'}"/>`).join('')}</g></svg>`; };
const task = (n, kn, en, body) => `<section><h2><b>${n}</b> ${kn}</h2><p>${en}</p>${body}</section>`;
// Light grey fills and thin lines: it has to survive a school photocopier.
const sheet = `<title>Fractions worksheet</title><style>${fonts}@page{size:A4;margin:15mm}body{font:500 13pt/1.45 Anek;color:#1b2a5b;margin:0}h1{font:700 22pt/1.2 Tamma;margin:0}h2{font:700 13.5pt/1.3 Tamma;margin:0}h2 b{display:inline-block;min-width:1.4em}
  p{margin:0 0 3mm;color:#525d85}section{margin-top:6mm;break-inside:avoid}.top{display:flex;justify-content:space-between;gap:10mm;border-bottom:1pt solid;padding-bottom:4mm}.line{border-bottom:1pt solid #1b2a5b;display:inline-block}
  .row{display:grid;grid-template-columns:repeat(4,1fr);gap:6mm;text-align:center}.bars{display:grid;grid-template-columns:18mm 1fr;gap:3mm 4mm;align-items:center;font:700 15pt Tamma}.box{display:inline-block;width:12mm;height:10mm;border:1.2pt solid;border-radius:1.5mm;vertical-align:middle;margin:0 2mm}.cmp{display:grid;grid-template-columns:repeat(3,1fr);font:700 17pt Tamma;text-align:center}</style>
  <div class="top"><div><h1>ಹೋಳಿಗೆ ಹಂಚೋಣ: ಅಭ್ಯಾಸ</h1><p style="margin:0">Sharing a holige: practice · Class 5</p></div><div style="padding-top:2mm">ಹೆಸರು / Name <span class="line" style="width:48mm">&nbsp;</span></div></div>
  ${task(1, 'ಬಣ್ಣದ ಭಾಗ ಎಷ್ಟು? ಭಿನ್ನರಾಶಿ ಬರೆಯಿರಿ.', 'How much is shaded? Write the fraction.', `<div class="row">${[[4, 1], [6, 2], [8, 5], [3, 2]].map(([n, k]) => `<div>${pie(n, k)}<br><span class="line" style="width:16mm">&nbsp;</span></div>`).join('')}</div>`)}
  ${task(2, 'ಇಷ್ಟು ಭಾಗಕ್ಕೆ ಬಣ್ಣ ಹಾಕಿ.', 'Colour this much of each bar.', `<div class="bars">${[[1, 2, 2], [3, 5, 5], [5, 8, 8], [2, 4, 4]].map(([a, b, n]) => `<span>${a}/${b}</span>${bar(n)}`).join('')}</div>`)}
  ${task(3, 'ದೊಡ್ಡದು ಯಾವುದು? &gt; &lt; ಅಥವಾ = ಬರೆಯಿರಿ.', 'Which is bigger? Write &gt; &lt; or =', `<div class="cmp">${[['1/2', '1/8'], ['3/8', '5/8'], ['1/2', '2/4']].map(([a, b]) => `<div>${a}<span class="box"></span>${b}</div>`).join('')}</div>`)}
  ${task(4, 'ಮನೆಯಲ್ಲಿ ಮಾಡಿ: ಒಂದು ರೊಟ್ಟಿಯನ್ನು ಸಮ ಭಾಗ ಮಾಡಿ ಎಲ್ಲರಿಗೂ ಹಂಚಿ. ಚಿತ್ರ ಬರೆದು, ಪ್ರತಿಯೊಬ್ಬರಿಗೂ ಎಷ್ಟು ಭಾಗ ಸಿಕ್ಕಿತು ಬರೆಯಿರಿ.', 'Do this at home: share one roti equally. Draw it, and write what fraction each person got.', '<div style="height:42mm;border:1.2pt solid;border-radius:2mm"></div>')}`;

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL ?? 'msedge' });
const only = process.argv[2];
const say = (f) => console.log(`${f}  ${Math.round(statSync(out + f).size / 1024)} KB`);

for (const [name, f] of [['water-cycle.mp4', water], ['fractions.mp4', fractions]]) {
  if (only && !name.includes(only)) continue;
  const page = await browser.newPage({ viewport: { width: 854, height: 480 } });
  page.on('pageerror', (e) => { throw e; });
  await page.setContent(f.html);
  await page.evaluate(() => { window.frame(0); return document.fonts.ready; });
  // Baseline H.264 plays on every phone and old PC; faststart lets it begin before it has all arrived.
  const ff = spawn(process.env.FFMPEG ?? 'ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
    '-c:v', 'libx264', '-profile:v', 'baseline', '-pix_fmt', 'yuv420p', '-preset', 'veryslow', '-tune', 'animation', '-crf', '25', '-movflags', '+faststart', out + name], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let n = 0; n < f.seconds * FPS; n++) {
    await page.evaluate((t) => window.frame(t), n / FPS);
    const jpg = await page.screenshot({ type: 'jpeg', quality: 95 });
    if (process.env.STILLS && n % (FPS * 4) === FPS * 2) await page.screenshot({ path: `${process.env.STILLS}/${name}-${n / FPS}.png` });
    if (!ff.stdin.write(jpg)) await once(ff.stdin, 'drain');
  }
  ff.stdin.end();
  const [code] = await once(ff, 'close');
  if (code) throw new Error(`ffmpeg stopped with code ${code}`);
  await page.close();
  say(name);
}
if (!only || 'worksheet'.includes(only)) {
  const page = await browser.newPage();
  await page.setContent(sheet);
  await page.evaluate(() => document.fonts.ready);
  await page.pdf({ path: `${out}fractions-worksheet.pdf`, preferCSSPageSize: true, printBackground: true });
  if (process.env.STILLS) { await page.setViewportSize({ width: 700, height: 1000 }); await page.screenshot({ path: `${process.env.STILLS}/sheet.png` }); }
  say('fractions-worksheet.pdf');
}
await browser.close();
