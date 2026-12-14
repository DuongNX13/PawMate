"""Negative controls for check_acceptance.py: every defect must be rejected."""
import copy
import datetime
import json
import pathlib
import unittest

from check_acceptance import evaluate

POLICY = json.loads((pathlib.Path(__file__).parent / "acceptance_policy.json").read_text(encoding="utf-8"))
SHA = "a" * 40
OTHER_SHA = "b" * 40
DIGEST = "sha256:" + "1" * 64
FILE_HASH = "2" * 64
TODAY = datetime.date(2026, 12, 14)


def valid_case():
    runs, seen_runs = {}, {}
    for number, (name, rule) in enumerate(POLICY["controls"].items(), start=1):
        runs[name] = {"run_id": number}
        seen = {"head_sha": SHA, "workflow": rule["workflow"], "status": "completed", "conclusion": "success"}
        if "artifact" in rule:
            runs[name]["digest"] = DIGEST
            seen.update(artifact=rule["artifact"], digest=DIGEST, passed=rule["min_cases"], failed=0)
        seen_runs[name] = seen
    pack = {
        "source_sha": SHA,
        "runs": runs,
        "platforms": {p: {"path": f"{p}.md", "sha256": FILE_HASH} for p in POLICY["platforms"]},
        "risks": [],
        "approvals": [
            {"role": r, "name": "Fixture Person", "date": "2026-12-14", "source_sha": SHA}
            for r in POLICY["approver_roles"]
        ],
    }
    observed = {
        "errors": [],
        "release_sha": SHA,
        "changed_paths": [],
        "runs": seen_runs,
        "files": {f"{p}.md": FILE_HASH for p in POLICY["platforms"]},
    }
    return pack, observed


def risk(**changes):
    base = {"id": "R1", "severity": "medium", "status": "accepted", "owner": "backend",
            "expires": "2027-01-31", "approved_by": "Fixture Person", "reason": "fixture"}
    return {**base, **changes}


class AcceptanceTest(unittest.TestCase):
    def setUp(self):
        self.pack, self.observed = valid_case()

    def errors(self):
        return evaluate(POLICY, self.pack, self.observed, TODAY)

    def assert_rejected(self, text):
        self.assertTrue(any(text in e for e in self.errors()), f"{text!r} not in {self.errors()}")

    def test_valid_pack_passes(self):
        self.assertEqual(self.errors(), [])

    def test_docs_only_delta_passes(self):
        self.observed.update(release_sha=OTHER_SHA, changed_paths=["docs/qa/report.md"])
        self.assertEqual(self.errors(), [])

    def test_source_delta_is_stale(self):
        self.observed.update(release_sha=OTHER_SHA, changed_paths=["docs/a.md", "backend/src/app.ts"])
        self.assert_rejected("stale source")

    def test_unknown_delta_is_stale(self):
        self.observed.update(release_sha=OTHER_SHA, changed_paths=None)
        self.assert_rejected("stale source")

    def test_short_source_sha(self):
        self.pack["source_sha"] = "aaaaaaa"
        self.assert_rejected("source_sha")

    def test_every_control_is_required(self):
        for name in POLICY["controls"]:
            with self.subTest(name):
                self.pack, self.observed = valid_case()
                del self.pack["runs"][name]
                self.assert_rejected(f"{name}: missing")

    def test_run_not_observed(self):
        del self.observed["runs"]["ci"]
        self.assert_rejected("ci: run not observed")

    def test_run_on_other_source(self):
        self.observed["runs"]["d145-pentest"]["head_sha"] = OTHER_SHA
        self.assert_rejected("d145-pentest: ran on")

    def test_run_of_other_workflow(self):
        self.observed["runs"]["codeql"]["workflow"] = ".github/workflows/ci.yml"
        self.assert_rejected("codeql: wrong workflow")

    def test_unsuccessful_runs(self):
        for conclusion in ("failure", "cancelled", "skipped", "timed_out", None):
            with self.subTest(conclusion):
                self.observed["runs"]["supply-chain"]["conclusion"] = conclusion
                self.assert_rejected("supply-chain: not successful")

    def test_wrong_artifact_hash(self):
        self.observed["runs"]["d143-runtime"]["digest"] = "sha256:" + "9" * 64
        self.assert_rejected("d143-runtime: wrong hash")

    def test_hash_absent_on_both_sides(self):
        del self.pack["runs"]["d143-runtime"]["digest"]
        del self.observed["runs"]["d143-runtime"]["digest"]
        self.assert_rejected("d143-runtime: wrong hash")

    def test_missing_case(self):
        self.observed["runs"]["d145-pentest"]["passed"] -= 1
        self.assert_rejected("d145-pentest: 62 passed cases")

    def test_failed_case_inside_green_run(self):
        self.observed["runs"]["d146-recovery"]["failed"] = 1
        self.assert_rejected("d146-recovery: 1 failed")

    def test_collector_failure(self):
        self.observed["errors"] = ["gh api timed out"]
        self.assert_rejected("collector: gh api timed out")

    def test_collector_report_without_error_field(self):
        del self.observed["errors"]
        self.assert_rejected("collector")

    def test_missing_platform(self):
        del self.pack["platforms"]["ios"]
        self.assert_rejected("ios: missing platform evidence")

    def test_platform_file_hash(self):
        self.observed["files"]["android.md"] = "3" * 64
        self.assert_rejected("android: wrong hash")

    def test_approved_platform_waiver_passes(self):
        self.pack["platforms"]["ios"] = {"waiver": "R1"}
        self.pack["risks"] = [risk()]
        self.assertEqual(self.errors(), [])

    def test_platform_waiver_without_risk(self):
        self.pack["platforms"]["ios"] = {"waiver": "R1"}
        self.assert_rejected("ios: waiver R1")

    def test_platform_waiver_with_unapproved_risk(self):
        self.pack["platforms"]["ios"] = {"waiver": "R1"}
        self.pack["risks"] = [risk(approved_by="")]
        self.assert_rejected("ios: waiver R1")

    def test_accepted_risk_passes(self):
        self.pack["risks"] = [risk()]
        self.assertEqual(self.errors(), [])

    def test_bad_risks(self):
        for change, text in (
            ({"approved_by": ""}, "risk R1: missing"),
            ({"owner": ""}, "risk R1: missing"),
            ({"expires": "2026-12-13"}, "risk R1: expired"),
            ({"expires": "soon"}, "risk R1: bad date"),
            ({"severity": "high"}, "risk R1: high cannot be accepted"),
            ({"severity": "High"}, "risk R1: high cannot be accepted"),
            ({"severity": "unknown"}, "risk R1: unknown severity"),
            ({"status": "open"}, "risk R1: not accepted"),
        ):
            with self.subTest(change):
                self.pack["risks"] = [risk(**change)]
                self.assert_rejected(text)

    def test_risk_list_must_be_stated(self):
        del self.pack["risks"]
        self.assert_rejected("risks")

    def test_every_approver_is_required(self):
        for index, role in enumerate(POLICY["approver_roles"]):
            with self.subTest(role):
                self.pack, self.observed = valid_case()
                del self.pack["approvals"][index]
                self.assert_rejected(f"{role}: missing approval")

    def test_approval_of_other_source(self):
        self.pack["approvals"][0]["source_sha"] = OTHER_SHA
        self.assert_rejected("tech-lead: approval is for another source")

    def test_approval_without_name_or_with_future_date(self):
        self.pack["approvals"][1]["name"] = " "
        self.pack["approvals"][2]["date"] = "2027-01-01"
        self.assert_rejected("qa: approval has no name")
        self.assert_rejected("product-owner: bad approval date")

    def test_empty_input_is_rejected(self):
        self.assertTrue(evaluate(POLICY, {}, {}, TODAY))

    def test_inputs_are_not_mutated(self):
        before = copy.deepcopy((self.pack, self.observed))
        self.errors()
        self.assertEqual(before, (self.pack, self.observed))


if __name__ == "__main__":
    unittest.main()
