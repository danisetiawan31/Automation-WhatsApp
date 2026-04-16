import os
import tempfile
import traceback
from fastapi import FastAPI, UploadFile, HTTPException
from transcribe import transcribe_audio
from ocr import extract_text

app = FastAPI()

@app.post("/transcribe")
async def transcribe(file: UploadFile):
    suffix = os.path.splitext(file.filename)[1] if file.filename else ""
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp_file:
        tmp_path = tmp_file.name

    try:
        contents = await file.read()
        with open(tmp_path, "wb") as f:
            f.write(contents)

        text = transcribe_audio(tmp_path)
        return {"text": text}
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


@app.post("/ocr")
async def ocr(file: UploadFile):
    suffix = os.path.splitext(file.filename)[1] if file.filename else ""
    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp_file:
        tmp_path = tmp_file.name

    try:
        contents = await file.read()
        with open(tmp_path, "wb") as f:
            f.write(contents)

        text = extract_text(tmp_path)
        return {"text": text}
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=5000)
