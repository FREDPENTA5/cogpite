import time

from api.app import security as s


def test_password_roundtrip_and_wrong_password():
    h = s.hash_password("correct horse battery")
    assert h.startswith("scrypt$")
    assert "correct horse" not in h
    assert s.verify_password("correct horse battery", h)
    assert not s.verify_password("correct horse batterY", h)


def test_hashes_are_salted():
    assert s.hash_password("same password") != s.hash_password("same password")


def test_unicode_passwords_are_normalised():
    assert s.verify_password("café-password", s.hash_password("café-password"))


def test_malformed_or_missing_hash_never_verifies():
    for bad in (None, "", "plain", "scrypt$x$y$z$a$b", "bcrypt$1$2$3$a$b", "scrypt$99999999$8$1$AA$AA", "mock_hash_for_secret"):
        assert not s.verify_password("secret", bad)


def test_password_rules():
    assert s.password_problem("short") is not None
    assert s.password_problem("password123") is not None
    assert s.password_problem("a" * 129) is not None
    assert s.password_problem("aaaaaaaaaa") is not None
    assert s.password_problem("ada.lovelace", "ada.lovelace@example.com") is not None
    assert s.password_problem("correct horse battery") is None


def test_email_helpers():
    assert s.normalize_email("  Ada@Example.COM ") == "ada@example.com"
    assert s.is_valid_email("ada@example.co.ug")
    for bad in ("", "ada", "ada@", "ada@example", "a b@example.com", "ada@@example.com"):
        assert not s.is_valid_email(bad)


def test_slugs():
    assert s.slugify("Kampala ICT & Co. Ltd") == "kampala-ict-co-ltd"
    assert s.slugify("***") == "workspace"
    assert s.unique_slug("Acme") != s.unique_slug("Acme")


def test_session_tokens_are_random_and_hashed():
    a, b = s.new_session_token(), s.new_session_token()
    assert a != b and len(a) >= 40
    assert s.hash_token(a) != a and len(s.hash_token(a)) == 64


def test_bearer_parsing():
    assert s.bearer_token("Bearer abc") == "abc"
    assert s.bearer_token("bearer   abc ") == "abc"
    for bad in (None, "", "abc", "Basic abc", "Bearer"):
        assert s.bearer_token(bad) is None


def test_signed_tokens():
    key = b"k" * 32
    tok = s.sign_token("reset", {"u": "1"}, 60, key)
    assert s.verify_token(tok, "reset", key)["u"] == "1"
    assert s.verify_token(tok, "invite", key) is None          # purpose is bound
    assert s.verify_token(tok, "reset", b"x" * 32) is None     # wrong key
    body, sig = tok.split(".")
    assert s.verify_token(f"{body}x.{sig}", "reset", key) is None  # tampered body
    assert s.verify_token("garbage", "reset", key) is None
    assert s.verify_token(s.sign_token("reset", {}, -1, key), "reset", key) is None  # expired


def test_auth_secret_requires_length(monkeypatch):
    monkeypatch.setenv("AUTH_SECRET", "short")
    assert s.auth_secret() is None
    monkeypatch.setenv("AUTH_SECRET", "x" * 32)
    assert s.auth_secret() == b"x" * 32


def test_redirect_targets_must_be_local():
    assert s.safe_next_path("/dashboard/alerts?a=1") == "/dashboard/alerts?a=1"
    for bad in (None, "", "https://evil.test", "//evil.test", "/\\evil.test", "dashboard"):
        assert s.safe_next_path(bad) == "/dashboard"


def test_rate_limiter_window():
    now = [0.0]
    rl = s.RateLimiter(clock=lambda: now[0])
    for _ in range(3):
        assert rl.blocked_for("k", 3, 60) == 0
        rl.hit("k", 60)
    assert rl.blocked_for("k", 3, 60) > 0
    assert rl.blocked_for("other", 3, 60) == 0
    now[0] = 61
    assert rl.blocked_for("k", 3, 60) == 0
    rl.hit("k", 60); rl.reset("k")
    assert rl.blocked_for("k", 1, 60) == 0
