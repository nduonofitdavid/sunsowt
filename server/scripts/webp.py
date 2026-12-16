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
  path, file_ext, is_folder = sys.argv[1:]
  if int(is_folder) == 0: optimize_image_for_web(path, path.replace(f'.{file_ext}', '.webp'))
  else:
    for file in os.scandir(path):
      if file.is_dir(): continue
      if file.name.endswith(file_ext): optimize_image_for_web(file.path, file.path.replace(f'.{file_ext}', '.webp'))

# How to use 
# For single file: python3 webp.py file_path file_ext 0
# For a directory: python3 webp.py file_path file_ext 1
