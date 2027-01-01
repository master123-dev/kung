"""AI가 답에 적은 안심시키는 문장을 소리 내어 읽는 파일을 만든다.

  pip install sherpa-onnx soundfile numpy
  모델: https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/sherpa-onnx-supertonic-3-tts-int8-2026-05-11.tar.bz2
  OG=0 node src/build.mjs && python3 voice/make.py 모델폴더 [받아쓰기모델폴더]

기계가 만든 목소리다(Supertonic 3, 코드 MIT, 모델 BigScience OpenRAIL-M). 문장은 GenRank.com 답 그대로 두고 영어와 숫자만 한글로 풀어 읽힌다.
파일 이름은 문장의 해시라서, 새 주가 들어와 문장이 바뀌면 없는 것만 새로 만든다. 파일이 없는 문장은 폰에 든 한국어 음성이 읽는다(site/lie.mjs).
"""
import glob, hashlib, json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
key = lambda text: hashlib.sha256(text.encode()).hexdigest()[:10]  # src/build.mjs 와 같은 이름

# 소리 나는 대로 적어야 하는 이름
NAMES = {'MeFun': '미펀', 'AI': '에이아이', 'PRO': '프로', 'Pro': '프로', 'PLUS': '플러스', 'Plus': '플러스', 'MAX': '맥스', 'Max': '맥스'}
LETTER = dict(zip('ABCDEFGHIJKLMNOPQRSTUVWXYZ', '에이 비 씨 디 이 에프 지 에이치 아이 제이 케이 엘 엠 엔 오 피 큐 알 에스 티 유 브이 더블유 엑스 와이 지'.split()))
UNIT = {'mm': '밀리미터', 'cm': '센티미터', 'kg': '킬로그램', 'dB': '데시벨', '%': '퍼센트', 'm': '미터', 'W': '와트'}
MODEL = '영 원 투 쓰리 포 파이브 식스 세븐 에이트 나인'.split()  # R2, G1 처럼 글자 뒤에 붙은 한 자리
NATIVE = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟', '아홉', '열']
PLAIN = re.compile(r'(있|없|하|같|많|넓|좋|높|낮|다|되|주|쓰|나|작|적|맞|받|않|라|싶|얇|두꺼운|큰)(은|는)$')  # 뒤의 말을 꾸미는 은, 는. 쉬지 않는다

def number(n):
    n = int(n)
    if n == 0: return '영'
    out, digit = '', '일이삼사오육칠팔구'
    for big, name in ((10 ** 8, '억'), (10 ** 4, '만'), (1, '')):
        part, n = divmod(n, big)
        if not part: continue
        said = ''.join((digit[d - 1] if d > 1 or u == '' else '') + u for d, u in zip((part // 1000, part // 100 % 10, part // 10 % 10, part % 10), ('천', '백', '십', '')) if d)
        out += ('' if said == '일' and name == '만' else said) + name
    return out

def spoken(text):
    for a, b in NAMES.items(): text = re.sub(rf'(?<![A-Za-z]){a}(?![A-Za-z])', b, text)
    text = re.sub(r'(\d),(\d{3})', r'\1\2', text)
    text = re.sub(r'([A-Za-z])(\d)(?!\d)', lambda m: LETTER[m[1].upper()] + ' ' + MODEL[int(m[2])], text)
    text = re.sub(r'(\d)\s*~\s*(\d)', r'\1에서 \2', text)
    text = re.sub(r'(?<![\d.])(\d|10)\s*(개|번|가지|명|시간|대|장)(?![가-힣]*원)', lambda m: NATIVE[int(m[1])] + ' ' + m[2], text)
    unit = lambda u: ' ' + UNIT[u] if u else ''
    text = re.sub(r'(\d+)\.(\d+)\s*(mm|cm|kg|dB|%|m|W)?', lambda m: number(m[1]) + ' 점 ' + ' '.join('영일이삼사오육칠팔구'[int(c)] for c in m[2]) + unit(m[3]), text)
    text = re.sub(r'(\d+)\s*(mm|cm|kg|dB|%|m|W)?', lambda m: number(m[1]) + unit(m[2]), text)
    text = re.sub(r'[A-Za-z]+', lambda m: ''.join(LETTER[c.upper()] for c in m[0]), text)
    text = re.sub(r'(?<=[다음함요])\s*\(', '. ', text); text = re.sub(r'\s*[:|]\s*', '. ', text); text = re.sub(r'\s*\(\s*', ', ', text); text = re.sub(r'\)\s*\.?', '. ', text); text = text.replace('·', ', ')
    # 숨 쉬는 자리: 까닭과 이음을 나타내는 말끝, 그리고 '무엇은'
    text = re.sub(r'(\S*(?:있어|해서|어서|이면|으며|하며|지만|꺼워|[은는])) ', lambda m: m[0] if PLAIN.search(m[1]) else m[1] + ', ', text)
    text = re.sub(r'\.\s*\.', '.', re.sub(r'\s+([.,])', r'\1', re.sub(r'\s+', ' ', text))).strip()
    return text if text.endswith('.') else text + '.'

def lines(page=os.path.join(HERE, '../dist/index.html')):
    kit = json.loads(re.search(r'<script type="application/json" id="kit">(.*?)</script>', open(page).read(), re.S)[1])
    return [(k, w['text']) for k, l in kit['words'].items() for w in l]

def tts(d):
    import sherpa_onnx
    f = lambda n: os.path.join(d, n)
    m = sherpa_onnx.OfflineTtsSupertonicModelConfig(duration_predictor=f('duration_predictor.int8.onnx'), text_encoder=f('text_encoder.int8.onnx'), vector_estimator=f('vector_estimator.int8.onnx'), vocoder=f('vocoder.int8.onnx'), tts_json=f('tts.json'), unicode_indexer=f('unicode_indexer.bin'), voice_style=f('voice.bin'))
    return sherpa_onnx.OfflineTts(sherpa_onnx.OfflineTtsConfig(model=sherpa_onnx.OfflineTtsModelConfig(supertonic=m, num_threads=3)))

def ear(d):
    """받아쓰기. 여러 번 읽혀서 글자와 가장 잘 맞는 것을 고른다"""
    import sherpa_onnx
    f = lambda n: glob.glob(os.path.join(d, n))[0]
    return sherpa_onnx.OfflineRecognizer.from_whisper(encoder=f('*encoder.int8.onnx'), decoder=f('*decoder.int8.onnx'), tokens=f('*tokens.txt'), language='ko', task='transcribe', num_threads=3)

def main(model, hear=None):
    import difflib, numpy as np, sherpa_onnx, soundfile as sf
    todo = [(k, t) for k, t in lines() if not os.path.exists(f'{HERE}/{key(t)}.mp3')]
    if not todo: print('모두 있습니다'); return
    t, r = tts(model), ear(hear) if hear else None
    plain = lambda s: re.sub(r'[^가-힣]', '', spoken(s))
    for kind, text in todo:
        best = None
        for i in range(4 if r else 1):
            g = sherpa_onnx.GenerationConfig(); g.sid = 3; g.speed = 1.06; g.num_steps = 16; g.extra = {'lang': 'ko'}
            a = t.generate(spoken(text), g); x = np.array(a.samples, 'f4'); sr = a.sample_rate; score, got = 1, ''
            if r:
                s = r.create_stream(); s.accept_waveform(sr, np.r_[np.zeros(sr // 4, 'f4'), x, np.zeros(sr // 2, 'f4')]); r.decode_stream(s); got = s.result.text; score = difflib.SequenceMatcher(None, plain(text), plain(got)).ratio()
            if best is None or score > best[0]: best = (score, got, x, sr)
        score, got, x, sr = best
        loud = np.sqrt((x ** 2)[abs(x) > .02].mean()); x = np.tanh(x / loud * .13 * 1.0); on = np.flatnonzero(abs(x) > .01); x = x[max(0, on[0] - sr // 50):on[-1] + sr // 8]
        wav = f'{HERE}/.{key(text)}.wav'; sf.write(wav, x, sr)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', wav, '-ac', '1', '-ar', '24000', '-b:a', '40k', f'{HERE}/{key(text)}.mp3'], check=True); os.remove(wav)
        print(kind, key(text), f'{len(x) / sr:.1f}초 {score:.2f}', spoken(text), '|', got, flush=True)

if __name__ == '__main__': main(*sys.argv[1:])
