"""QA comparison boards, lossless: all three source PNGs kept at native size."""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[3]
out = root / 'output-evidence/ui-v033-v034-runtime/day-118/run-20261019-r1'
families = json.loads((out / 'baseline.json').read_text())['families']
dest = out / 'visual-boards-accepted'
dest.mkdir(exist_ok=True)
font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 16)
index = []
for family in families:
    originals = [out / 'final-accepted-layout' / f'{family}-{size}-top.png'
                 for size in ['360x800', '390x844', '430x932']]
    page = Image.new('RGB', (1220, 970), '#d8d8d8')
    draw = ImageDraw.Draw(page)
    x = 0
    for p in originals:
        im = Image.open(p).convert('RGB')
        page.paste(im, (x, 30))
        draw.text((x+5, 5), p.stem, font=font, fill='black')
        x += im.width+20
    target = dest / f'{family}.png'
    if target.exists():
        raise RuntimeError(f'Immutable board exists: {target}')
    page.save(target)
    index.append({'board': target.relative_to(root).as_posix(),
                  'originals': [p.relative_to(root).as_posix() for p in originals],
                  'resized': False})
with (dest / 'index.json').open('x', encoding='utf-8') as f:
    json.dump(index, f, indent=2)
print(json.dumps({'boards': len(index), 'native_size_originals': len(index)*3}))
