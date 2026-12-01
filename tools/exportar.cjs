// node tools/exportar.cjs <projeto.json> <saida.mp4>   — gera o MP4 exatamente como o botão "Gerar vídeo" da página
const fs = require('fs'), open = require('./_cdp.cjs');
const [proj, out] = process.argv.slice(2);
(async () => {
  const b = await open('http://localhost:8765/');
  try {
    await b.ev(`P=${fs.readFileSync(proj, 'utf8')};true`);
    const t0 = Date.now();
    await b.ev(`(async()=>{ const blob=await exportMP4(P); const u=new Uint8Array(await blob.arrayBuffer()); let s=''; for(let i=0;i<u.length;i+=32768) s+=String.fromCharCode.apply(null,u.subarray(i,i+32768)); window.__out=btoa(s); return true; })()`);
    fs.writeFileSync(out, await b.getB64('window.__out')); console.log('ok', out, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  } finally { b.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
