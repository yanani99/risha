"""Generate tatreez preview images in parallel + compress for prefetch."""

import os
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor, as_completed
from dotenv import load_dotenv
from google import genai
from google.genai import types
from PIL import Image
from io import BytesIO

load_dotenv()

client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])
MODEL = "gemini-3-pro-image-preview"
IMG_DIR = Path("static/img")
IMG_DIR.mkdir(parents=True, exist_ok=True)

PREVIEW_SIZE = (200, 200)
PREVIEW_QUALITY = 78
BRAND_SIZE = (60, 300)
BRAND_QUALITY = 80

FRAME = (
    "Tight square macro photograph of Palestinian tatreez cross-stitch embroidery "
    "filling the entire frame edge to edge. No background visible, no borders, no text, no labels, no watermarks. "
    "Authentic hand-stitched textile texture, sharp focus."
)

REGION_PROMPTS = {
    "ramallah": (
        f"{FRAME} Ramallah style: dense red fallahi cross-stitch on white linen. "
        "Repeating tall palm tree motifs (النخل العالي) in horizontal rows with eight-pointed stars between them. "
        "Bright red and black thread on white fabric. Geometric, symmetric, tightly stitched."
    ),
    "bethlehem": (
        f"{FRAME} Bethlehem style: gold and silver metallic thread couching (tahriri) on dark navy fabric. "
        "Ornate Bethlehem star (نجمة بيت لحم) eight-pointed motif with clock/dome shape (الساعة). "
        "Raised gold and silver silk threads creating luxurious texture on dark ground."
    ),
    "hebron": (
        f"{FRAME} Al-Khalil/Hebron style: dense block-like geometric cross-stitch on thick linen. "
        "Tent of the Pasha motif (خيمة الباشا) — large diamond/tent shapes. "
        "Deep crimson red, forest green, purple, and brown threads. Heavy, dense coverage."
    ),
    "jaffa": (
        f"{FRAME} Yaffa/Jaffa style: brown-toned cross-stitch embroidery on natural linen. "
        "Cypress tree with base motif (السروة مع قاعدة) flanked by orange blossom patterns. "
        "Brown, saddle brown, olive green, tan threads. Organic, coastal feel."
    ),
    "gaza": (
        f"{FRAME} Gaza style: cross-stitch embroidery with open, airy spacing on linen. "
        "Multiple necklace motifs (القلادة) in a repeating pattern — curved V-shapes forming a decorative chain. "
        "Bright red, black, green, white threads. Lighter density than other regions, delicate and vibrant."
    ),
    "beersaba": (
        f"{FRAME} Beer Saba / Negev Bedouin style: dense geometric cross-stitch on dark fabric. "
        "Amulet/talisman motifs (الحُجُب) — triangular protective shapes with stacked triangles and arrow patterns. "
        "Deep blue and dark red threads on dark ground. Bold, angular, tribal, block-like."
    ),
    "quds": (
        f"{FRAME} Jerusalem / Al-Quds style: mixed technique combining cross-stitch and gold couching. "
        "Eight-pointed stars on alternating green and red striped taffeta panels. "
        "Patchwork effect (thob abu qutbeh). Red, gold, green, black threads."
    ),
    "jalil": (
        f"{FRAME} Galilee / Al-Jalil style: bold red and green geometric patterns on cream silk fabric. "
        "Diamond grid with geometric star motifs inside each diamond. "
        "Strong red-green contrast, selective impactful embroidery, quality silk ground visible."
    ),
    "nablus": (
        f"{FRAME} Nablus style: very minimal, sparse Palestinian embroidery on natural linen. "
        "Simple geometric border pattern — small diamond and dot accents along a thin band. "
        "Brown and tan threads only. Restrained, practical, most of the linen ground visible."
    ),
    "lyddramla": (
        f"{FRAME} Lydda and Ramla style: cross-stitch showing repeating wine cup/glass motif "
        "(كأس النبيذ) — stylized goblet shapes in a geometric grid. "
        "Deep red, purple, brown, tan, and black threads on linen. Repeating pattern."
    ),
}

BRAND_PROMPT = (
    "Narrow vertical strip of Palestinian tatreez cross-stitch embroidery bookmark ribbon, "
    "shot straight-on filling the frame completely. Traditional geometric diamond and eight-pointed star motifs "
    "in deep red and black thread on white linen. Tight crop showing only the embroidered ribbon, "
    "no background. 1:5 vertical aspect ratio. Sharp macro photograph."
)


def generate_one(name: str, prompt: str) -> tuple[str, bytes | None]:
    print(f"  -> {name}")
    try:
        response = client.models.generate_content(
            model=MODEL,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_modalities=["IMAGE"],
            ),
        )
        for part in response.candidates[0].content.parts:
            if part.inline_data:
                return (name, part.inline_data.data)
        return (name, None)
    except Exception as e:
        print(f"  Error ({name}): {e}")
        return (name, None)


def compress_preview(raw_bytes: bytes, output_path: Path, size: tuple, quality: int):
    img = Image.open(BytesIO(raw_bytes))
    img = img.convert("RGB")
    img = img.resize(size, Image.LANCZOS)
    img.save(output_path, "JPEG", quality=quality, optimize=True)
    kb = output_path.stat().st_size / 1024
    print(f"  Saved: {output_path} ({kb:.0f} KB)")


def main():
    tasks = {}
    for region_id, prompt in REGION_PROMPTS.items():
        tasks[region_id] = prompt
    tasks["brand-texture"] = BRAND_PROMPT

    print(f"Generating {len(tasks)} images in parallel...")
    results = {}

    with ThreadPoolExecutor(max_workers=5) as pool:
        futures = {pool.submit(generate_one, name, prompt): name for name, prompt in tasks.items()}
        for future in as_completed(futures):
            name, data = future.result()
            results[name] = data
            if data:
                print(f"  <- {name} OK ({len(data) // 1024} KB raw)")
            else:
                print(f"  <- {name} FAILED")

    print("\nCompressing...")
    for name, data in results.items():
        if not data:
            continue
        if name == "brand-texture":
            compress_preview(data, IMG_DIR / "brand-texture.jpg", BRAND_SIZE, BRAND_QUALITY)
        else:
            compress_preview(data, IMG_DIR / f"{name}.jpg", PREVIEW_SIZE, PREVIEW_QUALITY)

    print("\nDone.")


if __name__ == "__main__":
    main()
