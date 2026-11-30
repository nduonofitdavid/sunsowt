"""Recursively minify HTML files into single lines."""
import os
import sys
from minify_html import minify

def format_document(directory: str) -> None:
  with os.scandir(directory) as entries:
    for entry in entries:
      if entry.is_symlink():
        continue

      if entry.is_dir():
        format_document(entry.path)
      elif entry.is_file() and entry.name.lower().endswith(".html"):
        with open(entry.path, encoding="utf-8") as file:
          html = file.read()

        minified = minify(html, keep_closing_tags=True, keep_html_and_head_opening_tags=True)
        one_line = minified.replace("\n", " ").replace("\r", " ")
        with open(entry.path, "w", encoding="utf-8") as file:
          file.write(one_line)

def main() -> None:
  if len(sys.argv) != 2:
    raise SystemExit(f"Usage: {os.path.basename(sys.argv[0])} DIRECTORY")

  directory = sys.argv[1]
  if not os.path.isdir(directory):
    raise SystemExit(f"Directory does not exist: {directory}")
  format_document(directory)

if __name__ == "__main__":
  main()