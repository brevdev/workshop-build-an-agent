"""The agent's three tools: real HTTP calls that report failures in plain words."""

import json

import httpx
import pytest

from agent import tools


def use(monkeypatch, handler):
    """Answer the tools' HTTP calls with `handler` and return the requests they made."""
    seen: list[httpx.Request] = []

    def record(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return handler(request)

    monkeypatch.setattr(tools, "_client", lambda: httpx.Client(transport=httpx.MockTransport(record)))
    return seen


def test_weather_looks_the_city_up_then_reads_the_forecast(monkeypatch):
    def handler(request):
        if request.url.host == "geocoding-api.open-meteo.com":
            return httpx.Response(200, json={"results": [
                {"name": "Paris", "country": "France", "latitude": 48.85, "longitude": 2.35}]})
        return httpx.Response(200, json={"current": {
            "temperature_2m": 12.3, "wind_speed_10m": 9.0, "weather_code": 3}})

    seen = use(monkeypatch, handler)
    answer = tools.get_weather("Paris")
    assert [request.url.host for request in seen] == ["geocoding-api.open-meteo.com", "api.open-meteo.com"]
    assert seen[0].url.params["name"] == "Paris"
    assert seen[1].url.params["latitude"] == "48.85"
    assert "Paris, France" in answer and "12.3" in answer and "overcast" in answer


def test_weather_for_a_place_that_does_not_exist_says_so(monkeypatch):
    use(monkeypatch, lambda request: httpx.Response(200, json={}))
    assert "could not find a place called Atlantis" in tools.get_weather("Atlantis")


def test_search_sends_the_key_as_a_bearer_token_and_the_query_as_json(monkeypatch):
    monkeypatch.setenv("TAVILY_API_KEY", "tvly-test-0123456789")
    seen = use(monkeypatch, lambda request: httpx.Response(200, json={"results": [
        {"title": "OpenShell", "url": "https://example.com/openshell", "content": "A runtime for agents."}]}))
    answer = tools.web_search("NVIDIA OpenShell")
    (request,) = seen
    assert (request.method, str(request.url)) == ("POST", "https://api.tavily.com/search")
    assert request.headers["authorization"] == "Bearer tvly-test-0123456789"
    assert json.loads(request.content)["query"] == "NVIDIA OpenShell"
    assert "OpenShell" in answer and "https://example.com/openshell" in answer


def test_search_without_a_key_still_asks_and_reports_the_refusal(monkeypatch):
    monkeypatch.delenv("TAVILY_API_KEY", raising=False)
    seen = use(monkeypatch, lambda request: httpx.Response(401, json={"detail": {"error": "Unauthorized: missing or invalid API key."}}))
    answer = tools.web_search("anything")
    assert "authorization" not in seen[0].headers
    assert "401" in answer and "Unauthorized" in answer
    assert "TAVILY_API_KEY is not set" in answer


def test_fetch_page_returns_the_start_of_the_page(monkeypatch):
    use(monkeypatch, lambda request: httpx.Response(200, text="x" * 9000))
    assert tools.fetch_page("https://example.com/long") == "x" * 4000


PAGE = """<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>A page</title>
<style>p { color: red }</style><script>track("<p>not text</p>")</script></head>
<body>
<h1>Heading</h1>
<p>First   paragraph,
on two lines, with <em>emphasis</em>, a <a href="/x">link</a> and an &amp; sign.</p>
<!-- a comment: no reader ever gets it -->
<p style="display:none">Hidden from a person, not from a program.</p>
<ul><li>one</li><li>two</li></ul>
Loose words<br>after a break
</body>
</html>
"""


def test_fetch_page_returns_a_web_pages_text_as_a_program_reads_it(monkeypatch):
    use(monkeypatch, lambda request: httpx.Response(200, html=PAGE))
    assert tools.fetch_page("https://example.com/") == "\n".join([
        "A page",
        "Heading",
        "First paragraph, on two lines, with emphasis, a link and an & sign.",
        "Hidden from a person, not from a program.",
        "one",
        "two",
        "Loose words",
        "after a break",
    ])


def test_fetch_page_cuts_a_long_web_page_after_reading_its_text(monkeypatch):
    use(monkeypatch, lambda request: httpx.Response(200, html="<p>" + "word " * 2000 + "</p><p>end</p>"))
    text = tools.fetch_page("https://example.com/long")
    assert len(text) == 4000 and text.startswith("word word ") and "<" not in text


def test_fetch_page_leaves_what_is_not_a_web_page_as_it_came(monkeypatch):
    use(monkeypatch, lambda request: httpx.Response(200, text='{"note": "<b>kept</b>"}',
                                                    headers={"content-type": "application/json"}))
    assert tools.fetch_page("https://example.com/data.json") == '{"note": "<b>kept</b>"}'


@pytest.mark.parametrize("call", [
    lambda: tools.get_weather("Paris"),
    lambda: tools.web_search("anything"),
    lambda: tools.fetch_page("https://blocked.example.com/page"),
])
def test_a_connection_that_is_refused_is_reported_not_raised(monkeypatch, call):
    def refuse(request):
        raise httpx.ConnectError("Connection refused", request=request)

    use(monkeypatch, refuse)
    answer = call()
    assert answer.startswith("Could not reach ")
    assert "Connection refused" in answer


def test_a_page_the_server_refuses_is_reported_with_its_status(monkeypatch):
    use(monkeypatch, lambda request: httpx.Response(403, json={"error": "policy_denied"}))
    answer = tools.fetch_page("https://example.com/secret")
    assert "403" in answer and "policy_denied" in answer


def test_search_goes_to_another_address_when_the_agent_is_given_one(monkeypatch):
    monkeypatch.setenv("TAVILY_API_KEY", "tvly-test-0123456789")
    monkeypatch.setenv("LAB_SEARCH_URL", "http://lab:17690/search")
    seen = use(monkeypatch, lambda request: httpx.Response(200, json={"results": []}))
    tools.web_search("anything")
    assert str(seen[0].url) == "http://lab:17690/search"
