# X:\New\backend\tools\gmail_tool.py

import base64
from email.message import EmailMessage
from pathlib import Path
from typing import List

from google.auth.transport.requests import Request
from google.oauth2.credentials import Credentials
from google_auth_oauthlib.flow import InstalledAppFlow
from googleapiclient.discovery import build

SCOPES = [
    "https://www.googleapis.com/auth/gmail.readonly",
    "https://www.googleapis.com/auth/gmail.compose",
]

BACKEND_DIR = Path(__file__).resolve().parent.parent
CREDENTIALS_PATH = BACKEND_DIR / "credentials.json"
TOKEN_PATH = BACKEND_DIR / "data" / "gmail_token.json"


def _get_gmail_service():
    if not CREDENTIALS_PATH.exists():
        raise FileNotFoundError(
            "Missing X:\\New\\backend\\credentials.json. Download your OAuth Desktop JSON from Google Cloud first."
        )

    creds = None
    if TOKEN_PATH.exists():
        creds = Credentials.from_authorized_user_file(str(TOKEN_PATH), SCOPES)

    if not creds or not creds.valid:
        if creds and creds.expired and creds.refresh_token:
            creds.refresh(Request())
        else:
            flow = InstalledAppFlow.from_client_secrets_file(
                str(CREDENTIALS_PATH), SCOPES
            )
            creds = flow.run_local_server(port=0)

        TOKEN_PATH.parent.mkdir(parents=True, exist_ok=True)
        TOKEN_PATH.write_text(creds.to_json(), encoding="utf-8")

    return build("gmail", "v1", credentials=creds)


def search_gmail_messages(query: str = "in:inbox", max_results: int = 5) -> str:
    """
    Searches Gmail messages using a Gmail search query (e.g. 'in:inbox is:unread', 'from:github')
    and returns sender, subject, date, and snippet.
    """
    try:
        service = _get_gmail_service()
        limit = max(1, min(int(max_results), 10))
        res = (
            service.users()
            .messages()
            .list(userId="me", q=query.strip() or "in:inbox", maxResults=limit)
            .execute()
        )
        messages = res.get("messages", [])
        if not messages:
            return f"No emails found matching: {query}"

        output: List[str] = []
        for idx, item in enumerate(messages, start=1):
            msg = (
                service.users()
                .messages()
                .get(
                    userId="me",
                    id=item["id"],
                    format="metadata",
                    metadataHeaders=["From", "Subject", "Date"],
                )
                .execute()
            )
            headers = {
                h["name"]: h["value"]
                for h in msg.get("payload", {}).get("headers", [])
            }
            snippet = msg.get("snippet", "").strip()
            output.append(
                f"{idx}. Subject: {headers.get('Subject', '(No Subject)')}\n"
                f"   From: {headers.get('From', 'Unknown')}\n"
                f"   Date: {headers.get('Date', 'Unknown')}\n"
                f"   Snippet: {snippet}"
            )

        return "\n\n".join(output)
    except Exception as exc:
        return f"Gmail search error: {exc}"


def create_gmail_draft(to: str, subject: str, body: str) -> str:
    """
    Creates an unsent email draft in Gmail so the user can review before sending.
    """
    try:
        service = _get_gmail_service()
        message = EmailMessage()
        message.set_content(body)
        message["To"] = to.strip()
        message["Subject"] = subject.strip()

        encoded = base64.urlsafe_b64encode(message.as_bytes()).decode("utf-8")
        draft = (
            service.users()
            .drafts()
            .create(userId="me", body={"message": {"raw": encoded}})
            .execute()
        )
        return f"Gmail draft created successfully (Draft ID: {draft.get('id')}) to {to}."
    except Exception as exc:
        return f"Gmail draft error: {exc}"