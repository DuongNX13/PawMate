"""Lossless QA sheets for scroll endings and simulated IME; never resizes."""
from pathlib import Path
import json
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[3]
out = root / 'output-evidence/ui-v033-v034-runtime/day-118/run-20261019-r1'
src = out / 'final-accepted-layout'
dest = out / 'risk-boards-accepted'
dest.mkdir(exist_ok=True)
font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 16)
families = json.loads((out / 'baseline.json').read_text())['families']
groups = {f+'-end': sorted(src.glob(f+'-*x*-end.png')) for f in families}
for f in ['P2-08', 'P2-12']:
    groups[f+'-IME'] = sorted(src.glob(f+'-*-IME.png'))
groups['P1-05-dynamic'] = sorted(src.glob('P1-05-*-dynamic-end.png'))
index = []
for key, files in groups.items():
    if not files:
        continue
    sheet = Image.new('RGB', (1220, 970), '#d8d8d8')
    draw = ImageDraw.Draw(sheet)
    x = 0
    for p in files:
        im = Image.open(p).convert('RGB')
        sheet.paste(im, (x, 30))
        draw.text((x+5, 5), p.stem, font=font, fill='black')
        x += im.width+20
    target = dest / (key+'.png')
    if target.exists():
        raise RuntimeError('Immutable board exists: '+str(target))
    sheet.save(target)
    index.append({'board': target.relative_to(root).as_posix(), 'originals': [p.relative_to(root).as_posix() for p in files], 'resized': False})
with (dest / 'index.json').open('x', encoding='utf-8') as f:
    json.dump(index, f, indent=2)
print(json.dumps({'boards':len(index), 'originals':sum(len(x['originals']) for x in index)}))
