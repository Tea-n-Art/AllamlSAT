"""
ocr_pdfs.py — OCR all Bluebook PDFs to text files using Tesseract (local, no API, no rate limits)
Usage: python ocr_pdfs.py
Output: ocr_text/Digital SAT BBPT#1 Math.txt, etc.
"""
import os, sys, glob, fitz, pytesseract
from PIL import Image
import io

pytesseract.pytesseract.tesseract_cmd = r'C:\Program Files\Tesseract-OCR\tesseract.exe'

DATA_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_DIR = os.path.join(DATA_DIR, 'ocr_text')
os.makedirs(OUT_DIR, exist_ok=True)

pdfs = sorted(glob.glob(os.path.join(DATA_DIR, 'Digital SAT BBPT*.pdf')) +
              glob.glob(os.path.join(DATA_DIR, '*answers*.pdf')) +
              glob.glob(os.path.join(DATA_DIR, '*scoring*.pdf')))

for pdf_path in pdfs:
    name = os.path.splitext(os.path.basename(pdf_path))[0]
    out_path = os.path.join(OUT_DIR, name + '.txt')
    if os.path.exists(out_path):
        print(f'Skipping (done): {name}')
        continue
    print(f'OCR: {name}', flush=True)
    doc = fitz.open(pdf_path)
    pages_text = []
    for i, page in enumerate(doc):
        mat = fitz.Matrix(2, 2)
        pix = page.get_pixmap(matrix=mat)
        img = Image.open(io.BytesIO(pix.tobytes('png')))
        text = pytesseract.image_to_string(img, config='--psm 6')
        pages_text.append(f'--- PAGE {i} ---\n{text}')
        print(f'  page {i}/{len(doc)-1}', end='\r', flush=True)
    full_text = '\n'.join(pages_text)
    with open(out_path, 'w', encoding='utf-8') as f:
        f.write(full_text)
    print(f'  -> {len(pages_text)} pages -> {out_path}')

print('\nDone. All PDFs OCR\'d to ocr_text/')
