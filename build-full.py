#!/usr/bin/env python3
"""Create a complete, verified OFFLINE 3.9.1 snapshot on the user's Mac."""
import argparse, hashlib, json, os, shutil, stat, subprocess, sys, tempfile, time, zipfile
from pathlib import Path, PurePosixPath

REPO = 'azutaku202/offline-tools'
COMMIT = 'e42e6d2b954f130f60f8fe0ec88d20905bd7065a'
TREE = '15a8b25d2425efb8e89494d750d90c2db7f4ed0f'
VERSION = '3.9.1'
SOURCE_COUNT = 113
SOURCE_BYTES = 32714042
API = 'https://api.github.com/repos/' + REPO
ARCHIVE = 'https://codeload.github.com/' + REPO + '/zip/' + COMMIT
CHANGES = {'index.html','games.html','app.js','desk.js','update.js','install.html','desk-audio31.js','latest.json','version.json'}

def sha256(data): return hashlib.sha256(data).hexdigest()
def gitblob(data): return hashlib.sha1(b'blob '+str(len(data)).encode()+b'\0'+data).hexdigest()
def load_json(path): return json.loads(path.read_text(encoding='utf-8'))
def local_files(root): return {p.relative_to(root).as_posix():p for p in root.rglob('*') if p.is_file()}
def fail(msg): raise ValueError(msg)

def download(url, dest):
    curl = shutil.which('curl')
    if not curl: fail('curl not found. macOS normally includes it.')
    subprocess.run([curl,'--fail','--location','--silent','--show-error','--retry','2','--connect-timeout','20','--max-time','300','--proto','=https','--proto-redir','=https','--user-agent','OFFLINE-Full-Builder/3.9.1','--output',str(dest),url], check=True)

def expected(tree, count=SOURCE_COUNT, total=SOURCE_BYTES, tree_sha=TREE):
    if tree.get('sha') != tree_sha or tree.get('truncated') is not False: fail('GitHub tree verification failed')
    out={}
    for e in tree['tree']:
        if e['type']=='tree': continue
        if e['type']!='blob' or e['mode'] not in ('100644','100755'): fail('Unsupported repository object: '+e['path'])
        name=e['path']; p=PurePosixPath(name)
        if not name or p.is_absolute() or '..' in p.parts or '\\' in name or name in out or '.git' in p.parts: fail('Unsafe repository path: '+name)
        out[name]=e
    if len(out)!=count or sum(e['size'] for e in out.values())!=total: fail('Source inventory does not match pinned commit')
    return out

def unpack_verified(archive, tree, root):
    root.mkdir()
    seen=set(); prefix=None
    with zipfile.ZipFile(archive) as z:
        for info in z.infolist():
            p=PurePosixPath(info.filename)
            if p.is_absolute() or '..' in p.parts or '\\' in info.filename or not p.parts: fail('Unsafe ZIP entry')
            if prefix is None: prefix=p.parts[0]
            if p.parts[0]!=prefix: fail('Unexpected archive root')
            if info.is_dir(): continue
            if len(p.parts)<2: fail('Unexpected archive file')
            name=PurePosixPath(*p.parts[1:]).as_posix()
            if name in seen or name not in tree: fail('Unexpected or duplicate file: '+name)
            if info.file_size!=tree[name]['size']: fail('Unexpected byte count: '+name)
            data=z.read(info)
            if gitblob(data)!=tree[name]['sha']: fail('Git object hash mismatch: '+name)
            dest=root/name; dest.parent.mkdir(parents=True,exist_ok=True); dest.write_bytes(data)
            dest.chmod(0o755 if tree[name]['mode']=='100755' else 0o644)
            seen.add(name)
    if seen!=set(tree): fail('Missing repository files: '+', '.join(sorted(set(tree)-seen)))
    return len(seen)

def verify_release(root, source):
    actual=local_files(root)
    if set(actual)!=set(source): fail('Output file inventory differs: missing='+str(sorted(set(source)-set(actual)))+' added='+str(sorted(set(actual)-set(source))))
    changed=[]
    for name,p in actual.items():
        if gitblob(p.read_bytes())!=source[name]['sha']:
            if name not in CHANGES: fail('Unexpected modification: '+name)
            changed.append(name)
        if bool(p.stat().st_mode & stat.S_IXUSR)!=(source[name]['mode']=='100755'): fail('Executable permission changed: '+name)
    m=load_json(root/'version.json'); l=load_json(root/'latest.json')
    if m['version']!=VERSION or l['version']!=VERSION or m['cache']!='offline-v'+VERSION: fail('Version mismatch')
    if l['manifestHash']!=sha256((root/'version.json').read_bytes()): fail('Release manifest hash mismatch')
    if len(m['files'])!=len(set(m['files'])): fail('Duplicate release manifest entry')
    if not {'./','./version.json','./index.html','./games.html','./update.js','./install.html','./sw.js','./map39.html','./map39.css','./map39.js','./release391.css'}<=set(m['files']): fail('Missing required release files')
    for f in m['files']:
        if f in ('./','./version.json'): continue
        if not f.startswith('./') or f[2:] not in actual: fail('Missing release asset: '+f)
        if sha256(actual[f[2:]].read_bytes())!=m['sha256'].get(f): fail('Asset SHA-256 mismatch: '+f)
    for name in actual:
        if name.endswith('.mp3') and './'+name not in m['files']: fail('Existing audio omitted from cache manifest: '+name)
    index=(root/'index.html').read_text(encoding='utf-8'); games=(root/'games.html').read_text(encoding='utf-8')
    update=(root/'update.js').read_text(encoding='utf-8'); audio=(root/'desk-audio31.js').read_text(encoding='utf-8')
    checks=[('home version','VERSION / '+VERSION in index),('games version','GAME COLLECTION / '+VERSION in games),('map','href="map39.html"' in index),('desk','src="desk39.js"' in index),('top notice','<main><div id="updateNotice36"' in index),('auto check','offline391-metadata-auto' in update),('quiet music','gain.gain.value=.08' in audio)]
    for label,ok in checks:
        if not ok: fail('Missing feature: '+label)
    return {'source_commit':COMMIT,'version':VERSION,'source_files':len(source),'output_files':len(actual),'manifest_entries':len(m['files']),'checked_assets':len(m['files'])-2,'modified_files':sorted(changed),'output_sha256':{n:sha256(p.read_bytes()) for n,p in sorted(actual.items())}}

def make_zip(root, dest, report):
    paths=local_files(root)
    with zipfile.ZipFile(dest,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for name,p in sorted(paths.items()): z.write(p,'offline-tools/'+name)
    with zipfile.ZipFile(dest) as z:
        if z.testzip() is not None: fail('Output ZIP failed CRC validation')
        if len(z.namelist())!=len(paths) or set(z.namelist())!={'offline-tools/'+n for n in paths}: fail('Output ZIP inventory mismatch')
        for name,h in report['output_sha256'].items():
            if sha256(z.read('offline-tools/'+name))!=h: fail('Output ZIP SHA-256 mismatch: '+name)

def build(out, archive_override=None, tree_override=None):
    out=out.expanduser().resolve()
    if out.exists(): fail('Destination already exists; refusing to overwrite: '+str(out))
    out.parent.mkdir(parents=True,exist_ok=True)
    # All work is isolated; the original Git repository is never opened for writing.
    with tempfile.TemporaryDirectory(prefix='offline-full-') as tmp:
        tmp=Path(tmp); tp=tmp/'tree.json'; ap=tmp/'source.zip'
        if tree_override: tp=tree_override
        else:
            print('1/5  Reading pinned GitHub file inventory...',flush=True)
            download(API+'/git/trees/'+TREE+'?recursive=1',tp)
        entries=expected(load_json(tp))
        if archive_override: ap=archive_override
        else:
            print('2/5  Downloading the entire source archive (about 33 MB uncompressed)...',flush=True)
            download(ARCHIVE,ap)
        root=tmp/'offline-tools'
        print('3/5  Verifying every source file...',flush=True)
        unpack_verified(ap,entries,root)
        # The pinned upgrade script and 3.9 prerequisites are included and hash-verified above.
        print('4/5  Applying 3.9 and 3.9.1 to the isolated full copy...',flush=True)
        subprocess.run([sys.executable,str(root/'upgrade.py'),str(root)],cwd=root,check=True)
        report=verify_release(root,entries)
        print('5/5  Creating and rechecking full ZIP...',flush=True)
        # Put final outputs together, then rename directory only after all checks pass.
        with tempfile.TemporaryDirectory(prefix='.offline-output-',dir=out.parent) as pending:
            pending=Path(pending); final=pending/'complete'; final.mkdir()
            target=final/'offline-tools'; shutil.copytree(root,target,copy_function=shutil.copy2)
            zip_path=final/('OFFLINE-'+VERSION+'-FULL.zip'); make_zip(target,zip_path,report)
            report['zip_sha256']=sha256(zip_path.read_bytes())
            (final/'VERIFICATION.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
            (final/'READ-ME.txt').write_text('OFFLINE 3.9.1: full integrated release.\nAll 113 source files retained.\nUse the offline-tools folder or FULL.zip, not the generator.\nDo not replace your .git directory.\n',encoding='utf-8')
            if out.exists(): fail('Destination appeared during preparation')
            os.rename(final,out)
    print('\nSUCCESS: '+str(out),flush=True)
    print('Full ZIP: '+str(out/('OFFLINE-'+VERSION+'-FULL.zip')),flush=True)
    print('All '+str(report['output_files'])+' source files preserved. '+str(report['checked_assets'])+' offline assets verified.',flush=True)
    return out

if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--output',type=Path,default=Path.home()/'Desktop'/('OFFLINE-3.9.1-FULL-'+time.strftime('%Y%m%d-%H%M%S')));p.add_argument('--source-zip',type=Path);p.add_argument('--tree-json',type=Path);a=p.parse_args()
    try: build(a.output,a.source_zip,a.tree_json)
    except (ValueError,OSError,KeyError,TypeError,zipfile.BadZipFile,subprocess.CalledProcessError) as e: print('BUILD STOPPED: '+str(e),file=sys.stderr);sys.exit(1)
