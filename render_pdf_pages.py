"""
render_pdf_pages.py — render each page of a PDF to a PNG image
Usage: python render_pdf_pages.py "path/to/file.pdf" output_dir
"""
import sys, os, fitz  # fitz = PyMuPDF

pdf_path = sys.argv[1]
out_dir = sys.argv[2]
os.makedirs(out_dir, exist_ok=True)

doc = fitz.open(pdf_path)
for i, page in enumerate(doc):
    mat = fitz.Matrix(1.5, 1.5)  # 1.5x zoom = ~108 DPI, fewer tokens while still readable
    pix = page.get_pixmap(matrix=mat)
    out_path = os.path.join(out_dir, f"page_{i:03d}.png")
    pix.save(out_path)

print(f"Rendered {len(doc)} pages to {out_dir}")
