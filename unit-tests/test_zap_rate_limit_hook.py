"""Fast offline behavior tests for ZAP's host-bounded rate limiter hook."""

import importlib.util
import os
import pathlib
import unittest
from unittest.mock import patch

PATH = (
    pathlib.Path(__file__).resolve().parents[1]
    / "scripts/security/zap-rate-limit-hook.py"
)
SPEC = importlib.util.spec_from_file_location("zap_rate_limit_hook", PATH)
HOOK = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(HOOK)


class FakeNetwork:
    def __init__(self, response="OK"):
        self.response = response
        self.calls = []

    def add_rate_limit_rule(self, **kwargs):
        self.calls.append(kwargs)
        return self.response


class FakeReplacer:
    def __init__(self, response="OK"):
        self.response = response
        self.calls = []

    def add_rule(self, **kwargs):
        self.calls.append(kwargs)
        return self.response


class FakeZap:
    def __init__(self, response="OK", replacer_response="OK"):
        self.network = FakeNetwork(response)
        self.replacer = FakeReplacer(replacer_response)


class RateLimitHookTest(unittest.TestCase):
    def setUp(self):
        self.run_id = patch.dict(
            os.environ,
            {
                "GITHUB_REPOSITORY": "AlbanAndrieu/nabla-site-bababou",
                "ZAP_SCAN_RUN_ID": "12345",
            },
        )
        self.run_id.start()
        self.addCleanup(self.run_id.stop)

    def test_production_redirects_share_one_request_per_second(self):
        zap = FakeZap()
        returned = HOOK.zap_started(zap, "https://www.bababou.com/")
        self.assertEqual(returned[0], zap)
        options = zap.network.calls[0]
        self.assertEqual(options["requestspersecond"], "1")
        self.assertEqual(options["groupby"], "rule")
        self.assertEqual(options["matchregex"], "true")
        self.assertEqual(options["matchstring"], r"^(?:www\.)?bababou\.com$")

    def test_preview_uses_exact_hostname(self):
        zap = FakeZap()
        HOOK.zap_started(zap, "https://bababou-preview-123.vercel.app/en/nre")
        options = zap.network.calls[0]
        self.assertEqual(options["matchregex"], "false")
        self.assertEqual(options["matchstring"], "bababou-preview-123.vercel.app")

    def test_out_of_scope_and_insecure_targets_are_refused(self):
        for url in (
            "http://www.bababou.com/",
            "https://evil.example/",
            "https://vercel.app/",
            "https://www.bababou.com.evil.example/",
        ):
            with self.subTest(url=url):
                zap = FakeZap()
                with self.assertRaises(RuntimeError):
                    HOOK.zap_started(zap, url)
                self.assertFalse(zap.network.calls)

    def test_zap_attribution_is_visible_in_http_logs_not_a_bypass(self):
        zap = FakeZap()
        HOOK.zap_started(zap, "https://www.bababou.com/")
        self.assertEqual(len(zap.replacer.calls), 2)
        by_header = {call["matchstring"]: call for call in zap.replacer.calls}
        self.assertEqual(
            by_header["X-Nabla-Scan"]["replacement"],
            "nabla-site-bababou/zap/12345",
        )
        self.assertEqual(
            by_header["User-Agent"]["replacement"],
            "Nabla-Security-Scan/1.0 (nabla-site-bababou; zap)",
        )
        self.assertEqual(by_header["X-Nabla-Scan"]["matchtype"], "REQ_HEADER")
        self.assertEqual(by_header["X-Nabla-Scan"]["enabled"], "true")

    def test_untracked_run_and_missing_replacer_fail_closed(self):
        with (
            patch.dict(os.environ, {"ZAP_SCAN_RUN_ID": "123\r\nInjected: yes"}),
            self.assertRaisesRegex(RuntimeError, "ZAP_SCAN_ID_REQUIRED"),
        ):
            HOOK.zap_started(FakeZap(), "https://www.bababou.com/")
        with self.assertRaisesRegex(RuntimeError, "ZAP_SCAN_MARKER_NOT_ENABLED"):
            HOOK.zap_started(
                FakeZap(replacer_response="UNSUPPORTED"),
                "https://www.bababou.com/",
            )

    def test_other_site_or_unknown_repository_is_refused(self):
        for repository in ("AlbanAndrieu/nabla-site-alban", "evil/repository", ""):
            with (
                self.subTest(repository=repository),
                patch.dict(os.environ, {"GITHUB_REPOSITORY": repository}),
                self.assertRaisesRegex(
                    RuntimeError,
                    "OUT_OF_SCOPE|REPOSITORY_REQUIRED",
                ),
            ):
                HOOK.zap_started(FakeZap(), "https://www.bababou.com/")

    def test_missing_rate_limit_addon_fails_closed(self):
        with self.assertRaisesRegex(RuntimeError, "ZAP_THROTTLE_NOT_ENABLED"):
            HOOK.zap_started(FakeZap("UNSUPPORTED"), "https://www.bababou.com/")


if __name__ == "__main__":
    unittest.main()
