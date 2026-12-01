# Giọng đọc: VieNeu v3 Turbo nhân bản mẫu Hải Đăng (cùng giọng các video giới thiệu). Dùng: python tts.py
import json, os, subprocess
from vieneu import Vieneu
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
lines = json.load(open(os.path.join(root, 'voice-script.json'), encoding='utf8'))
ref = os.path.join(os.path.dirname(root), 'video-gioi-thieu', 'assets', 'ref', 'hai-dang-ref.wav')
os.makedirs(os.path.join(root, 'voice'), exist_ok=True)
t = Vieneu()
TEMPO = float(os.environ.get('EH_TEMPO', '1.08'))
for l in reversed(lines):
    out = os.path.join(root, 'voice', l['id'] + '.wav')
    if os.path.exists(out) or os.path.exists(out + '.raw.wav'): continue
    raw = out + '.raw.wav'
    audio = t.infer(l['text'], ref_audio=ref, temperature=1.0); t.save(audio, raw)
    af = f"atempo={TEMPO},highpass=f=80,acompressor=threshold=-20dB:ratio=3:attack=5:release=80:makeup=3,equalizer=f=3000:t=q:w=1.2:g=2,loudnorm=I=-16:TP=-1.5:LRA=7"
    subprocess.run(['C:/ffmpeg/ffmpeg.exe', '-y', '-v', 'error', '-i', raw, '-filter:a', af, '-ar', '48000', out], check=True)
    os.remove(raw); print('OK', l['id'], flush=True)
