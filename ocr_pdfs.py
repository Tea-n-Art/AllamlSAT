"""
ocr_pdfs.py — OCR all Bluebook PDFs to text files using Tesseract
For two-column pages (RW): splits into left (passage) and right (question) halves
Usage: python ocr_pdfs.py
Output: ocr_text/*.txt
"""
import os, sys, glob, fitz, pytesseract
from PIL import Image
import io

pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'

DATA_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(DATA_DIR, 'ocr_text')
os.makedirs(OUT_DIR, exist_ok=True)

pdfs = sorted(
    glob.glob(os.path.join(DATA_DIR, 'Digital SAT BBPT*.pdf')) +
    glob.glob(os.path.join(DATA_DIR, '*answers*.pdf')) +
    glob.glob(os.path.join(DATA_DIR, '*scoring*.pdf'))
)

def ocr_image(img, psm=6):
    return pytesseract.image_to_string(img, config=f'--psm {psm}')

for pdf_path in pdfs:
    name = os.path.splitext(os.path.basename(pdf_path))[0]
    out_path = os.path.join(OUT_DIR, name + '.txt')
    if os.path.exists(out_path):
        print(f'Skipping (done): {name}')
        continue
    print(f'OCR: {name}', flush=True)

    is_rw = 'R&W' in name or 'reading' in name.lower() or 'writing' in name.lower()
    is_answers = 'answers' in name.lower() or 'scoring' in name.lower()

    doc = fitz.open(pdf_path)
    pages_text = []

    for i, page in enumerate(doc):
        mat = fitz.Matrix(2, 2)
        pix = page.get_pixmap(matrix=mat)
        img = Image.open(io.BytesIO(pix.tobytes('png')))
        w, h = img.size

        if is_rw and not is_answers:
            # Two-column layout: passage on left ~45%, question on right ~55%
            # Bluebook uses roughly 45/55 split
            mid = int(w * 0.38)  # Bluebook column gap is at ~37-38% of page width
            # Crop top 18% to remove Bluebook toolbar (Section header, timer, etc.)
            top_crop = int(h * 0.18)
            left_img = img.crop((0, top_crop, mid, h))
            right_img = img.crop((mid, top_crop, w, h))
            left_text = ocr_image(left_img, psm=6)
            right_text = ocr_image(right_img, psm=6)
            page_text = f'--- LEFT ---\n{left_text}\n--- RIGHT ---\n{right_text}'
        else:
            # Single column (Math, answer keys) - crop top 18% to remove toolbar
            top_crop = int(h * 0.18)
            cropped = img.crop((0, top_crop, w, h))
            page_text = ocr_image(cropped, psm=6)

        pages_text.append(f'--- PAGE {i} ---\n{page_text}')
        print(f'  page {i}/{len(doc)-1}', end='\r', flush=True)

    full_text = '\n'.join(pages_text)
    with open(out_path, 'w', encoding='utf-8') as f:
        f.write(full_text)
    print(f'  -> {len(pages_text)} pages -> {out_path}')

print("\nDone. All PDFs OCR'd to ocr_text/")
