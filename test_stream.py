import os
from google import genai

os.environ["GEMINI_API_KEY"] = "AIzaSyDWF0v2n0re1r6uc-XYdTHzBo__ek2O3ys"
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

print("Testing streaming...")
try:
    # Try using generate_content with stream=True
    response = client.models.generate_content(
        model="gemini-flash-lite-latest",
        contents="Hello",
        config={"response_mime_type": "text/plain"}
    )
    print("Normal response type:", type(response))
    
    # Try implicit streaming? No, usually explicit.
    # Try generate_content_stream if exists
    if hasattr(client.models, 'generate_content_stream'):
        print("Has generate_content_stream method")
        for chunk in client.models.generate_content_stream(model="gemini-flash-lite-latest", contents="Count to 3"):
            print("Chunk:", chunk.text)
    else:
        print("No generate_content_stream method found. Trying stream=True arg...")
        # Try stream=True?
        try:
             # Some SDKs use stream=True
             # But the new google-genai might differ.
             pass 
        except:
             pass

except Exception as e:
    print(f"Error: {e}")
