"""A blank-frame guard, not a substitute for semantic visual review."""
import hashlib
import json
import sys
from pathlib import Path
from PIL import Image, ImageStat

def inspect(image):
    rgb = image.convert('RGB')
    std = ImageStat.Stat(rgb).stddev
    colors = rgb.resize((128, 256)).getcolors(32768)
    count = len(colors) if colors is not None else 32769
    if max(std) <= 2 or count < 16:
        raise ValueError('BLANK_OR_NEAR_UNIFORM_CAPTURE')
    return {'size': list(rgb.size), 'channel_stddev': std, 'sample_color_count': count,
            'blank_guard': 'PASS', 'semantic_visual_review': 'REQUIRED'}

if __name__ == '__main__':
    root = Path(sys.argv[1])
    result = []
    for path in sorted(root.glob('host-*/*.png')):
        with Image.open(path) as image:
            row = inspect(image)
        row.update(path=str(path.relative_to(root)), bytes=path.stat().st_size,
                   sha256=hashlib.sha256(path.read_bytes()).hexdigest())
        result.append(row)
    if not result:
        raise ValueError('NO_CAPTURES')
    with (root / 'pixel-audit.json').open('x', encoding='utf8') as out:
        json.dump({'rows': result, 'captures': len(result), 'scope': 'BLANK_GUARD_NOT_VISUAL_ACCEPTANCE'}, out, indent=2)
    print(json.dumps({'captures': len(result), 'blank_guard': 'PASS', 'visual_acceptance': False}))
