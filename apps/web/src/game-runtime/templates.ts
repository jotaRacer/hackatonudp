import type { GameSpec } from '@hackaton/shared'

/**
 * Plantilla de respaldo: un juego de alternativas que funciona con cualquier GameSpec.
 * Cumple el mismo contrato postMessage que los juegos generados por el LLM.
 */
export function fallbackGameHtml(spec: GameSpec): string {
  const data = JSON.stringify(spec).replace(/</g, '\\u003c')
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  *{box-sizing:border-box} body{margin:0;font-family:ui-rounded,system-ui,sans-serif;background:#f0f7ff;color:#1e293b;
  min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;gap:24px}
  .bar{width:100%;max-width:640px;height:16px;background:#dbeafe;border-radius:99px;overflow:hidden}
  .bar>div{height:100%;background:#22c55e;transition:width .4s}
  h1{font-size:32px;text-align:center;margin:0;max-width:640px}
  .opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:16px;width:100%;max-width:640px}
  button{font:inherit;font-size:26px;font-weight:700;padding:24px;border:0;border-radius:20px;background:#fff;
  box-shadow:0 4px 0 #cbd5e1;cursor:pointer;transition:transform .1s}
  button:active{transform:translateY(3px)} .ok{background:#bbf7d0!important} .no{background:#fecaca!important;animation:shake .3s}
  @keyframes shake{25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
  .speak{position:fixed;top:16px;right:16px;font-size:28px;padding:12px 16px}
  .end{font-size:64px;text-align:center}
</style></head><body>
<button class="speak" aria-label="Repetir instrucción" onclick="say(current())">🔊</button>
<div class="bar"><div id="bar" style="width:0%"></div></div>
<h1 id="q"></h1><div class="opts" id="opts"></div>
<script>
const SPEC = ${data};
const items = SPEC.items.map((it) => {
  let opts = it.options && it.options.length ? [...it.options] : [];
  if (!opts.includes(it.answer)) opts.push(it.answer);
  const others = SPEC.items.map((x) => x.answer).filter((a) => a !== it.answer);
  while (opts.length < 3 && others.length) opts.push(others.splice(Math.floor(Math.random() * others.length), 1)[0]);
  opts = [...new Set(opts)].sort(() => Math.random() - 0.5);
  return { ...it, opts };
});
let i = 0, mistakes = 0, firstTry = 0, triedWrong = false; const start = Date.now();
const post = (m) => parent.postMessage(m, '*');
function say(t){ try{ speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang='es-CL'; u.rate=0.9; speechSynthesis.speak(u);}catch(e){} }
const ac = (() => { try { return new AudioContext() } catch(e) { return null } })();
function beep(f){ if(!ac) return; const o=ac.createOscillator(), g=ac.createGain(); o.frequency.value=f; o.connect(g); g.connect(ac.destination);
  g.gain.setValueAtTime(.2, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime+.3); o.start(); o.stop(ac.currentTime+.3); }
function current(){ return i < items.length ? items[i].prompt : SPEC.instructions }
function render(){
  document.getElementById('bar').style.width = (i / items.length * 100) + '%';
  if (i >= items.length) return finish();
  const it = items[i]; triedWrong = false;
  document.getElementById('q').textContent = it.prompt;
  const box = document.getElementById('opts'); box.innerHTML = '';
  it.opts.forEach((o) => { const b = document.createElement('button'); b.textContent = o;
    b.onclick = () => { if (o === it.answer) { b.className='ok'; beep(880); post({type:'game:event',name:'correct'}); if(!triedWrong) firstTry++; i++; setTimeout(render, 600); }
      else { b.className='no'; beep(220); mistakes++; triedWrong = true; post({type:'game:event',name:'wrong'}); } };
    box.appendChild(b); });
  say(it.prompt);
}
function finish(){
  const score = Math.round(firstTry / items.length * 100);
  const stars = score >= 80 ? 3 : score >= 50 ? 2 : 1;
  document.body.innerHTML = '<div class="end">' + '⭐'.repeat(stars) + '<br>¡Lo lograste!</div>';
  say('¡Muy bien! ¡Lo lograste!');
  post({ type:'game:complete', score, mistakes, timeMs: Date.now() - start });
}
post({ type: 'game:ready' }); say(SPEC.instructions); setTimeout(render, 1500);
</script></body></html>`
}
