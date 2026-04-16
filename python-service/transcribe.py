import whisper

# Load model saat module diimport — inisialisasi sekali
model = whisper.load_model("small")

def transcribe_audio(file_path: str) -> str:
    try:
        result = model.transcribe(file_path)
        return result["text"]
    except Exception as e:
        raise Exception(f"Gagal melakukan transkripsi audio: {e}")
