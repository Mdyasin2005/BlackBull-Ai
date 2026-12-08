# X:\New\backend\tools\web_search.py

import html
import re
from urllib.parse import parse_qs, unquote, urlparse

import httpx


def _clean_html(raw: str) -> str:
    no_tags = re.sub(r"<[^>]+>", " ", raw)
    unescaped = html.unescape(no_tags)
    return " ".join(unescaped.split())


def _extract_target_url(href: str) -> str:
    href = html.unescape(href.strip())
    if href.startswith("//"):
        href = "https:" + href
    parsed = urlparse(href)
    if "duckduckgo.com" in parsed.netloc and parsed.path.startswith("/l/"):
        qs = parse_qs(parsed.query)
        uddg = qs.get("uddg", [""])[0]
        if uddg:
            return unquote(uddg)
    return href


def web_search(query: str, max_results: int = 5) -> str:
    """
    Searches the web for a query and returns top result titles, URLs, and snippets.
    """
    cleaned_query = (query or "").strip()
    if not cleaned_query:
        return "Error: Search query cannot be empty."

    limit = max(1, min(int(max_results), 8))
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
            "AppleWebKit/537.36 (KHTML, like Gecko) "
            "Chrome/124.0.0.0 Safari/537.36"
        )
    }

    try:
        with httpx.Client(timeout=10.0, follow_redirects=True) as client:
            response = client.post(
                "https://html.duckduckgo.com/html/",
                data={"q": cleaned_query},
                headers=headers,
            )
            response.raise_for_status()
            page_html = response.text

        # Match result links and snippets from DuckDuckGo HTML results
        link_matches = re.findall(
            r'<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>(.*?)</a>',
            page_html,
            flags=re.IGNORECASE | re.DOTALL,
        )
        snippet_matches = re.findall(
            r'<(?:a|div)[^>]*class="[^"]*result__snippet[^"]*"[^>]*>(.*?)</(?:a|div)>',
            page_html,
            flags=re.IGNORECASE | re.DOTALL,
        )

        if not link_matches:
            return f"No web search results found for: {cleaned_query}"

        formatted_results = []
        for idx, (raw_href, raw_title) in enumerate(link_matches[:limit]):
            title = _clean_html(raw_title)
            url = _extract_target_url(raw_href)
            snippet = _clean_html(snippet_matches[idx]) if idx < len(snippet_matches) else ""

            entry = f"{idx + 1}. {title}\n   URL: {url}"
            if snippet:
                entry += f"\n   Summary: {snippet}"
            formatted_results.append(entry)

        return "\n\n".join(formatted_results)

    except httpx.TimeoutException:
        return "Error: Web search request timed out."
    except httpx.HTTPError as exc:
        return f"Error: Web search HTTP failure ({exc})."
    except Exception as exc:
        return f"Error: Web search failed ({exc})."