#!/usr/bin/env python3
"""OFFLINE 3.8 -> 3.9. Atomic preparation, local backup, no push/network access."""
from pathlib import Path
import argparse, hashlib, json, shutil, tempfile, sys, re, datetime, os
HERE=Path(__file__).resolve().parent
p=argparse.ArgumentParser(description='OFFLINE 3.9 updater (keeps all original features)');p.add_argument('repository',type=Path);p.add_argument('--dry-run',action='store_true');a=p.parse_args();root=a.repository.expanduser().resolve()
if not (root/'games.html').is_file() or not (root/'index.html').is_file():p.error('Select the offline-tools repository folder.')
def load(name):return (root/name).read_bytes()
def decode(name):return load(name).decode('utf-8')
def once(s,old,new,context):
    if s.count(old)!=1:raise ValueError(f'{context}: expected exactly one matching 3.8 marker (found {s.count(old)}). No changes made.')
    return s.replace(old,new,1)
def sha(b):return hashlib.sha256(b).hexdigest()
def enc(s):return s.encode('utf-8')
def jsjson(obj):return enc(json.dumps(obj,ensure_ascii=False,indent=2)+'\n')
try:
    manifest=json.loads(load('version.json'));latest=json.loads(load('latest.json'))
    if manifest.get('version')!='3.8' or latest.get('version')!='3.8':raise ValueError('This package requires version 3.8. Other versions are not modified.')
    if not isinstance(manifest.get('files'),list):raise ValueError('Invalid manifest')
    changed={}
    # Integrate original game logic, preserve every other existing game and setting.
    g=decode('games.html');g=once(g,'GAME COLLECTION / 3.8','GAME COLLECTION / 3.9','games version')
    g=once(g,'</style></head><body class="arcade37">','\n'+(HERE/'arcade39.css').read_text('utf-8')+'\n</style></head><body class="arcade37">','arcade CSS')
    old="for(const [name,fn] of [['←',()=>move(-1)],['回転',rotate],['→',()=>move(1)],['1段下',()=>down()],['一気に落下',()=>down(true)]])btn(name,fn,ctl);const pauseBtn=btn('一時停止',()=>{paused=!paused;pauseBtn.textContent=paused?'再開':'一時停止';last=0},ctl);"
    new="const right39=stick39(ctl,{left:()=>move(-1),right:()=>move(1),up:rotate,down:()=>down(),drop:()=>down(true)});const pauseBtn=btn('一時停止',()=>{if(done)return;paused=!paused;pauseBtn.textContent=paused?'再開':'一時停止';last=0},right39);"
    g=once(g,old,new,'falling controls')
    g=once(g,'回転・移動・落下・一時停止に対応。','左スティックで左右移動・下で落下・上で回転。右ボタンで回転・一気に落下・一時停止。','fall instructions')
    g=once(g,'左右、回転、1段下、一気に落下のボタンを使用。PCの矢印・スペースキーにも対応。','STAR CORE式スティックで左右移動・下で落下・上で回転。右ボタンで回転・一気に落下。PCの矢印・スペースキーにも対応。','fall help')
    # Remove superseded tap-only germ implementation rather than leaving dead code.
    lines=g.splitlines(keepends=True);hits=[i for i,x in enumerate(lines) if x.startswith('function germs(){')]
    if len(hits)!=1:raise ValueError('Cannot identify the original germ implementation.')
    i=hits[0];lines[i]='\n'+(HERE/'arcade39.js').read_text('utf-8')+'\n';g=''.join(lines)
    lines=g.splitlines(keepends=True);hits=[i for i,x in enumerate(lines) if x.lstrip().startswith("{id:'germs',")]
    if len(hits)!=1:raise ValueError('Cannot identify the original germ title.')
    lines[hits[0]]=" {id:'germs',name:'細菌撲滅',symbol:'● ◆ ▲',paper:'#c5e3dd',desc:'2色カプセル・4つそろえて細菌を消去',fields:[modes(['clear','ステージクリア'],['marathon','連続ステージ']),opt('count','初期細菌数',[['8','8匹'],['12','12匹'],['20','20匹'],['28','28匹']],'12'),opt('speed','落下速度',[['slow','低速'],['normal','標準'],['fast','高速']],'normal'),opt('guides','落下位置の影',[['on','表示'],['off','非表示']],'on')],start:germs39,help:[['目的','2色のカプセルを使い、同じ色を縦か横に4つ以上並べて消去。細菌を全部消すとクリア。'],['操作','左スティックの左右で移動、下で落下、上で回転。右ボタンで回転と一気に落下。PCの矢印・スペースキーにも対応。'],['連鎖','消去後、浮いたカプセルが落ち、さらに同色がそろうと連鎖。細菌は落下しません。'],['モード','ステージクリアは1面。連続ステージでは細菌数と落下速度が増加します。'],['表示','色だけでなく図形でも識別可能。架空のゲームです。']]},\n"
    g=''.join(lines);changed['games.html']=enc(g)
    idx=decode('index.html');idx=once(idx,'VERSION / 3.6','VERSION / 3.9','home version')
    idx=once(idx,'<link rel="stylesheet" href="desk35.css">','<link rel="stylesheet" href="desk35.css"><link rel="stylesheet" href="desk39.css">','home css')
    idx=once(idx,'<div class="grid" id="measureTiles"></div>','<div class="grid" id="measureTiles"></div><div class="grid"><a class="tile card" href="map39.html"><span class="tile-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/></svg></span><strong>地図帳</strong><span>オフライン地図・地点検索・徒歩経路</span></a></div>','home map tile')
    idx=once(idx,'<script src="desk35.js"></script>','<script src="desk35.js"></script><script src="desk39.js"></script>','desk JS')
    changed['index.html']=enc(idx)
    app=decode('app.js');app=once(app,"const group19={date33:1,","const group19={'map39.html':0,date33:1,",'map grouping');changed['app.js']=enc(app)
    desk=decode('desk.js');desk=once(desk,"const noMotion=reduced()||zone===6||next===6,","const noMotion=reduced()||document.documentElement.classList.contains('desk39')||zone===6||next===6,",'desk transition');desk=once(desk,'frag.append(stage,searchBox);','frag.append(searchBox,stage);','search first');changed['desk.js']=enc(desk)
    up=decode('update.js');up=once(up,"const CURRENT='3.6'","const CURRENT='3.9'",'update fallback');changed['update.js']=enc(up)
    for name in ('desk39.css','desk39.js','map39.html','map39.css','map39.js'):changed[name]=(HERE/name).read_bytes()
    # Preserve every file from the existing manifest, do not restore removed music or silently delete files.
    files=list(dict.fromkeys(manifest['files']+['./'+x for x in changed if './'+x not in manifest['files']]))
    hashes={};missing=[]
    for f in files:
        if f in ('./','./version.json'):continue
        if not re.fullmatch(r'\./[A-Za-z0-9][A-Za-z0-9_.-]*',f):raise ValueError('Unsupported manifest path '+f)
        name=f[2:]
        if name in changed:b=changed[name]
        elif (root/name).is_file():b=load(name)
        else:missing.append(name);continue
        hashes[f]=sha(b)
    if missing:raise ValueError('Existing version manifest contains missing files: '+', '.join(missing)+'. Repair the existing manifest first; no files were changed.')
    manifest.update(version='3.9',cache='offline-v3.9',files=files,sha256=hashes);changed['version.json']=jsjson(manifest);changed['latest.json']=enc(json.dumps({'version':'3.9','manifestHash':sha(changed['version.json'])},separators=(',',':'))+'\n')
    print('Verified source markers and calculated SHA-256 for',len(hashes),'assets.')
    for name,b in changed.items():print(f'  {name:20} {len(b):>9,} bytes')
    if a.dry_run:print('Dry run only; no changes made.');sys.exit(0)
    backup=root.parent/('offline-tools-backup-3.8-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S-%f'));backup.mkdir()
    (backup/'restore-list.json').write_text(json.dumps({'original':[n for n in changed if (root/n).exists()],'added':[n for n in changed if not (root/n).exists()]},indent=2),'utf-8')
    for name in changed:
        if (root/name).is_file():shutil.copy2(root/name,backup/name)
    try:
        for name,b in changed.items():
            with tempfile.NamedTemporaryFile(dir=root,delete=False) as f:f.write(b);tmp=Path(f.name)
            os.replace(tmp,root/name)
        for f,h in hashes.items():
            if sha(load(f[2:]))!=h:raise IOError('Hash mismatch '+f)
    except BaseException:
        for name in changed:
            if (backup/name).exists():shutil.copy2(backup/name,root/name)
            elif (root/name).exists():(root/name).unlink()
        raise
    print('OFFLINE 3.9 prepared. Backup:',backup);print('No Git commit/push was performed. Review the changes, then commit and push.')
except (OSError,ValueError,KeyError,TypeError) as e:
    print('Update stopped:',e,file=sys.stderr);sys.exit(1)
