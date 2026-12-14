#!/usr/bin/env python3
"""Prepare first-party audio before Vite copies public/. No Python packages required."""
import array, hashlib, io, json, os, re, shutil, subprocess, sys, tarfile, tempfile, urllib.request, wave, zipfile
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
PUBLIC=ROOT/'public' if (ROOT/'public').is_dir() else ROOT
OUT=PUBLIC/'audio'
CACHE=ROOT/'node_modules'/'.cache'/'spyll-audio-v1'
URL='https://github.com/btahir/open-lofi/releases/download/v1.0.0/openlofi.zip'
ARCHIVE_BYTES=554502698
ARCHIVE_SHA='0040fb9c8bcc22e5f91d1dbf3fb02b6ceff97e249588369bddf9c1fb26950550'
TRACKS=[('lofi-1.mp3','Chapter By Lamplight','chapter-by-lamplight.mp3'),('lofi-2.mp3','2 AM Debug Loop','2-am-debug-loop.mp3'),('lofi-3.mp3','Terminal Rain','terminal-rain.mp3'),('lofi-4.mp3','Coffee Ring Notebook','coffee-ring-notebook.mp3'),('lofi-5.mp3','Almost Floating','almost-floating.mp3'),('lofi-6.mp3','Midnight Window Glow','midnight-window-glow.mp3'),('lofi-7.mp3','Stacks of Quiet Books','stacks-of-quiet-books.mp3'),('lofi-8.mp3','Window Seat Daydream','window-seat-daydream.mp3'),('lofi-9.mp3','Moon Through Bamboo','moon-through-bamboo.mp3')]
MAX_BYTES=3000000
OUT.mkdir(parents=True,exist_ok=True)
CACHE.mkdir(parents=True,exist_ok=True)
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def request(url,headers=None):
    return urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':'spyll-audio-build/1.0','Accept-Encoding':'identity',**(headers or {})}),timeout=90)
class RemoteZip(io.RawIOBase):
    """Read only the selected ZIP members over HTTPS byte ranges."""
    def __init__(self): self.pos=0; self.url=URL
    def readable(self): return True
    def seekable(self): return True
    def tell(self): return self.pos
    def seek(self,offset,whence=0):
        self.pos=offset if whence==0 else self.pos+offset if whence==1 else ARCHIVE_BYTES+offset
        if self.pos<0: raise OSError('Negative ZIP position')
        return self.pos
    def read(self,n=-1):
        if self.pos>=ARCHIVE_BYTES: return b''
        n=min(ARCHIVE_BYTES-self.pos,n if n>=0 else ARCHIVE_BYTES-self.pos)
        if not n: return b''
        end=self.pos+n-1
        try: r=request(self.url,{'Range':f'bytes={self.pos}-{end}'})
        except Exception:
            self.url=URL
            r=request(self.url,{'Range':f'bytes={self.pos}-{end}'})
        with r:
            if r.status!=206 or r.headers.get('Content-Range')!=f'bytes {self.pos}-{end}/{ARCHIVE_BYTES}':
                raise OSError('Release endpoint did not honor ZIP range')
            self.url=r.geturl()
            data=r.read(n+1)
        if len(data)!=n: raise OSError('Incomplete ZIP range')
        self.pos+=n
        return data
def full_archive():
    p=CACHE/'openlofi-v1.0.0.zip'
    if p.exists() and p.stat().st_size==ARCHIVE_BYTES and sha(p)==ARCHIVE_SHA: return p
    temp=p.with_suffix('.tmp')
    print('Range unavailable: downloading pinned release archive once into build cache.',flush=True)
    h=hashlib.sha256(); total=0
    try:
        with request(URL) as r,temp.open('wb') as f:
            while chunk:=r.read(1024*1024):
                total+=len(chunk)
                if total>ARCHIVE_BYTES: raise ValueError('Unexpected archive size')
                h.update(chunk);f.write(chunk)
        if total!=ARCHIVE_BYTES or h.hexdigest()!=ARCHIVE_SHA: raise ValueError('Release archive checksum mismatch')
        temp.replace(p)
    finally: temp.unlink(missing_ok=True)
    return p
def extract(z,missing):
    for _,_,name in missing:
        matches=[i for i in z.infolist() if Path(i.filename).name.lower()==name.lower()]
        if len(matches)!=1 or matches[0].file_size>25000000: raise ValueError(f'Invalid ZIP member: {name}')
        dest=CACHE/name
        with z.open(matches[0]) as source,dest.open('wb') as f: shutil.copyfileobj(source,f)
        print('Downloaded',name,flush=True)
def fetch_tracks(missing):
    missing=[t for t in missing if not (CACHE/t[2]).exists()]
    if not missing:return
    try:
        with zipfile.ZipFile(RemoteZip()) as z: extract(z,missing)
    except (OSError,zipfile.BadZipFile,ValueError) as e:
        print('Selective ZIP read failed:',str(e),flush=True)
        with zipfile.ZipFile(full_archive()) as z: extract(z,missing)
def ffmpeg():
    candidate=os.environ.get('FFMPEG_PATH') or shutil.which('ffmpeg')
    if candidate:return candidate
    # Build-only pinned binary. npm validates the registry package integrity.
    if sys.platform!='linux' or os.uname().machine!='x86_64':
        raise RuntimeError('Install FFmpeg or set FFMPEG_PATH.')
    binary=CACHE/'ffmpeg-4.1.0'
    if not binary.exists():
        result=subprocess.check_output(['npm','pack','@ffmpeg-installer/linux-x64@4.1.0','--json','--pack-destination',str(CACHE)],cwd=ROOT,text=True)
        archive=CACHE/json.loads(result)[0]['filename']
        with tarfile.open(archive,'r:gz') as tar:
            member=tar.getmember('package/ffmpeg')
            if not member.isfile():raise RuntimeError('Invalid ffmpeg package')
            with tar.extractfile(member) as source,binary.open('wb') as dest:shutil.copyfileobj(source,dest)
        binary.chmod(0o755)
    return str(binary)
FF=None
def run(*args):
    global FF
    if FF is None:FF=ffmpeg()
    subprocess.run([FF,'-hide_banner','-loglevel','error','-nostdin','-y',*map(str,args)],check=True)
def seam(wav,out,seconds=1):
    """Rotate and crossfade PCM at the loop boundary, preserving exact duration minus overlap."""
    with wave.open(str(wav),'rb') as f:
        channels=f.getnchannels();rate=f.getframerate()
        if f.getsampwidth()!=2:raise ValueError('Expected 16-bit PCM')
        samples=array.array('h',f.readframes(f.getnframes()))
    if sys.byteorder!='little':samples.byteswap()
    frames=min(round(rate*seconds),len(samples)//channels//4)
    n=frames*channels
    if frames<2:raise ValueError('Audio too short')
    for i in range(n):
        x=(i//channels)/(frames-1)
        samples[len(samples)-n+i]=round(samples[len(samples)-n+i]*(1-x)+samples[i]*x)
    samples=samples[n:]
    if sys.byteorder!='little':samples.byteswap()
    with wave.open(str(out),'wb') as f:
        f.setnchannels(channels);f.setsampwidth(2);f.setframerate(rate);f.writeframes(samples.tobytes())
    return len(samples)/channels/rate
def encode(wav,dest,target,title):
    run('-i',wav,'-af',f'loudnorm=I={target}:TP=-2:LRA=7','-ar','44100','-ac','2','-c:a','libmp3lame','-b:a','128k','-map_metadata','-1','-metadata',f'title={title}',dest)
def validate(p):
    if not p.is_file() or not 10000<p.stat().st_size<=MAX_BYTES:raise ValueError(f'Audio size outside 10 KB–3 MB: {p.name}')
    run('-i',p,'-f','null','-')
def generate_track(source,dest,title,tmp):
    pcm=tmp/'track.wav';loop=tmp/'track-loop.wav'
    run('-i',source,'-t','173','-vn','-ar','44100','-ac','2','-c:a','pcm_s16le',pcm)
    duration=seam(pcm,loop,1.5)
    encode(loop,dest,-16,title)
    print(f'{title}: {duration:.2f}s, {dest.stat().st_size} bytes; 128 kbps stereo, target -16 LUFS',flush=True)
def generate_nature(kind,dest,tmp):
    pcm=tmp/(kind+'.wav');loop=tmp/(kind+'-loop.wav')
    if kind=='rain':
        inputs=['anoisesrc=color=pink:amplitude=0.35:sample_rate=44100:duration=46:seed=42','anoisesrc=color=white:amplitude=0.12:sample_rate=44100:duration=46:seed=43']
        filt="[0:a]highpass=f=220,lowpass=f=5800[a];[1:a]bandpass=f=2600:width_type=h:width=2200,volume='0.5+0.2*sin(2*PI*t/3)+0.15*sin(2*PI*t/0.73)':eval=frame[b];[a][b]amix=inputs=2:duration=shortest,volume='0.85+0.12*sin(2*PI*t/9)':eval=frame,pan=stereo|c0=c0|c1=c0[out]"
    else:
        inputs=['anoisesrc=color=brown:amplitude=0.45:sample_rate=44100:duration=46:seed=44','anoisesrc=color=pink:amplitude=0.12:sample_rate=44100:duration=46:seed=45']
        filt="[0:a]highpass=f=65,lowpass=f=480[a];[1:a]lowpass=f=800[b];[a][b]amix=inputs=2:duration=shortest,volume='0.7+0.2*sin(2*PI*t/15)+0.1*sin(2*PI*t/6)':eval=frame,pan=stereo|c0=c0|c1=c0[out]"
    run('-f','lavfi','-i',inputs[0],'-f','lavfi','-i',inputs[1],'-filter_complex',filt,'-map','[out]','-c:a','pcm_s16le',pcm)
    duration=seam(pcm,loop)
    encode(loop,dest,-26 if kind=='rain' else -30,'Soft '+kind.title())
    print(f'{kind}: {duration:.2f}s, {dest.stat().st_size} bytes',flush=True)
def main():
    ambient_only='--ambient-only' in sys.argv
    required=[(n,t,s) for n,t,s in TRACKS if not (OUT/n).exists() and not (CACHE/n).exists()]
    if not ambient_only:fetch_tracks(required)
    with tempfile.TemporaryDirectory() as d:
        tmp=Path(d)
        for name,title,source in TRACKS:
            if ambient_only:continue
            if not (OUT/name).exists():
                if not (CACHE/name).exists():generate_track(CACHE/source,CACHE/name,title,tmp)
                shutil.copyfile(CACHE/name,OUT/name)
        for kind in ('rain','wind'):
            name=kind+'.mp3'
            if not (OUT/name).exists():
                if not (CACHE/name).exists():generate_nature(kind,CACHE/name,tmp)
                shutil.copyfile(CACHE/name,OUT/name)
    entries={}
    (OUT/'versioned').mkdir(exist_ok=True)
    for name,title,source in TRACKS+[('rain.mp3','Soft Rain',None),('wind.mp3','Soft Wind',None)]:
        p=OUT/name
        if ambient_only and not p.exists():continue
        validate(p)
        digest=sha(p);versioned=f'{digest[:16]}-{name}'
        dest=OUT/'versioned'/versioned
        if not dest.exists():shutil.copyfile(p,dest)
        entries[name]={'title':title,'path':'/audio/versioned/'+versioned,'bytes':p.stat().st_size,'sha256':digest,'source':source}
        print(f'AUDIO VALID: /audio/{name} ({p.stat().st_size} bytes, SHA-256 {digest})',flush=True)
    if ambient_only:return
    # Keep custom drop-ins at canonical paths; deploy immutable content-addressed copies.
    for old in (OUT/'versioned').glob('*.mp3'):
        if old.name not in {Path(e['path']).name for e in entries.values()}:old.unlink()
    (OUT/'library.json').write_text(json.dumps(entries,indent=2)+'\n',encoding='utf8')
    (ROOT/'src/study-with-me/audio-library.generated.js').write_text('export const LIBRARY = '+json.dumps(entries,separators=(',',':'))+';\n',encoding='utf8')
    print(f'Audio library ready: {len(entries)} self-hosted tracks, {sum(e["bytes"] for e in entries.values())} bytes total (not precached).',flush=True)
if __name__=='__main__':main()
