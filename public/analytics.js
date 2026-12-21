import {readConsent,writeConsent} from './analytics-consent.js';
import {analyticsConfig,eventPayload} from './analytics-events.js';
const config=analyticsConfig();let frame,ready=false,pending=[];
const $=id=>document.getElementById(id);
function stop(){
 if(frame){frame.remove();frame=null}ready=false;pending=[];
 for(const entry of document.cookie.split(';')){const name=entry.split('=')[0].trim();if(/^numismask_ga(?:_[A-Za-z0-9]+)?$/.test(name))document.cookie=name+'=; Path=/; Max-Age=0; Secure; SameSite=Lax'}
}
function sync(){
 if(!config||readConsent()!=='accepted'){if(frame)stop();return}if(frame)return;
 frame=document.createElement('iframe');frame.hidden=true;frame.title='Optional analytics';frame.referrerPolicy='no-referrer';frame.src='/analytics-frame.html';
 frame.addEventListener('load',()=>{if(frame&&readConsent()==='accepted')frame.contentWindow.postMessage({type:'numismask-start'},location.origin)});document.body.append(frame);
}
window.addEventListener('message',e=>{if(e.origin!==location.origin||!frame||e.source!==frame.contentWindow||e.data?.type!=='numismask-ready'||readConsent()!=='accepted')return;ready=true;for(const item of pending)frame.contentWindow.postMessage(item,location.origin);pending=[]});
export function track(name,params){const payload=eventPayload(name,params);if(!payload||!config)return;sync();if(!frame||readConsent()!=='accepted')return;const item={type:'numismask-event',name,params:payload};if(ready)frame.contentWindow.postMessage(item,location.origin);else if(pending.length<50)pending.push(item)}
export function initAnalytics(){
 const dialog=$('analytics-dialog');
 function open(){const choice=readConsent();$('analytics-choice').textContent=!config?'Analytics is disabled in this environment.':choice?'Current choice: analytics '+choice+'.':'Choose whether to allow optional analytics.';$('accept-analytics').hidden=$('reject-analytics').hidden=!config;if(!dialog.open)dialog.showModal()}
 function choose(value){writeConsent(value);if(value==='rejected')stop();else sync();dialog.close()}
 $('cookie-settings').onclick=open;$('accept-analytics').onclick=()=>choose('accepted');$('reject-analytics').onclick=()=>choose('rejected');$('close-analytics').onclick=()=>dialog.close();
 window.addEventListener('focus',sync);document.addEventListener('visibilitychange',sync);
 if(config){setInterval(sync,1000);if(!readConsent())open();else if(readConsent()==='rejected')stop();else sync()}
}
