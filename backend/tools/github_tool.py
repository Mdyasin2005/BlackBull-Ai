# X:\New\backend\tools\github_tool.py

import os
from typing import List, Optional

import httpx

GITHUB_API_BASE = "https://api.github.com"


def _github_headers() -> dict[str, str]:
    token = os.getenv("GITHUB_TOKEN", "").strip()
    headers = {
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "BLACK-BULL-Agent",
    }
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def list_github_repos(username: Optional[str] = None, limit: int = 8) -> str:
    """
    Lists recent GitHub repositories for a user (defaults to GITHUB_DEFAULT_OWNER or Mdyasin2005).
    """
    owner = (username or os.getenv("GITHUB_DEFAULT_OWNER") or "Mdyasin2005").strip()
    count = max(1, min(int(limit), 20))

    try:
        with httpx.Client(timeout=10.0) as client:
            resp = client.get(
                f"{GITHUB_API_BASE}/users/{owner}/repos",
                params={"sort": "updated", "per_page": count},
                headers=_github_headers(),
            )
            resp.raise_for_status()
            repos = resp.json()

        if not repos:
            return f"No repositories found for GitHub user '{owner}'."

        lines: List[str] = []
        for idx, repo in enumerate(repos, start=1):
            name = repo.get("full_name", repo.get("name", "unknown"))
            lang = repo.get("language") or "N/A"
            stars = repo.get("stargazers_count", 0)
            visibility = "Private" if repo.get("private") else "Public"
            desc = (repo.get("description") or "").strip()
            entry = f"{idx}. {name} [{visibility} | {lang} | ★ {stars}]"
            if desc:
                entry += f"\n   {desc}"
            lines.append(entry)

        return "\n".join(lines)
    except httpx.HTTPError as exc:
        return f"GitHub repo lookup error: {exc}"
    except Exception as exc:
        return f"GitHub error: {exc}"


def list_repo_issues(repo_full_name: str, state: str = "open", limit: int = 5) -> str:
    """
    Lists issues (and pull requests) for a repository like 'Mdyasin2005/BLACK-BULL'.
    """
    repo = repo_full_name.strip()
    if "/" not in repo:
        default_owner = (os.getenv("GITHUB_DEFAULT_OWNER") or "Mdyasin2005").strip()
        repo = f"{default_owner}/{repo}"

    issue_state = state.strip().lower() if state else "open"
    if issue_state not in ("open", "closed", "all"):
        issue_state = "open"

    count = max(1, min(int(limit), 15))

    try:
        with httpx.Client(timeout=10.0) as client:
            resp = client.get(
                f"{GITHUB_API_BASE}/repos/{repo}/issues",
                params={"state": issue_state, "per_page": count},
                headers=_github_headers(),
            )
            resp.raise_for_status()
            items = resp.json()

        if not items:
            return f"No {issue_state} issues found in {repo}."

        lines: List[str] = []
        for item in items:
            num = item.get("number")
            title = item.get("title", "Untitled")
            kind = "PR" if "pull_request" in item else "Issue"
            lines.append(f"- #{num} [{kind}] {title} ({item.get('state')})")

        return "\n".join(lines)
    except httpx.HTTPError as exc:
        return f"GitHub issues error: {exc}"
    except Exception as exc:
        return f"GitHub error: {exc}"