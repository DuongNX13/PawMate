"""QA-only thumbnails; original PNGs remain immutable acceptance evidence."""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[3]
out = root / 'output-evidence/ui-v033-v034-runtime/day-116/closure-20261019-r23'
images = []
for receipt in sorted(out.glob('fresh-*-r23.result.json')):
    if json.loads(receipt.read_text(encoding='utf-8-sig'))['exit_code'] != 0:
        continue
    folder = out / receipt.name.removesuffix('.result.json')
    images.extend(sorted(folder.glob('*.png')))
dest = out / 'contact-sheets'
dest.mkdir(exist_ok=True)
font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 12)
index = []
for start in range(0, len(images), 48):
    page = Image.new('RGB', (8 * 180, 6 * 354), '#d6d6d6')
    draw = ImageDraw.Draw(page)
    group = images[start:start+48]
    for i, p in enumerate(group):
        im = Image.open(p).convert('RGB')
        im.thumbnail((174, 316))
        x, y = (i % 8)*180, (i // 8)*354
        page.paste(im, (x+(180-im.width)//2, y))
        label = p.stem
        draw.text((x+2,y+318), label[:25], font=font, fill='black')
        draw.text((x+2,y+333), label[25:50], font=font, fill='black')
    name = f'contact-{start//48+1:02}.png'
    target = dest / name
    if target.exists():
        raise RuntimeError(f'Immutable output already exists: {target}')
    page.save(target)
    index.append({'sheet': target.relative_to(root).as_posix(),
                  'originals': [p.relative_to(root).as_posix() for p in group]})
with (dest/'index.json').open('x',encoding='utf-8') as f:
    json.dump(index,f,indent=2)
print(json.dumps({'sheets':len(index),'originals':len(images)}))
