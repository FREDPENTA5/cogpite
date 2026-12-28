"""How well a tender fits what a company says it sells.

Deliberately simple and explainable: every point comes with a reason the user can read.
Only the title, country and deadline are used. Those are visible to unpaid workspaces,
so a reason can never reveal a locked field.
"""
import math
import re
from datetime import datetime, timezone

SERVICES = {
    "hardware": ("Hardware & equipment", r"computers?|laptops?|desktops?|servers?|printers?|tablets?|projectors?|scanners?|ups|hardware|equipment|storage|digiti[sz]ation equipment"),
    "software": ("Software & systems", r"software|systems?|erp|website|portal|applications?|mobile app|database|platform|licen[cs]es?|microsoft|oracle|saas"),
    "networking": ("Networks & connectivity", r"networks?|networking|lan|wan|wi-?fi|switches|routers?|cabling|fib(?:re|er)|internet|bandwidth|wireless|data cent(?:re|er)|pbx|voip"),
    "cybersecurity": ("Cybersecurity", r"cyber\w*|security audit|penetration|firewalls?|antivirus|siem|pki|public key|endpoint|vulnerability|information security"),
    "digitisation": ("Digitisation & records", r"digiti[sz]\w*|records management|document management|archiv\w*|e-government|e-services?|automation"),
    "consultancy": ("ICT consultancy", r"consultan\w*|advisory|feasibility|ict audit|systems audit|strategy"),
}
COUNTRIES = ("Uganda", "Kenya", "Rwanda", "Tanzania")
BUDGET_TIERS = ("SMALL", "MEDIUM", "LARGE", "ENTERPRISE")
TECH_STACKS = (
    "Cisco", "Fortinet", "Microsoft", "AWS", "Oracle", "SAP",
    "Linux", "VMware", "Fiber / LAN", "Python", "React", "PostgreSQL",
)

_patterns = {key: re.compile(rf"\b(?:{words})\b", re.I) for key, (_, words) in SERVICES.items()}
# Civil works that keyword tagging mistakes for ICT ("last mile connectivity" is water pipes).
_civil = re.compile(r"\b(?:water|pipeline|sewer\w*|borehole|road|drainage|irrigation|civil works|last[\s-]mile)\b", re.I)
_strong_ict = re.compile(r"\b(?:ict|software|computers?|laptops?|servers?|cyber\w*|data cent(?:re|er)|erp)\b", re.I)
# "System" and "equipment" mean ICT only when the rest of the title does.
_physical = re.compile(r"\b(?:medical|laboratory|solar|generator|fire|plumbing|kitchen|sports|furniture|vehicle|hvac|lift)\b", re.I)


def is_noise(title: str) -> bool:
    return bool(_civil.search(title or "")) and not _strong_ict.search(title or "")


def services_in(title: str) -> list[str]:
    if is_noise(title):
        return []
    if _physical.search(title or "") and not _strong_ict.search(title or ""):
        return []
    return [key for key, pattern in _patterns.items() if pattern.search(title or "")]


def days_left(deadline, now: datetime | None = None) -> int | None:
    if not deadline:
        return None
    if deadline.tzinfo is None:
        deadline = deadline.replace(tzinfo=timezone.utc)
    seconds = (deadline - (now or datetime.now(timezone.utc))).total_seconds()
    return math.ceil(seconds / 86400)


def assess(
    title: str,
    country: str | None,
    deadline,
    profile: dict | None,
    now: datetime | None = None,
    *,
    budget_tier: str | None = None,
    tech_stack: list[str] | None = None,
    locked: bool = False,
) -> dict:
    """{level, score, reasons, cautions, daysLeft}. level is None when it is not a match."""
    found = services_in(title)
    left = days_left(deadline, now)
    reasons: list[str] = []
    cautions: list[str] = []
    if left is not None and left <= 3:
        cautions.append("Closes within a day" if left <= 1 else f"Only {left} days to prepare")

    wanted = [s for s in (profile or {}).get("services", []) if s in SERVICES]
    matched = [s for s in found if s in wanted]
    if not matched:
        return {"level": None, "score": 0, "reasons": reasons, "cautions": cautions, "daysLeft": left}

    score = 55
    reasons.append("Matches your " + " and ".join(SERVICES[s][0].lower() for s in matched[:2]))
    countries = (profile or {}).get("countries") or []
    if country and country in countries:
        score += 20
        reasons.append(f"In {country}, where you bid")
    elif countries and country:
        score -= 20
        cautions.append(f"{country} is outside your markets")

    # Budget & tech stack scoring only run on unlocked tenders so locked fields are never revealed.
    if not locked:
        wanted_budgets = [b for b in (profile or {}).get("budgetTiers") or [] if b in BUDGET_TIERS]
        if wanted_budgets and budget_tier:
            if budget_tier in wanted_budgets:
                score += 10
                reasons.append(f"{budget_tier.capitalize()} budget fits your target")
            else:
                score -= 10
                cautions.append(f"{budget_tier.capitalize()} budget is outside your target")

        wanted_tech = [t.strip() for t in (profile or {}).get("techStack") or [] if isinstance(t, str) and t.strip()]
        if wanted_tech:
            haystack = " ".join([title or "", *(tech_stack or [])]).lower()
            hit_tech = [t for t in wanted_tech if t.lower() in haystack]
            if hit_tech:
                score += 15
                reasons.append("Uses " + ", ".join(hit_tech[:2]))

    if left is None or left >= 10:
        score += 15
        reasons.append("Enough time to prepare a bid")
    elif left >= 4:
        score += 8

    score = max(0, min(100, score))
    level = "strong" if score >= 85 else "good" if score >= 60 else "possible"
    return {"level": level, "score": score, "reasons": reasons, "cautions": cautions, "daysLeft": left}
