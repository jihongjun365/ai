import type { Metadata } from 'next';

export const metadata: Metadata = { title: '问路运营后台入口' };

export default function AdminAccess() {
  return <main style={{ minHeight:'100vh', display:'grid', placeItems:'center', padding:24, background:'#f4f8fb', color:'#213b4e', fontFamily:'system-ui, sans-serif' }}>
    <section style={{ width:'min(100%, 480px)', padding:28, border:'1px solid #e2edf2', borderRadius:16, background:'#fff' }}>
      <h1 style={{ fontSize:22, margin:'0 0 12px' }}>问路运营后台</h1>
      <p style={{ lineHeight:1.7, color:'#617988' }}>后台与用户端分开，需要管理员账号登录。为保护管理数据，后台不能嵌入预览窗口，请点击下方按钮在新窗口打开。</p>
      <a href="/admin" target="_blank" rel="noopener noreferrer" style={{ display:'inline-block', padding:'12px 18px', borderRadius:9, textDecoration:'none', background:'#268bc1', color:'#fff' }}>打开运营后台</a>
      <p style={{ fontSize:13, color:'#617988', marginTop:18 }}>如果浏览器拦截新窗口，请允许弹窗，或在浏览器地址栏打开当前域名下的 /admin。</p>
    </section>
  </main>;
}
