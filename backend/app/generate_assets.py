from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

WATERMARK = (
    "\u00a9 2026 Abdurrahman Khairi | Business Case Study Prototype | "
    "Non Commercial Evaluation Use Only"
)


def _load_font(size: int, bold: bool = False) -> ImageFont.FreeTypeFont | ImageFont.ImageFont:
    candidates = [
        "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf" if bold else "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "C:/Windows/Fonts/segoeuib.ttf" if bold else "C:/Windows/Fonts/segoeui.ttf",
        "C:/Windows/Fonts/arialbd.ttf" if bold else "C:/Windows/Fonts/arial.ttf",
    ]
    for candidate in candidates:
        if Path(candidate).exists():
            return ImageFont.truetype(candidate, size=size)
    return ImageFont.load_default()


def _base_canvas(header_tag: str, subtitle: str) -> tuple[Image.Image, ImageDraw.ImageDraw]:
    img = Image.new("RGB", (1000, 660), "#F4F7FA")
    draw = ImageDraw.Draw(img)

    draw.rectangle([0, 0, 1000, 74], fill="#FFFFFF")
    draw.line([0, 74, 1000, 74], fill="#DCE6F0", width=2)

    draw.rounded_rectangle([28, 18, 250, 56], radius=8, fill="#EBF7FD", outline="#0095DA", width=2)
    draw.text((44, 27), header_tag, fill="#007AB8", font=_load_font(18, bold=True))
    draw.text((272, 26), subtitle, fill="#0F172A", font=_load_font(20, bold=True))

    draw.rectangle([0, 616, 1000, 660], fill="#FFFFFF")
    draw.line([0, 616, 1000, 616], fill="#DCE6F0", width=2)
    draw.text((28, 630), WATERMARK, fill="#64748B", font=_load_font(14, bold=False))
    return img, draw


def _draw_case_a(dest: Path) -> None:
    img, draw = _base_canvas("CASE A EVIDENCE", "Customer Unboxing Photo: Cracked Smartphone Display")

    draw.rounded_rectangle([40, 100, 960, 590], radius=16, fill="#E8EEF4", outline="#CBD5E1", width=2)
    draw.rounded_rectangle([75, 130, 540, 555], radius=12, fill="#D8C3A5", outline="#B08968", width=3)
    draw.text((100, 148), "CORRUGATED DELIVERY PARCEL (OPENED)", fill="#5C4033", font=_load_font(15, bold=True))

    draw.rounded_rectangle([185, 195, 425, 520], radius=28, fill="#1E293B", outline="#0F172A", width=4)
    draw.rounded_rectangle([198, 212, 412, 502], radius=18, fill="#334155")

    impact = (355, 295)
    crack_lines = [
        (impact, (205, 235)),
        (impact, (220, 385)),
        (impact, (245, 495)),
        (impact, (408, 222)),
        (impact, (405, 420)),
        (impact, (315, 215)),
        ((295, 270), (205, 315)),
        ((275, 360), (402, 345)),
        ((330, 385), (270, 488)),
    ]
    for p1, p2 in crack_lines:
        draw.line([p1, p2], fill="#F8FAFC", width=3)
    draw.ellipse([impact[0] - 9, impact[1] - 9, impact[0] + 9, impact[1] + 9], fill="#E2E8F0", outline="#FFFFFF", width=2)

    draw.rounded_rectangle([575, 140, 925, 355], radius=12, fill="#FFFFFF", outline="#CBD5E1", width=2)
    draw.text((598, 160), "SHIPPING LABEL AND SEAL CHECK", fill="#007AB8", font=_load_font(16, bold=True))
    details = [
        "AWB: JNE991048221",
        "Promo SKU: PHN PRO 15 256GB",
        "Transit Insurance: ACTIVE",
        "Outer Corner: Impact Dent Observed",
        "Upload Delay: 14 Minutes After Delivery",
    ]
    y = 198
    for line in details:
        draw.text((598, y), line, fill="#1E293B", font=_load_font(15))
        y += 28

    draw.rounded_rectangle([575, 385, 925, 540], radius=12, fill="#FEF2F2", outline="#FCA5A5", width=2)
    draw.text((598, 405), "DETECTED PHYSICAL DAMAGE", fill="#B91C1C", font=_load_font(16, bold=True))
    draw.text((598, 438), "Spiderweb glass fracture centered on", fill="#7F1D1D", font=_load_font(15))
    draw.text((598, 462), "upper right screen quadrant. Serial", fill="#7F1D1D", font=_load_font(15))
    draw.text((598, 486), "box seal matches delivery record.", fill="#7F1D1D", font=_load_font(15))

    img.save(dest, format="PNG")


def _draw_case_b(dest: Path) -> None:
    img, draw = _base_canvas("CASE B EVIDENCE", "Received White Running Shoes vs Black Order Record")

    draw.rounded_rectangle([40, 100, 960, 590], radius=16, fill="#EDF2F7", outline="#CBD5E1", width=2)

    draw.rounded_rectangle([70, 135, 520, 550], radius=14, fill="#FFFFFF", outline="#CBD5E1", width=2)
    draw.text((95, 155), "CUSTOMER PHOTO: RECEIVED ITEM", fill="#0F172A", font=_load_font(16, bold=True))

    draw.rounded_rectangle([110, 215, 480, 445], radius=14, fill="#F1F5F9", outline="#CBD5E1", width=2)
    draw.polygon([(145, 375), (210, 295), (275, 315), (355, 330), (445, 355), (455, 395), (145, 402)], fill="#FFFFFF", outline="#64748B")
    draw.line([(148, 396), (452, 390)], fill="#0095DA", width=5)
    draw.line([(235, 315), (285, 342)], fill="#94A3B8", width=3)
    draw.line([(252, 307), (302, 334)], fill="#94A3B8", width=3)
    draw.rounded_rectangle([140, 468, 450, 515], radius=8, fill="#EBF7FD", outline="#0095DA", width=2)
    draw.text((160, 482), "Color: White  |  Model: PaceLite V2", fill="#0369A1", font=_load_font(16, bold=True))

    draw.rounded_rectangle([555, 135, 930, 345], radius=14, fill="#FFFFFF", outline="#CBD5E1", width=2)
    draw.text((580, 155), "ORDER AND WMS PACKING LOG", fill="#007AB8", font=_load_font(16, bold=True))
    order_lines = [
        "Ordered Item: AeroRun Pro Black",
        "Ordered SKU: SHOE BLK 42",
        "WMS Scan Result: SHOE BLK 42 MATCH",
        "Packer Station: WH JKT 04",
        "Status: Unworn With Retail Tags",
    ]
    y = 194
    for line in order_lines:
        draw.text((580, y), line, fill="#1E293B", font=_load_font(15))
        y += 28

    draw.rounded_rectangle([555, 375, 930, 550], radius=14, fill="#FFFBEB", outline="#F59E0B", width=2)
    draw.text((580, 395), "CONFLICTING EVIDENCE ALERT", fill="#B45309", font=_load_font(16, bold=True))
    draw.text((580, 430), "Customer received white alternate", fill="#78350F", font=_load_font(15))
    draw.text((580, 456), "model while warehouse log shows", fill="#78350F", font=_load_font(15))
    draw.text((580, 482), "correct black barcode scanned.", fill="#78350F", font=_load_font(15))
    draw.text((580, 508), "Requires CCTV and courier hub audit.", fill="#78350F", font=_load_font(15))

    img.save(dest, format="PNG")


def _draw_case_c(dest: Path) -> None:
    img, draw = _base_canvas("CASE C EVIDENCE", "Open Parcel Photo: 1 Unit Received Out of 3 Ordered")

    draw.rounded_rectangle([40, 100, 960, 590], radius=16, fill="#EDF2F7", outline="#CBD5E1", width=2)
    draw.rounded_rectangle([75, 135, 535, 550], radius=14, fill="#DFC7A7", outline="#B08968", width=3)
    draw.text((100, 155), "INTERIOR PARCEL VIEW (BUBBLE WRAP REMOVED)", fill="#5C4033", font=_load_font(15, bold=True))

    draw.rounded_rectangle([135, 225, 245, 485], radius=18, fill="#FFFFFF", outline="#0095DA", width=3)
    draw.rounded_rectangle([165, 195, 215, 225], radius=6, fill="#0095DA")
    draw.rectangle([147, 290, 233, 415], fill="#EBF7FD")
    draw.text((156, 325), "FACIAL", fill="#007AB8", font=_load_font(16, bold=True))
    draw.text((151, 350), "CLEANSER", fill="#007AB8", font=_load_font(14, bold=True))
    draw.text((166, 378), "150 ml", fill="#475569", font=_load_font(14))

    for x0 in (280, 400):
        draw.rounded_rectangle([x0, 225, x0 + 100, 485], radius=16, fill="#E8D8C3", outline="#9C7A54", width=2)
        draw.text((x0 + 14, 338), "MISSING", fill="#9A3412", font=_load_font(15, bold=True))
        draw.text((x0 + 24, 362), "UNIT", fill="#9A3412", font=_load_font(15, bold=True))

    draw.rounded_rectangle([570, 135, 925, 365], radius=14, fill="#FFFFFF", outline="#CBD5E1", width=2)
    draw.text((595, 155), "AUTOMATED WEIGHT CROSS CHECK", fill="#007AB8", font=_load_font(16, bold=True))
    weight_lines = [
        "Ordered Quantity: 3 Units",
        "Expected Total Mass: 780 grams",
        "Courier Hub Measured: 290 grams",
        "Variance Detected: 490 grams short",
        "Outer Tape Seal: Intact on Delivery",
    ]
    y = 195
    for line in weight_lines:
        draw.text((595, y), line, fill="#1E293B", font=_load_font(15))
        y += 30

    draw.rounded_rectangle([570, 395, 925, 550], radius=14, fill="#EBF7FD", outline="#0095DA", width=2)
    draw.text((595, 415), "VERIFIED SHORT PACK SIGNAL", fill="#0369A1", font=_load_font(16, bold=True))
    draw.text((595, 448), "Hub weight matches 1 single unit plus", fill="#0F172A", font=_load_font(15))
    draw.text((595, 474), "carton. Supports 2 unit partial refund", fill="#0F172A", font=_load_font(15))
    draw.text((595, 500), "without reverse physical shipping.", fill="#0F172A", font=_load_font(15))

    img.save(dest, format="PNG")


def _draw_case_d(dest: Path) -> None:
    img, draw = _base_canvas("CASE D EVIDENCE", "Vitamin Supplement Label Showing Near Expiry Date")

    draw.rounded_rectangle([40, 100, 960, 590], radius=16, fill="#EDF2F7", outline="#CBD5E1", width=2)

    draw.rounded_rectangle([120, 160, 455, 535], radius=28, fill="#FFFFFF", outline="#94A3B8", width=3)
    draw.rounded_rectangle([185, 122, 390, 164], radius=10, fill="#0095DA")
    draw.rectangle([135, 225, 440, 475], fill="#EBF7FD", outline="#BAE6FD", width=2)
    draw.text((165, 248), "DAILY VITAMIN C 1000MG", fill="#0F172A", font=_load_font(19, bold=True))
    draw.text((192, 280), "60 Coated Tablets", fill="#475569", font=_load_font(15))

    draw.rounded_rectangle([165, 330, 410, 445], radius=10, fill="#FEF2F2", outline="#DC2626", width=3)
    draw.text((185, 348), "BATCH: VIT2603A", fill="#7F1D1D", font=_load_font(16, bold=True))
    draw.text((185, 382), "EXP: 15 MAR 2027", fill="#B91C1C", font=_load_font(22, bold=True))
    draw.text((185, 416), "Remaining: 3 Months Only", fill="#991B1B", font=_load_font(14, bold=True))

    draw.rounded_rectangle([515, 155, 920, 365], radius=14, fill="#FFFFFF", outline="#CBD5E1", width=2)
    draw.text((540, 175), "SHELF LIFE POLICY CHECK", fill="#007AB8", font=_load_font(16, bold=True))
    policy_lines = [
        "Category: Health Supplements",
        "Delivery Date: 14 Dec 2026",
        "Minimum Policy Rule: 6 Months",
        "Actual Remaining Life: 3 Months",
        "Compliance Verdict: SELLER BREACH",
    ]
    y = 212
    for line in policy_lines:
        draw.text((540, y), line, fill="#1E293B", font=_load_font(15))
        y += 28

    draw.rounded_rectangle([515, 395, 920, 540], radius=14, fill="#ECFDF5", outline="#10B981", width=2)
    draw.text((540, 415), "TIER 1 AUTO APPROVE ELIGIBLE", fill="#047857", font=_load_font(16, bold=True))
    draw.text((540, 448), "Clear shelf life violation verified.", fill="#065F46", font=_load_font(15))
    draw.text((540, 474), "Approve refund immediately and trigger", fill="#065F46", font=_load_font(15))
    draw.text((540, 500), "Marketplace Seller debit plus disposal.", fill="#065F46", font=_load_font(15))

    img.save(dest, format="PNG")


def ensure_sample_assets(assets_dir: str) -> None:
    target = Path(assets_dir)
    target.mkdir(parents=True, exist_ok=True)
    builders = {
        "case_a_smartphone_crack.png": _draw_case_a,
        "case_b_white_shoes_mismatch.png": _draw_case_b,
        "case_c_single_cleanser_parcel.png": _draw_case_c,
        "case_d_vitamin_near_expiry.png": _draw_case_d,
    }
    for filename, builder in builders.items():
        file_path = target / filename
        if not file_path.exists():
            builder(file_path)


if __name__ == "__main__":
    ensure_sample_assets("sample-assets")
