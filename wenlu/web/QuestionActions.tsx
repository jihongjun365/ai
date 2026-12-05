'use client';
import { useEffect, useRef, useState } from 'react';
import { MoreHorizontal, Share2, UserPlus, CheckCircle2, X } from 'lucide-react';

type Lang='zh'|'en';
export type ShareMode='share'|'invite';
type Action=ShareMode|'resolve';

export default function QuestionActions({title,lang,onSelect}:{title:string;lang:Lang;onSelect:(mode:Action)=>void}){
 const [open,setOpen]=useState(false);const trigger=useRef<HTMLButtonElement>(null);const close=useRef<HTMLButtonElement>(null);
 const t=(zh:string,en:string)=>lang==='zh'?zh:en;
 useEffect(()=>{if(!open)return;close.current?.focus();const key=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.stopPropagation();setOpen(false);trigger.current?.focus();}};document.addEventListener('keydown',key,true);return()=>document.removeEventListener('keydown',key,true);},[open]);
 function dismiss(){setOpen(false);trigger.current?.focus();}
 function choose(mode:Action){setOpen(false);onSelect(mode);}
 return <div className="wl-question-actions" onClick={e=>e.stopPropagation()} onPointerDown={e=>e.stopPropagation()} onKeyDown={e=>e.stopPropagation()}><button type="button" ref={trigger} className="wl-question-more" aria-label={`${t('更多操作','More actions')}: ${title}`} aria-haspopup="dialog" aria-expanded={open} onClick={()=>setOpen(true)}><MoreHorizontal size={23}/></button>{open&&<div className="wl-options-overlay" onClick={dismiss}><section className="wl-options-sheet" role="dialog" aria-modal="true" aria-label={t('问题选项','Question options')} onClick={e=>e.stopPropagation()}><div className="wl-options-heading"><strong>{t('选项','Options')}</strong><button ref={close} type="button" aria-label={t('关闭','Close')} onClick={dismiss}><X size={22}/></button></div><div role="menu" aria-label={t('问题操作','Question actions')}><button type="button" role="menuitem" onClick={()=>choose('share')}><Share2 size={21}/>{t('分享问题','Share question')}</button><button type="button" role="menuitem" onClick={()=>choose('invite')}><UserPlus size={21}/>{t('邀请别人回答','Invite someone to answer')}</button><button type="button" role="menuitem" onClick={()=>choose('resolve')}><CheckCircle2 size={21}/>{t('标记已解决','Mark resolved')}</button></div></section></div>}</div>;
}
