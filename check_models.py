import os
from google import genai

os.environ["GEMINI_API_KEY"] = "AIzaSyB9d1j7irOkYRs9ww1hRHdtvkfnb5Z5KKs"
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

print("Listing FLASH models...")
try:
    for m in client.models.list(config={"page_size": 100}):
        if "flash" in m.name.lower():
            print(f"Model: {m.name}")
except Exception as e:
    print(f"Error listing models: {e}")
