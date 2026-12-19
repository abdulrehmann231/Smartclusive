import html
import re
import unicodedata
import urllib.parse


# Public-domain ASL alphabet illustrations (Wikimedia Commons "Sign_language_X.svg"),
# shipped locally in backend/static/asl/letters and frontend/public/mock/asl/letters.
# They used to be hotlinked from commons.wikimedia.org, which some networks block.
# See: https://commons.wikimedia.org/wiki/Category:American_Sign_Language_fingerspelling


def svg_data_uri(label: str, emoji: str, hue: int = 199) -> str:
    """Return a data-URI SVG card matching the frontend mock image style."""
    # Long phrases ("Line up for the flag ceremony") get a smaller caption so they fit.
    size = 26 if len(label) <= 18 else max(12, int(26 * 18 / len(label)))
    svg = (
        f"<svg xmlns='http://www.w3.org/2000/svg' width='320' height='200'>"
        f"<rect width='320' height='200' fill='hsl({hue},70%,92%)'/>"
        f"<text x='160' y='96' font-size='72' text-anchor='middle'>{emoji}</text>"
        f"<text x='160' y='160' font-size='{size}' font-family='Segoe UI, sans-serif' "
        f"font-weight='700' fill='hsl({hue},45%,35%)' text-anchor='middle'>{html.escape(label)}</text>"
        f"</svg>"
    )
    return "data:image/svg+xml;utf8," + urllib.parse.quote(svg)


def asl_reference_image(char: str) -> str:
    """Return an ASL fingerspelling reference image for a letter or digit."""
    # Letters A–Z use public-domain illustrations shipped in backend/static.
    if "A" <= char <= "Z":
        return f"/mock/asl/letters/{char}.svg"
    # Digits 0–9 use real ASL number reference images shipped in backend/static.
    # 0 is the Gallaudet alphabet zero SVG; 1–9 are public-domain Wikimedia photos.
    if "0" <= char <= "9":
        ext = "svg" if char == "0" else "jpg"
        return f"/mock/asl/numbers/{char}.{ext}"
    # Fallback for any other character.
    hue = (ord(char) * 17) % 360
    return svg_data_uri(char, "🤟", hue)


def word_image(english: str, emoji: str, hue: int) -> str:
    return svg_data_uri(english, emoji, hue)


def spelled(word: str) -> str:
    """The letters and digits to fingerspell: accents dropped ("café" -> "CAFE")."""
    plain = unicodedata.normalize("NFKD", word).encode("ascii", "ignore").decode()
    return re.sub(r"[^A-Z0-9]", "", plain.upper())


def fingerspelling_for(word: str) -> dict:
    clean = spelled(word)
    return {
        "word": clean,
        "letters": [
            {"letter": ch, "image": asl_reference_image(ch)}
            for ch in clean
        ],
    }
