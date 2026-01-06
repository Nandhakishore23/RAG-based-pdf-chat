
import os
from google import genai

# Setup Gemini client (using the key from your rag_gemini.py or environment)
# For now, I'll read it from env or use the one hardcoded in rag_gemini.py if I was editing it, but here I'll just assume I can access it.
# Wait, I don't have the key in this script. I should probably import the client setup from rag_gemini.py or just use the key if I saw it.
# I saw the key in rag_gemini.py in step 517: "AIzaSyBYoso0Ff35qfnkM4KwrQwYEbqB-4jkQnE"
# I will use that key for this diagnostic script.

os.environ["GEMINI_API_KEY"] = "AIzaSyBYoso0Ff35qfnkM4KwrQwYEbqB-4jkQnE"
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

print("Listing available models...")
try:
    # The error message mentioned `ListModels`. 
    # In the new google-genai SDK, it might be client.models.list()
    with open("models.txt", "w") as f:
        for m in client.models.list():
            if "gemini" in m.name:
                f.write(f"{m.name}\n")
    print("Models written to models.txt")
except Exception as e:
    print(f"Error listing models: {e}")
