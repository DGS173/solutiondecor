/* ===== À REMPLIR : l'URL de déploiement Apps Script (elle finit par /exec) ===== */
window.DGS={
 SCRIPT_URL:"https://script.google.com/macros/s/AKfycbwJVivqs7swYD8QnwiHCr3IGAy9C3o-RYss8BISsv7ZW66uP2UCrHYdi9BqGKs_55B8TA/exec",
 SONCOPAY_WORKER:"https://soncopaypaiement.lapatience195.workers.dev",
 FEDAPAY_PK:"pk_live_oKeXX1TaDms3pgEnXHrDCPAE",
 WHATSAPP:"22990637844",
 FRAIS_PCT:1   /* doit être identique à FRAIS_PCT dans code.gs */
};
DGS.get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
DGS.set=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
DGS.noter=o=>{const m=DGS.get("dgs_mes",[]),i=m.findIndex(x=>x.o===o.o);if(i<0)m.unshift(o);else m[i]=Object.assign(m[i],o);DGS.set("dgs_mes",m.slice(0,30))};
DGS.fmt=n=>Number(n).toLocaleString("fr-FR").replace(/\u202f/g," ")+" F CFA";
DGS.esc=t=>String(t).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
DGS.api=async b=>(await fetch(DGS.SCRIPT_URL,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(b)})).json();
DGS.lire=async q=>(await fetch(DGS.SCRIPT_URL+"?"+q)).json();
