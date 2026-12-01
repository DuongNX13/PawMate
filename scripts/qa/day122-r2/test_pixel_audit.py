import unittest
from PIL import Image, ImageDraw
from pixel_audit import inspect

class CaptureGuardTest(unittest.TestCase):
    def test_black_rejected(self):
        with self.assertRaisesRegex(ValueError, 'BLANK'):
            inspect(Image.new('RGB', (1170, 2532), 'black'))

    def test_white_rejected(self):
        with self.assertRaisesRegex(ValueError, 'BLANK'):
            inspect(Image.new('RGB', (1170, 2532), 'white'))

    def test_diverse_image_keeps_visual_review_required(self):
        image = Image.new('RGB', (128, 256), 'white')
        draw = ImageDraw.Draw(image)
        for n in range(32):
            draw.rectangle((0, n * 8, 127, n * 8 + 7), fill=(n * 8, 255 - n * 8, n * 3))
        self.assertEqual(inspect(image)['semantic_visual_review'], 'REQUIRED')

if __name__ == '__main__':
    unittest.main()
