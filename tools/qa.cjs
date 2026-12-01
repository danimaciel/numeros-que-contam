// node tools/qa.cjs <saida.jpg> <t1,t2,...> <colunas> <projeto.json>  (env TW = largura de cada quadro, padrão 200)
// Precisa do servidor local: python -m http.server 8765 (na pasta da ferramenta)
const fs = require('fs'), open = require('./_cdp.cjs');
const [out, times, cols = '6', proj] = process.argv.slice(2);
(async () => {
  const b = await open('http://localhost:8765/');
  try {
    await b.ev(`P=${fs.readFileSync(proj, 'utf8')};true`);
    await b.ev(`(async()=>{await waitImages(); await new Promise(r=>setTimeout(r,300)); TL=buildTimeline(P);
      const ts=[${times}], C=${cols}, tw=${+(process.env.TW || 200)}, th=Math.round(tw*16/9), R=Math.ceil(ts.length/C);
      const sh=document.createElement('canvas'); sh.width=C*tw+(C-1)*6; sh.height=R*(th+26); const sx=sh.getContext('2d'); sx.fillStyle='#fff'; sx.fillRect(0,0,sh.width,sh.height);
      const cv=document.createElement('canvas'); cv.width=1080; cv.height=1920; const c=cv.getContext('2d',{alpha:false});
      ts.forEach((t,i)=>{ render(c,t,TL,1); const x=(i%C)*(tw+6), y=Math.floor(i/C)*(th+26); sx.drawImage(cv,x,y,tw,th); sx.fillStyle='#000'; sx.font='16px sans-serif'; sx.fillText(t.toFixed(2)+'s',x+4,y+th+18); });
      window.__out=sh.toDataURL('image/jpeg',.9).split(',')[1]; return true;})()`);
    fs.writeFileSync(out, await b.getB64('window.__out')); console.log('ok', out);
  } finally { b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
