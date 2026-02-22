import os
import asyncio
from dotenv import load_dotenv
load_dotenv()
from google import genai

async def test():
    client = genai.Client()
    try:
        response = await client.aio.models.generate_content(
            model="gemini-3-pro-image-preview",
            contents="Generate a single colored square"
        )
        print("Response received.")
        if response.candidates and response.candidates[0].content.parts:
            part = response.candidates[0].content.parts[0]
            if hasattr(part, 'inline_data') and part.inline_data:
                print("Got inline data.")
                print(len(part.inline_data.data))
                with open("test.png", "wb") as f:
                    f.write(part.inline_data.data)
            elif hasattr(part, 'text') and part.text:
                print("Got text:", part.text)
            elif hasattr(part, 'executable_code'):
                print("executable code")
            else:
                print("Got unknown part:", part)
        else:
            print(response.candidates[0].content)
    except Exception as e:
        print("Error:", e)

if __name__ == "__main__":
    asyncio.run(test())
