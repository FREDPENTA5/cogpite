def test_subscribe_saves_once_without_an_account(client, db):
    for market in ("Uganda", "Kenya"):
        res = client.post("/digest/subscribe", json={"email": " Jane@Example.com ", "market": market})
        assert res.json() == {"subscribed": True}
    assert [(r.email, r.market) for r in db.digestsubscriber.rows] == [("jane@example.com", "Kenya")]
    assert db.user.rows == []


def test_subscribe_rejects_bad_input_and_limits_repeats(client, db):
    assert client.post("/digest/subscribe", json={"email": "nope"}).status_code == 422
    assert client.post("/digest/subscribe", json={"email": "a@b.co", "market": "Mars"}).status_code == 422
    for i in range(10):
        client.post("/digest/subscribe", json={"email": f"u{i}@example.com"})
    assert client.post("/digest/subscribe", json={"email": "z@example.com"}).status_code == 429
