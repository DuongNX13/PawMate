"""Lossless review boards; screenshots remain at their original pixel size."""
import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[3]
out = root / 'output-evidence/ui-v033-v034-runtime/day-121/run-20261019-r1'
source = out / (sys.argv[1] if len(sys.argv)>1 else 'accepted-critical-candidates')
dest = out / (sys.argv[2] if len(sys.argv)>2 else 'visual-boards')
dest.mkdir(exist_ok=False)
font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 13)
files = sorted(source.glob('*.png'))
index = []
for start in range(0, len(files), 4):
    group = files[start:start+4]
    originals = [Image.open(p).convert('RGB') for p in group]
    board = Image.new('RGB', (sum(i.width+12 for i in originals), max(i.height for i in originals)+30), '#dedede')
    draw = ImageDraw.Draw(board)
    x = 0
    for p, im in zip(group, originals):
        board.paste(im, (x, 30))
        draw.text((x+2, 7), p.stem, fill='black', font=font)
        x += im.width+12
    target = dest / f'board-{start//4+1:02}.png'
    board.save(target)
    index.append({'board': target.relative_to(root).as_posix(), 'resized': False,
                  'originals': [p.relative_to(root).as_posix() for p in group]})
with (dest/'index.json').open('x', encoding='utf-8') as f:
    json.dump(index, f, indent=2)
print(json.dumps({'originals': len(files), 'boards': len(index), 'resized': False}))
