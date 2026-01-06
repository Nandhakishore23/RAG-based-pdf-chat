import os
from google import genai

# New Key provided by user
os.environ["GEMINI_API_KEY"] = "AIzaSyDWF0v2n0re1r6uc-XYdTHzBo__ek2O3ys"
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

print("Listing models for NEW KEY...")
try:
    for m in client.models.list(config={"page_size": 100}):
        if "gemini" in m.name.lower():
            print(f"Model: {m.name}")
except Exception as e:
    print(f"Error listing models: {e}")
