import io
import fitz  # PyMuPDF
import docx
from typing import Tuple

VISION_SUPPORTED_MODELS = {
    "openai/gpt-4o",
    "openai/gpt-4o-mini",
    "anthropic/claude-3-5-sonnet-20241022",
    "gemini/gemini-1.5-pro",
    "gemini/gemini-1.5-flash",
    "openrouter/google/gemini-2.0-flash-lite-001"
}

def is_vision_supported_model(model_name: str) -> bool:
    """
    Checks if the selected model supports image/vision payloads.
    """
    clean_model = (model_name or "").strip().lower()
    for vision_model in VISION_SUPPORTED_MODELS:
        if vision_model in clean_model or clean_model in vision_model:
            return True
    return False

def is_image_file(file_name: str, mime_type: str) -> bool:
    """
    Determines if a file is an image based on file extension or MIME type.
    """
    lower_name = (file_name or "").lower()
    lower_mime = (mime_type or "").lower()
    
    if lower_mime.startswith("image/"):
        return True
    if any(lower_name.endswith(ext) for ext in [".png", ".jpg", ".jpeg", ".webp", ".gif", ".bmp"]):
        return True
    return False

def extract_text_from_file(file_bytes: bytes, file_name: str, mime_type: str) -> str:
    """
    Extracts plain text content from PDF, Word (.docx), or Text files.
    - PDF: PyMuPDF (fitz)
    - Word (.docx): python-docx
    - Text/Markdown/CSV/JSON: UTF-8 decoder
    """
    lower_name = (file_name or "").lower()
    lower_mime = (mime_type or "").lower()

    # 1. PDF File Processing via PyMuPDF
    if lower_name.endswith(".pdf") or "pdf" in lower_mime:
        try:
            doc = fitz.open(stream=file_bytes, filetype="pdf")
            text_pages = []
            for page_num in range(len(doc)):
                page = doc.load_page(page_num)
                text_pages.append(page.get_text("text"))
            return "\n".join(text_pages).strip()
        except Exception as e:
            return f"[Error extracting PDF text: {str(e)}]"

    # 2. Word Document (.docx) Processing via python-docx
    if lower_name.endswith(".docx") or lower_name.endswith(".doc") or "word" in lower_mime:
        try:
            doc_file = io.BytesIO(file_bytes)
            document = docx.Document(doc_file)
            full_text = []
            for para in document.paragraphs:
                if para.text:
                    full_text.append(para.text)
            for table in document.tables:
                for row in table.rows:
                    row_text = [cell.text.strip() for cell in row.cells if cell.text.strip()]
                    if row_text:
                        full_text.append(" | ".join(row_text))
            return "\n".join(full_text).strip()
        except Exception as e:
            return f"[Error extracting Word document text: {str(e)}]"

    # 3. Plain Text / Markdown / CSV / JSON / Log Files
    try:
        return file_bytes.decode("utf-8", errors="ignore").strip()
    except Exception as e:
        return f"[Error decoding text file: {str(e)}]"
