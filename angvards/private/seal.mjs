const enc=new TextEncoder();
export function url64(bytes){
  return btoa(String.fromCharCode(...bytes)).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
}
export function from64(value){
  return Uint8Array.from(atob(value.replaceAll("-","+").replaceAll("_","/")),x=>x.charCodeAt(0));
}
export async function wrapKey(name,pass,salt){
  const login=name.trim().toLowerCase()+":"+pass.toUpperCase().replace(/[-\s]/g,"");
  const key=await crypto.subtle.importKey("raw",enc.encode(login),"PBKDF2",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2",salt,iterations:600000,hash:"SHA-256"},
    key,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
export async function planKey(master,purpose){
  const key=await crypto.subtle.importKey("raw",master,"HKDF",false,["deriveKey"]);
  return crypto.subtle.deriveKey({name:"HKDF",hash:"SHA-256",salt:enc.encode("family:v1"),info:enc.encode(purpose)},
    key,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);
}
export async function seal(key,bytes,label){
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const encrypted=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:enc.encode(label)},key,bytes);
  const packet=new Uint8Array(12+encrypted.byteLength);
  packet.set(iv);packet.set(new Uint8Array(encrypted),12);
  return packet;
}
export async function unseal(key,packet,label){
  const bytes=await crypto.subtle.decrypt({name:"AES-GCM",iv:packet.subarray(0,12),additionalData:enc.encode(label)},key,packet.subarray(12));
  return new Uint8Array(bytes);
}
export async function unlock(fragment,name,pass){
  const wrapped=from64(fragment);
  const key=await wrapKey(name,pass,wrapped.slice(0,16));
  const secret=await unseal(key,wrapped.slice(16),"invite:1");
  if(secret.length!==64)throw Error("Invalid invite");
  return {master:secret.slice(0,32),access:url64(secret.slice(32))};
}
