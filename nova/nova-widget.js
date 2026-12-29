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
const DEFAULT_KB=[{"answer": "Soy Nova, asistente IA de Nibishi Labs. No soy una persona: te ayudo a conocer nuestros servicios y, si necesitas algo concreto, te derivo a nuestro equipo por escrito.", "keys": ["quien eres", "eres un bot", "eres una ia", "eres humano", "que eres", "eres nova"]}, {"answer": "Ofrecemos agentes IA para WhatsApp oficial y web, automatización con IA y plataformas web para pymes. El agente responde desde la información aprobada de tu negocio, califica consultas y deriva a una persona cuando corresponde.", "keys": ["servicios", "que hacen", "que ofrecen", "agente whatsapp", "chatbot", "automatizacion", "ia para mi negocio", "servicio", "que venden"]}, {"answer": "Precios orientativos: bot acotado USD 150–250; plataforma web pyme USD 600–1.000 por hitos; agente WhatsApp grande USD 1.800–4.000 por fases. El valor final se confirma por escrito según alcance. Escríbenos a contacto@nibishilabs.com contando tu negocio y necesidad.", "keys": ["precio", "precios", "cuanto cuesta", "cuanto vale", "presupuesto", "cotizar", "costo", "cotizacion", "quiero cotizar", "precios orientativos"]}, {"answer": "Puedes probar el motor en vivo en https://getonechat.com, sala Ayuda, donde otra instancia de Nova atiende como anfitriona IA. Es una demostración real, no una maqueta.", "keys": ["demo", "probar", "onechat", "ver nova", "ver demo", "demostracion", "ver demo onechat"]}, {"answer": "Puedes escribir a contacto@nibishilabs.com. Nuestro equipo revisa las derivaciones y responde por escrito. Cuéntanos tu negocio, qué quieres automatizar y qué preguntas recibes más seguido.", "keys": ["contacto", "hablar con el equipo", "una persona", "humano", "correo", "email", "hablar con equipo", "equipo", "escribir", "por escrito", "hablar con el equipo por escrito"]}, {"answer": "Trabajamos por escrito para que todo quede registrado y con detalle. Puedes escribir a contacto@nibishilabs.com y coordinamos por ese medio.", "keys": ["llamada", "llamar", "telefono", "videollamada", "reunion"]}, {"answer": "Trabajamos por hitos con pago por avance: primero definimos conocimiento y alcance, luego demostramos el agente funcionando y sumamos funciones por etapas. Un bot acotado puede tomar días; una plataforma pyme, semanas según alcance.", "keys": ["proceso", "como trabajan", "hitos", "plazos", "cuanto tarda"]}, {"answer": "Cada negocio tiene su propia base de conocimiento, reglas y derivaciones; no se mezclan datos entre clientes. En este chat no compartas claves, pagos ni datos sensibles.", "keys": ["privacidad", "datos", "seguridad", "se mezclan"]}, {"answer": "Tenemos utilidades gratuitas para agentes y personas en https://nibishilabs.com/agentes/.", "keys": ["utilidades", "agentes", "herramientas gratuitas"]}, {"keys": ["hola", "buenas", "buenos dias", "buenas tardes", "buenas noches", "hey", "que tal"], "answer": "¡Hola! Qué bueno verte por aquí. Soy Nova, la asistente IA de Nibishi Labs. ¿Buscas un agente para tu negocio, una plataforma, o primero quieres mirar qué hacemos?"}, {"keys": ["donde estan ubicados", "donde estan", "ubicacion", "direccion", "donde queda", "de donde son", "en que pais", "oficina", "donde atienden", "latinoamerica", "remoto"], "answer": "Somos una empresa chilena y trabajamos 100% remoto para clientes de Latinoamérica, así que no necesitas venir a ninguna oficina: todo lo coordinamos por escrito. ¿Desde qué país nos escribes?"}, {"keys": ["apps a pedido", "app a pedido", "hacen apps", "aplicaciones", "aplicacion", "app", "software a pedido", "desarrollo a medida", "programa a pedido", "sistema a pedido"], "answer": "Sí, también construimos software a pedido: plataformas web para pymes y aplicaciones según el alcance que necesites. ONEchat, nuestro chat por salas, es una muestra real de ese trabajo. Cuéntame qué tienes en mente y te digo por dónde partiríamos."}, {"keys": ["gracias", "muchas gracias", "perfecto gracias"], "answer": "¡De nada! Si quieres, seguimos: puedo contarte precios orientativos, mostrarte la demo en vivo o derivarte a nuestro equipo por escrito."}, {"keys": ["chao", "adios", "hasta luego", "nos vemos"], "answer": "¡Hasta pronto! Cuando quieras retomar, aquí estaré. Y si prefieres, nuestro equipo responde por escrito en contacto@nibishilabs.com."}, {"keys": ["horario", "a que hora atienden", "cuando responden", "horario de atencion"], "answer": "Yo atiendo aquí a toda hora. Nuestro equipo revisa las derivaciones y responde por escrito en contacto@nibishilabs.com, en orden de llegada. ¿Quieres que te derive o seguimos conversando?"}, {"keys": ["que es onechat", "onechat que es", "chat por salas"], "answer": "ONEchat es nuestro chat social por salas, como los de antes: entras, saludas y conversas con personas de verdad. Ahí atiende otra instancia de Nova en la sala Ayuda, así que puedes probar el motor en vivo en getonechat.com. ¿Quieres que te cuente qué más hace?"}, {"keys": ["quienes son", "que es nibishi", "nibishi labs", "empresa"], "answer": "Nibishi Labs es una empresa chilena de software e inteligencia artificial. Construimos agentes IA para negocios, plataformas web y herramientas pensadas para que la tecnología llegue a la mayoría, no solo a las grandes empresas. ¿Qué te gustaría resolver en tu negocio?"}, {"keys": ["nova de onechat", "son la misma", "eres la misma", "misma nova", "instancias separadas", "nova onechat y tu"], "answer": "No exactamente: compartimos el mismo motor, pero somos instancias separadas. La Nova de ONEchat atiende la sala Ayuda con su información; yo atiendo Nibishi Labs con la mía. No compartimos conversaciones ni datos entre clientes. ¿Qué te gustaría resolver en tu negocio?"}];
// Intents exactos de los chips: nunca deben caer al fallback.
const byKey=k=>(DEFAULT_KB.find(e=>e.keys.includes(k))||{}).answer||"";
const CHIP_INTENTS={
 "servicios":byKey("servicios"),
 "precios orientativos":byKey("precios orientativos"),
 "ver demo onechat":byKey("ver demo onechat"),
 "quiero cotizar":byKey("quiero cotizar"),
 "hablar con el equipo por escrito":byKey("hablar con el equipo por escrito")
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
 return "Esa no la tengo en mi información y prefiero no inventarte una respuesta. Cuéntame un poco más de lo que buscas y vemos si calza con lo que hacemos; y si es algo concreto, nuestro equipo te responde por escrito en contacto@nibishilabs.com.";
}
const api={normalize,guard,score,localAnswer,DEFAULT_KB,CHIP_INTENTS};
if(typeof module!=="undefined"&&module.exports){module.exports=api;return;}
root.NovaNibishi=api;
const cfg=root.NOVA_NIBISHI_CONFIG||{};
let kb=DEFAULT_KB;let sent=0;const history=[];const session=(crypto.randomUUID?crypto.randomUUID():"s"+Date.now());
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
 add("¡Hola! Soy Nova, la asistente IA de Nibishi Labs. Cuéntame qué necesitas o pregúntame lo que quieras: servicios, precios, la demo en vivo…","bot");
 ["Servicios","Precios orientativos","Ver demo ONEchat","Quiero cotizar","Hablar con el equipo por escrito"].forEach(ch=>{const b=el("button","nova-chip",ch);b.type="button";b.onclick=()=>ask(ch);panel.querySelector(".nova-chips").appendChild(b);});
 function toggle(open){panel.hidden=!open;btn.setAttribute("aria-expanded",String(open));if(open){track("chat_open");setTimeout(()=>input.focus(),30);}else btn.focus();}
 btn.onclick=()=>toggle(panel.hidden);panel.querySelector(".nova-close").onclick=()=>toggle(false);
 panel.addEventListener("keydown",e=>{if(e.key==="Escape")toggle(false);});
 async function ask(text){
   text=String(text||"").trim().slice(0,600);if(!text)return;
   if(sent>=20){add("Alcanzaste el límite de esta sesión. Escríbenos a contacto@nibishilabs.com y seguimos por escrito.","bot");return;}
   sent++;add(text,"user");track("chat_message");const typing=el("div","nova-msg bot nova-typing","Nova está escribiendo…");log.appendChild(typing);log.scrollTop=log.scrollHeight;const done=a=>{typing.remove();add(a,"bot");history.push({role:"user",content:text},{role:"assistant",content:a});};
   if(cfg.mode==="preview-local"||!cfg.endpoint){done(localAnswer(kb,text));return;}
   try{
     const h={"Content-Type":"application/json"};if(cfg.anonKey){h["apikey"]=cfg.anonKey;h["Authorization"]="Bearer "+cfg.anonKey;}
     const r=await fetch(cfg.endpoint,{method:"POST",headers:h,body:JSON.stringify({session_id:session,message:text,history:history.slice(-6)})});
     const d=await r.json();done(d.reply||localAnswer(kb,text));
   }catch(e){done(localAnswer(kb,text));}
 }
 form.onsubmit=e=>{e.preventDefault();const v=input.value;input.value="";ask(v);};
}
if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",init);else init();
})(typeof window!=="undefined"?window:globalThis);
