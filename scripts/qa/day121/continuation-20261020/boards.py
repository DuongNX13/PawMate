"""Lossless original-resolution review boards, never scaled."""
import json
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

root = Path(__file__).resolve().parents[4]
out = root / 'output-evidence/ui-v033-v034-runtime/day-121/closure-20261020-r2'
dest = out / 'review-boards'
dest.mkdir(exist_ok=False)
font = ImageFont.truetype('C:/Windows/Fonts/arial.ttf', 13)
files = sorted((out/'final-captures').glob('*.png'))
legacy = ['mobile/test/visual/goldens/day100/dt-04-rescue-expanded-text2-320x568.png',
          'mobile/test/visual/goldens/day101/dt-05-selected-320x568-text2.png']
files += [p for name in legacy for p in [out/'before'/name, root/name]]
index = []
for start in range(0,len(files),4):
    group=files[start:start+4]
    ims=[Image.open(p).convert('RGB') for p in group]
    board=Image.new('RGB',(sum(i.width+12 for i in ims),max(i.height for i in ims)+32),'#dedede')
    draw=ImageDraw.Draw(board)
    x=0
    for p,im in zip(group,ims):
        board.paste(im,(x,32))
        draw.text((x+2,7),('BEFORE ' if '/before/' in p.as_posix() else '')+p.stem,fill='black',font=font)
        x+=im.width+12
    target=dest/f'board-{start//4+1:02}.png'
    board.save(target)
    index.append({'board':target.relative_to(root).as_posix(),'resized':False,'originals':[p.relative_to(root).as_posix() for p in group]})
(dest/'index.json').write_text(json.dumps(index,indent=2),encoding='utf-8')
print(json.dumps({'originals':len(files),'boards':len(index),'resized':False}))
