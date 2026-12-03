import type { GameSpec } from '@hackaton/shared'

export interface GameContext {
  companion?: { name: string; emoji: string }
  playerName?: string
  boss?: boolean
}

/**
 * Plantilla de respaldo: juego de alternativas que funciona con cualquier GameSpec.
 * Cumple el mismo contrato postMessage que los juegos generados por el LLM.
 * Empieza con una pantalla "¡Comenzar!": ese toque habilita el audio dentro del iframe.
 */
export function fallbackGameHtml(spec: GameSpec, ctx: GameContext = {}): string {
  const data = JSON.stringify({ spec, ctx }).replace(/</g, '\\u003c')
  const accent = ctx.boss ? '#f43f5e' : '#22c55e'
  const accentDark = ctx.boss ? '#be123c' : '#15803d'
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
  *{box-sizing:border-box;margin:0}
  body{font-family:"Nunito",ui-rounded,system-ui,sans-serif;background:linear-gradient(#f0f9ff,#e0f2fe);color:#1e293b;
    min-height:100vh;display:flex;flex-direction:column;align-items:center;padding:20px;gap:18px;overflow-x:hidden}
  .top{width:100%;max-width:680px;display:flex;align-items:center;gap:12px}
  .count{font-weight:800;color:#0369a1;white-space:nowrap;font-size:18px}
  .bar{flex:1;height:16px;background:#fff;border-radius:99px;overflow:hidden;box-shadow:inset 0 1px 3px #0001}
  .bar>div{height:100%;width:0;background:${accent};border-radius:99px;transition:width .5s}
  .icon{font:inherit;font-size:26px;border:0;background:#fff;border-radius:16px;padding:8px 14px;box-shadow:0 4px 0 #cbd5e1;cursor:pointer}
  .stage{flex:1;width:100%;max-width:680px;display:flex;flex-direction:column;justify-content:center;gap:22px}
  .card{background:#fff;border-radius:32px;padding:32px 20px;text-align:center;box-shadow:0 10px 30px #0369a11a}
  .hint{font-size:16px;font-weight:800;text-transform:uppercase;letter-spacing:.12em;color:#38bdf8}
  .q{font-size:clamp(34px,8vw,60px);font-weight:900;line-height:1.15;margin-top:8px;word-break:break-word}
  .opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:14px}
  .opt{font:inherit;font-size:clamp(30px,7vw,44px);font-weight:900;padding:22px 10px;border:0;border-radius:24px;background:#fff;
    box-shadow:0 7px 0 #cbd5e1;cursor:pointer;transition:transform .08s}
  .opt:active{transform:translateY(5px);box-shadow:0 2px 0 #cbd5e1}
  .ok{background:#86efac!important;box-shadow:0 7px 0 #16a34a!important;animation:pop .35s}
  .no{background:#fecdd3!important;box-shadow:0 7px 0 #e11d48!important;animation:shake .35s;opacity:.6}
  @keyframes shake{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}
  @keyframes pop{50%{transform:scale(1.08)}}
  .pal{display:flex;align-items:flex-end;gap:10px}
  .pal .e{font-size:52px;line-height:1}
  .bubble{flex:1;background:#fff;border-radius:22px 22px 22px 6px;padding:14px 18px;font-size:20px;font-weight:700;box-shadow:0 4px 14px #0001;min-height:56px}
  .screen{position:fixed;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;padding:24px;text-align:center;
    background:linear-gradient(#f0f9ff,#e0f2fe)}
  .big{font-size:88px;line-height:1}
  .title{font-size:clamp(30px,6vw,44px);font-weight:900}
  .sub{font-size:22px;color:#475569;max-width:520px}
  .go{font:inherit;font-size:30px;font-weight:900;color:#fff;background:${accent};border:0;border-radius:24px;padding:18px 48px;
    box-shadow:0 8px 0 ${accentDark};cursor:pointer;animation:pulse 1.4s infinite}
  .go:active{transform:translateY(6px);box-shadow:0 2px 0 ${accentDark}}
  @keyframes pulse{50%{transform:scale(1.05)}}
  .fx{position:fixed;font-size:44px;pointer-events:none;animation:fly 1s ease-out forwards}
  @keyframes fly{to{transform:translateY(-160px) scale(1.4);opacity:0}}
</style></head><body>
<div class="screen" id="start">
  <div class="big" id="sEmoji"></div>
  <div class="title" id="sTitle"></div>
  <div class="sub" id="sInstr"></div>
  <button class="go" id="goBtn">¡Comenzar! ▶</button>
</div>
<div class="top">
  <span class="count" id="count"></span>
  <div class="bar"><div id="bar"></div></div>
  <button class="icon" aria-label="Escuchar otra vez" id="speakBtn">🔊</button>
</div>
<div class="stage">
  <div class="card"><div class="hint" id="instr"></div><div class="q" id="q"></div></div>
  <div class="opts" id="opts"></div>
  <div class="pal"><span class="e" id="palEmoji"></span><div class="bubble" id="bubble"></div></div>
</div>
<script>
const { spec: SPEC, ctx: CTX } = ${data};
const PAL = CTX.companion || { name: 'Tu compañero', emoji: '🦊' };
const NAME = CTX.playerName ? ', ' + CTX.playerName : '';
const $ = (id) => document.getElementById(id);
const items = SPEC.items.map((it) => {
  let opts = it.options && it.options.length ? [...it.options] : [];
  if (!opts.includes(it.answer)) opts.push(it.answer);
  const others = SPEC.items.map((x) => x.answer).filter((a) => a !== it.answer);
  while (opts.length < 3 && others.length) opts.push(others.splice(Math.floor(Math.random() * others.length), 1)[0]);
  opts = [...new Set(opts)].sort(() => Math.random() - 0.5);
  return { ...it, opts };
});
let i = 0, mistakes = 0, firstTry = 0, triedWrong = false, start = 0, locked = false;
const post = (m) => parent.postMessage(m, '*');
function say(t){ try{ speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t.replace(/\\p{Extended_Pictographic}|\\u200d|\\ufe0f/gu,'')); u.lang='es-CL'; u.rate=0.92; speechSynthesis.speak(u);}catch(e){} }
let ac = null;
function beep(f, d){ try{ ac = ac || new AudioContext(); const o=ac.createOscillator(), g=ac.createGain(); o.type='triangle'; o.frequency.value=f; o.connect(g); g.connect(ac.destination);
  g.gain.setValueAtTime(.18, ac.currentTime); g.gain.exponentialRampToValueAtTime(.001, ac.currentTime+(d||.25)); o.start(); o.stop(ac.currentTime+(d||.25)); }catch(e){} }
function fx(el, emoji){ const r = el.getBoundingClientRect(); const s = document.createElement('span'); s.className='fx'; s.textContent=emoji;
  s.style.left=(r.left+r.width/2-22)+'px'; s.style.top=(r.top-10)+'px'; document.body.appendChild(s); setTimeout(()=>s.remove(),1000); }
function bubble(t){ $('bubble').textContent = t; }
const CHEERS = ['¡Muy bien' + NAME + '!', '¡Excelente!', '¡Eso es!', '¡Genial!', '¡Lo sabías!'];

$('sEmoji').textContent = ${JSON.stringify(ctx.boss ? '👑' : '🎮')};
$('sTitle').textContent = SPEC.title;
$('sInstr').textContent = PAL.emoji + ' ' + SPEC.instructions;
$('palEmoji').textContent = PAL.emoji;
$('instr').textContent = SPEC.instructions;
$('speakBtn').onclick = () => say(i < items.length ? items[i].prompt : SPEC.instructions);
$('goBtn').onclick = () => { $('start').remove(); start = Date.now(); beep(660); render(); };

function render(){
  $('bar').style.width = (i / items.length * 100) + '%';
  if (i >= items.length) return finish();
  const it = items[i]; triedWrong = false; locked = false;
  $('count').textContent = (i + 1) + ' de ' + items.length;
  $('q').textContent = it.prompt;
  bubble(i === 0 ? '¡Tú puedes! Elige la respuesta.' : '¡Vamos con la siguiente!');
  const box = $('opts'); box.innerHTML = '';
  it.opts.forEach((o) => { const b = document.createElement('button'); b.className = 'opt'; b.textContent = o;
    b.onclick = () => {
      if (locked || b.classList.contains('no')) return;
      if (o === it.answer) {
        locked = true; b.classList.add('ok'); beep(880); setTimeout(() => beep(1175), 120); fx(b, '⭐');
        const c = CHEERS[Math.floor(Math.random() * CHEERS.length)]; bubble(c); say(c);
        post({ type: 'game:event', name: 'correct' }); if (!triedWrong) firstTry++; i++; setTimeout(render, 1100);
      } else {
        b.classList.add('no'); beep(220, .3); mistakes++; triedWrong = true;
        bubble('Casi… ¡inténtalo otra vez! 💪'); say('Casi. Inténtalo otra vez');
        post({ type: 'game:event', name: 'wrong' });
      }
    };
    box.appendChild(b); });
  say(it.prompt);
}
function finish(){
  const score = Math.round(firstTry / items.length * 100);
  const stars = score >= 80 ? 3 : score >= 50 ? 2 : 1;
  const end = document.createElement('div'); end.className = 'screen';
  end.innerHTML = '<div class="big"></div><div class="title"></div><div class="sub"></div>';
  end.children[0].textContent = '⭐'.repeat(stars);
  end.children[1].textContent = '¡Lo lograste' + NAME + '!';
  end.children[2].textContent = PAL.emoji + ' ' + PAL.name + ': ' + (stars === 3 ? '¡Perfecto! No te equivocaste en nada.' : '¡Muy bien! Cada vez te sale mejor.');
  document.body.appendChild(end);
  [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => beep(f, .3), k * 130));
  say(end.children[1].textContent);
  post({ type:'game:complete', score, mistakes, timeMs: Date.now() - start });
}
post({ type: 'game:ready' });
</script></body></html>`
}
