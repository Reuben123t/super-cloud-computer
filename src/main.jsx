import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { LayoutDashboard, Plug, HardDrive, Cpu, Cloud, Send, Sparkles, ArrowRight, ChevronRight, ShieldCheck, Monitor, Settings, Blocks, Database, Triangle, NotebookText, X, RefreshCw, Upload, Download, Play, Square, ExternalLink, LockKeyhole, Info, Zap } from 'lucide-react';
import { CloudArt } from './CloudArt';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/600.css';
import '@fontsource/dm-sans/700.css';
import '@fontsource/manrope/700.css';
import '@fontsource/manrope/800.css';
import './style.css';

function Github({size = 24}) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .9a11.1 11.1 0 0 0-3.51 21.63c.56.1.76-.24.76-.54v-2.07c-3.1.67-3.75-1.31-3.75-1.31-.5-1.29-1.24-1.63-1.24-1.63-1.01-.69.08-.68.08-.68 1.12.08 1.71 1.15 1.71 1.15.99 1.7 2.6 1.21 3.23.93.1-.72.39-1.21.7-1.49-2.48-.28-5.09-1.24-5.09-5.52 0-1.22.44-2.22 1.15-3-.12-.28-.5-1.42.11-2.96 0 0 .94-.3 3.06 1.15a10.7 10.7 0 0 1 5.58 0c2.12-1.45 3.06-1.15 3.06-1.15.61 1.54.23 2.68.11 2.96.72.78 1.15 1.78 1.15 3 0 4.29-2.61 5.23-5.1 5.51.4.35.76 1.03.76 2.08v3.03c0 .3.2.64.77.53A11.1 11.1 0 0 0 12 .9Z"/></svg>;
}
const providers = {
  telegram: { name: 'Telegram Storage', short: 'Telegram', icon: Send, color: 'sky', type: 'Storage', desc: 'Store and retrieve files using your Telegram bot.', url: 'https://t.me/BotFather', fields: [['token','Bot token','password'],['chat','Chat ID','text']], guide: 'Create a bot with BotFather, add it to your private channel as an admin, and enter the channel ID. Files are sent to this chat.' },
  github: { name: 'GitHub Codespaces', short: 'GitHub', icon: Github, color: 'ink', type: 'Development', desc: 'Access and manage your cloud development spaces.', url: 'https://github.com/settings/personal-access-tokens', fields: [['token','Personal access token','password']], guide: 'Use a GitHub token with Codespaces read and write access for the repositories you need. Create a Codespace on GitHub first.' },
  colab: { name: 'Google Colab', short: 'Colab', icon: Sparkles, color: 'amber', type: 'GPU compute', desc: 'Connect Google Colab for GPU runtime access.', url: 'https://developers.google.com/colab/api/reference/rest', fields: [['token','Google OAuth access token','password'],['project','Google Cloud project ID (optional)','text',true]], guide: 'Enable the Colab API in your Google Cloud project and provide an OAuth access token with the colabo­ratory scope. Tokens expire and may need replacing. GPU eligibility depends on your account.' },
  supabase: { name: 'Supabase', short: 'Supabase', icon: Database, color: 'mint', type: 'Database', desc: 'Check your Supabase project connection.', url: 'https://supabase.com/dashboard', fields: [['url','Project URL','url'],['token','Publishable or anon key','password']], guide: 'Use your hosted project URL and publishable or anon key. Never enter a service role key.' },
  vercel: { name: 'Vercel', short: 'Vercel', icon: Triangle, color: 'ink', type: 'Deployment', desc: 'Verify your Vercel account token.', url: 'https://vercel.com/account/tokens', fields: [['token','Access token','password']], guide: 'Create a scoped token in your Vercel account settings.' },
  notion: { name: 'Notion', short: 'Notion', icon: NotebookText, color: 'violet', type: 'Knowledge', desc: 'Verify your Notion integration token.', url: 'https://www.notion.so/profile/integrations', fields: [['token','Integration token','password']], guide: 'Create an internal integration and enter its token.' }
};
const primary = ['telegram','github','colab'];
const nav = [['Overview',LayoutDashboard],['Connections',Plug],['Storage',HardDrive],['Compute',Cpu]];
const blank = { connections: {}, files: [] };
const bridge = window.cloud;
function ProviderIcon({ id, size = 'normal' }) {
  const p = providers[id], Icon = p.icon;
  return <span className={'provider-icon '+p.color+' '+size}><Icon size={size === 'small' ? 17 : 23} strokeWidth={2}/></span>;
}
function Logo() {
  return <span className="logo-mark"><Cloud size={25} strokeWidth={2.4}/><span className="logo-dot"/></span>;
}
function App() {
  const [page,setPage] = useState('Overview');
  const [data,setData] = useState(blank);
  const [modal,setModal] = useState(null);
  const [values,setValues] = useState({});
  const [busy,setBusy] = useState(false);
  const [notice,setNotice] = useState('');
  const [spaces,setSpaces] = useState(null);
  const [runtimes,setRuntimes] = useState(null);
  const [assignments,setAssignments] = useState([]);
  useEffect(() => { if (bridge) bridge.state().then(setData).catch(e=>setNotice(e.message)); }, []);
  useEffect(() => { if (!notice) return; const t = setTimeout(()=>setNotice(''),7000); return ()=>clearTimeout(t); }, [notice]);
  const count = primary.filter(id=>data.connections[id]).length;
  const go = p => { setPage(p); setNotice(''); };
  const open = url => bridge ? bridge.open(url).catch(e=>setNotice(e.message)) : window.open(url,'_blank','noopener,noreferrer');
  const setup = id => { setNotice(''); setValues({}); setModal(id); };
  useEffect(() => {
    if (!modal) return;
    const close = e => { if (e.key === 'Escape' && !busy) { setModal(null); setNotice(''); } };
    window.addEventListener('keydown',close);
    return () => window.removeEventListener('keydown',close);
  }, [modal,busy]);
  async function run(fn) {
    if (!bridge) { setNotice('Open the desktop app to use this feature.'); return; }
    setBusy(true);
    try { await fn(); } catch(e) { setNotice(e.message.replace(/^Error invoking remote method '[^']+': Error: /,'')); }
    finally { setBusy(false); }
  }
  const connect = e => {
    e.preventDefault();
    run(async()=>{ const next = await bridge.connect({id:modal,values}); setData(next); setModal(null); setValues({}); setNotice('Connection verified and saved.'); });
  };
  const disconnect = id => run(async()=>{ setData(await bridge.disconnect(id)); setModal(null); setSpaces(null); setRuntimes(null); setNotice('Connection removed from this device.'); });
  const refreshSpaces = () => run(async()=>setSpaces(await bridge.spaces()));
  const refreshRuntimes = () => run(async()=>{
    const [specs, active] = await Promise.all([bridge.runtimes(),bridge.runtimeList()]);
    setRuntimes(specs); setAssignments(active);
  });
  const provision = key => {
    if (!window.confirm('Create a Colab GPU runtime? This may consume paid compute units.')) return;
    run(async()=>{
      let op = await bridge.createRuntime(key);
      for(let i=0; !op.done && i<60; i++) {
        await new Promise(resolve=>setTimeout(resolve,2000));
        op = await bridge.runtimeOperation(op.name);
      }
      if(op.error) throw new Error(op.error.message || 'Runtime creation failed.');
      setAssignments(await bridge.runtimeList());
      setNotice(op.done?'Runtime created.':'Request pending. Refresh to check.');
    });
  };
  function Card({id}) {
    const p = providers[id], connected = data.connections[id];
    return <article className="provider-card">
      <div className="card-top"><ProviderIcon id={id}/><span className={'status '+(connected?'online':'')}><i/>{connected?'Connected':'Not connected'}</span></div>
      <h3>{p.name}</h3><p>{p.desc}</p>
      <button className="card-button" onClick={()=>setup(id)}>{connected?'Manage connection':'Connect'} <ArrowRight size={16}/></button>
    </article>;
  }
  const title = { Overview:'Workspace overview', Connections:'Connections', Storage:'Cloud storage', Compute:'Cloud compute', Settings:'Settings' }[page];
  const subtitle = { Overview:'Your cloud workspace at a glance.', Connections:'Manage the services connected to this workspace.', Storage:'Manage files stored in your Telegram chat.', Compute:'Access your GitHub and Google compute resources.', Settings:'Desktop workspace preferences and information.' }[page];
  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand"><Logo/><div><strong>Super Cloud</strong><span>Computer</span></div></div>
      <div className="side-label">WORKSPACE</div>
      <nav>{nav.map(([label,Icon])=><button key={label} className={'nav-item '+(page===label?'selected':'')} onClick={()=>go(label)}><Icon size={19}/><span>{label}</span>{page===label && <span className="nav-indicator"/>}</button>)}</nav>
      <div className="side-label tools-label">SYSTEM</div>
      <button className={'nav-item '+(page==='Settings'?'selected':'')} onClick={()=>go('Settings')}><Settings size={19}/><span>Settings</span></button>
      <div className="sidebar-bottom"><div className="local-icon"><Monitor size={20}/></div><div><strong>Local workspace</strong><span><i className="green-dot"/> This device</span></div></div>
    </aside>
    <div className="workspace">
      <header className="topbar"><div className="breadcrumbs"><Blocks size={17}/><span>Workspace</span><ChevronRight size={15}/><strong>{page}</strong></div><div className="header-right"><span className="local-badge"><i className="green-dot"/> Local mode</span><div className="avatar">SC</div></div></header>
      <main>
        <div className="page-heading"><div><h1>{title}</h1><p>{subtitle}</p></div></div>
        {page==='Overview' && <>
          <section className="hero">
            <div className="hero-copy"><div className="hero-label"><Zap size={13}/> CLOUD WORKSPACE</div>
            <h2>Your cloud computer,<br/>in one place.</h2>
            <p>Connect storage, development spaces, and GPU compute from a single workspace.</p>
            <button className="hero-button" onClick={()=>go('Connections')}>Manage connections <ArrowRight size={17}/></button></div>
            <CloudArt/>
          </section>
          <div className="section-head"><div><div className="eyebrow">INTEGRATIONS</div><h2>Core connections</h2></div><button className="text-button" onClick={()=>go('Connections')}>View all <ArrowRight size={16}/></button></div>
          <div className="card-grid">{primary.map(id=><Card key={id} id={id}/>)}</div>
          <section className="setup-panel"><div className="setup-symbol"><ShieldCheck size={22}/></div><div className="setup-copy"><h3>Workspace setup</h3><p>{count===3?'All core services are connected.':'Connect your core services to get started.'}</p></div><div className="progress-area"><strong>{count} of 3 connected</strong><div className="progress-track"><span style={{width:count/3*100+'%'}}/></div></div></section>
        </>}
        {page==='Connections' && <>
          <div className="section-head first"><div><div className="eyebrow">INTEGRATIONS</div><h2>Core services</h2></div></div>
          <div className="card-grid">{primary.map(id=><Card key={id} id={id}/>)}</div>
          <div className="section-head"><div><div className="eyebrow">OPTIONAL</div><h2>More integrations</h2></div></div>
          <div className="card-grid">{['supabase','vercel','notion'].map(id=><Card key={id} id={id}/>)}</div>
          <div className="info-strip"><Info size={18}/><span>Lovable projects can be managed in the Lovable dashboard.</span><button className="text-button" onClick={()=>open('https://lovable.dev')}>Open Lovable <ExternalLink size={15}/></button></div>
        </>}
        {page==='Storage' && <>
          <div className="toolbar"><div className="inline-provider"><ProviderIcon id="telegram" size="small"/><strong>Telegram files</strong></div><button className="primary-button" disabled={busy} onClick={()=>data.connections.telegram?run(async()=>setData(await bridge.upload())):setup('telegram')}><Upload size={16}/>{data.connections.telegram?'Upload file':'Connect Telegram'}</button></div>
          {data.files.length ? <div className="list-panel">{data.files.map(f=><div className="list-row" key={f.id}><HardDrive size={19}/><div><strong>{f.name}</strong><small>{(f.size/1024).toFixed(1)} KB · {new Date(f.addedAt).toLocaleDateString()}</small></div><button className="card-button" disabled={busy} onClick={()=>run(async()=>{if(await bridge.download(f.id)) setNotice('File downloaded.');})}><Download size={16}/> Download</button></div>)}</div> :
          <div className="empty-state"><HardDrive size={30}/><h3>No files yet</h3><p>Connect Telegram and upload a file to add it to your workspace.</p></div>}
          <div className="info-strip"><Info size={18}/> Files up to 20 MB are supported by this bot-based connector. Keep another copy of important files.</div>
        </>}
        {page==='Compute' && <>
          <div className="toolbar"><div className="inline-provider"><ProviderIcon id="github" size="small"/><strong>GitHub Codespaces</strong></div><button className="card-button" disabled={busy} onClick={()=>data.connections.github?refreshSpaces():setup('github')}><RefreshCw size={15}/> {data.connections.github?'Refresh':'Connect'}</button></div>
          {spaces?.length ? <div className="list-panel">{spaces.map(s=><div className="list-row" key={s.name}><Monitor size={19}/><div><strong>{s.display_name || s.name}</strong><small>{s.repository?.full_name} · {s.state}</small></div><button className="card-button" disabled={busy || !['Available','Shutdown'].includes(s.state)} onClick={()=>run(async()=>{await bridge.spaceAction({name:s.name,action:s.state==='Available'?'stop':'start'}); setSpaces(null); setNotice('Request sent. Refresh to see the new state.');})}>{s.state==='Available'?<Square size={15}/>:<Play size={15}/>} {s.state==='Available'?'Stop':'Start'}</button><button className="card-button" onClick={()=>open('https://github.com/codespaces/'+encodeURIComponent(s.name))}>Open <ExternalLink size={15}/></button></div>)}</div> :
          <div className="empty-state compact"><Monitor size={25}/><p>{spaces?'No Codespaces found.':'Refresh to list your Codespaces.'}</p><button className="text-button" onClick={()=>open('https://github.com/codespaces')}>Open GitHub Codespaces <ExternalLink size={15}/></button></div>}
          <div className="toolbar lower"><div className="inline-provider"><ProviderIcon id="colab" size="small"/><strong>Google Colab</strong></div><button className="card-button" disabled={busy} onClick={()=>data.connections.colab?refreshRuntimes():setup('colab')}><RefreshCw size={15}/> {data.connections.colab?'Check runtime options':'Connect'}</button></div>
          {runtimes && <div className="list-panel">{runtimes.filter(r=>r.key?.variant==='VARIANT_GPU').length ? runtimes.filter(r=>r.key?.variant==='VARIANT_GPU').map((r,i)=><div className="list-row" key={i}><Cpu size={18}/><div><strong>{r.key.accelerator}</strong><small>{r.key.shape?.replace('SHAPE_','')} · {r.eligible?'Eligible':'Unavailable'}</small></div><button className="card-button" disabled={busy||!r.eligible} onClick={()=>provision(r.key)}>Create runtime</button></div>):<div className="list-row">No GPU options returned.</div>}</div>}
          {assignments.length>0 && <div className="list-panel">{assignments.map(r=><div className="list-row" key={r.name}><Cpu size={18}/><div><strong>{r.name}</strong><small>{r.runtimeSpec?.accelerator}</small></div><button className="card-button" disabled={busy} onClick={()=>run(()=>bridge.openRuntime(r.name))}>Open Jupyter</button><button className="danger-button" disabled={busy} onClick={()=>{if(window.confirm('Release this runtime? Unsaved runtime files may be lost.'))run(async()=>{await bridge.deleteRuntime(r.name);setAssignments(await bridge.runtimeList());});}}>Release</button></div>)}</div>}
          <div className="info-strip"><Info size={18}/> GPU availability depends on eligibility. Runtime usage may incur charges. <button className="text-button" onClick={()=>open('https://colab.research.google.com')}>Open Colab <ExternalLink size={15}/></button></div>
        </>}
        {page==='Settings' && <div className="setup-panel"><div className="setup-symbol"><LockKeyhole size={22}/></div><div className="setup-copy"><h3>Local credential vault</h3><p>Credentials are encrypted with the operating system keyring. Manage or remove them in Connections.</p></div><button className="card-button" onClick={()=>go('Connections')}>Manage <ArrowRight size={16}/></button></div>}
      </main>
    </div>
    {modal && <div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)setModal(null);}}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label={'Connect '+providers[modal].name}>
        <div className="dialog-head"><ProviderIcon id={modal}/><button className="icon-button" disabled={busy} onClick={()=>setModal(null)}><X size={20}/></button></div>
        <h2>{data.connections[modal]?'Manage':'Connect'} {providers[modal].name}</h2>
        <p>{providers[modal].guide}</p>
        <button className="text-button" onClick={()=>open(providers[modal].url)}>Open setup page <ExternalLink size={15}/></button>
        <form onSubmit={connect}>
          {providers[modal].fields.map(([key,label,type,optional])=><label key={key}>{label}<input required={!optional} type={type} autoComplete="off" value={values[key]||''} onChange={e=>setValues({...values,[key]:e.target.value.trim()})} placeholder={label}/></label>)}
          {!bridge && <div className="info-strip">Connection setup requires the desktop app.</div>}
          {notice && <div className="form-error">{notice}</div>}
          <div className="dialog-actions">{data.connections[modal] && <button type="button" className="danger-button" disabled={busy} onClick={()=>disconnect(modal)}>Disconnect</button>}<button type="submit" className="primary-button" disabled={busy||!bridge}>{busy?'Verifying…':'Verify and save'} <ArrowRight size={16}/></button></div>
        </form>
      </div>
    </div>}
    {notice && !modal && <div className="toast" role="status">{notice}</div>}
  </div>;
}
createRoot(document.getElementById('root')).render(<App/>);
