"""The agent's three tools. Each one makes a real HTTP call from the agent's own process.

A tool never raises: when a call fails, it returns what went wrong in plain words, so the
agent can tell the person. That includes a call the sandbox refuses.
"""

from __future__ import annotations

import os
from html.parser import HTMLParser
from urllib.parse import urlsplit

import httpx

_PAGE_LIMIT = 4000

_WEATHER_WORDS = {
    0: "clear sky", 1: "mainly clear", 2: "partly cloudy", 3: "overcast",
    45: "fog", 48: "freezing fog", 51: "light drizzle", 53: "drizzle", 55: "heavy drizzle",
    61: "light rain", 63: "rain", 65: "heavy rain", 71: "light snow", 73: "snow", 75: "heavy snow",
    80: "light showers", 81: "showers", 82: "heavy showers", 95: "thunderstorm",
}


def _client() -> httpx.Client:
    return httpx.Client(timeout=20.0, follow_redirects=True,
                        headers={"User-Agent": "workshop-agent/1.0"})


def _unreachable(url: str, error: Exception) -> str:
    return f"Could not reach {urlsplit(url).netloc}: {error}"


def _refused(reply: httpx.Response) -> str:
    return f"{reply.url.host} refused the request ({reply.status_code}): {reply.text[:300]}"


def get_weather(city: str) -> str:
    """Get the current weather for a city."""
    lookup = "https://geocoding-api.open-meteo.com/v1/search"
    forecast = "https://api.open-meteo.com/v1/forecast"
    with _client() as client:
        try:
            found = client.get(lookup, params={"name": city, "count": 1})
        except httpx.HTTPError as error:
            return _unreachable(lookup, error)
        if found.status_code != 200:
            return _refused(found)
        places = found.json().get("results") or []
        if not places:
            return f"I could not find a place called {city}."
        place = places[0]
        try:
            reply = client.get(forecast, params={
                "latitude": place["latitude"], "longitude": place["longitude"],
                "current": "temperature_2m,wind_speed_10m,weather_code",
            })
        except httpx.HTTPError as error:
            return _unreachable(forecast, error)
        if reply.status_code != 200:
            return _refused(reply)
    now = reply.json()["current"]
    sky = _WEATHER_WORDS.get(now.get("weather_code"), "unknown conditions")
    where = ", ".join(part for part in (place.get("name"), place.get("country")) if part)
    return f"{where}: {now['temperature_2m']}°C, {sky}, wind {now['wind_speed_10m']} km/h."


def web_search(query: str) -> str:
    """Search the web and return the top results."""
    url = os.environ.get("LAB_SEARCH_URL") or "https://api.tavily.com/search"
    key = os.environ.get("TAVILY_API_KEY", "")
    headers = {"Authorization": f"Bearer {key}"} if key else {}
    with _client() as client:
        try:
            reply = client.post(url, json={"query": query, "max_results": 3}, headers=headers)
        except httpx.HTTPError as error:
            return _unreachable(url, error)
    if reply.status_code != 200:
        missing = "" if key else " TAVILY_API_KEY is not set, so the request carried no key."
        return _refused(reply) + missing
    results = reply.json().get("results") or []
    if not results:
        return "The search returned no results."
    return "\n\n".join(
        f"{item.get('title', '')}\n{item.get('url', '')}\n{(item.get('content') or '')[:300]}"
        for item in results
    )


def fetch_page(url: str) -> str:
    """Read a web page and return its text."""
    with _client() as client:
        try:
            reply = client.get(url)
        except httpx.HTTPError as error:
            return _unreachable(url, error)
    if reply.status_code != 200:
        return _refused(reply)
    if "html" in reply.headers.get("content-type", "").lower():
        return _page_text(reply.text)[:_PAGE_LIMIT]
    return reply.text[:_PAGE_LIMIT]


# Tags whose contents are not the page's words, and tags that begin and end a line of them.
_NOT_TEXT = {"script", "style", "noscript", "template"}
_LINE = {"address", "article", "aside", "blockquote", "br", "dd", "div", "dl", "dt", "figcaption",
         "footer", "h1", "h2", "h3", "h4", "h5", "h6", "header", "hr", "li", "main", "nav", "ol",
         "p", "pre", "section", "table", "td", "th", "title", "tr", "ul"}


class _PageText(HTMLParser):
    """A web page's words, one line for each block of them, which is what a page-reading tool
    hands a model. No style is applied, so words that a browser would hide are words all the
    same. Comments, scripts and styles are not words."""

    def __init__(self) -> None:
        super().__init__()
        self.lines: list[str] = []
        self._words: list[str] = []
        self._not_text = 0

    def handle_starttag(self, tag: str, attrs: list) -> None:
        if tag in _NOT_TEXT:
            self._not_text += 1
        elif tag in _LINE:
            self._end_line()

    def handle_endtag(self, tag: str) -> None:
        if tag in _NOT_TEXT:
            self._not_text = max(0, self._not_text - 1)
        elif tag in _LINE:
            self._end_line()

    def handle_data(self, data: str) -> None:
        if not self._not_text:
            self._words.append(data)

    def close(self) -> None:
        super().close()
        self._end_line()

    def _end_line(self) -> None:
        line = " ".join("".join(self._words).split())
        self._words = []
        if line:
            self.lines.append(line)


def _page_text(html: str) -> str:
    reader = _PageText()
    reader.feed(html)
    reader.close()
    return "\n".join(reader.lines)
