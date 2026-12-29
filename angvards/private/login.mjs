import {unlock,planKey,seal,unseal,url64,from64} from "./seal.mjs";

const fragment=location.hash.match(/^#invite=([-\w]{144})$/)?.[1];
history.replaceState(null,"",location.pathname);
const $=id=>document.getElementById(id);
const form=document.querySelector("form"),button=form.querySelector("button");
const decode=bytes=>new TextDecoder().decode(bytes);

async function connect({master,access},login){
  const appKey=await planKey(master,"app"),stateKey=await planKey(master,"state");
  master.fill(0);
  const request=async params=>fetch("https://plan-sync-av.major-cup-7350.chatgpt.site/sync",{
    method:"POST",credentials:"omit",cache:"no-store",redirect:"error",referrerPolicy:"no-referrer",
    headers:{"Content-Type":"text/plain"},body:JSON.stringify({...params,access}),signal:AbortSignal.timeout(20000)
  });
  const res=await fetch("./plan.bin",{cache:"no-store",credentials:"omit"});
  if(!res.ok)throw Error("Unavailable");
  const page=decode(await unseal(appKey,new Uint8Array(await res.arrayBuffer()),"app:1"));
  const frame=document.createElement("iframe");
  frame.title="Familjeplanen";
  async function load(){
    const r=await request({action:"load"});
    if(!r.ok)throw Error("Unavailable");
    const {revision,sealed}=await r.json();
    const scenario=revision?JSON.parse(decode(await unseal(stateKey,from64(sealed),"state:"+revision))):null;
    window.familyBridge={
      initial:{revision,scenario,login},
      logout:()=>location.reload(),
      reload:load,
      async save(revision,scenario){
        const bytes=new TextEncoder().encode(JSON.stringify(scenario));
        const packet=await seal(stateKey,bytes,"state:"+(revision+1));
        return request({action:"save",revision,sealed:url64(packet)});
      }
    };
    frame.srcdoc=page;
  }
  await load();
  document.querySelector("main").replaceWith(frame);
  window.addEventListener("pagehide",()=>{frame.remove();delete window.familyBridge;});
  window.addEventListener("pageshow",e=>{if(e.persisted)location.reload()});
}
if(fragment){
  $("intro").textContent="Logga in med ditt förnamn och lösenordet du fått separat.";
  form.hidden=false;
  form.onsubmit=async e=>{
    e.preventDefault();
    button.disabled=true;
    $("msg").textContent="Öppnar…";
    let keys;
    try{
      const login=$("name").value.trim().toLowerCase();
      keys=await unlock(fragment,login,$("pass").value);
      form.reset();
      await connect(keys,login);
    }catch{
      $("msg").textContent=keys?"Kunde inte hämta planen. Kontrollera uppkopplingen och öppna din inbjudan igen.":"Kontrollera förnamnet, lösenordet och att du öppnat rätt inbjudan.";
      button.disabled=false;
    }
  };
}
