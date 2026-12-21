import {readConsent} from './analytics-consent.js';
import {analyticsConfig,eventPayload} from './analytics-events.js';
const config=analyticsConfig();let started=false;
function start(){
 if(started||!config)return;started=true;window.dataLayer=[];window.gtag=function(){window.dataLayer.push(arguments)};
 gtag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});gtag('js',new Date());
 gtag('config',config.id,{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false,cookie_prefix:'numismask',cookie_domain:'none',cookie_expires:15552000,page_location:location.origin+'/',page_referrer:'',page_title:'NumisMask'});
 gtag('event','page_view',{product:'numismask',deployment_environment:config.env});const tag=document.createElement('script');tag.async=true;tag.src='https://www.googletagmanager.com/gtag/js?id='+config.id;document.head.append(tag);parent.postMessage({type:'numismask-ready'},location.origin);
}
window.addEventListener('message',e=>{if(!config||parent===window||e.source!==parent||e.origin!==location.origin||readConsent()!=='accepted')return;if(e.data?.type==='numismask-start')start();if(started&&e.data?.type==='numismask-event'){const params=eventPayload(e.data.name,e.data.params);if(params)gtag('event',e.data.name,{...params,product:'numismask',deployment_environment:config.env})}});
