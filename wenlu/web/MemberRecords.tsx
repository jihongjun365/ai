'use client';
import { useEffect, useState } from 'react';
type Lang='zh'|'en';
type Api=(path:string,body?:unknown)=>Promise<unknown>;
type Answer={id:string;title:string;body:string;created_at:number};
type Profile={name:string|null;city:string|null;industry:string|null;experience:string|null;topics:string|null;contact:string|null;email:string|null;identity:string|null;stage:string|null};
type Shared={mySharing:boolean;profile:Profile|null};

export function MyAnswers({api,lang,demo}:{api:Api;lang:Lang;demo:boolean}){
 const t=(zh:string,en:string)=>lang==='zh'?zh:en;const [answers,setAnswers]=useState<Answer[]>([]);const [loading,setLoading]=useState(!demo);const [error,setError]=useState('');
 useEffect(()=>{if(demo)return;let active=true;api('intro/my-answers').then(v=>{if(active)setAnswers(v as Answer[]);}).catch(e=>{if(active)setError(e instanceof Error?e.message:'Error');}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};
 // API function is recreated on render.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[demo]);
 return <section className="wl-panel"><h2>{t('我的回答','My responses')}</h2><p className="wl-muted">{t('你发送的经验与建议，仅对相关提问者可见。','Your responses are shared only with the relevant asker.')}</p>{loading?<p className="wl-muted">{t('正在加载…','Loading…')}</p>:error?<p className="wl-error" role="alert">{error}</p>:answers.length?answers.map(a=><div className="wl-response" key={a.id}><strong>{a.title}</strong><p>{a.body}</p><small>{t('已发送','Sent')} · {new Date(a.created_at).toLocaleString(lang==='zh'?'zh-CN':'en-US')}</small></div>):<p className="wl-muted">{demo?t('演示回答不会保存。','Demo responses are not saved.'):t('你还没有发送过回答。','You have not sent any responses yet.')}</p>}</section>;
}

export function ConnectedProfile({api,lang,id,onClose}:{api:Api;lang:Lang;id:string;onClose:()=>void}){
 const t=(zh:string,en:string)=>lang==='zh'?zh:en;const [data,setData]=useState<Shared|null>(null);const [loading,setLoading]=useState(true);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 async function load(){setError('');try{setData(await api(`intro/connections/${encodeURIComponent(id)}/profile`) as Shared);}catch(e){setError(e instanceof Error?e.message:'Error');}finally{setLoading(false);}}
 useEffect(()=>{let active=true;api(`intro/connections/${encodeURIComponent(id)}/profile`).then(v=>{if(active)setData(v as Shared);}).catch(e=>{if(active)setError(e instanceof Error?e.message:'Error');}).finally(()=>{if(active)setLoading(false);});return()=>{active=false;};
 // API function is recreated on render.
 // eslint-disable-next-line react-hooks/exhaustive-deps
 },[id]);
 async function toggle(){if(!data)return;const next=!data.mySharing;if(next&&!window.confirm(t('将向这位已同意交流的成员展示你的称呼、城市、身份、阶段、行业、经历、话题、邮箱和已填写的联系方式。对方可能保存这些信息，确认分享吗？','Share your name, city, role, stage, industry, experience, topics, email and saved contact details with this connection? They may retain a copy.')))return;setBusy(true);setError('');try{await api(`intro/connections/${encodeURIComponent(id)}/profile`,{enabled:next});await load();}catch(e){setError(e instanceof Error?e.message:'Error');}finally{setBusy(false);}}
 const fields=data?.profile?[['称呼','Name',data.profile.name],['城市','City',data.profile.city],['身份','Role',data.profile.identity],['阶段','Stage',data.profile.stage],['行业','Industry',data.profile.industry],['经历','Experience',data.profile.experience],['话题','Topics',data.profile.topics],['邮箱','Email',data.profile.email],['联系方式','Contact',data.profile.contact]]:[];
 return <div className="wl-overlay"><div className="wl-sheet" role="dialog" aria-modal="true" aria-label={t('连接资料','Connection profile')}><div className="wl-sheet-top"><span>{t('连接资料','CONNECTION PROFILE')}</span><button onClick={onClose} aria-label={t('关闭','Close')}>×</button></div><h2>{t('双方的资料授权','Profile sharing')}</h2><p className="wl-muted">{t('私信同意不等于分享所有资料。双方各自决定是否分享，可随时停止；已被对方保存的信息无法收回。','Messaging consent does not share all profile details. Each person chooses separately and can stop sharing; information already saved cannot be recalled.')}</p>{loading?<p className="wl-muted">{t('正在加载…','Loading…')}</p>:data&&<><button className="wl-outline" disabled={busy} onClick={()=>void toggle()}>{data.mySharing?t('停止向对方分享完整资料','Stop sharing my full profile'):t('向对方分享我的完整资料','Share my full profile')}</button><p className="wl-small">{t('完整资料包括邮箱和已填写的联系方式。','Full profile includes email and saved contact details.')}</p><h3>{t('对方资料','Their profile')}</h3>{data.profile?<><p className="wl-small">{t('以下资料由对方填写，平台未独立核实。','Self-reported information; not independently verified.')}</p><dl className="wl-profile-fields">{fields.map(([zh,en,value])=><div key={zh}><dt>{t(zh||'',en||'')}</dt><dd>{value||t('未填写','Not provided')}</dd></div>)}</dl></>:<p className="wl-muted">{t('对方尚未授权分享完整资料。','They have not authorized sharing their full profile.')}</p>}<button className="wl-outline" disabled={busy} onClick={()=>void load()}>{t('刷新资料授权','Refresh sharing')}</button></>}{error&&<p className="wl-error" role="alert">{error}</p>}</div></div>;
}
