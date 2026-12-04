"""Integration fixture for the local update tool; not a copy of the production repository."""
from pathlib import Path
import tempfile, json, subprocess, sys, hashlib
base=Path(__file__).resolve().parent.parent
with tempfile.TemporaryDirectory() as d:
    r=Path(d)/'offline-tools';r.mkdir()
    fixtures={
        'games.html':'''<!doctype html><style></style></head><body class="arcade37">GAME COLLECTION / 3.8
<script>function falling(){/* fixture */const x='回転・移動・落下・一時停止に対応。';for(const [name,fn] of [['←',()=>move(-1)],['回転',rotate],['→',()=>move(1)],['1段下',()=>down()],['一気に落下',()=>down(true)]])btn(name,fn,ctl);const pauseBtn=btn('一時停止',()=>{paused=!paused;pauseBtn.textContent=paused?'再開':'一時停止';last=0},ctl);}
function germs(){/* old implementation */}
const games=[
 {id:'fall',help:[['操作','左右、回転、1段下、一気に落下のボタンを使用。PCの矢印・スペースキーにも対応。']]},
 {id:'germs',start:germs},
 {id:'other',name:'existing game'},
];</script>''',
        'index.html':'VERSION / 3.6<link rel="stylesheet" href="desk35.css"><div class="grid" id="measureTiles"></div><script src="desk35.js"></script>',
        'app.js':'const group19={date33:1,route33:0};',
        'desk.js':'const noMotion=reduced()||zone===6||next===6, token=1;frag.append(stage,searchBox);',
        'update.js':"const CURRENT='3.6'",'sw.js':'/* unchanged */','game.html':'STAR CORE must stay unchanged','tools.html':'Tools must stay unchanged'
    }
    for name,content in fixtures.items():(r/name).write_text(content,'utf-8')
    files=['./','./version.json']+['./'+n for n in fixtures]
    (r/'version.json').write_text(json.dumps({'version':'3.8','files':files,'sha256':{},'cache':'offline-v3.8'}),'utf-8')
    (r/'latest.json').write_text('{"version":"3.8"}','utf-8')
    before={p.name:p.read_bytes() for p in r.iterdir()}
    def run(*args):return subprocess.run([sys.executable,str(base/'apply-update.py'),str(r),*args],capture_output=True,text=True)
    assert run('--dry-run').returncode==0;assert before=={p.name:p.read_bytes() for p in r.iterdir()};print('PASS updater dry run is read-only')
    (r/'tools.html').unlink();assert run().returncode!=0;assert (r/'games.html').read_bytes()==before['games.html'];(r/'tools.html').write_bytes(before['tools.html']);print('PASS missing pre-existing asset stops without changes')
    result=run();assert result.returncode==0,result.stderr;print('PASS local patch applied')
    m=json.loads((r/'version.json').read_bytes());l=json.loads((r/'latest.json').read_bytes());assert m['version']==l['version']=='3.9';assert l['manifestHash']==hashlib.sha256((r/'version.json').read_bytes()).hexdigest();assert all(hashlib.sha256((r/f[2:]).read_bytes()).hexdigest()==h for f,h in m['sha256'].items());print('PASS release hashes and manifest hash')
    assert (r/'game.html').read_bytes()==before['game.html'];assert (r/'tools.html').read_bytes()==before['tools.html'];assert (r/'sw.js').read_bytes()==before['sw.js'];assert "id:'other'" in (r/'games.html').read_text('utf-8');assert 'function germs39()' in (r/'games.html').read_text('utf-8');assert 'function germs(){' not in (r/'games.html').read_text('utf-8');print('PASS original unrelated files and game retained')
    backup=list(Path(d).glob('offline-tools-backup-3.8-*'));assert len(backup)==1;assert (backup[0]/'games.html').read_bytes()==before['games.html'];print('PASS original backup created')
    assert run().returncode!=0;print('PASS refuses accidental repeated application')
