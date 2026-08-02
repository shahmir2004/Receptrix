"""
Supabase client singleton.
Uses the service-role key so all DB calls bypass RLS.
(RLS policies exist for the future React frontend; the Python backend
operates as a trusted service and never uses the anon/JWT path.)

User-session GoTrue flows (sign-in/sign-up/refresh) must NOT run on the
service singleton: supabase-py rebinds the client's PostgREST auth to the
signed-in user's JWT, silently downgrading every later DB call to that
user's RLS view. Use create_user_auth_client() for those flows instead.
"""
import os
from supabase import create_client, Client, ClientOptions

_client: Client | None = None


def get_supabase() -> Client:
    """Return the shared Supabase service-role client, creating it on first call."""
    global _client
    if _client is None:
        url = os.getenv("SUPABASE_URL", "")
        key = os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
        if not url or not key:
            raise RuntimeError(
                "SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in .env"
            )
        _client = create_client(url, key)
    return _client


def create_user_auth_client() -> Client:
    """Return a throwaway anon-key client for user-session auth calls
    (sign-in/sign-up/refresh/resend). Discard it after the call."""
    url = os.getenv("SUPABASE_URL", "")
    key = os.getenv("SUPABASE_ANON_KEY", "") or os.getenv("SUPABASE_SERVICE_ROLE_KEY", "")
    if not url or not key:
        raise RuntimeError(
            "SUPABASE_URL and SUPABASE_ANON_KEY must be set in .env"
        )
    return create_client(
        url,
        key,
        options=ClientOptions(auto_refresh_token=False, persist_session=False),
    )
