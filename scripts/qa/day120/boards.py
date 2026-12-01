"""Lossless endpoint/contact boards. Never resize the source screenshots."""
import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[3]
out = root / 'output-evidence/ui-v033-v034-runtime/day-120/run-20261019-r1'
src = out / (sys.argv[1] if len(sys.argv) > 1 else 'final-accepted-layout')
dest = out / (sys.argv[2] if len(sys.argv) > 2 else 'visual-boards')
dest.mkdir(exist_ok=False)
font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 15)
families = ['P1-01','P1-02','P1-03','P1-04','P1-06','P1-11','P1-13',
            'P2-02','P2-03','P2-06','P2-07','P2-11','P2-14','P2-15','P2-16',
            'DT-02','DT-06','DT-07','DT-08','DT-09','DT-10']
index = []
for family, state in [(f, s) for f in families for s in ['top', 'end', 'ime']]:
    images = sorted(src.glob(f'{family}-*-{state}.png'))
    if not images:
        continue
    board = Image.new('RGB', (sum(Image.open(p).width + 12 for p in images), 964), '#dedede')
    draw = ImageDraw.Draw(board)
    x = 0
    for p in images:
        im = Image.open(p).convert('RGB')
        board.paste(im, (x, 30))
        draw.text((x+3, 6), p.stem, font=font, fill='black')
        x += im.width + 12
    target = dest / f'{family}-{state}.png'
    board.save(target)
    index.append({'family': family, 'state': state, 'board': target.relative_to(root).as_posix(),
                  'originals': [p.relative_to(root).as_posix() for p in images], 'resized': False})
with (dest / 'index.json').open('x', encoding='utf-8') as f:
    json.dump(index, f, indent=2)
print(json.dumps({'boards': len(index), 'originals': sum(len(b['originals']) for b in index)}))
