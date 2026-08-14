"""The app must import cleanly.

This exists because a deploy failed on `Exception: No "request" or "websocket"
argument on function "arm_line_verification"` - slowapi validates the signature of
every rate-limited endpoint at decoration time, which is import time. `py_compile`
and a type check both pass on that code; only importing the module catches it.

The same import guards a whole class of failure that only shows up on boot:
annotations referencing a name that was never imported, a route decorated twice, a
missing dependency, a circular import between new modules.

Run with: python tests/test_app_boots.py
"""

import os
import sys
from pathlib import Path

# Dummy credentials. Nothing here connects - the Supabase client is constructed
# lazily inside request handlers, so import only needs the names to exist.
os.environ.setdefault("SUPABASE_URL", "https://example.supabase.co")
os.environ.setdefault("SUPABASE_SERVICE_ROLE_KEY", "test-service-role-key")
os.environ.setdefault("SUPABASE_ANON_KEY", "test-anon-key")
os.environ.setdefault("VAPI_WEBHOOK_SECRET", "test-secret")

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


def test_app_imports():
    import main

    assert main.app is not None
    assert len(main.app.routes) > 20, "suspiciously few routes registered"
    print(f"PASS - app imports, {len(main.app.routes)} routes registered")


def test_rate_limited_endpoints_accept_request():
    """Every @limiter.limit endpoint needs a `request` arg or the app dies on boot.

    Checked statically as well as by import, so the failure names the offending
    function instead of surfacing as one opaque exception from inside slowapi.
    """
    import ast

    source = (Path(__file__).resolve().parents[1] / "main.py").read_text(encoding="utf-8")
    broken = []
    for node in ast.walk(ast.parse(source)):
        if not isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            continue
        rate_limited = any(
            isinstance(d, ast.Call)
            and isinstance(d.func, ast.Attribute)
            and d.func.attr == "limit"
            for d in node.decorator_list
        )
        if not rate_limited:
            continue
        args = [a.arg for a in node.args.args] + [a.arg for a in node.args.kwonlyargs]
        if "request" not in args and "websocket" not in args:
            broken.append(f"{node.name} (line {node.lineno})")

    assert not broken, "rate-limited endpoints missing a `request` argument: " + ", ".join(broken)
    print("PASS - every rate-limited endpoint takes a request argument")


def test_critical_routes_registered():
    """Routes the first client's journey depends on."""
    import main

    paths = {getattr(route, "path", "") for route in main.app.routes}
    required = {
        "/auth/signup",
        "/business/voice/provision",
        "/business/voice/verify",
        "/billing/checkout",
        "/billing/onboarding-checkout",
        "/billing/overview",
        "/webhooks/vapi",
        "/webhooks/lemonsqueezy",
        "/admin/businesses/{business_id}/plan",
        "/admin/invoices/{invoice_id}/settle",
    }
    missing = required - paths
    assert not missing, f"missing routes: {sorted(missing)}"
    print(f"PASS - all {len(required)} critical routes registered")


if __name__ == "__main__":
    tests = [
        test_app_imports,
        test_rate_limited_endpoints_accept_request,
        test_critical_routes_registered,
    ]
    failures = []
    for test in tests:
        try:
            test()
        except Exception as exc:
            print(f"FAIL - {test.__name__}: {exc}")
            failures.append(test.__name__)
    if failures:
        raise SystemExit(1)
    print(f"\nAll {len(tests)} boot tests passed.")
