"""CIVASAN 브랜드 이미지 생성기. 실행: python3 app/scripts/make_brand.py
Pillow와 Inter Display 폰트(/usr/share/fonts/opentype/inter)가 필요해요."""
import math, os
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.join(os.path.dirname(__file__), "..", "assets")
FONT = "/usr/share/fonts/opentype/inter/InterDisplay-Light.otf"
INK = (17, 17, 17); PAPER = (247, 246, 243); WHITE = (255, 255, 255)

def symbol(size, fg, scale=0.6):
    """열린 원(C)과 그 틈에 놓인 물방울 점."""
    S = size * 4
    im = Image.new("RGBA", (S, S), (0, 0, 0, 0)); d = ImageDraw.Draw(im)
    r = S * scale / 2; cx = cy = S / 2; t = r * 0.11
    d.arc([cx - r, cy - r, cx + r, cy + r], start=40, end=320, fill=fg, width=int(t))
    # 물방울: 열린 쪽(오른쪽) 가운데
    dr = r * 0.17; dx = cx + r * 0.80; dy = cy + dr * 0.35
    top = dy - dr * 2.3; a = math.acos(dr / (dy - top))
    d.ellipse([dx - dr, dy - dr, dx + dr, dy + dr], fill=fg)
    d.polygon([(dx, top), (dx - dr * math.sin(a), dy - dr * math.cos(a)), (dx, dy), (dx + dr * math.sin(a), dy - dr * math.cos(a))], fill=fg)
    return im.resize((size, size), Image.LANCZOS)

def wordmark(height, fg, text="CIVASAN", track=0.38):
    S = 4; font = ImageFont.truetype(FONT, int(height * S))
    widths = [font.getlength(ch) for ch in text]; gap = height * S * track
    W = int(sum(widths) + gap * (len(text) - 1)) + 8; H = int(height * S * 1.25)
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(im); x = 0
    for ch, w in zip(text, widths):
        d.text((x, 0), ch, font=font, fill=fg); x += w + gap
    im = im.crop(im.getbbox())
    return im.resize((max(1, im.width // S), max(1, im.height // S)), Image.LANCZOS)

def lockup(width, fg, bg=None):
    """심볼 위, 워드마크 아래."""
    sym = symbol(int(width * 0.42), fg, 0.9); wm = wordmark(width * 0.075, fg)
    gap = int(width * 0.08); H = sym.height + gap + wm.height
    im = Image.new("RGBA", (width, H), bg + (255,) if bg else (0, 0, 0, 0))
    im.alpha_composite(sym, ((width - sym.width) // 2, 0))
    im.alpha_composite(wm, ((width - wm.width) // 2, sym.height + gap))
    return im

def square(size, bg, fg, scale):
    im = Image.new("RGBA", (size, size), bg + (255,)); im.alpha_composite(symbol(size, fg, scale)); return im

def pad(im, size):
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.alpha_composite(im, ((size - im.width) // 2, (size - im.height) // 2)); return out

if __name__ == "__main__":
    j = lambda n: os.path.join(OUT, n)
    # 앱 아이콘: 미색 바탕 + 검정 심볼과 워드마크 (시작 화면과 같은 구성)
    ic = Image.new("RGBA", (1024, 1024), PAPER + (255,)); lk = lockup(600, INK)
    ic.alpha_composite(lk, ((1024 - lk.width) // 2, (1024 - lk.height) // 2)); ic.convert("RGB").save(j("icon.png"))
    Image.new("RGBA", (512, 512), PAPER + (255,)).save(j("android-icon-background.png"))
    symbol(512, INK, 0.40).save(j("android-icon-foreground.png"))
    symbol(432, WHITE, 0.40).save(j("android-icon-monochrome.png"))
    square(48, PAPER, INK, 0.6).save(j("favicon.png"))
    pad(lockup(720, INK), 1024).save(j("splash-icon.png"))
    pad(lockup(720, WHITE), 1024).save(j("splash-icon-dark.png"))
    symbol(256, WHITE, 0.8).save(j("logo-mark.png"))
    wordmark(64, INK).save(j("wordmark.png"))
    wordmark(64, WHITE).save(j("wordmark-dark.png"))
