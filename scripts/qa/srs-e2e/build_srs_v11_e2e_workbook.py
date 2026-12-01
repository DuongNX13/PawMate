from __future__ import annotations

import csv
import hashlib
import json
from pathlib import Path
from typing import Any

from openpyxl import Workbook, load_workbook
from openpyxl.chart import BarChart, Reference
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter


ROOT = Path(__file__).resolve().parents[3]
PACK = ROOT / "docs" / "qa" / "srs-e2e" / "2026-08-03"
OUTPUT = PACK / "PawMate_SRS_v1.1_E2E_Testcases_Android_First.xlsx"

DEEP_GREEN = "2D6A4F"
MINT = "95D5B2"
LIGHT_BEIGE = "E9F5DB"
BROWN = "5C3C25"
WHITE = "FFFFFF"
PALE_GREEN = "DDF2E5"
PALE_RED = "FCE8E6"
PALE_AMBER = "FFF2CC"
THIN = Side(style="thin", color="C8D6CD")


def read_json(name: str) -> dict[str, Any]:
    return json.loads((PACK / name).read_text(encoding="utf-8"))


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def list_text(values: list[str]) -> str:
    return "\n".join(f"{index}. {value}" for index, value in enumerate(values, 1))


def steps_text(steps: list[dict[str, str]], key: str) -> str:
    return "\n".join(
        f"{index}. {step[key]}" for index, step in enumerate(steps, 1)
    )


def style_sheet(ws, freeze: str = "A2", filter_range: str | None = None) -> None:
    ws.freeze_panes = freeze
    ws.sheet_view.showGridLines = False
    if filter_range:
        ws.auto_filter.ref = filter_range
    for cell in ws[1]:
        cell.fill = PatternFill("solid", fgColor=DEEP_GREEN)
        cell.font = Font(color=WHITE, bold=True)
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        cell.border = Border(bottom=THIN)
    ws.row_dimensions[1].height = 30


def add_rows(ws, rows: list[list[Any]]) -> None:
    for row_index, row in enumerate(rows, 2):
        ws.append(row)
        fill = PatternFill(
            "solid", fgColor=WHITE if row_index % 2 == 0 else "F7FBF8"
        )
        for cell in ws[row_index]:
            cell.fill = fill
            cell.alignment = Alignment(vertical="top", wrap_text=True)
            cell.border = Border(bottom=THIN)


def set_widths(ws, widths: dict[int, float]) -> None:
    for index, width in widths.items():
        ws.column_dimensions[get_column_letter(index)].width = width


def main() -> None:
    requirements_payload = read_json("requirement-inventory.json")
    testcase_payload = read_json("testcase-catalog.json")
    execution_matrix = read_json("android-execution-matrix.json")
    requirements = requirements_payload["requirements"]
    testcases = testcase_payload["testcases"]

    workbook = Workbook()
    overview = workbook.active
    overview.title = "Overview"
    overview.sheet_view.showGridLines = False
    overview["A1"] = "PawMate SRS v1.1 — E2E Test Pack (Android-first)"
    overview["A1"].font = Font(size=18, bold=True, color=WHITE)
    overview["A1"].fill = PatternFill("solid", fgColor=DEEP_GREEN)
    overview.merge_cells("A1:F1")
    overview["A2"] = "Generated"
    overview["B2"] = "2026-08-03"
    overview["A3"] = "Execution claim"
    overview["B3"] = "AUTOMATED_ANDROID_BASELINE_PASS; manual/hybrid remainder is not claimed"
    overview["A4"] = "Requirements"
    overview["B4"] = len(requirements)
    overview["A5"] = "Testcases designed"
    overview["B5"] = len(testcases)
    overview["A6"] = "P0 / P1"
    overview["B6"] = "148 / 595"
    overview["A7"] = "Android device integration"
    overview["B7"] = "11/11 PASS across 10 files; fatal/ANR=0"
    overview["A8"] = "Full mobile"
    overview["B8"] = "660 PASS / 1 intentional skip; line coverage 84.48%"
    overview["A9"] = "Backend"
    overview["B9"] = "348 PASS / 10 configured skip; opt-in PostgreSQL 10/10 PASS; line coverage 82.62%; audit 0"
    overview["A10"] = "Open product defects in executed scope"
    overview["B10"] = 0
    overview["A11"] = "Residual"
    overview["B11"] = "300 HYBRID + 110 AUTOMATE_LATER cases need later/manual execution"
    for row in range(2, 12):
        overview[f"A{row}"].font = Font(bold=True, color=BROWN)
        overview[f"A{row}"].fill = PatternFill("solid", fgColor=LIGHT_BEIGE)
        overview[f"B{row}"].alignment = Alignment(wrap_text=True, vertical="top")
    overview.column_dimensions["A"].width = 34
    overview.column_dimensions["B"].width = 95

    overview["D3"] = "Execution group"
    overview["E3"] = "Cases"
    overview["F3"] = "Automate now"
    for cell in overview[3][3:6]:
        cell.fill = PatternFill("solid", fgColor=MINT)
        cell.font = Font(bold=True, color=DEEP_GREEN)
    for row_index, group in enumerate(execution_matrix["groups"], 4):
        overview.cell(row_index, 4, group["id"])
        overview.cell(row_index, 5, group["caseCount"])
        overview.cell(row_index, 6, group["automatedNowCount"])
    chart = BarChart()
    chart.title = "Testcase volume by execution group"
    chart.y_axis.title = "Cases"
    chart.x_axis.title = "Group"
    data = Reference(overview, min_col=5, max_col=6, min_row=3, max_row=12)
    categories = Reference(overview, min_col=4, min_row=4, max_row=12)
    chart.add_data(data, titles_from_data=True)
    chart.set_categories(categories)
    chart.height = 8
    chart.width = 18
    overview.add_chart(chart, "D15")

    sources = workbook.create_sheet("Locked Sources")
    sources.append(["Phase", "Workbook", "SHA-256", "Screens", "Flows"])
    add_rows(
        sources,
        [
            [
                item["phase"],
                item["path"],
                item["sha256"],
                item["screenCount"],
                item["flowCount"],
            ]
            for item in requirements_payload["sourceWorkbooks"]
        ],
    )
    style_sheet(sources, filter_range=f"A1:E{sources.max_row}")
    set_widths(sources, {1: 10, 2: 90, 3: 68, 4: 12, 5: 12})

    req_sheet = workbook.create_sheet("Requirements")
    req_headers = [
        "REQ_ID", "Phase", "Screen", "Category", "Statement", "Source",
        "Business Rule", "Actor", "Precondition", "Primary Flow",
        "Exception Flow", "Constraints", "Testability",
    ]
    req_sheet.append(req_headers)
    add_rows(
        req_sheet,
        [
            [
                item["req_id"], item["phase"], item["screen_id"],
                item["category"], item["statement"], item["source"],
                item["business_rule"], item["actor"], item["precondition"],
                item["primary_flow"], item["exception_flow"],
                item["constraints"], item["testability"],
            ]
            for item in requirements
        ],
    )
    style_sheet(req_sheet, filter_range=f"A1:M{req_sheet.max_row}")
    set_widths(req_sheet, {1: 25, 2: 9, 3: 12, 4: 16, 5: 95, 6: 55, 7: 55, 8: 40, 9: 65, 10: 85, 11: 65, 12: 65, 13: 34})

    tc_sheet = workbook.create_sheet("E2E Testcases")
    tc_headers = [
        "TC_ID", "REQ_IDs", "Priority", "Screen", "Execution Group",
        "Automation", "Testability", "Title", "Objective", "Actor",
        "Environment", "Preconditions", "Test Data", "Steps", "Expected Results",
        "Cleanup", "Evidence Required", "Execution Status", "Actual Result",
        "Evidence Path", "Defect ID", "Executor", "Executed At",
    ]
    tc_sheet.append(tc_headers)
    add_rows(
        tc_sheet,
        [
            [
                case["tc_id"], ", ".join(case["linked_req_ids"]), case["priority"],
                case["screen_id"], case["execution_group"],
                case["automation_disposition"], case["testability"], case["title"],
                case["objective"], case["actor"], case["environment"],
                list_text(case["preconditions"]), list_text(case["test_data"]),
                steps_text(case["steps"], "action"),
                steps_text(case["steps"], "expected"), list_text(case["cleanup"]),
                list_text(case["evidence"]), "NOT_EXECUTED_EXACT_CASE",
                "", "", "", "", "",
            ]
            for case in testcases
        ],
    )
    style_sheet(tc_sheet, filter_range=f"A1:W{tc_sheet.max_row}")
    set_widths(
        tc_sheet,
        {
            1: 30, 2: 32, 3: 9, 4: 11, 5: 26, 6: 18, 7: 32, 8: 55,
            9: 70, 10: 38, 11: 55, 12: 70, 13: 45, 14: 85, 15: 85,
            16: 45, 17: 50, 18: 25, 19: 45, 20: 55, 21: 18, 22: 18, 23: 22,
        },
    )
    for row in range(2, tc_sheet.max_row + 1):
        tc_sheet.row_dimensions[row].height = 75
        status = tc_sheet.cell(row, 18)
        status.fill = PatternFill("solid", fgColor=PALE_AMBER)

    trace = workbook.create_sheet("Traceability")
    with (PACK / "traceability-matrix.csv").open(encoding="utf-8-sig", newline="") as handle:
        rows = list(csv.reader(handle))
    for row in rows:
        trace.append(row)
    style_sheet(trace, filter_range=f"A1:M{trace.max_row}")
    set_widths(trace, {1: 26, 2: 9, 3: 11, 4: 16, 5: 30, 6: 9, 7: 28, 8: 27, 9: 21, 10: 34, 11: 20, 12: 50, 13: 18})

    execution = workbook.create_sheet("Android Execution")
    execution.append([
        "Group", "Designed Cases", "P0", "Automate Now", "Fresh Android Result",
        "Representative Evidence", "Residual",
    ])
    evidence_by_group = {
        "onboarding-auth": "runtime/day78-android-onboarding-smoke.raw.txt",
        "auth-home-pet-profile": "runtime/day78-android-auth-home-pet-profile.raw.txt; runtime/day78-android-pet-crud-full.raw.txt",
        "vet-map-list": "runtime/day78-android-vet-map-list.raw.txt; runtime-vet-list-retest/day78-android-vet-list-render.raw.txt",
        "health-persistence": "runtime/day78-android-health-persistence.raw.txt",
        "reminder-notification": "runtime/day78-android-reminder-notification.raw.txt",
        "rescue-flow": "runtime/day78-android-rescue-conflict-recovery.raw.txt; quality/feature-flags-day40-create-postfix.raw.txt",
        "adoption-flow": "runtime/day78-android-adoption-full.raw.txt; quality/backend-full-gate.raw.txt",
        "preferences-health-hub": "runtime/day78-android-health-preferences-full.raw.txt",
        "global-android": "runtime/release-cold.png; quality/flutter-test-coverage.raw.txt",
    }
    add_rows(
        execution,
        [
            [
                group["id"], group["caseCount"], group["p0Count"],
                group["automatedNowCount"], "AUTOMATED_BASELINE_PASS",
                evidence_by_group[group["id"]],
                "Exact 743-case manual execution is not claimed",
            ]
            for group in execution_matrix["groups"]
        ],
    )
    style_sheet(execution, filter_range=f"A1:G{execution.max_row}")
    set_widths(execution, {1: 28, 2: 16, 3: 10, 4: 18, 5: 28, 6: 100, 7: 50})
    for row in range(2, execution.max_row + 1):
        execution.cell(row, 5).fill = PatternFill("solid", fgColor=PALE_GREEN)

    journeys = workbook.create_sheet("Device Journeys")
    journeys.append(["Journey", "Test File", "Status", "Evidence"])
    device_rows = [
        ("onboarding-smoke", "app_smoke_test.dart", "PASS", "runtime/day78-android-onboarding-smoke.raw.txt"),
        ("pet-crud-full", "day20_pet_home_profile_test.dart", "PASS", "runtime/day78-android-pet-crud-full.raw.txt"),
        ("auth-home-pet-profile", "day21_auth_home_pet_profile_gate_test.dart", "PASS", "runtime/day78-android-auth-home-pet-profile.raw.txt"),
        ("vet-map-list (2 tests)", "day23_vet_finder_device_test.dart", "PASS", "runtime/day78-android-vet-map-list.raw.txt"),
        ("vet-list-render", "day23_vet_list_device_test.dart", "PASS", "runtime-vet-list-retest/day78-android-vet-list-render.raw.txt"),
        ("rescue-conflict-recovery", "day48_rescue_interaction_device_test.dart", "PASS", "runtime/day78-android-rescue-conflict-recovery.raw.txt"),
        ("reminder-notification", "day6_reminder_notification_test.dart", "PASS", "runtime/day78-android-reminder-notification.raw.txt"),
        ("health-persistence", "health_backend_persistence_test.dart", "PASS", "runtime/day78-android-health-persistence.raw.txt"),
        ("adoption-full", "srs_adoption_full_journey_test.dart", "PASS", "runtime/day78-android-adoption-full.raw.txt"),
        ("health-preferences-full", "srs_health_preferences_full_journey_test.dart", "PASS", "runtime/day78-android-health-preferences-full.raw.txt"),
    ]
    add_rows(journeys, [list(row) for row in device_rows])
    style_sheet(journeys, filter_range=f"A1:D{journeys.max_row}")
    set_widths(journeys, {1: 34, 2: 48, 3: 12, 4: 95})
    for row in range(2, journeys.max_row + 1):
        journeys.cell(row, 3).fill = PatternFill("solid", fgColor=PALE_GREEN)

    defects = workbook.create_sheet("Defect Ledger")
    defects.append(["Defect ID", "Class", "Severity", "Summary", "Status", "Evidence / Fix"])
    defect_rows = [
        ["SRS-SPEC-001", "SPEC_DEFECT", "P1", "P1-02 labels Password/Forgot password are structurally swapped", "OPEN_BA_REVIEW", "Source workbook P1-02"],
        ["E2E-TEST-001", "TEST_DEFECT", "P1", "Android screenshot plugin exception blocked Vet/Rescue assertions", "RESOLVED", "MissingPluginException is isolated; assertions continue; exact-release screenshot stays separate"],
        ["E2E-TEST-002", "TEST_DEFECT", "P1", "Adoption fixture waits/IME were nondeterministic", "RESOLVED", "Explicit callbacks, polling, cleanup"],
        ["E2E-TEST-003", "TEST_DEFECT", "P1", "Health Hub lazy list finder failed before scroll", "RESOLVED", "dragUntilVisible"],
        ["E2E-TEST-004", "TEST_DEFECT", "P1", "Soft-deleted E2E pets/dependents caused DB drift", "RESOLVED", "Scoped physical cleanup and baseline verification"],
        ["E2E-TEST-005", "TEST_DEFECT", "P1", "Feature profile oracle only understood Day39", "RESOLVED", "Oracle now checks explicit browse/create environment values"],
        ["E2E-HARNESS-001", "DATA_OR_ENV", "P1", "Release/debug signature and Android timezone setup blocked preflight", "RESOLVED", "Controlled uninstall and alarm timezone command"],
        ["E2E-HARNESS-002", "DATA_OR_ENV", "P1", "PowerShell treated Flutter stderr as terminating", "RESOLVED", "Launcher preserves native exit code"],
        ["E2E-HARNESS-003", "DATA_OR_ENV", "P1", "Day 66 PostgreSQL schema drift broke Rescue radius and keyset pagination", "RESOLVED", "Backup + local-only reconcile; Timestamptz Prisma contract; schema-aware lane preflight; PostgreSQL opt-in 10/10 PASS"],
        ["E2E-GEN-001", "TEST_DEFECT", "P1", "Duplicate generator key and pre-execution matrix claimed PASS", "RESOLVED", "Unique fields; planned gates default to NOT_EXECUTED/null"],
    ]
    add_rows(defects, defect_rows)
    style_sheet(defects, filter_range=f"A1:F{defects.max_row}")
    set_widths(defects, {1: 24, 2: 20, 3: 10, 4: 75, 5: 24, 6: 90})
    for row in range(2, defects.max_row + 1):
        status = defects.cell(row, 5)
        status.fill = PatternFill(
            "solid", fgColor=PALE_GREEN if status.value == "RESOLVED" else PALE_AMBER
        )

    workbook.properties.title = "PawMate SRS v1.1 E2E Testcases Android First"
    workbook.properties.subject = "SRS-derived traceable E2E test pack"
    workbook.properties.creator = "Codex"
    workbook.save(OUTPUT)

    # Round-trip structural verification; formula evaluation is intentionally absent.
    check = load_workbook(OUTPUT, read_only=True, data_only=False)
    expected = {
        "Overview", "Locked Sources", "Requirements", "E2E Testcases",
        "Traceability", "Android Execution", "Device Journeys", "Defect Ledger",
    }
    if set(check.sheetnames) != expected:
        raise RuntimeError(f"Workbook sheet mismatch: {check.sheetnames}")
    if check["Requirements"].max_row != len(requirements) + 1:
        raise RuntimeError("Requirement row count mismatch")
    if check["E2E Testcases"].max_row != len(testcases) + 1:
        raise RuntimeError("Testcase row count mismatch")
    check.close()

    print(json.dumps({
        "status": "PASS",
        "path": str(OUTPUT.relative_to(ROOT)).replace("\\", "/"),
        "bytes": OUTPUT.stat().st_size,
        "sha256": sha256(OUTPUT),
        "sheets": 8,
        "requirements": len(requirements),
        "testcases": len(testcases),
    }, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
