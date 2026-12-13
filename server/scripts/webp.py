from PIL import Image
import os
import sys

def optimize_image_for_web(input_path: str, output_path: str, quality: int=80):
  """Converts images to a webp version for better web optimization."""
  img = Image.open(input_path)
  img.save(output_path, 'WEBP', quality=quality, method=6)
  print(f"Converted {input_path} -> {output_path}")
  print(f"Original: {os.path.getsize(input_path)/1024:.1f} KB")
  print(f"WebP: {os.path.getsize(output_path)/1024:.1f} KB")

if __name__ == "__main__":
  img_path, file_ext = sys.argv[1:]
  optimize_image_for_web(img_path, img_path.replace(f'.{file_ext}', '.webp'))
  