"""
Vapi assistant/tool schema smoke tests.
Run with: python tests/test_vapi_agent_schema.py
"""

import os
import sys
from pathlib import Path

os.environ.setdefault("VAPI_WEBHOOK_SECRET", "test-secret")
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from vapi_agent import TOOL_NAMES, build_assistant_payload, resolve_business_from_vapi_message, vapi_tool_payloads


def test_all_tools_present():
    payloads = vapi_tool_payloads("https://example.com")
    registered = {payload["function"]["name"] for payload in payloads}
    missing = set(TOOL_NAMES) - registered
    assert not missing, f"Missing Vapi tools: {missing}"
    print(f"PASS - all {len(TOOL_NAMES)} Vapi tools present: {sorted(registered)}")


def test_tool_server_uses_vapi_webhook():
    payloads = vapi_tool_payloads("https://example.com")
    for payload in payloads:
        assert payload["server"]["url"] == "https://example.com/webhooks/vapi"
        assert payload["server"]["headers"]["X-Vapi-Secret"] == "test-secret"
    print("PASS - tool server URL and secret header configured")


def test_artifacts_always_disabled_regardless_of_hipaa():
    """Recording/transcripts/logging stay off for every tenant, HIPAA or not.

    This is the single biggest reduction in exposure and must never become
    conditional on the paid HIPAA add-on.
    """
    for hipaa in (False, True):
        payload = build_assistant_payload(
            "00000000-0000-0000-0000-000000000001",
            {"greeting": "Hello from Receptrix."},
            "https://example.com",
            ["tool_1"],
            business_type="dental_clinic",
            hipaa_enabled=hipaa,
        )
        assert payload["artifactPlan"]["recordingEnabled"] is False
        assert payload["artifactPlan"]["loggingEnabled"] is False
        assert payload["artifactPlan"]["transcriptPlan"]["enabled"] is False
        assert payload["model"]["toolIds"] == ["tool_1"]
    print("PASS - Vapi storage artifacts disabled for both HIPAA settings")


def test_hipaa_follows_the_business_setting():
    """HIPAA is a paid add-on, not a default. It used to be hardcoded True, which
    asserted a compliance posture with no BAA behind it."""
    business_id = "00000000-0000-0000-0000-000000000001"
    off = build_assistant_payload(
        business_id, {}, "https://example.com", business_type="dental_clinic", hipaa_enabled=False
    )
    on = build_assistant_payload(
        business_id, {}, "https://example.com", business_type="medical_clinic", hipaa_enabled=True
    )
    assert off["compliancePlan"]["hipaaEnabled"] is False
    assert off["metadata"]["hipaa_mode"] == "false"
    assert on["compliancePlan"]["hipaaEnabled"] is True
    assert on["metadata"]["hipaa_mode"] == "true"
    print("PASS - compliancePlan follows the per-business HIPAA setting")


def test_system_prompt_matches_business_type():
    """Every tenant used to get "You are the AI receptionist for a US medical clinic",
    including dental practices and salons."""
    business_id = "00000000-0000-0000-0000-000000000001"

    def prompt_for(business_type):
        payload = build_assistant_payload(
            business_id, {}, "https://example.com",
            business_type=business_type, hipaa_enabled=False,
        )
        return payload["model"]["messages"][0]["content"].lower()

    assert "dental and orthodontic" in prompt_for("dental_clinic")
    assert "medical clinic" in prompt_for("medical_clinic")
    general = prompt_for("general_business")
    assert "service business" in general
    assert "medical clinic" not in general
    print("PASS - system prompt branches by business type")


def test_native_transfer_tool_is_inline_and_per_tenant():
    """transfer_call used to return a number as JSON text, so the call was never
    bridged. The destination is per-tenant, so it cannot be a shared tool id."""
    payload = build_assistant_payload(
        "00000000-0000-0000-0000-000000000001",
        {"transfer_phone": "(415) 555-0142"},
        "https://example.com",
        ["tool_1"],
        business_type="dental_clinic",
        hipaa_enabled=False,
    )
    tools = payload["model"].get("tools") or []
    transfer = [t for t in tools if t.get("type") == "transferCall"]
    assert transfer, "native transferCall tool missing"
    assert transfer[0]["destinations"][0]["number"] == "+14155550142"
    print("PASS - native transferCall present with normalized E.164 destination")


def test_vapi_metadata_resolves_demo_business():
    business_id = "00000000-0000-0000-0000-000000000001"
    message = {
        "type": "tool-calls",
        "call": {
            "id": "call_demo",
            "assistantOverrides": {
                "metadata": {"receptrix_business_id": business_id},
            },
        },
    }
    assert resolve_business_from_vapi_message(message) == business_id
    print("PASS - Vapi assistant override metadata resolves landing demo business")


if __name__ == "__main__":
    tests = [
        test_all_tools_present,
        test_tool_server_uses_vapi_webhook,
        test_artifacts_always_disabled_regardless_of_hipaa,
        test_hipaa_follows_the_business_setting,
        test_system_prompt_matches_business_type,
        test_native_transfer_tool_is_inline_and_per_tenant,
        test_vapi_metadata_resolves_demo_business,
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
    print(f"\nAll {len(tests)} Vapi schema tests passed.")
