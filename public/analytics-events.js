export function eventPayload(name,params={}){
 if(name==='image_imported')return ['jpeg','png','webp'].includes(params.image_format)?{image_format:params.image_format}:null;
 if(['background_removal_completed','background_removal_failed'].includes(name))return Number.isFinite(params.elapsed_ms)&&params.elapsed_ms>=0?{elapsed_ms:Math.min(3600000,Math.round(params.elapsed_ms))}:null;
 if(['background_removal_started','background_removal_warning','transparent_image_saved','transparent_image_download_started','sample_images_loaded'].includes(name))return {};
 return null;
}
export function analyticsConfig(){
 const env=document.querySelector('meta[name=numismask-env]')?.content,id=document.querySelector('meta[name=numismask-ga]')?.content;
 const host=env==='staging'?'tools-staging.numiscanvas.com':env==='production'?'tools.numiscanvas.com':null;
 const validMeasurementId =
    typeof id === 'string' &&
    /^G-[A-Z0-9]{6,20}$/.test(id);

return host &&
    location.hostname === host &&
    location.protocol === 'https:' &&
    validMeasurementId
        ? { env, id }
        : null;
}
