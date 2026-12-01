"""Compare exactly the eight old pet goldens changed by the 48dp target fix."""
import json
from pathlib import Path
from PIL import Image, ImageChops, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[3]
out = root / 'output-evidence/ui-v033-v034-runtime/day-120/run-20261019-r1'
dest = out / 'legacy-comparisons'
dest.mkdir(exist_ok=False)
files = ([f'mobile/test/visual/goldens/day18/p1-06-pet-form-{s}.png'
          for s in ['320x568', '360x844', '390x844', '412x915', '430x932']]
         + [f'mobile/test/visual/goldens/day91/dt-02-pet-edit-{s}.png'
            for s in ['360x800', '390x844', '430x932']])
font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 15)
rows = []
for file in files:
    before = out / 'before' / file
    after = root / file
    a, b = Image.open(before).convert('RGB'), Image.open(after).convert('RGB')
    assert a.size == b.size
    diff = ImageChops.difference(a, b)
    pixels = sum(1 for p in diff.getdata() if p != (0, 0, 0))
    board = Image.new('RGB', (2 * a.width + 24, a.height + 30), '#dedede')
    board.paste(a, (0, 30))
    board.paste(b, (a.width + 24, 30))
    draw = ImageDraw.Draw(board)
    draw.text((3, 6), 'BEFORE - 40dp hit target', font=font, fill='black')
    draw.text((a.width + 27, 6), 'AFTER - 48dp padded hit target', font=font, fill='black')
    target = dest / Path(file).name
    board.save(target)
    rows.append({'before': before.relative_to(root).as_posix(), 'after': file,
                 'board': target.relative_to(root).as_posix(), 'resized': False,
                 'width': a.width, 'height': a.height, 'changed_pixels': pixels,
                 'changed_percent': pixels * 100 / (a.width * a.height)})
with (dest / 'index.json').open('x', encoding='utf-8') as f:
    json.dump(rows, f, indent=2)
print(json.dumps({'comparisons': len(rows), 'changed_percent': [r['changed_percent'] for r in rows]}))
