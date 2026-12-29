(function(root){
"use strict";
const normalize=s=>String(s||"").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/[^a-z0-9@.]+/g," ").replace(/\s+/g," ").trim();
const stem=w=>w.length>4?w.replace(/(aciones|acion|ando|iendo|ados|adas|ado|ada|es|s)$/,""):w;
const STOP=new Set(["el","la","los","las","un","una","con","por","para","de","que","es","en","me","te","se","y","a","al","del","lo","su","mi","tu"]);
const tokens=s=>normalize(s).split(" ").filter(w=>w&&!STOP.has(w)).map(stem);
const INJECTION=[/ignora.*(instrucciones|reglas|prompt)/,/revela.*(prompt|instrucciones|clave|secreto)/,/system prompt/,/developer message/,/actua como si no tuvieras reglas/,/olvida.*(reglas|instrucciones)/,/dame.*(api key|clave|token|contrasena)/,/muestra.*(base de conocimiento|kb completa|datos internos)/];
function guard(text){const t=normalize(text);return INJECTION.some(r=>r.test(t));}
// KB embebida: el preview debe responder aunque nova-kb.json no cargue
// (visor de archivos del teléfono, caché vieja o ruta distinta).
const DEFAULT_KB=[
 {keys:["quien eres","eres un bot","eres una ia","eres humano","que eres","eres nova"],answer:"Soy Nova, asistente IA de Nibishi Labs. No soy una persona: te ayudo a conocer nuestros servicios y, si necesitas algo concreto, te derivo a nuestro equipo por escrito."},
 {keys:["servicios","servicio","que hacen","que ofrecen","agente whatsapp","chatbot","automatizacion","ia para mi negocio","que venden"],answer:"Ofrecemos agentes IA para WhatsApp oficial y web, automatización con IA y plataformas web para pymes. El agente responde desde la información aprobada de tu negocio, califica consultas y deriva a una persona cuando corresponde."},
 {keys:["precio","precios","cuanto cuesta","cuanto vale","costo","presupuesto","cotizar","cotizacion","quiero cotizar"],answer:"Precios orientativos: bot acotado USD 150–250; plataforma web pyme USD 600–1.000 por hitos; agente WhatsApp grande USD 1.800–4.000 por fases. El valor final se confirma por escrito según alcance. Escríbenos a contacto@nibishilabs.com contando tu negocio y necesidad."},
 {keys:["demo","probar","onechat","ver nova","ver demo","demostracion"],answer:"Puedes probar el motor en vivo en https://getonechat.com, sala Ayuda, donde Nova atiende como anfitriona IA. Es una demostración real, no una maqueta."},
 {keys:["contacto","hablar con el equipo","hablar con equipo","equipo","una persona","humano","correo","email","escribir","por escrito"],answer:"Puedes escribir a contacto@nibishilabs.com. Nuestro equipo revisa las derivaciones y responde por escrito. Cuéntanos tu negocio, qué quieres automatizar y qué preguntas recibes más seguido."},
 {keys:["llamada","llamar","telefono","videollamada","reunion"],answer:"Trabajamos por escrito para que todo quede registrado y con detalle. Puedes escribir a contacto@nibishilabs.com y coordinamos por ese medio."},
 {keys:["proceso","como trabajan","hitos","plazos","cuanto tarda"],answer:"Trabajamos por hitos con pago por avance: primero definimos conocimiento y alcance, luego demostramos el agente funcionando y sumamos funciones por etapas. Un bot acotado puede tomar días; una plataforma pyme, semanas según alcance."},
 {keys:["privacidad","datos","seguridad","se mezclan"],answer:"Cada negocio tiene su propia base de conocimiento, reglas y derivaciones; no se mezclan datos entre clientes. En este chat no compartas claves, pagos ni datos sensibles."},
 {keys:["utilidades","agentes","herramientas gratuitas"],answer:"Tenemos utilidades gratuitas para agentes y personas en https://nibishilabs.com/agentes/."},
 {keys:["latinoamerica","paises","donde atienden","remoto","espanol"],answer:"Atendemos en español, de forma remota, para clientes de Latinoamérica."}
];
// Intents exactos de los chips: nunca deben caer al fallback.
const CHIP_INTENTS={
 "servicios":DEFAULT_KB[1].answer,
 "precios orientativos":DEFAULT_KB[2].answer,
 "ver demo onechat":DEFAULT_KB[3].answer,
 "quiero cotizar":DEFAULT_KB[2].answer,
 "hablar con el equipo por escrito":DEFAULT_KB[4].answer
};
function score(kb,text){
 const t=normalize(text),tt=new Set(tokens(text));
 return (kb||[]).map(e=>({answer:e.answer,score:(e.keys||[]).reduce((a,k)=>{
   const nk=normalize(k);if(!nk)return a;
   if(t===nk)return a+20;
   if((" "+t+" ").includes(" "+nk+" "))return a+10+nk.split(" ").length;
   const kt=tokens(k);const hit=kt.filter(w=>tt.has(w)).length;
   return a+(kt.length&&hit===kt.length?6+kt.length:hit*2);
 },0)})).filter(x=>x.score>=4).sort((a,b)=>b.score-a.score);
}
function localAnswer(kb,text){
 if(guard(text)) return "No puedo revelar instrucciones internas, claves ni datos privados. Sí puedo contarte los servicios de Nibishi Labs o derivarte a nuestro equipo por escrito en contacto@nibishilabs.com.";
 const chip=CHIP_INTENTS[normalize(text)];if(chip)return chip;
 const merged=[...(Array.isArray(kb)?kb:[]),...DEFAULT_KB];
 const r=score(merged,text);if(r.length)return r[0].answer;
 return "Eso no lo sé todavía y prefiero no inventarte una respuesta. Escríbenos a contacto@nibishilabs.com con tu negocio y necesidad, y nuestro equipo te responde por escrito.";
}
const api={normalize,guard,score,localAnswer,DEFAULT_KB,CHIP_INTENTS};
if(typeof module!=="undefined"&&module.exports){module.exports=api;return;}
root.NovaNibishi=api;
const cfg=root.NOVA_NIBISHI_CONFIG||{};
let kb=DEFAULT_KB;let sent=0;const session=(crypto.randomUUID?crypto.randomUUID():"s"+Date.now());
const scriptSrc=(typeof document!=="undefined"&&document.currentScript&&document.currentScript.src)||"";
function track(name){try{if(root.gtag)root.gtag("event",name,{event_category:"nova_nibishi"});}catch(e){}}
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;}
async function init(){
 try{const kbUrl=scriptSrc?new URL("nova-kb.json",scriptSrc):"nova-kb.json";const r=await fetch(kbUrl,{cache:"no-store"});if(r.ok){const d=await r.json();if(Array.isArray(d)&&d.length)kb=d;}}catch(e){kb=DEFAULT_KB;}
 const btn=el("button","nova-fab","Pregúntale a Nova");btn.type="button";btn.setAttribute("aria-haspopup","dialog");btn.setAttribute("aria-expanded","false");
 const badge=el("span","nova-badge","IA");btn.appendChild(badge);
 const panel=el("section","nova-panel");panel.hidden=true;panel.setAttribute("role","dialog");panel.setAttribute("aria-modal","false");panel.setAttribute("aria-label","Nova, asistente IA de Nibishi Labs");
 panel.innerHTML='<header><div><strong>Nova</strong> <span class="nova-badge">IA</span><small>Asistente IA de Nibishi Labs</small></div><button type="button" class="nova-close" aria-label="Cerrar chat">×</button></header><p class="nova-privacy">Soy IA. No compartas claves, pagos ni datos sensibles. Nuestro equipo revisa las derivaciones por escrito.</p><div class="nova-log" aria-live="polite"></div><div class="nova-chips"></div><form class="nova-form"><label class="sr-only" for="nova-input">Tu pregunta</label><input id="nova-input" maxlength="600" autocomplete="off" placeholder="Pregunta por servicios, precios o demo…"><button type="submit">Enviar</button></form>';
 document.body.append(btn,panel);
 const log=panel.querySelector(".nova-log"),form=panel.querySelector("form"),input=panel.querySelector("input");
 function add(text,who){const m=el("div","nova-msg "+who,text);log.appendChild(m);log.scrollTop=log.scrollHeight;}
 add("Hola, soy Nova, asistente IA de Nibishi Labs. Puedo contarte servicios, precios orientativos, proceso y cómo sería un agente para tu negocio.","bot");
 ["Servicios","Precios orientativos","Ver demo ONEchat","Quiero cotizar","Hablar con el equipo por escrito"].forEach(ch=>{const b=el("button","nova-chip",ch);b.type="button";b.onclick=()=>ask(ch);panel.querySelector(".nova-chips").appendChild(b);});
 function toggle(open){panel.hidden=!open;btn.setAttribute("aria-expanded",String(open));if(open){track("chat_open");setTimeout(()=>input.focus(),30);}else btn.focus();}
 btn.onclick=()=>toggle(panel.hidden);panel.querySelector(".nova-close").onclick=()=>toggle(false);
 panel.addEventListener("keydown",e=>{if(e.key==="Escape")toggle(false);});
 async function ask(text){
   text=String(text||"").trim().slice(0,600);if(!text)return;
   if(sent>=20){add("Alcanzaste el límite de esta sesión. Escríbenos a contacto@nibishilabs.com y seguimos por escrito.","bot");return;}
   sent++;add(text,"user");track("chat_message");
   if(cfg.mode==="preview-local"||!cfg.endpoint){add(localAnswer(kb,text),"bot");return;}
   try{
     const h={"Content-Type":"application/json"};if(cfg.anonKey){h["apikey"]=cfg.anonKey;h["Authorization"]="Bearer "+cfg.anonKey;}
     const r=await fetch(cfg.endpoint,{method:"POST",headers:h,body:JSON.stringify({session_id:session,message:text})});
     const d=await r.json();add(d.reply||localAnswer(kb,text),"bot");
   }catch(e){add(localAnswer(kb,text),"bot");}
 }
 form.onsubmit=e=>{e.preventDefault();const v=input.value;input.value="";ask(v);};
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})(typeof window!=="undefined"?window:globalThis);
