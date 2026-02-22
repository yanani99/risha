import os
from dotenv import load_dotenv
load_dotenv()
from google import genai
client = genai.Client()
print("Starting...")
for m in client.models.list():
    if "image" in m.name.lower() or "gemini-3" in m.name.lower():
        print(m.name, m.supported_actions)
