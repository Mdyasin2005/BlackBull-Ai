# X:\New\backend\agent\tool_registry.py

from tools.calculator import calculate
from tools.datetime_tool import get_current_datetime
from tools.github_tool import list_github_repos, list_repo_issues
from tools.gmail_tool import create_gmail_draft, search_gmail_messages
from tools.web_search import web_search

AGENT_TOOLS = [
    calculate,
    get_current_datetime,
    web_search,
    search_gmail_messages,
    create_gmail_draft,
    list_github_repos,
    list_repo_issues,
]