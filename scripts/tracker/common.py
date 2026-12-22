import time
from urllib.parse import urlsplit
import requests
from requests.adapters import HTTPAdapter
from urllib3.util.retry import Retry

_session = requests.Session()
_session.mount('https://', HTTPAdapter(max_retries=Retry(
    total=3, backoff_factor=1, status_forcelist=(429, 500, 502, 503, 504),
    respect_retry_after_header=True)))
_last = {}


def get(url, **kwargs):
    host = urlsplit(url).hostname
    time.sleep(max(0, _last.get(host, 0) + 1 - time.monotonic()))
    _last[host] = time.monotonic()
    kwargs.setdefault('timeout', (12, 45))
    response = _session.get(url, **kwargs)
    response.raise_for_status()
    return response
