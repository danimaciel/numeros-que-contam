// Utilitário: abre o Chrome sem janela, carrega uma página do servidor local e devolve funções para avaliar código nela.
const { spawn } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
module.exports = async function open(url) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'nqc-'));
  const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, '--window-size=1400,1000', 'about:blank'], { stdio: 'ignore', windowsHide: true });
  const f = path.join(dir, 'DevToolsActivePort');
  let port;
  for (let i = 0; i < 300; i++) { try { port = fs.readFileSync(f, 'utf8').split('\n')[0]; if (port) break; } catch (e) { } await new Promise(r => setTimeout(r, 100)); }
  const tab = (await (await fetch('http://127.0.0.1:' + port + '/json')).json()).find(t => t.type === 'page');
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const cb = new Map();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && cb.has(m.id)) { cb.get(m.id)(m); cb.delete(m.id); } if (m.method === 'Runtime.exceptionThrown') console.error('EXC', JSON.stringify(m.params.exceptionDetails).slice(0, 500)); };
  const call = (method, params = {}) => new Promise(r => { cb.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
  await call('Runtime.enable'); await call('Page.enable'); await call('Page.navigate', { url });
  const ev = async expr => { const r = await call('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails).slice(0, 800)); return r.result.result.value; };
  for (let i = 0; i < 150; i++) { try { if (await ev('window.APP_READY===true')) break; } catch (e) { } await new Promise(r => setTimeout(r, 100)); }
  const getB64 = async name => { const len = await ev(`${name}.length`); const parts = []; for (let o = 0; o < len; o += 4e6) parts.push(await ev(`${name}.slice(${o},${o}+4e6)`)); return Buffer.from(parts.join(''), 'base64'); };
  return { ev, getB64, close() { ws.close(); chrome.kill(); } };
};
