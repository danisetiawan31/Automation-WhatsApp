import easyocr

# Inisialisasi Reader sekali saat module diimport
reader = easyocr.Reader(['id', 'en'])

def extract_text(file_path: str) -> str:
    try:
        result = reader.readtext(file_path, detail=0)
        return " ".join(result)
    except Exception as e:
        raise Exception(f"Gagal melakukan OCR pada gambar: {e}")
