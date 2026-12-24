"""
Create a circular llama icon for the AI assistant button.
Crops the llama to a square, adds a colored background, saves as PNG.
"""
from PIL import Image, ImageDraw
import os

src = r'E:\workspace\trademl\ask-ai-llama.png'
out = r'C:\AllamlSAT\public\llama-icon.png'

img = Image.open(src).convert('RGBA')
w, h = img.size
print(f'Original: {w}x{h}')

# The llama is tall (1076) and narrower (992)
# Crop to a square centered on the llama's head/body
# Take the top 992x992 portion (head + body, skip bottom)
size = min(w, h)
# Center horizontally, take from top (head is at top)
left = (w - size) // 2
top = 0
crop = img.crop((left, top, left + size, top + size))

# Create output: 128x128 with accent blue background circle
out_size = 128
result = Image.new('RGBA', (out_size, out_size), (0, 0, 0, 0))

# Draw filled circle background (#4f8ef7 = accent blue)
bg = Image.new('RGBA', (out_size, out_size), (0, 0, 0, 0))
draw = ImageDraw.Draw(bg)
draw.ellipse([0, 0, out_size-1, out_size-1], fill=(79, 142, 247, 255))
result = Image.alpha_composite(result, bg)

# Resize llama to fit inside circle with padding
pad = 8
llama_size = out_size - pad * 2
llama = crop.resize((llama_size, llama_size), Image.LANCZOS)

# Paste llama centered
result.paste(llama, (pad, pad), llama)

result.save(out, 'PNG')
print(f'Saved: {out}')
print(f'Size: {result.size}')
