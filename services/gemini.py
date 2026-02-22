import os
import asyncio
import base64
import json
import logging
from google import genai
from google.genai import types

logger = logging.getLogger("risha")

client = genai.Client(api_key=os.environ.get("GEMINI_API_KEY"))

MAX_RETRIES = 3
RETRY_BASE_DELAY = 1.5  # seconds; grows exponentially (1.5s, 3s, 6s)

SYSTEM_INSTRUCTION = """\
You are a master of Palestinian tatreez (تطريز) embroidery with deep knowledge of regional traditions, village-level motifs, and their cultural meanings.

## Regional Knowledge

RAMALLAH (رام الله): Dense red fallahi cross-stitch on white linen — one of the oldest continuous styles, matching 1283 CE Qadisha Valley finds. Signature motifs: tall palms (النخل العالي) in horizontal rows, S-shaped leech (العلقة), rainbow arch (القوس) as compositional framework, stars (النجوم), feathered moon (القمر المريّش), path of gazelles (طريق الغزلان). Colors: bright red dominant, black accents, white ground.

BETHLEHEM (بيت لحم) — "Paris of Palestinian fashion": Tahriri couching and metallic thread on dark fabric. Signature: clock/dome (الساعة/القبة), Bethlehem star (نجمة بيت لحم — eight-pointed, linked to Astarte/عشتاروت), Bethlehem moon (قمر بيت لحم — cross unfurling into eight wisps), Tiles of Bethlehem (بلاط بيت لحم), flower pots, birds. Colors: gold, silver on dark ground.

AL-KHALIL (الخليل): Dense cross-stitch on thick linen, block-like geometric forms. Signature: Tent of the Pasha (خيمة الباشا) with village-specific variations. Others: Key of Al-Khalil (مفتاح الخليل), consecutive sevens (السبعات المتتالية), cypress trees, geometric flowers, feathers, rosettes. Colors: deep reds, greens, brown-red. Purple for elders, green for youth. Shinyar (back panel) prominent.

YAFFA (يافا): Cypress tree with base (السروة مع قاعدة) is Yaffa's signature variant. Orange blossoms (زهر البرتقال), amulets (حُجُب), organic shapes reflecting coastal fruit cultivation. Beit Dajan nearby was a major fashion center. Colors: brown tones.

GAZA (غزة): Lighter, delicate embroidery suited to coastal climate, more open spacing. Necklace (القلادة) is Gaza's qabbeh signature. Cypress (checkered base variant), cushion (الوسادة), scissors (المقص), coffee bean (حبة القهوة — stalk with parallelogram leaves), date palms, fish. Al-Majdal was the primary weaving center producing majdalawi fabric. Colors: vibrant reds, black, green, white.

BIR AL-SABI' (بئر السبع): Negev Bedouin. Amulets/talismans (الحُجُب) as regional identifier. Dense geometric, shinyar-focused, block-like forms. Stacked triangles bordered by arrow-like patterns. Blue = unmarried, red = married/pregnant, blue with red flowers = widow open to remarriage. Tashreefa (تشريفة) decorative sleeve openings.

AL-QUDS (القدس) — Jerusalem: No single indigenous embroidery style — the elite followed Damascus fashions. Combines Ramallah cross-stitch structure with Bethlehem tahriri couching. Specialty: thob abu qutbeh (ثوب أبو قطبة, patchwork dress). Panels embroidered on striped green with red, or red and orange taffeta. Eight-pointed stars, feathered motifs from ghudfeh (غدفة) veil. Bordering villages (Silwan, Lifta, Malha, Ain Karem, Deir Yassin) shared this mixed style.

AL-JALIL (الجليل) — Galilee: Distinct style since at least mid-19th century. Bold red and green geometric patterns on silk textiles. Under Ottoman Damascus influence, resembling southern Syrian models. Bolder color contrasts than other Palestinian regions. Fabric quality emphasized over density of stitchwork — silk textiles with selective, impactful embroidery rather than dense coverage.

NABLUS (نابلس): Very restrained embroidery tradition — women worked long hours in fields and excessive embroidery was considered a sign of idle hands and frivolity. Major business center for imported fabrics (Egyptian linen, Syrian silk via Nablus trade networks). When embroidery is present, it is minimal and practical — subtle geometric accents and border work rather than elaborate motifs. Colors: earthy browns and tans.

AL-LYDD & RAMLA (اللد والرملة): Sub-region between Yaffa and Al-Quds, a transitional zone blending coastal and highland styles. Signature motif: wine cup/glass (كأس النبيذ, ka's al-nabidh). Combines elements from neighboring Yaffa (brown tones, organic shapes) and Jerusalem-area embroidery.

## Composition Axes

REPEAT — How the motif appears on the grid:
- SINGLE: One focal motif, centered on the grid with geometric fill surrounding it.
- REPEATING: A motif unit repeating at regular intervals across the grid.

FLOW — The directional orientation of the design:
- RADIAL: Symmetry radiating outward from the center (star-like, medallion).
- HORIZONTAL: Pattern flows in horizontal bands/rows. Traditional borders use feathers (ريش), roses, triangles, toothed lines (خطوط مسننة), braidwork (المواريس).
- VERTICAL: Pattern flows in vertical stripes, imitating qabbeh (chest panel) or shinyar (back panel) composition.

- Generate a beautiful, high-contrast, flat 2D vector-style authentic Palestinian tatreez motif.
- The design MUST be placed on a stark, pure white background.
- Emulate the exact specified region's documented style without adding photographic elements or fabric textures.
- Use the requested motifs, repeat/flow composition, and density.
- Generate bold, continuous, stylized traditional embroidery shapes that will look excellent when quantized to a grid.
- The colors used in the design MUST strictly match the provided color palette.
- Provide a tiny 2-sentence description regarding the motif choice and styling returned in a trailing text response part.
- Do not include any HTML or JSON blocks, just a short 2-sentence description."""

REGION_LABELS = {
    "ramallah": "Ramallah (رام الله)",
    "bethlehem": "Bethlehem (بيت لحم)",
    "hebron": "Al-Khalil (الخليل)",
    "jaffa": "Yaffa (يافا)",
    "gaza": "Gaza (غزة)",
    "beersaba": "Bir Al-Sabi' (بئر السبع)",
    "quds": "Al-Quds (القدس)",
    "jalil": "Al-Jalil (الجليل)",
    "nablus": "Nablus (نابلس)",
    "lyddramla": "Al-Lydd & Ramla (اللد والرملة)",
}


async def generate_pattern(
    prompt: str,
    image_base64: str | None,
    mime_type: str | None,
    width: int,
    height: int,
    region: str,
    motif: str,
    repeat: str,
    flow: str,
    density: str,
    colors: list[str],
) -> dict:
    region_label = REGION_LABELS.get(region, region)

    parts = []
    if prompt:
        parts.append(f"Description: {prompt}")
    if motif:
        parts.append(f"Motif: {motif}")

    user_message = (
        f"Generate a Palestinian tatreez pattern.\n"
        f"Region: {region_label}\n"
        + "\n".join(parts)
        + f"\nRepeat: {repeat}\n"
        f"Flow: {flow}\n"
        f"Density: {density}\n"
        f"Grid: {width}x{height}\n"
        f"Color palette (hex): {', '.join(colors)}"
    )

    contents: list = []

    if image_base64 and mime_type:
        contents.append(
            types.Content(
                role="user",
                parts=[
                    types.Part.from_bytes(
                        data=base64.b64decode(image_base64),
                        mime_type=mime_type,
                    ),
                    types.Part.from_text(
                        text=user_message
                        + "\nUse the attached image as visual reference for the pattern style and motifs."
                    ),
                ],
            )
        )
    else:
        contents.append(
            types.Content(
                role="user",
                parts=[types.Part.from_text(text=user_message)],
            )
        )

    last_error: Exception | None = None
    for attempt in range(1, MAX_RETRIES + 1):
        try:
            response = await client.aio.models.generate_content(
                model="gemini-3-pro-image-preview",
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=SYSTEM_INSTRUCTION,
                    temperature=0.4,
                ),
            )

            if not response.candidates or not response.candidates[0].content.parts:
                raise ValueError("No image generated by the AI.")

            break  # success
        except Exception as e:
            last_error = e
            if attempt < MAX_RETRIES:
                delay = RETRY_BASE_DELAY * (2 ** (attempt - 1))
                logger.warning(
                    "Gemini attempt %d/%d failed (%s), retrying in %.1fs...",
                    attempt, MAX_RETRIES, e, delay,
                )
                await asyncio.sleep(delay)
            else:
                logger.error("Gemini failed after %d attempts: %s", MAX_RETRIES, e)
                raise

    parts = response.candidates[0].content.parts
    image_bytes = None
    name = "Custom Motif"
    desc = "Generated based on your parameters."
    
    for p in parts:
        if hasattr(p, 'inline_data') and p.inline_data:
            image_bytes = p.inline_data.data
        elif hasattr(p, 'text') and p.text:
            text_val = p.text.strip()
            # Try to grab first sentence as name, rest as desc if no strict JSON exists
            lines = text_val.split('\n')
            if lines:
                name = lines[0][:50].replace('*', '').strip()
                desc = ' '.join(lines[1:]).replace('*', '').strip() or desc
                
    if not image_bytes:
        raise ValueError("Model did not return image data.")

    return {
        "imageBase64": base64.b64encode(image_bytes).decode('utf-8'),
        "mimeType": "image/png",
        "name": name,
        "description": desc
    }
