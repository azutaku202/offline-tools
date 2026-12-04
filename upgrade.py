#!/usr/bin/env python3
"""Apply OFFLINE 3.9 + 3.9.1 locally; no network or git writes."""
from pathlib import Path
import argparse, datetime, hashlib, json, os, re, shutil, subprocess, sys, tempfile

HERE = Path(__file__).resolve().parent
TARGET = '3.9.1'
PATH_RE = re.compile(r'\./[A-Za-z0-9][A-Za-z0-9_.-]*\Z')
AUDIO_RE = re.compile(r'(?:music-\d+|se-[a-z0-9-]+|desk-(?:title-piano|page|card))\.mp3\Z')

def sha(b): return hashlib.sha256(b).hexdigest()
def read(p): return p.read_text(encoding='utf-8')
def write(p,s): p.write_text(s, encoding='utf-8')
def replace(s, old, new, label):
    n=s.count(old)
    if n!=1: raise ValueError(f'{label}: expected 1 source marker, found {n}')
    return s.replace(old,new,1)
def load_manifest(root):
    m=json.loads(read(root/'version.json')); l=json.loads(read(root/'latest.json'))
    if m.get('version')!=l.get('version'): raise ValueError('version.json and latest.json disagree')
    files=m.get('files')
    if not isinstance(files,list) or len(files)!=len(set(files)) or not {'./','./index.html','./version.json','./sw.js'}<=set(files): raise ValueError('Invalid existing manifest')
    for f in files:
        if f!='./' and (not isinstance(f,str) or not PATH_RE.fullmatch(f)): raise ValueError(f'Invalid path: {f!r}')
    return m,l

def build_manifest(root,m):
    files=list(dict.fromkeys(m['files'])); hashes={}
    for f in files:
        if f in ('./','./version.json'): continue
        p=root/f[2:]
        if not p.is_file() or p.is_symlink(): raise ValueError('Missing or unsafe asset: '+f)
        hashes[f]=sha(p.read_bytes())
    m.update(version=TARGET, cache='offline-v'+TARGET,files=files,sha256=hashes)
    raw=(json.dumps(m,ensure_ascii=False,indent=2)+'\n').encode('utf-8')
    (root/'version.json').write_bytes(raw)
    write(root/'latest.json',json.dumps({'version':TARGET,'manifestHash':sha(raw)},separators=(',',':'))+'\n')
    return files

def patch(root):
    m,l=load_manifest(root)
    if m['version'] not in ('3.8','3.9'): raise ValueError('Requires OFFLINE 3.8 or 3.9; other versions are not modified.')
    # Only absent optional sound assets may be removed from a stale manifest;
    # never bring back deleted audio, and never remove existing sound assets.
    absent=[f for f in m['files'] if f!='./' and not (root/f[2:]).is_file()]
    hard=[f for f in absent if not AUDIO_RE.fullmatch(f[2:])]
    if hard: raise ValueError('Missing required files: '+', '.join(hard))
    if absent:
        print('Removing absent optional audio from manifest only:', ', '.join(absent))
        m['files']=[f for f in m['files'] if f not in absent]
        if isinstance(m.get('sha256'),dict):
            for f in absent: m['sha256'].pop(f,None)
        raw=(json.dumps(m,ensure_ascii=False,indent=2)+'\n').encode('utf-8')
        (root/'version.json').write_bytes(raw)
        l['manifestHash']=sha(raw);write(root/'latest.json',json.dumps(l,separators=(',',':'))+'\n')
    if m['version']=='3.8':
        required=['apply-update.py','arcade39.css','arcade39.js','desk39.css','desk39.js','map39.html','map39.css','map39.js']
        for f in required:
            if not (root/f).is_file(): raise ValueError('3.9 update set missing: '+f+' (first pull latest main)')
        subprocess.run([sys.executable,str(root/'apply-update.py'),str(root)],check=True,cwd=root)
        m,l=load_manifest(root)
        if m['version']!='3.9':raise ValueError('3.9 prerequisite did not apply')
    # Actual release source, not just the version label.
    for name in ('index.html','games.html','desk39.js','desk39.css','map39.html','map39.js','map39.css'):
        if not (root/name).is_file(): raise ValueError('Missing integrated 3.9 asset: '+name)
    idx=read(root/'index.html'); idx=replace(idx,'VERSION / 3.9','VERSION / '+TARGET,'home version')
    for marker in ('href="map39.html"','src="desk39.js"'):
        if marker not in idx:raise ValueError('3.9 is not integrated: '+marker)
    notice=re.search(r'<div id="updateNotice36">.*?</div>',idx,flags=re.S)
    if not notice:raise ValueError('update notice missing')
    idx=replace(idx,notice.group(0),'','old notice'); idx=replace(idx,'<main>','<main>'+NOTICE,'notice first')
    idx=replace(idx,'</head><body>','<link rel="stylesheet" href="release391.css"></head><body>','release CSS')
    write(root/'index.html',idx)
    games=read(root/'games.html');games=replace(games,'GAME COLLECTION / 3.9','GAME COLLECTION / '+TARGET,'games version');write(root/'games.html',games)
    app=read(root/'app.js')
    app=replace(app, 'const files=window.OFFLINE_FILES33||[];return files.length>0&&(await Promise.all(files.map(async f=>!!(await c.match(new URL(f,location.href)))?.ok))).every(Boolean)', 'const manifest=await c.match(new URL("version.json",location.href));if(!manifest?.ok)return false;const saved=await manifest.json(),files=saved.files;return Array.isArray(files)&&files.length>0&&(await Promise.all(files.map(async f=>!!(await c.match(new URL(f,location.href)))?.ok))).every(Boolean)', 'offline readiness manifest')
    write(root/'app.js',app)
    # Keep existing SHA checks, worker handshake and atomic activation logic.
    up=read(root/'update.js'); up=patch_update(up);write(root/'update.js',up)
    install=read(root/'install.html')
    install,n=re.subn(r'<script>\s*\(\(\)=>\{\'use strict\';.*?</script>',lambda _: '<script>'+up+'</script>',install,count=1,flags=re.S)
    if n!=1:raise ValueError('inline migration updater marker not found')
    write(root/'install.html',install)
    audio=read(root/'desk-audio31.js'); audio=patch_audio(audio);write(root/'desk-audio31.js',audio)
    shutil.copy2(HERE/'release391.css',root/'release391.css')
    m['files']=list(dict.fromkeys(m['files']+['./release391.css']))
    build_manifest(root,m)
    return m

NOTICE='''<div id="updateNotice36" class="release391-notice" aria-label="更新情報"><p id="updateStatus" class="muted" role="status" aria-live="polite"></p><button id="updateDownload36" class="action" type="button" hidden>更新する</button><button id="updateLater391" class="action secondary" type="button" hidden>あとで</button><button id="updateAuto391" class="action secondary" type="button" hidden>自動確認の通信設定</button></div>'''

def patch_update(s):
    s=replace(s,"const CURRENT='3.9'","const CURRENT='3.9.1'",'updater version')
    s=replace(s," const validVersion=",''' const later=document.getElementById('updateLater391'),autoButton=document.getElementById('updateAuto391');
 const prefKey='offline391-metadata-auto';
 function autoOpt(){try{return localStorage.getItem(prefKey)==='allow'}catch{return false}}
 function updateAutoButton(){if(!autoButton)return;autoButton.hidden=!unknown()||setup;const notice=document.getElementById('updateNotice36');if(autoOpt()){if(autoButton.previousElementSibling!==button)button.after(autoButton)}else if(notice&&autoButton.parentNode!==notice)notice.append(autoButton);autoButton.textContent=autoOpt()?'自動確認の設定：ON':'自動確認の通信設定';}
 function autoAllowed(){return navigator.onLine!==false&&(wifi()||(unknown()&&autoOpt()));}
 function emergency(){return document.body.classList.contains('emergency33')||document.querySelector('#deskStage[data-zone="6"]')||(typeof page==='string'&&page!=='home');}
 function setAuto(){if(autoOpt()){try{localStorage.removeItem(prefKey)}catch{}updateAutoButton();return}if(!confirm('iPhoneではWi-Fiとモバイル通信をアプリで確実に区別できません。自動確認は小さな更新情報だけを取得します。通信量を使いたくない場合はiPhoneのモバイルデータ通信をオフにしてください。自動確認を有効にしますか？'))return;try{localStorage.setItem(prefKey,'allow')}catch{say('設定を保存できません。手動で確認してください。');return}updateAutoButton();lastCheck=0;check(false)}
 autoButton?.addEventListener('click',setAuto);
 const validVersion=''', 'auto opt-in')
    s=replace(s,'function showAvailable(){download.hidden=!available;if(available)say(\'更新データがあります\');else say(\'\')}','''function showAvailable(installed='0.0',saved=true){download.hidden=!available;if(later)later.hidden=!available;if(available){download.textContent=saved?'更新する':'オフライン保存する';say(saved?'最新版 Ver.'+available.version+' があります。アップデートしますか？':'Ver.'+available.version+' をオフライン保存しますか？')}else say('')}
 later?.addEventListener('click',()=>{if(busy)return;download.hidden=true;later.hidden=true;say('')});''','update prompt')
    s=replace(s,"function networkGuard(confirmed){const ac=new AbortController();const allowed=()=>navigator.onLine!==false&&(wifi()||(confirmed&&unknown()));const changed=()=>{if(!allowed())ac.abort()};conn?.addEventListener?.('change',changed);window.addEventListener('offline',changed);return {signal:ac.signal,assert(){if(!allowed()||ac.signal.aborted)throw Error('Wi-Fi接続を確認できないため中止しました。')},close(){conn?.removeEventListener?.('change',changed);window.removeEventListener('offline',changed)}}}",'''function networkGuard(confirmed,metadata=false){const ac=new AbortController();const allowed=()=>navigator.onLine!==false&&(wifi()||(unknown()&&(confirmed||metadata&&autoOpt())));const changed=()=>{if(!allowed())ac.abort()};conn?.addEventListener?.('change',changed);window.addEventListener('offline',changed);return {signal:ac.signal,abort(){ac.abort()},assert(){if(!allowed()||ac.signal.aborted)throw Error('通信が中断されたか、許可された接続ではありません。')},close(){conn?.removeEventListener?.('change',changed);window.removeEventListener('offline',changed)}}}''','connection guard')
    s=replace(s,"if(busy||(!manual&&(!wifi()||document.hidden||Date.now()-lastCheck<15*60*1000)))return;","if(busy||(!manual&&(!autoAllowed()||document.hidden||emergency()||Date.now()-lastCheck<5000)))return;",'auto guard')
    s=replace(s,"const permission=manual?authorize():'wifi';if(!permission)return;busy=true;button.disabled=true;lastCheck=Date.now();const g=networkGuard(permission==='confirmed');","const permission=manual?authorize():'auto';if(!permission)return;busy=true;button.disabled=true;lastCheck=Date.now();const g=networkGuard(permission==='confirmed',!manual);const timer=setTimeout(()=>g.abort(),12000);",'metadata permission timeout')
    s=replace(s,"available=cmp(latest.version,installed)>0||!a?latest:null;showAvailable();if(manual&&!available)say('更新データはありません。');","available=cmp(latest.version,installed)>0||(!a&&cmp(latest.version,installed)>=0)?latest:null;showAvailable(installed,!!a);if(manual&&!available)say('更新データはありません。');",'version comparison')
    s=replace(s,"finally{g.close();busy=false;button.disabled=false}","finally{clearTimeout(timer);g.close();busy=false;button.disabled=false;updateAutoButton()}",'check cleanup')
    s=replace(s,"let stage=null,committed=false;","let stage=null,committed=false;const timer=setTimeout(()=>g.abort(),10*60*1000);if(later)later.disabled=true;",'install timeout')
    s=replace(s,"available=null;say('更新完了');download.hidden=true;location.replace(path('./'));","available=null;say('更新完了');download.hidden=true;if(later)later.hidden=true;location.replace(path('./'));",'success prompt cleanup')
    s=replace(s,"finally{g.close();busy=false;button.disabled=false;download.disabled=false}","finally{clearTimeout(timer);g.close();busy=false;button.disabled=false;download.disabled=false;if(later)later.disabled=false}",'install cleanup')
    s=replace(s,"if(!setup){const auto=()=>{if(wifi()&&!document.hidden&&!document.body.classList?.contains('emergency33'))check(false)};window.addEventListener('online',auto);document.addEventListener('visibilitychange',auto);conn?.addEventListener?.('change',auto);setInterval(auto,15*60*1000);auto();if(typeof refreshOffline==='function')refreshOffline();}",'''if(!setup){const auto=()=>{updateAutoButton();if(autoAllowed()&&!document.hidden&&!emergency())check(false)};window.addEventListener('online',auto);window.addEventListener('pageshow',auto);document.addEventListener('visibilitychange',auto);conn?.addEventListener?.('change',auto);auto();if(typeof refreshOffline==='function')refreshOffline();}''','foreground auto')
    return s

def patch_audio(s):
    s=replace(s,'let unlocked=false;','''let audioContext=null,gain=null,source=null;function quiet(){const a=tracks.bg;try{const AC=window.AudioContext||window.webkitAudioContext;if(AC&&!audioContext){audioContext=new AC();gain=audioContext.createGain();gain.gain.value=.08;gain.connect(audioContext.destination);source=audioContext.createMediaElementSource(a);source.connect(gain)}if(source){a.volume=1;if(audioContext.state==='suspended'||audioContext.state==='interrupted')audioContext.resume().catch(()=>{})}else a.volume=.08;}catch{if(source&&gain){gain.gain.value=.08}else{try{a.volume=.08}catch{}}}}let unlocked=false;''','audio gain')
    s=replace(s,'a.volume=.22;if(a.paused)','quiet();if(a.paused)','title audio volume')
    return s

def validate(root):
    m,l=load_manifest(root); raw=(root/'version.json').read_bytes()
    if m['version']!=TARGET or m['cache']!='offline-v'+TARGET or l['manifestHash']!=sha(raw):raise ValueError('Release manifest mismatch')
    for f in m['files']:
        if f in ('./','./version.json'): continue
        if sha((root/f[2:]).read_bytes())!=m['sha256'].get(f):raise ValueError('Hash mismatch: '+f)
    for f in ('index.html','games.html','update.js','install.html','desk-audio31.js','map39.html','release391.css'):
        if './'+f not in m['files']:raise ValueError('File missing from manifest: '+f)
    for f in ('update.js','desk-audio31.js','desk39.js','map39.js','app.js'):
        if shutil.which('node'): subprocess.run(['node','--check',str(root/f)],check=True)
    if shutil.which('node'):
        scripts=re.findall(r'<script(?:\s[^>]*)?>(.*?)</script>',read(root/'install.html'),re.S)
        for script in scripts:
            if script.strip():subprocess.run(['node','--check'],input=script,text=True,check=True)
    return m

def run(root,dry):
    root=root.expanduser().resolve()
    if not (root/'index.html').is_file() or not (root/'version.json').is_file():raise ValueError('Select the existing offline-tools folder')
    m,_=load_manifest(root)
    if m['version']==TARGET:
        validate(root);print('OFFLINE 3.9.1 is already applied; hashes verified.');return
    with tempfile.TemporaryDirectory(prefix='offline391-stage-') as tmp:
        stage=Path(tmp)/'repo';stage.mkdir()
        originals={}
        # Only copy ordinary root files, without Git history or private metadata.
        for p in root.iterdir():
            if p.is_file() and not p.name.startswith('.') and not p.is_symlink():
                shutil.copy2(p,stage/p.name);originals[p.name]=sha(p.read_bytes())
        patch(stage);result=validate(stage)
        changed={p.name:p.read_bytes() for p in stage.iterdir() if p.is_file() and (p.name not in originals or sha(p.read_bytes())!=originals[p.name])}
        print('Validated',len(result['sha256']),'asset hashes; files to change:',', '.join(sorted(changed)))
        if dry:print('Dry run only; original files were not changed.');return
        for name,h in originals.items():
            if not (root/name).is_file() or sha((root/name).read_bytes())!=h:raise ValueError('Original changed during preparation: '+name)
        for name in changed:
            if name not in originals and (root/name).exists():raise ValueError('New destination already exists: '+name)
        backup=root.parent/('offline-tools-backup-391-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f'));backup.mkdir()
        existed=[n for n in changed if n in originals];added=[n for n in changed if n not in originals]
        for n in existed:shutil.copy2(root/n,backup/n)
        write(backup/'restore-list.json',json.dumps({'original':existed,'added':added},indent=2))
        def put(name,data):
            with tempfile.NamedTemporaryFile(dir=root,delete=False) as f:f.write(data);p=Path(f.name)
            try:os.replace(p,root/name)
            finally:p.unlink(missing_ok=True)
        try:
            # Publish the release pointer last, only after every asset is ready.
            for name,data in changed.items():
                if name!='latest.json':put(name,data)
            if 'latest.json' in changed:put('latest.json',changed['latest.json'])
            validate(root)
        except BaseException:
            for n in existed:put(n,(backup/n).read_bytes())
            for n in added:(root/n).unlink(missing_ok=True)
            raise
        print('OFFLINE 3.9.1 prepared. Backup:',backup)
        print('No commit or push was made. Review changes in GitHub Desktop, then Commit and Push.')

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('repository',type=Path);p.add_argument('--dry-run',action='store_true');a=p.parse_args()
    try:run(a.repository,a.dry_run)
    except (OSError,ValueError,KeyError,TypeError,subprocess.CalledProcessError) as e:print('Update stopped:',e,file=sys.stderr);sys.exit(1)
