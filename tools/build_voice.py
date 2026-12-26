"""產生遊戲人聲：python tools/build_voice.py
改台詞時，這裡和 html 要一起改；沒變的句子不會重錄。需要 edge-tts、ffmpeg。"""
import asyncio, hashlib, json, re, subprocess, sys
from pathlib import Path
import edge_tts
sys.stdout.reconfigure(encoding='utf8')

ROOT = Path(__file__).resolve().parent.parent / 'public'
OUT = ROOT / 'voice'
CHEN, YU = 'zh-TW-HsiaoChenNeural', 'zh-TW-HsiaoYuNeural'
# 台灣男聲 zh-TW-YunJheNeural 2026-12-26 沒有回應，恢復後可換回
XI, XIA = 'zh-CN-YunxiNeural', 'zh-CN-YunxiaNeural'
# 角色：聲音、語速、音高
CAST = {
    'loud': {'陳老師': (CHEN, '+0%', '+0Hz'), '林老師': (YU, '-10%', '-4Hz'), '打菜阿姨': (YU, '+14%', '-18Hz'),
             '阿哲': (XI, '+4%', '+8Hz'), '同學': (XIA, '+10%', '+0Hz'), '廣播': (CHEN, '-4%', '-6Hz')},
    'focus': {'林老師': (YU, '-8%', '+0Hz'), '林老師！': (YU, '+8%', '+6Hz'), '小安': (CHEN, '+10%', '+38Hz')},
    'reading': {'老師': (CHEN, '+16%', '+0Hz'), '老師慢': (CHEN, '-8%', '+0Hz'),
                '小安': (CHEN, '-26%', '+24Hz'), '小安慢': (CHEN, '-12%', '+24Hz'),
                '小安說': (CHEN, '+4%', '+24Hz'), '男同學': (XIA, '+6%', '+0Hz'), '女同學': (YU, '+12%', '+34Hz')},
}

def loud():
    s = (ROOT / 'loud-day.html').read_text('utf8')
    L = [(a, [b]) for a, b in re.findall(r"say\('([^']+)','([^']+)'(?=[,)])", s)]
    return L + [('打菜阿姨', [f'好，這是你的{x}。']) for x in ('雞腿', '魚排')]

def focus():
    s = (ROOT / 'focus-day.html').read_text('utf8')
    block = s[s.index('const LINES=['):s.index('const NOTE_OF')]
    L = []
    for row in re.findall(r"c:\[(.*)\]\}", block):
        row = re.sub(r"\['([^']+)','\w+'\]", r"'\1'", row)
        L.append(('林老師', re.findall(r"'([^']+)'", row)))
    sc = re.search(r"TEACHER_SCOLD=\[(.*?)\];", s).group(1)
    L += [('林老師！', [t]) for t in re.findall(r"'([^']+)'", sc) + ['還沒好嗎？大家都在等你喔！', '你在動什麼？坐好！']]
    for row in re.findall(r"\{at:\d,c:\[(.*?)\]", s):
        L.append(('林老師', re.findall(r"'([^']+)'", row)))
    for k, t in re.findall(r"(\w+):'([^']+)'", re.search(r"POP_SAY=\{(.*?)\};", s).group(1)):
        L.append(('林老師！' if k in ('callHard', 'no', 'askHard', 'late') else '林老師', [t]))
    L += [('小安', [t]) for t in re.findall(r":'([^']+)'", re.search(r"WHISPER_HINT=\{(.*?)\};", s).group(1))]
    return L + [('林老師', ['這張家長回條，幫我拿去走廊盡頭的辦公室喔！']), ('林老師', ['慢慢來，照著清單一項一項做就好。'])]

def reading():
    s = (ROOT / 'reading-day.html').read_text('utf8')
    L = []
    for m in re.finditer(r"say\('老師',(G\.acc\?)?'([^']+)'(?::'([^']+)')?", s):
        L += [[t] for t in m.groups()[1:] if t]
    sent = re.search(r"const SENT=(\[\[.*?\]\]);", s).group(1).replace("'", '"')
    L += json.loads(sent)
    para = json.loads(re.search(r"const PARA=(\[.*?\]);", s).group(1).replace("'", '"'))
    mates = [(r, [t]) for t, r in re.findall(r"toast\('([^']+)','[^']+','(男同學|女同學)'\)", s)]
    mates += [('女同學', [t]) for t in ('三班在那邊，我帶你去！',)]
    mates += [('女同學', [f'這裡是七年{x}班喔！三班在前面左邊。']) for x in '一二四五六']
    mates += [('男同學', ['那裡有人坐了啦，他去裝水而已！'])] + [(r, ['呃……這是我的位子耶。']) for r in ('男同學', '女同學')]
    mates += [('小安說', [t]) for t in re.findall(r"(?:ok|no):'([^']+)'", re.search(r"const TALK=\{(.*?)\};", s).group(1))]
    return mates + [(r, x) for x in L for r in ('老師', '老師慢')] + [(r, para) for r in ('小安', '小安慢')]

def spoken(t):  # 只改給語音看的寫法
    return t.replace('……', '，').replace('「', '').replace('」', '').lstrip('，')

async def one(page, role, parts, sem):
    voice, rate, pitch = CAST[page][role]
    text = ''.join(spoken(p) for p in parts)
    name = hashlib.md5(f'{voice}{rate}{pitch}{text}'.encode()).hexdigest()[:10]
    mp3, meta = OUT / f'{name}.mp3', OUT / f'{name}.json'
    async with sem:
        for k in range(8):
            if mp3.exists() and meta.exists(): break
            try:
                c = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary='WordBoundary')
                b, w = b'', []
                async for ch in c.stream():
                    if ch['type'] == 'audio': b += ch['data']
                    elif ch['type'] == 'WordBoundary': w.append([ch['offset'] / 1e7, (ch['offset'] + ch['duration']) / 1e7, ch['text']])
                assert b and w
                mp3.write_bytes(b); meta.write_text(json.dumps(w, ensure_ascii=False), 'utf8')
            except Exception as e:
                if k == 7: raise
                await asyncio.sleep(1 + k)
    w = json.loads(meta.read_text('utf8'))
    pc = await asyncio.create_subprocess_exec('ffmpeg', '-hide_banner', '-i', str(mp3), '-af', 'silencedetect=n=-42dB:d=0.12', '-f', 'null', '-', stderr=subprocess.PIPE)
    err = (await pc.communicate())[1].decode('utf8', 'ignore')
    h, m, s = re.findall(r'time=(\d+):(\d+):([\d.]+)', err)[-1]
    end = int(h) * 3600 + int(m) * 60 + float(s)
    st = [float(x) for x in re.findall(r'silence_start: (-?[\d.]+)', err)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', err)]
    t0 = max(0, en[0] - .04) if st and st[0] < .05 and en else 0
    t1 = min(end, st[-1] + .1) if st and (len(en) < len(st) or en[-1] > end - .1) else end
    # 依字界把整句切成遊戲要的小段
    bare = lambda x: re.sub(r'[\W_]', '', x)
    cuts, i, n = [t0], 0, 0
    for p in parts[:-1]:
        n += len(bare(spoken(p))); got = sum(len(bare(x[2])) for x in w[:i])
        while got < n: got += len(bare(w[i][2])); i += 1
        if got != n: print('! 切點落在詞中間', role, p, w[i - 1])
        cuts.append((w[i - 1][1] + w[i][0]) / 2)
    cuts.append(t1)
    return [[f'{role}|{p}', [name, round(cuts[k], 3), round(cuts[k + 1], 3)]] for k, p in enumerate(parts)]

CROWD = [(XIA, '+15%', '+0Hz', '欸你昨天有沒有看那個影片？超好笑的啦，我笑到肚子好痛。等一下下課要不要去打球？'),
         (YU, '+18%', '+34Hz', '我跟你說喔，我暑假去游泳，然後遇到以前的同學。真的假的？對啊，我也嚇一跳。'),
         (XI, '+10%', '+10Hz', '你的便當是什麼？可以跟我換嗎？不要啦，我最喜歡吃雞腿了。那下次換我請你。'),
         (CHEN, '+16%', '+40Hz', '老師剛剛說要交什麼？聯絡簿嗎？我好像放在家裡了，怎麼辦啦。借我看一下。'),
         (XIA, '+4%', '+20Hz', '哈哈哈哈，你很誇張耶！不是我弄的，是他先開始的。好啦好啦，不要鬧了。'),
         (YU, '+6%', '+20Hz', '這題你會寫嗎？我覺得答案是三。可是我算出來是五耶，我們再算一次看看。')]

async def crowd(sem):
    out = OUT / 'crowd.mp3'
    if out.exists(): return
    names = []
    for v, r, p, t in CROWD:
        CAST.setdefault('crowd', {})['x'] = (v, r, p)
        names.append((await one('crowd', 'x', [t], sem))[0][1][0])
    cmd, f = ['ffmpeg', '-y', '-loglevel', 'error'], ''
    for i in range(12): cmd += ['-stream_loop', '-1', '-i', str(OUT / f'{names[i % 6]}.mp3')]
    for i in range(12): f += f'[{i}]atrim={1.3 * i:.1f}:{1.3 * i + 16:.1f},asetpts=PTS-STARTPTS,volume={.9 if i < 6 else .5},aecho=.8:.5:{40 + i * 7}:.3[a{i}];'
    f += ''.join(f'[a{i}]' for i in range(12)) + 'amix=12:normalize=0,lowpass=3800,highpass=180,dynaudnorm=f=200:g=9,volume=-6dB,atrim=0:16[o]'
    subprocess.run(cmd + ['-filter_complex', f, '-map', '[o]', '-ac', '1', '-ar', '24000', '-b:a', '48k', str(out)], check=True)
    for n in names: (OUT / f'{n}.mp3').unlink(); (OUT / f'{n}.json').unlink()

async def main():
    OUT.mkdir(exist_ok=True); sem = asyncio.Semaphore(3); data, used = {}, set()
    for page, f in (('loud', loud), ('focus', focus), ('reading', reading)):
        rows = await asyncio.gather(*[one(page, r, p, sem) for r, p in f()], return_exceptions=True)
        bad = [r for r in rows if isinstance(r, BaseException)]
        if bad: raise SystemExit(f'{page} 有 {len(bad)} 句沒錄成，再跑一次就會接著錄：{bad[0]!r}')
        data[page] = dict(x for row in rows for x in row); files = {v[0] for v in data[page].values()}; used |= files
        print(page, len(data[page]), '段', len(files), '檔', sum((OUT / f'{n}.mp3').stat().st_size for n in files) // 1024, 'KB')
    await crowd(sem)
    for f in OUT.glob('*.mp3'):
        if f.stem == 'crowd': continue
        if f.stem not in used: f.unlink(); f.with_suffix('.json').unlink(missing_ok=True)
    (OUT / 'list.js').write_text('// 由 tools/build_voice.py 產生\nwindow.VOICE_LIST=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n', 'utf8')
asyncio.run(main())
