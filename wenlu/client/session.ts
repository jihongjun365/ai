// Preview bearer fallback for browsers that block third-party iframe cookies.
// Production never issues this token; do not store passwords in the application.
let previewToken='';
const TOKEN_KEY='wenlu-preview-token';
export function getPreviewToken(){ if(previewToken) return previewToken; try { return typeof window==='undefined'?'':localStorage.getItem(TOKEN_KEY)||sessionStorage.getItem(TOKEN_KEY)||''; } catch { return ''; } }
export function setPreviewToken(value:string,remember=false){ previewToken=value; try { localStorage.removeItem(TOKEN_KEY); sessionStorage.removeItem(TOKEN_KEY); if(value) (remember?localStorage:sessionStorage).setItem(TOKEN_KEY,value); } catch { /* Memory-only fallback if browser storage is unavailable. */ } }
export function authHeaders():Record<string,string>{const token=getPreviewToken(); return token?{'X-Wenlu-Session':token}:{}}
