#!/usr/bin/env python3
"""문장·단어·한자 음성 파일(audio/<hash>.mp3)을 만든다. 이미 있는 파일은 건너뛴다.
필요: pip install pyopenjtalk numpy, ffmpeg
앱의 sayText()와 같은 규칙으로 텍스트를 만들고, 같은 FNV-1a 해시로 파일 이름을 정한다."""
import json, os, re, subprocess, sys, wave, tempfile
import numpy as np, pyopenjtalk
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = os.path.join(R, 'audio'); os.makedirs(A, exist_ok=True)

def say_text(t):
    t = str(t or '').replace('（　）', '、、')
    t = re.sub(r'\{([^|{}]+)\|([^{}]+)\}', r'\2', t)
    t = re.sub(r'[^\s「」]{1,6}[：:]', '', t)
    t = re.sub(r'[「」（）()]', ' ', t)
    return re.sub(r'\s+', ' ', t).strip()

def h(s):
    x = 0x811c9dc5
    b = s.encode('utf-16-le')
    for i in range(0, len(b), 2):
        x ^= b[i] | (b[i+1] << 8)
        x = (x * 0x01000193) & 0xffffffff
    return '%08x' % x

JP = re.compile(r'[぀-ヿ一-鿿]')
items = {}  # key text -> speech text
def add(t, speak=None):
    k = say_text(t)
    if k and JP.search(k):
        items.setdefault(k, say_text(speak) if speak else k)

def load(n):
    p = os.path.join(R, 'data', n)
    return json.load(open(p)) if os.path.exists(p) else None

for n in ['N5.json', 'N4.json', 'KAIWA.json']:
    d = load(n)
    for q in (d or {}).get('questions', []):
        add(q.get('q')); add(q.get('full'))
for n in ['K-N5.json', 'K-N4.json']:
    d = load(n); T = d if isinstance(d, list) else (d or {}).get('kanji', (d or {}).get('items', []))
    for t in T:
        add('{%s|%s}' % (t['w'], t['r'])); add(t['w'], t['r']); add(t['r'])
d = load('TANGO.json'); T = d if isinstance(d, list) else (d or {}).get('words', [])
for t in T:
    W = '{%s|%s}' % (t['w'], t['r']) if re.search(r'[一-鿿]', t['w']) else t['w']
    add(W); add(t['w'], t['r'])
html = open(os.path.join(R, 'index.html'), encoding='utf-8').read()
m = re.search(r"KANA_T='([^']+)'", html)
for x in m.group(1).split('|'):
    p = x.split(' '); add(p[0]); add(p[1])
for m in re.finditer(r"(?:h|k):'([^']+)'", html[html.index('const WORDS'):html.index('function kanjiBank')]):
    for x in m.group(1).split('|'): add(x.split(' ')[0])

have = set(f[:-4] for f in os.listdir(A) if f.endswith('.mp3'))
todo = [(k, v) for k, v in items.items() if h(k) not in have]
print('texts', len(items), 'new', len(todo), file=sys.stderr)
for i, (k, v) in enumerate(todo):
    try:
        x, sr = pyopenjtalk.tts(v.replace(' ', '、'), speed=0.95)
        with tempfile.NamedTemporaryFile(suffix='.wav') as f:
            w = wave.open(f.name, 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr)
            w.writeframes(np.clip(x, -32768, 32767).astype(np.int16).tobytes()); w.close()
            subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', f.name, '-af', 'loudnorm=I=-16:TP=-1.5',
                            '-ar', '24000', '-ac', '1', '-b:a', '40k', os.path.join(A, h(k) + '.mp3')], check=True)
    except Exception as e:
        print('fail', k, e, file=sys.stderr)
keys = sorted(f[:-4] for f in os.listdir(A) if f.endswith('.mp3'))
json.dump(keys, open(os.path.join(A, 'index.json'), 'w'), separators=(',', ':'))
print('total', len(keys), file=sys.stderr)
