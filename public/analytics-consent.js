// Shared first-party choice, with independent staging and production cookies.
export function consentEnvironment(host=location.hostname){
 if(['app-staging.numiscanvas.com','tools-staging.numiscanvas.com'].includes(host))return 'staging';
 if(['app.numiscanvas.com','tools.numiscanvas.com'].includes(host))return 'production';
 return 'dev';
}
export function readConsent(env=consentEnvironment()){
 const key='numiscanvas-analytics-consent-v2-'+env;
 try{const value=env==='dev'?localStorage.getItem(key):document.cookie.split(';').map(s=>s.trim()).find(s=>s.startsWith(key+'='))?.slice(key.length+1);return ['accepted','rejected'].includes(value)?value:null}catch{return null}
}
export function writeConsent(value,env=consentEnvironment()){
 if(!['accepted','rejected'].includes(value))return;
 const key='numiscanvas-analytics-consent-v2-'+env;
 try{if(env==='dev')localStorage.setItem(key,value);else document.cookie=key+'='+value+'; Domain=numiscanvas.com; Path=/; Max-Age=15552000; Secure; SameSite=Lax'}catch{/* fail closed */}
}
