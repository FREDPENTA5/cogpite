"""Portals often publish the same tender twice with a word changed. Show it once."""
import re

# A title that differs by one of these is a different lot or phase, not a repeat.
_DISTINCT = {"i", "ii", "iii", "iv", "v", "vi", "lot", "phase", "one", "two", "three", "four", "five", "six"}


def _words(title: str) -> frozenset[str]:
    return frozenset(re.findall(r"[a-z0-9]+", (title or "").lower()))


def _same(a: frozenset[str], b: frozenset[str]) -> bool:
    if a == b:
        return True
    small, big = sorted((a, b), key=len)
    if len(small) < 6 or len(big) - len(small) != 1 or not small < big:
        return False
    extra = next(iter(big - small))
    return len(extra) >= 3 and extra.isalpha() and extra not in _DISTINCT


def _attr(tender, key):
    return getattr(tender, key, None)


def unique(tenders: list, keep=(), get=_attr) -> list:
    """The list without repeats, in the same order. Ids in `keep` win over their twins.

    A repeat needs the same buyer, country and closing day, and nearly the same title.
    """
    seen: dict[tuple, list] = {}
    dropped: set[int] = set()
    for tender in sorted(tenders, key=lambda t: get(t, "id") not in keep):
        deadline = get(tender, "deadline")
        buyer = (get(tender, "issuingAgency") or "").strip().lower()
        if not buyer or not deadline:
            continue
        words = _words(get(tender, "title"))
        group = seen.setdefault((buyer, get(tender, "country"), deadline.date()), [])
        if any(_same(words, other) for other in group):
            dropped.add(id(tender))
        else:
            group.append(words)
    return [t for t in tenders if id(t) not in dropped]
