"""
Turns the text of a bill into an expense draft: amount, date, shop name, category.
Pure Python (no OCR here), so it can be tested with plain text.
"""
import re
from datetime import date

TOTAL_KEYS = [  # strongest first
    "grand total", "net payable", "amount payable", "total payable", "net amount",
    "total amount", "amount due", "balance due", "bill amount", "invoice total", "total due", "total",
]
SKIP_WORDS = ("subtotal", "sub total", "sub-total", "tax", "gst", "cgst", "sgst", "igst", "vat", "discount",
              "cashback", "tip", "change", "round", "saving", "points", "items", "qty", "quantity")

NUM = re.compile(r"(?<![\d/.:-])(\d{1,3}(?:,\d{2,3})+|\d+)(?:\.(\d{1,2}))?(?![\d/:-])")
MONTHS = {m: i for i, m in enumerate(
    ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"], 1)}

CATEGORY_KEYWORDS = [  # (default category name, words that hint at it)
    ("Food & Dining", ["restaurant", "cafe", "café", "coffee", "pizza", "burger", "biryani", "dhaba", "bakery",
                       "kitchen", "dominos", "domino", "mcdonald", "kfc", "starbucks", "swiggy", "zomato",
                       "canteen", "food", "dine", "hotel", "sweets", "tiffin", "chai", "juice", "ice cream"]),
    ("Groceries", ["supermarket", "super market", "mart", "grocery", "groceries", "kirana", "provision",
                   "bigbasket", "dmart", "d-mart", "reliance fresh", "more retail", "vegetable", "fruits",
                   "blinkit", "zepto", "instamart", "fresh"]),
    ("Transport", ["petrol", "diesel", "fuel", "uber", "ola", "rapido", "metro", "railway", "irctc", "bus",
                   "taxi", "cab", "parking", "toll", "indian oil", "bharat petroleum", "hp ", "shell"]),
    ("Health", ["pharmacy", "pharma", "medical", "medicine", "chemist", "clinic", "hospital", "apollo",
                "diagnostic", "dental", "lab", "medplus", "netmeds"]),
    ("Bills & Utilities", ["electricity", "water bill", "gas bill", "lpg", "broadband", "recharge", "mobile bill",
                           "airtel", "jio", "vodafone", "bescom", "utility", "internet", "wifi"]),
    ("Education", ["school", "college", "university", "tuition", "stationery", "books", "bookstore", "library",
                   "exam", "course", "xerox", "photocopy"]),
    ("Entertainment", ["cinema", "movie", "pvr", "inox", "theatre", "multiplex", "bookmyshow", "netflix",
                       "game", "gaming", "amusement", "park"]),
    ("Shopping", ["store", "fashion", "clothing", "apparel", "garments", "myntra", "amazon", "flipkart",
                  "electronics", "mobile shop", "footwear", "shoes", "mall", "boutique", "lifestyle"]),
]


def clean_amount(whole: str, frac: str | None) -> float:
    return float(whole.replace(",", "") + ("." + frac if frac else ""))


def numbers_in(line: str) -> list[float]:
    out = []
    for m in NUM.finditer(line):
        out.append(clean_amount(m.group(1), m.group(2)))
    return out


def find_amount(lines: list[str]) -> tuple[float | None, bool]:
    lowered = [l.lower() for l in lines]
    for key in TOTAL_KEYS:
        for i, l in enumerate(lowered):
            if key not in l:
                continue
            if key == "total" and any(w in l for w in SKIP_WORDS):
                continue
            if key != "total" and any(w in l.replace(key, "") for w in ("tax", "gst", "discount")):
                continue
            nums = [n for n in numbers_in(lines[i]) if n > 0]
            if not nums and i + 1 < len(lines):          # amount sits on the next line
                nums = [n for n in numbers_in(lines[i + 1]) if n > 0]
            if nums:
                return nums[-1], True
    # total line unreadable: subtotal + taxes
    sub = None
    for i, l in enumerate(lowered):
        if re.search(r"sub\s*-?\s*total", l):
            ns = [n for n in numbers_in(lines[i]) if n > 0]
            if ns:
                sub = ns[-1]
    if sub:
        taxes = 0.0
        for i, l in enumerate(lowered):
            if any(t in l for t in ("cgst", "sgst", "igst", "service charge")):
                ns = [n for n in numbers_in(lines[i]) if n > 0]
                if ns:
                    taxes += ns[-1]
        return round(sub + taxes), False
    # fallback: biggest money-looking number (with decimals) on the bill
    money = []
    for l in lines:
        for m in NUM.finditer(l):
            if m.group(2) is not None:
                money.append(clean_amount(m.group(1), m.group(2)))
    if money:
        return max(money), False
    return None, False


def find_date(text: str) -> date | None:
    today = date.today()
    candidates = []
    for m in re.finditer(r"(?<!\d)(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4}|\d{2})(?!\d)", text):
        d, mo, y = int(m.group(1)), int(m.group(2)), int(m.group(3))
        candidates.append((d, mo, y + 2000 if y < 100 else y))
    for m in re.finditer(r"(?<!\d)(\d{4})[/\-.](\d{1,2})[/\-.](\d{1,2})(?!\d)", text):
        candidates.append((int(m.group(3)), int(m.group(2)), int(m.group(1))))
    for m in re.finditer(r"(?<!\d)(\d{1,2})(?:st|nd|rd|th)?[\s\-]*([A-Za-z]{3})[a-z]*[\s,\-]*(\d{4}|\d{2})(?!\d)", text):
        mo = MONTHS.get(m.group(2).lower())
        if mo:
            y = int(m.group(3))
            candidates.append((int(m.group(1)), mo, y + 2000 if y < 100 else y))
    for m in re.finditer(r"([A-Za-z]{3})[a-z]*\s+(\d{1,2}),?\s+(\d{4})", text):
        mo = MONTHS.get(m.group(1).lower())
        if mo:
            candidates.append((int(m.group(2)), mo, int(m.group(3))))
    for d, mo, y in candidates:
        try:
            found = date(y, mo, d)
        except ValueError:
            continue
        if date(2015, 1, 1) <= found <= today:
            return found
    return None


BAD_MERCHANT = ("invoice", "receipt", "cash memo", "tax", "gstin", "gst", "tel", "phone", "mob", "date", "bill no",
                "bill #", "table", "order", "customer", "www", "http", ".com", "thank", "welcome", "address", "cin",
                "fssai", "pan ", "token", "time")


def find_merchant(lines: list[str]) -> str | None:
    for l in lines[:8]:
        s = re.sub(r"[^A-Za-z0-9&'.\- ]", " ", l).strip()
        letters = sum(c.isalpha() for c in s)
        if letters < 3 or letters < len(s) * 0.6:
            continue
        if any(b in s.lower() for b in BAD_MERCHANT):
            continue
        s = re.sub(r"\s+", " ", s)
        return s.title() if s.isupper() else s
    return None


def suggest_category(text: str, merchant: str | None, categories: list[dict]) -> dict | None:
    """categories: [{id, name}] visible to the user. Custom names matching the text win first."""
    hay = f"{merchant or ''}\n{text}".lower()
    for c in categories:
        if c["is_custom"] and len(c["name"]) >= 3 and c["name"].lower() in hay:
            return c
    by_name = {c["name"]: c for c in categories if not c["is_custom"]}
    best, best_score = None, 0
    for name, words in CATEGORY_KEYWORDS:
        score = sum(hay.count(w) for w in words)
        if merchant:
            score += 2 * sum(w in merchant.lower() for w in words)
        if score > best_score and name in by_name:
            best, best_score = by_name[name], score
    return best


def parse_receipt(lines: list[str], categories: list[dict]) -> dict:
    text = "\n".join(lines)
    amount, confident = find_amount(lines)
    day = find_date(text)
    merchant = find_merchant(lines)
    cat = suggest_category(text, merchant, categories)
    return {
        "amount": amount,
        "amount_confident": confident and amount is not None,
        "expense_date": day.isoformat() if day else None,
        "merchant": merchant,
        "description": merchant,
        "category_id": cat["id"] if cat else None,
        "category_name": cat["name"] if cat else None,
        "text": text[:2000],
    }
