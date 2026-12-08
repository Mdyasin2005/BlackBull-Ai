# X:\New\backend\tools\datetime_tool.py

from datetime import datetime
from zoneinfo import ZoneInfo


def get_current_datetime(timezone_name: str = "Asia/Kolkata") -> str:
    """
    Returns the current local date, time, and weekday for a given IANA timezone.
    Defaults to Asia/Kolkata (IST).
    """
    try:
        tz = ZoneInfo(timezone_name)
    except Exception:
        tz = ZoneInfo("Asia/Kolkata")
        timezone_name = "Asia/Kolkata"

    now = datetime.now(tz)
    return now.strftime(f"%A, %B %d, %Y at %I:%M:%S %p ({timezone_name})")