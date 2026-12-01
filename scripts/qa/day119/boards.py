"""Lossless UI QA boards; originals remain at native pixel size."""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[3]
out = root / 'output-evidence/ui-v033-v034-runtime/day-119/run-20261019-r1'
src, dest = out / 'final-accepted-layout', out / 'visual-boards'
dest.mkdir(exist_ok=True)
font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 16)
groups = {f'{f}-{suffix}': [src / f'{f}-{s}-{suffix}.png' for s in ['360x800', '390x844', '430x932']]
          for f in ['DT-01', 'DT-03', 'DT-04', 'DT-05'] for suffix in ['top', 'end']}
for f, suffix in [('DT-01', 'long-end'), ('DT-03', 'dynamic-end'), ('DT-04', 'recollapsed'), ('DT-05', 'long-selected')]:
    groups[f'{f}-{suffix}'] = [src / f'{f}-{s}-{suffix}.png' for s in ['360x800', '390x844', '430x932']]
index = []
for name, files in groups.items():
    board = Image.new('RGB', (1240, 970), '#d8d8d8')
    draw = ImageDraw.Draw(board)
    x = 0
    for p in files:
        im = Image.open(p).convert('RGB')
        board.paste(im, (x, 30))
        draw.text((x+4, 5), p.stem, font=font, fill='black')
        x += im.width + 20
    target = dest / (name + '.png')
    if target.exists():
        raise RuntimeError('Immutable board exists')
    board.save(target)
    index.append({'board': target.relative_to(root).as_posix(), 'originals': [p.relative_to(root).as_posix() for p in files], 'resized': False})
with (dest / 'index.json').open('x', encoding='utf-8') as f:
    json.dump(index, f, indent=2)
print(json.dumps({'boards': len(index), 'originals': sum(len(b['originals']) for b in index)}))
