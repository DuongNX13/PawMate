from __future__ import annotations

import csv
import hashlib
import json
import re
from collections import Counter, defaultdict
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any, Iterable

from openpyxl import load_workbook


ROOT = Path(r"D:\My Playground\PawMate")
SOURCE_DIR = ROOT / "docs" / "product" / "srs_v031_day37_38_update_2026-07-22"
OUTPUT_DIR = ROOT / "docs" / "qa" / "srs-e2e" / "2026-08-03"

BOOKS = {
    "P1": {
        "path": SOURCE_DIR / "PawMate_SRS_Phase1_22-07-2026_v1.1.xlsx",
        "sha256": "0941F3BD4BDA4228AB137AC5A172919D5A7A1329C17D92FCBF09F8FDB8E78248",
        "label": "Phase 1",
    },
    "P2": {
        "path": SOURCE_DIR / "PawMate_SRS_Phase2_22-07-2026_v1.1.xlsx",
        "sha256": "8B53E336AB1B4042335C786648083D275A96D0E5DDB3101437D0A97AD0C418ED",
        "label": "Phase 2",
    },
}

GLOBAL_REQUIREMENTS = [
    ("REQ-GLOBAL-ANDROID-001", "Cold start", "App khởi động lạnh trên Android API 35 không crash/ANR và đạt ngưỡng 8 giây."),
    ("REQ-GLOBAL-ANDROID-002", "Lifecycle", "Background/resume, process death và relaunch không làm mất dữ liệu đã lưu hoặc bypass auth."),
    ("REQ-GLOBAL-ANDROID-003", "Back/navigation", "Back, deep link, returnTo và bottom-nav branch restoration trả về màn an toàn, không collision."),
    ("REQ-GLOBAL-ANDROID-004", "Permissions", "Location, notification và media permission hỗ trợ grant, deny, retry và return-from-settings."),
    ("REQ-GLOBAL-ANDROID-005", "Offline/retry", "Mất mạng hiển thị state phù hợp, không mất draft/cache và retry có thể phục hồi."),
    ("REQ-GLOBAL-UI-001", "Responsive widths", "Mọi màn không overflow/che CTA tại width 360/390/412/430."),
    ("REQ-GLOBAL-UI-002", "Text scale", "Mọi màn hỗ trợ text scale 1.0/1.3/2.0; nội dung và CTA quan trọng không truncate."),
    ("REQ-GLOBAL-UI-003", "Safe area/IME", "SafeArea và keyboard inset không che field, content hoặc submit action."),
    ("REQ-GLOBAL-UI-004", "Touch target", "CTA/control tương tác có vùng chạm tối thiểu 48x48; compact 36 chỉ dùng một dòng ở scale <=1.3."),
    ("REQ-GLOBAL-UI-005", "Typography", "Be Vietnam Pro và type scale SRS v1.1 được áp dụng nhất quán, không lệch baseline/cắt chữ."),
    ("REQ-GLOBAL-UI-006", "Chocomint contrast", "Chocomint dùng semantic colors; text thường >=4.5:1, text lớn/control >=3:1, trạng thái không chỉ bằng màu."),
    ("REQ-GLOBAL-UI-007", "Bottom navigation", "Bottom nav đúng Home/Vet/Health/Rescue/Profile, active state đúng và không che content."),
    ("REQ-GLOBAL-A11Y-001", "TalkBack", "Luồng P0 có tên/role/state đúng, thứ tự focus hợp lý và thao tác được bằng TalkBack."),
    ("REQ-GLOBAL-SEC-001", "Auth fail closed", "Route protected, token lỗi và returnTo không hợp lệ fail-closed về Login hoặc fallback an toàn."),
    ("REQ-GLOBAL-SEC-002", "Privacy", "Log/screenshot/cache không lộ token, mật khẩu, địa chỉ chính xác hoặc dữ liệu người thật."),
    ("REQ-GLOBAL-STATE-001", "Duplicate/concurrent action", "Double tap/retry không tạo bản ghi trùng và action có side effect giữ idempotency."),
    ("REQ-GLOBAL-FLAG-001", "Production Rescue fail closed", "Production rescueBrowse=false/rescueCreate=false không gọi Rescue API và route bị tắt trả fallback an toàn."),
    ("REQ-GLOBAL-FLAG-002", "Staging Rescue opt in", "Staging true/true mở browse/create/detail/comment/status/discussion bằng dữ liệu test và không ảnh hưởng production."),
    ("REQ-GLOBAL-DATA-001", "Data isolation", "Dữ liệu owner-scoped không đọc/sửa/xóa chéo tài khoản; cleanup trả DB về baseline."),
    ("REQ-GLOBAL-OBS-001", "Diagnostics", "Mọi failure lưu screenshot, UI tree, logcat, command, exit code, build hash và test data namespace."),
]

EXISTING_AUTOMATION = {
    "onboarding-auth": [
        "mobile/integration_test/app_smoke_test.dart",
        "mobile/test/features/onboarding/onboarding_screen_test.dart",
        "mobile/test/features/auth",
    ],
    "auth-home-pet-profile": [
        "mobile/integration_test/day20_pet_home_profile_test.dart",
        "mobile/integration_test/day21_auth_home_pet_profile_gate_test.dart",
    ],
    "vet-map-list": [
        "mobile/integration_test/day23_vet_finder_device_test.dart",
        "mobile/integration_test/day23_vet_list_device_test.dart",
    ],
    "health-persistence": [
        "mobile/integration_test/health_backend_persistence_test.dart",
    ],
    "reminder-notification": [
        "mobile/integration_test/day6_reminder_notification_test.dart",
    ],
    "rescue-flow": [
        "mobile/integration_test/day48_rescue_interaction_device_test.dart",
        "mobile/test/features/rescue",
    ],
    "adoption-flow": [
        "mobile/test/features/adoption",
        "backend/tests/adoption-backend.feature.test.ts",
    ],
    "preferences-health-hub": [
        "mobile/test/features/preferences",
        "mobile/test/features/health_hub",
    ],
    "global-android": [
        "mobile/test/accessibility",
        "mobile/test/visual",
        "mobile/test/app/router",
    ],
}


@dataclass
class Requirement:
    req_id: str
    phase: str
    screen_id: str
    source: str
    category: str
    statement: str
    business_rule: str
    actor: str
    precondition: str
    primary_flow: str
    exception_flow: str
    constraints: str
    testability: str


@dataclass
class TestCase:
    tc_id: str
    title: str
    linked_req_ids: list[str]
    priority: str
    test_type: str
    objective: str
    actor: str
    screen_id: str
    environment: str
    preconditions: list[str]
    test_data: list[str]
    steps: list[dict[str, str]]
    cleanup: list[str]
    evidence: list[str]
    automation_disposition: str
    execution_group: str
    testability: str


def sha256_file(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for block in iter(lambda: handle.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest().upper()


def clean(value: Any) -> str:
    if value is None:
        return ""
    return re.sub(r"[ \t]+", " ", str(value)).strip()


def md(value: str) -> str:
    return value.replace("|", "\\|").replace("\r", "").strip()


def screen_id_from_row(value: Any) -> str:
    return clean(value).replace("–", "-")


def numeric_item(value: Any) -> bool:
    if isinstance(value, (int, float)):
        return True
    return isinstance(value, str) and re.fullmatch(r"\d+(?:\.0)?", value.strip()) is not None


def item_number(value: Any) -> int:
    return int(float(clean(value)))


def runtime_scope(screen_id: str) -> str:
    if screen_id.startswith("P1-"):
        return "RUNTIME_PHASE1"
    number = int(screen_id.split("-")[1])
    if number <= 8:
        return "RUNTIME_STAGING_RESCUE / PRODUCTION_FAIL_CLOSED"
    return "RUNTIME_PHASE2"


def execution_group(screen_id: str) -> str:
    number = int(screen_id.split("-")[1])
    if screen_id.startswith("P1-"):
        if number <= 4:
            return "onboarding-auth"
        if number in {5, 6, 7, 16}:
            return "auth-home-pet-profile"
        if 8 <= number <= 11:
            return "vet-map-list"
        if number in {12, 13}:
            return "health-persistence"
        return "reminder-notification"
    if number <= 8:
        return "rescue-flow"
    if number <= 12:
        return "adoption-flow"
    return "preferences-health-hub"


def priority_for(screen_id: str, category: str, item_type: str = "") -> str:
    high_screens = {
        "P1-01", "P1-02", "P1-03", "P1-04", "P1-05", "P1-06",
        "P1-07", "P1-12", "P1-13", "P2-01", "P2-02", "P2-03",
        "P2-04", "P2-09", "P2-10", "P2-11", "P2-12",
    }
    critical_types = {
        "Button / CTA", "Primary button", "Primary/secondary button",
        "Media upload", "Text input", "Password textbox", "OTP input",
        "Textarea", "Input composer", "Status option", "Checkbox",
    }
    if category in {"screen", "flow"} and screen_id in high_screens:
        return "P0"
    if item_type in critical_types and screen_id in high_screens:
        return "P0"
    return "P1" if category in {"screen", "item", "state", "flow"} else "P2"


def testability_for(text: str, item_type: str = "") -> str:
    blob = f"{text} {item_type}".casefold()
    weak = ("theo giới hạn app", "nếu scope", "nếu có", "tương ứng", "theo nghiệp vụ")
    if not item_type.strip():
        return "PARTIAL_ITEM_TYPE_MISSING"
    if any(token in blob for token in weak):
        return "PARTIAL_ORACLE_REQUIRES_RUNTIME_CONTRACT"
    return "TESTABLE_NOW"


def parse_book(phase: str, config: dict[str, Any]) -> tuple[list[Requirement], list[TestCase], dict[str, Any]]:
    path: Path = config["path"]
    actual_hash = sha256_file(path)
    if actual_hash != config["sha256"]:
        raise RuntimeError(f"{path.name} hash drift: {actual_hash}")
    wb = load_workbook(path, read_only=True, data_only=False)
    coverage = wb["Coverage_Matrix"]
    coverage_rows: dict[str, dict[str, str]] = {}
    for row in coverage.iter_rows(min_row=4, values_only=True):
        if not row[0]:
            continue
        sid = screen_id_from_row(row[0])
        coverage_rows[sid] = {
            "sheet": clean(row[1]),
            "design": clean(row[2]),
            "trigger": clean(row[3]),
            "permission": clean(row[4]),
            "states": clean(row[5]),
            "workbook_runtime": clean(row[8]),
            "responsive": clean(row[9]),
            "gate": clean(row[10]),
        }

    requirements: list[Requirement] = []
    cases: list[TestCase] = []
    screen_inventory: list[dict[str, Any]] = []

    for sid, cov in coverage_rows.items():
        ws = wb[cov["sheet"]]
        precondition = clean(ws["C8"].value)
        trigger = clean(ws["C12"].value)
        description = clean(ws["C15"].value)
        navigation = clean(ws["B58"].value)
        actor = cov["permission"] or "Theo quyền trong SRS"
        scope = runtime_scope(sid)
        group = execution_group(sid)

        screen_req_id = f"REQ-{sid}-SCREEN"
        requirements.append(
            Requirement(
                req_id=screen_req_id,
                phase=phase,
                screen_id=sid,
                source=f"{path.name}::{cov['sheet']}!B5,C8,C12,C15,B58",
                category="screen",
                statement=description or f"Màn {cov['design']} phải hiển thị và thực hiện đúng mục tiêu SRS.",
                business_rule=f"Runtime scope: {scope}. Permission: {actor}",
                actor=actor,
                precondition=precondition,
                primary_flow=f"{trigger}\n{navigation}",
                exception_flow="Auth/permission/network/empty/loading phải fail-safe theo state mapping.",
                constraints=f"{cov['responsive']} | {cov['gate']}",
                testability="TESTABLE_NOW" if "RUNTIME" in scope else "PARTIAL",
            )
        )
        cases.append(screen_access_case(sid, cov, precondition, trigger, actor, group, screen_req_id, scope))

        in_items = False
        item_count = 0
        state_count = 0
        for row in ws.iter_rows():
            b = row[1].value if len(row) > 1 else None
            c = row[2].value if len(row) > 2 else None
            if clean(b).startswith("I. Item spec"):
                in_items = True
                continue
            if clean(b).startswith("II. Reserved"):
                in_items = False
            if in_items and numeric_item(b) and c:
                number = item_number(b)
                item_count += 1
                item = {
                    "index": number,
                    "name": clean(c),
                    "type": clean(row[9].value),
                    "default": clean(row[13].value),
                    "range": clean(row[17].value),
                    "required": clean(row[25].value),
                    "fullsize": clean(row[26].value),
                    "latin": clean(row[27].value),
                    "numeric_rule": clean(row[28].value),
                    "special": clean(row[29].value),
                    "maxlength": clean(row[30].value),
                    "detail": clean(row[31].value),
                    "note": clean(row[40].value),
                }
                req_id = f"REQ-{sid}-I{number:02d}"
                rule = f"Type={item['type']}; default={item['default']}; range={item['range']}; required={item['required']}; maxlength={item['maxlength']}"
                testability = testability_for(f"{item['range']} {item['detail']}", item["type"])
                requirements.append(
                    Requirement(
                        req_id=req_id,
                        phase=phase,
                        screen_id=sid,
                        source=f"{path.name}::{cov['sheet']}!B{row[1].row}:AO{row[1].row}",
                        category="item",
                        statement=item["detail"] or f"Item {item['name']} phải hoạt động theo item spec.",
                        business_rule=rule,
                        actor=actor,
                        precondition=precondition,
                        primary_flow=item["note"] or navigation,
                        exception_flow="Invalid/empty/duplicate/network failure phải không làm mất state và không tạo side effect sai.",
                        constraints=f"Runtime scope: {scope}",
                        testability=testability,
                    )
                )
                cases.extend(item_cases(sid, cov, item, actor, precondition, group, req_id, scope, testability))

            if isinstance(b, str) and re.fullmatch(r"ST-\d{2}", b.strip()):
                state_count += 1
                state_id = b.strip()
                state_name = clean(c)
                state_trigger = clean(row[9].value)
                expected = clean(row[17].value)
                handling = clean(row[31].value)
                req_id = f"REQ-{sid}-{state_id.replace('-', '')}"
                requirements.append(
                    Requirement(
                        req_id=req_id,
                        phase=phase,
                        screen_id=sid,
                        source=f"{path.name}::{cov['sheet']}!B{row[1].row}:AS{row[1].row}",
                        category="state",
                        statement=f"Khi {state_trigger}, màn {cov['design']} phải vào state {state_id} {state_name}: {expected}",
                        business_rule=handling,
                        actor=actor,
                        precondition=precondition,
                        primary_flow=f"Kích hoạt {state_trigger}; quan sát {expected}; thực hiện recovery.",
                        exception_flow="Không mất draft/cache; không crash; không lặp request vô hạn.",
                        constraints=f"Runtime scope: {scope}",
                        testability="TESTABLE_NOW",
                    )
                )
                cases.append(state_case(sid, cov, actor, precondition, group, req_id, state_id, state_name, state_trigger, expected, scope))

        screen_inventory.append(
            {
                "phase": phase,
                "screenId": sid,
                "sheet": cov["sheet"],
                "designName": cov["design"],
                "permission": actor,
                "runtimeScope": scope,
                "executionGroup": group,
                "itemCount": item_count,
                "stateMappingCount": state_count,
            }
        )

    flow_sheet = wb["Flow_Map"]
    flow_count = 0
    for row in flow_sheet.iter_rows(min_row=4, values_only=True):
        if not row[0] or not row[1]:
            continue
        flow_count += 1
        source = clean(row[0])
        target = clean(row[1])
        label = clean(row[2])
        contract = clean(row[4])
        gate = clean(row[5])
        sid_match = re.match(r"(P[12]-\d{2})", source)
        sid = sid_match.group(1) if sid_match else f"{phase}-FLOW"
        req_id = f"REQ-{phase}-FLOW-{flow_count:02d}"
        requirements.append(
            Requirement(
                req_id=req_id,
                phase=phase,
                screen_id=sid,
                source=f"{path.name}::Flow_Map!A{flow_count + 3}:F{flow_count + 3}",
                category="flow",
                statement=f"Từ {source}, action {label} phải đến {target} theo {contract}.",
                business_rule=gate,
                actor="Theo permission của màn nguồn/đích",
                precondition=f"Đang ở {source} với dữ liệu hợp lệ.",
                primary_flow=f"Thực hiện {label}; xác minh {target}.",
                exception_flow="Back/returnTo/deep link không được mất state hoặc mở route trái phép.",
                constraints=gate,
                testability="TESTABLE_NOW",
            )
        )
        cases.append(flow_case(phase, flow_count, sid, source, target, label, contract, gate, req_id))

    wb.close()
    metadata = {
        "phase": phase,
        "label": config["label"],
        "path": str(path.relative_to(ROOT)).replace("\\", "/"),
        "sha256": actual_hash,
        "screenCount": len(screen_inventory),
        "flowCount": flow_count,
        "screenInventory": screen_inventory,
    }
    return requirements, cases, metadata


def screen_access_case(
    sid: str,
    cov: dict[str, str],
    precondition: str,
    trigger: str,
    actor: str,
    group: str,
    req_id: str,
    scope: str,
) -> TestCase:
    priority = priority_for(sid, "screen")
    return TestCase(
        tc_id=f"TC-E2E-{sid}-ACCESS",
        title=f"Mở và phục hồi màn {cov['design']} đúng trigger/permission",
        linked_req_ids=[req_id],
        priority=priority,
        test_type="E2E / Functional / Lifecycle",
        objective=f"Chứng minh {cov['design']} có thể mở đúng quyền, render ổn định và phục hồi state trên Android.",
        actor=actor,
        screen_id=sid,
        environment="Android API 35; locale vi-VN; timezone Asia/Bangkok; animation scale 0; exact build hash được ghi trong evidence.",
        preconditions=[precondition or "Thiết lập precondition theo SRS.", f"Runtime scope: {scope}.", "Dùng tài khoản/dữ liệu synthetic riêng cho run."],
        test_data=["Owner: mobile-e2e-owner@pawmate.test", "Password fixture: load from PAWMATE_E2E_PASSWORD; never store in evidence", "Namespace: srs-e2e-20260803-<runId>"],
        steps=[
            {"action": f"Reset app/data về precondition và thực hiện trigger: {trigger}", "expected": f"App mở đúng màn {cov['design']}; không redirect sai hoặc crash."},
            {"action": "Chờ mọi loading có điều kiện kết thúc bằng observable state, không dùng sleep cố định.", "expected": "Màn hiển thị title/content hoặc state đã định nghĩa; không có blank screen/overflow."},
            {"action": "Nhấn Home rồi quay lại bằng recent apps sau 5 giây.", "expected": "Màn phục hồi an toàn; dữ liệu đã nhập/lưu và selected state không bị mất ngoài contract."},
            {"action": "Nhấn Back hoặc bottom-nav root tương ứng.", "expected": "Điều hướng về route an toàn, không GlobalKey collision, không mở màn trái quyền."},
        ],
        cleanup=["Xóa dữ liệu synthetic tạo bởi case.", "Đưa permission/network/app state về baseline."],
        evidence=["Screenshot trước/sau resume", "UI tree", "logcat fatal/ANR scan", "build/APK SHA-256", "route/state assertion"],
        automation_disposition="AUTOMATE_NOW" if priority == "P0" else "HYBRID",
        execution_group=group,
        testability="TESTABLE_NOW",
    )


def item_cases(
    sid: str,
    cov: dict[str, str],
    item: dict[str, str],
    actor: str,
    precondition: str,
    group: str,
    req_id: str,
    scope: str,
    testability: str,
) -> list[TestCase]:
    item_type = item["type"]
    priority = priority_for(sid, "item", item_type)
    item_id = f"I{item['index']:02d}"
    text = f"{item_type} {item['name']}".casefold()
    is_input = any(token in text for token in ("input", "textbox", "textarea", "composer", "date/time", "select/text", "numeric"))
    is_action = any(token in text for token in ("button", "cta", "action", "navigation", "fab", "control", "checkbox", "toggle", "status option"))
    is_collection = any(token in text for token in ("list", "card", "tile", "comment"))
    is_media = "media" in text or "image" in text
    valid_value = valid_test_value(item)
    primary_expected = item["detail"] or f"{item['name']} tuân thủ range {item['range']} và không gây lỗi giao diện."
    actions = [
        {"action": f"Mở {cov['design']} theo precondition và tìm item `{item['name']}`.", "expected": f"Item hiển thị đúng type `{item_type or 'chưa khóa trong SRS'}` và default `{item['default'] or 'theo dữ liệu'}`."},
    ]
    if is_input:
        actions.extend([
            {"action": f"Nhập/chọn dữ liệu hợp lệ: {valid_value}.", "expected": f"Giá trị được chấp nhận theo range `{item['range']}`; keyboard/IME không che item hoặc CTA."},
            {"action": "Blur field rồi thực hiện action lưu/tiếp tục gần nhất.", "expected": f"Không có validation error; side effect đúng contract. Oracle: {primary_expected}"},
            {"action": "Rời màn và mở lại bản ghi/draft.", "expected": "Giá trị persisted nếu action đã thành công; nếu chưa submit thì draft theo đúng contract, không tự tạo record."},
        ])
    elif is_action:
        actions.extend([
            {"action": f"Đưa dữ liệu/quyền về trạng thái hợp lệ rồi tap `{item['name']}` một lần.", "expected": f"Action thực hiện đúng range/route `{item['range']}` và quyền `{actor}`."},
            {"action": "Quay lại baseline, double tap nhanh control.", "expected": "Không push trùng route, không tạo duplicate record và không xuất hiện hai loading/dialog."},
        ])
    elif is_collection:
        actions.extend([
            {"action": "Seed tối thiểu 2 bản ghi synthetic: một đầy đủ và một thiếu trường optional.", "expected": "Danh sách/card hiển thị dữ liệu thật, fallback đúng và không bịa giá trị."},
            {"action": f"Tap `{item['name']}` nếu item tương tác được, sau đó Back.", "expected": "Mở đúng detail/action; quay lại giữ scroll/filter/selected state."},
            {"action": "Xóa dữ liệu seed rồi refresh.", "expected": "Hiển thị empty state/CTA có nghĩa, không để vùng trắng hoặc stale total."},
        ])
    elif is_media:
        actions.extend([
            {"action": "Dùng media synthetic hợp lệ từ output-evidence/srs-update-20260722/figma-v031/P1-01_Onboarding.png.", "expected": "Media render đúng tỉ lệ, không tràn/crop sai nghiêm trọng và không lộ local path."},
            {"action": "Ngắt network hoặc trả lỗi media có kiểm soát.", "expected": "Hiển thị placeholder/retry; màn không crash và text thay thế/semantics vẫn có nghĩa."},
        ])
    else:
        actions.extend([
            {"action": f"Đối chiếu nội dung/role/state của `{item['name']}` với API/cache và SRS.", "expected": primary_expected},
            {"action": "Thử dữ liệu rỗng/null/giá trị dài từ fixture.", "expected": "Fallback/wrap đúng, không overflow và không hiển thị dữ liệu giả."},
        ])

    primary = TestCase(
        tc_id=f"TC-E2E-{sid}-{item_id}-PRIMARY",
        title=f"{item['name']} — hành vi chính, persistence và recovery",
        linked_req_ids=[req_id],
        priority=priority,
        test_type="E2E / Functional / Regression",
        objective=f"Xác minh item {item['name']} trên {cov['design']} đúng item spec và side effect.",
        actor=actor,
        screen_id=sid,
        environment="Android API 35; local isolated backend khi cần persistence; production profile chỉ cho feature đã bật.",
        preconditions=[precondition or "Thiết lập precondition theo SRS.", f"Runtime scope: {scope}."],
        test_data=[f"Valid: {valid_value}", f"Range: {item['range'] or 'không khóa'}", f"Maxlength: {item['maxlength'] or 'không khóa'}"],
        steps=actions,
        cleanup=["Xóa record/media/draft synthetic của case.", "Khôi phục network/permission/filter."],
        evidence=["Screenshot/UI tree", "Request/response status đã scrub", "Persisted-state query nếu có", "logcat khi fail"],
        automation_disposition="AUTOMATE_NOW" if priority == "P0" and testability == "TESTABLE_NOW" else "HYBRID",
        execution_group=group,
        testability=testability,
    )
    result = [primary]

    if is_input or item["required"] == "○" or item["maxlength"]:
        negative_steps = [
            {"action": f"Mở {cov['design']} và để `{item['name']}` rỗng nếu field cho phép nhập.", "expected": "Nếu required, submit bị chặn và lỗi gắn đúng field; nếu optional, không tự sinh giá trị giả."},
            {"action": f"Nhập boundary đúng: {boundary_value(item, over=False)}.", "expected": "Boundary hợp lệ được chấp nhận, không truncate âm thầm."},
            {"action": f"Nhập boundary vượt: {boundary_value(item, over=True)}.", "expected": "Giá trị vượt bị chặn hoặc hiện lỗi rõ; không gửi request invalid và không mất dữ liệu hợp lệ khác."},
            {"action": "Bật text scale 2.0, mở keyboard và quan sát error/help text.", "expected": "Error/help text wrap trong container, focus đi đến field lỗi và CTA vẫn reachable."},
        ]
        result.append(
            TestCase(
                tc_id=f"TC-E2E-{sid}-{item_id}-NEGATIVE",
                title=f"{item['name']} — required, invalid và boundary",
                linked_req_ids=[req_id],
                priority=priority,
                test_type="E2E / Negative / Boundary / Accessibility",
                objective=f"Chứng minh invalid/boundary của {item['name']} bị xử lý an toàn và không sinh side effect.",
                actor=actor,
                screen_id=sid,
                environment="Android API 35; text scale 1.0 và 2.0; keyboard hiện; network request được quan sát.",
                preconditions=[precondition or "Thiết lập precondition theo SRS.", "Không có request đang chạy; dùng data namespace riêng."],
                test_data=[f"Required marker: {item['required'] or '-'}", f"Range: {item['range'] or 'chưa khóa'}", f"Maxlength: {item['maxlength'] or 'chưa khóa'}"],
                steps=negative_steps,
                cleanup=["Xóa draft synthetic hoặc reset form.", "Đặt text scale về 1.0."],
                evidence=["Ảnh field/error", "UI semantics tree", "Network log chứng minh không submit invalid", "logcat"],
                automation_disposition="AUTOMATE_NOW" if testability == "TESTABLE_NOW" else "AUTOMATE_LATER",
                execution_group=group,
                testability=testability,
            )
        )
    return result


def valid_test_value(item: dict[str, str]) -> str:
    text = f"{item['name']} {item['type']} {item['range']}".casefold()
    if "email" in text:
        return "qa.srs.e2e+20260803@pawmate.test"
    if "password" in text or "mật khẩu" in text:
        return "<valid 8-64 character test secret loaded from environment>"
    if "otp" in text:
        return "123456 từ fixture OTP deterministic"
    if "date" in text or "ngày" in text:
        return "2026-08-03 09:30 Asia/Bangkok"
    if "numeric" in text or "cân nặng" in text or "tuổi" in text:
        return "2"
    if "media" in text or "image" in text or "ảnh" in text:
        return "P1-01_Onboarding.png (PNG synthetic/reference)"
    if "textarea" in text or "composer" in text or "note" in text or "ghi chú" in text:
        return "Dữ liệu kiểm thử PawMate 20260803, không chứa thông tin người thật."
    if "phone" in text or "điện thoại" in text:
        return "0900000001"
    return "PawMate E2E 20260803"


def boundary_value(item: dict[str, str], over: bool) -> str:
    max_length = 0
    if item["maxlength"].isdigit():
        max_length = int(item["maxlength"])
    if not max_length:
        match = re.search(r"(?:tối đa|1-)\s*(\d+)\s*ký tự", item["range"], re.I)
        if match:
            max_length = int(match.group(1))
    if max_length:
        length = max_length + (1 if over else 0)
        return f"chuỗi `A` lặp {length} ký tự"
    if re.search(r"\b1\.\.50\b|\b1-50\b", item["range"]):
        return "51" if over else "50"
    return "giá trị ngoài partition/range SRS" if over else "giá trị tại boundary SRS"


def state_case(
    sid: str,
    cov: dict[str, str],
    actor: str,
    precondition: str,
    group: str,
    req_id: str,
    state_id: str,
    state_name: str,
    trigger: str,
    expected: str,
    scope: str,
) -> TestCase:
    return TestCase(
        tc_id=f"TC-E2E-{sid}-{state_id}",
        title=f"{state_id} {state_name} trên {cov['design']}",
        linked_req_ids=[req_id],
        priority=priority_for(sid, "state"),
        test_type="E2E / State transition / Recovery / Negative",
        objective=f"Kích hoạt {state_id} có kiểm soát và chứng minh màn phục hồi không mất state.",
        actor=actor,
        screen_id=sid,
        environment="Android API 35; dependency/network/permission được điều khiển; clock deterministic khi state liên quan thời gian.",
        preconditions=[precondition or "Thiết lập precondition theo SRS.", f"Runtime scope: {scope}.", "Tạo draft hoặc record synthetic để kiểm tra bảo toàn state."],
        test_data=[f"Trigger: {trigger}", f"Expected: {expected}", "Namespace: srs-e2e-20260803-<runId>"],
        steps=[
            {"action": f"Mở {cov['design']} ở trạng thái success và ghi lại state/draft hiện tại.", "expected": "Baseline render thành công và dữ liệu test xác định được."},
            {"action": f"Kích hoạt có kiểm soát: {trigger}.", "expected": f"Hiển thị {state_id} {state_name}; {expected}"},
            {"action": "Thực hiện CTA retry/back/save-draft hoặc recovery được hiển thị.", "expected": "Không request loop, không duplicate side effect, draft/cache/selected state vẫn còn."},
            {"action": "Khôi phục dependency rồi retry một lần.", "expected": "Màn trở lại success; dữ liệu server/local đồng nhất và state lỗi biến mất."},
        ],
        cleanup=["Khôi phục dependency/network/permission.", "Xóa dữ liệu synthetic; xác minh DB baseline nếu case ghi dữ liệu."],
        evidence=["Screenshot state và recovery", "UI tree", "request count/status", "logcat", "persisted-state before/after"],
        automation_disposition="AUTOMATE_NOW" if state_id in {"ST-01", "ST-02", "ST-08", "ST-10", "ST-12", "ST-13", "ST-18", "ST-19", "ST-21", "ST-23"} else "HYBRID",
        execution_group=group,
        testability="TESTABLE_NOW",
    )


def flow_case(
    phase: str,
    number: int,
    sid: str,
    source: str,
    target: str,
    label: str,
    contract: str,
    gate: str,
    req_id: str,
) -> TestCase:
    group = execution_group(sid) if re.fullmatch(r"P[12]-\d{2}", sid) else "global-android"
    return TestCase(
        tc_id=f"TC-E2E-{phase}-FLOW-{number:02d}",
        title=f"{source} — {label} → {target}",
        linked_req_ids=[req_id],
        priority=priority_for(sid, "flow") if re.fullmatch(r"P[12]-\d{2}", sid) else "P1",
        test_type="E2E / Navigation / Deep link / State restoration",
        objective=f"Chứng minh action {label} đi đúng đích và back/returnTo phục hồi đúng branch.",
        actor="Theo permission của màn nguồn/đích",
        screen_id=sid,
        environment="Android API 35; authenticated/unauthenticated profile đúng route; animation scale 0.",
        preconditions=[f"Đang ở {source} với dữ liệu hợp lệ.", f"Gate/flag: {gate or 'theo runtime profile'}."],
        test_data=[f"Source: {source}", f"Target: {target}", f"Contract: {contract}"],
        steps=[
            {"action": f"Từ {source}, tap control có label `{label}`.", "expected": f"Route/screen {target} mở đúng một lần; không 404/fallback ngoài contract."},
            {"action": "Background/resume rồi nhấn Back.", "expected": "Quay về source với scroll/filter/draft/selected branch phù hợp."},
            {"action": "Mở lại target bằng deep link hoặc route tương đương nếu được hỗ trợ.", "expected": "Auth guard/returnTo/feature flag được áp dụng; route trái phép fail-closed."},
        ],
        cleanup=["Quay về shell root an toàn.", "Xóa draft/record synthetic nếu flow tạo dữ liệu."],
        evidence=["Route trace", "Screenshot source/target/back", "UI tree", "logcat navigation exceptions"],
        automation_disposition="AUTOMATE_NOW",
        execution_group=group,
        testability="TESTABLE_NOW",
    )


def global_cases() -> tuple[list[Requirement], list[TestCase]]:
    requirements: list[Requirement] = []
    cases: list[TestCase] = []
    for index, (req_id, title, statement) in enumerate(GLOBAL_REQUIREMENTS, start=1):
        requirements.append(
            Requirement(
                req_id=req_id,
                phase="GLOBAL",
                screen_id="ALL",
                source="SRS_UPDATE_CONTRACT.md sections 5-6; Android release/runtime contracts",
                category="global",
                statement=statement,
                business_rule=title,
                actor="Guest/Owner/Viewer/Owner-of-record theo scenario",
                precondition="Exact build/config/profile và synthetic data được khóa trước run.",
                primary_flow="Chạy trên Android API 35 với state/profile tương ứng.",
                exception_flow="Fail evidence phải được giữ; không retry để che first failure.",
                constraints="Production data/cloud mutation prohibited; teardown mandatory.",
                testability="TESTABLE_NOW" if "TalkBack" not in title else "HYBRID_HUMAN_ASSISTIVE_TECH",
            )
        )
        cases.append(
            TestCase(
                tc_id=f"TC-E2E-GLOBAL-{index:03d}",
                title=f"{title} — Android cross-app contract",
                linked_req_ids=[req_id],
                priority="P0" if index <= 5 or "SEC" in req_id or "FLAG" in req_id else "P1",
                test_type="E2E / Non-functional / Cross-app",
                objective=statement,
                actor="Theo scenario",
                screen_id="ALL",
                environment="Android API 35, vi-VN, Asia/Bangkok; exact APK/config hash; network/permission/text scale/viewport được ghi.",
                preconditions=["Emulator/device sạch; ports/backend/DB ownership đã xác minh.", "Chỉ dùng synthetic test data; baseline DB được chụp trước run."],
                test_data=["Owner mobile-e2e-owner@pawmate.test", "Second actor qa.owner.01@pawmate.test", "Run ID srs-e2e-20260803-<runId>"],
                steps=[
                    {"action": f"Thiết lập điều kiện cho contract `{title}` trên exact build.", "expected": "Precondition và dependency state được ghi vào evidence manifest."},
                    {"action": "Thực hiện journey P0 đại diện trên ít nhất một màn auth, shell và data-writing.", "expected": statement},
                    {"action": "Lặp lại với failure/edge tương ứng rồi recovery.", "expected": "Không crash, data leak, duplicate side effect hoặc state corruption."},
                    {"action": "Thu logcat/UI tree/screenshot/metrics và đối chiếu oracle.", "expected": "Evidence đủ tái lập; không chứa secret/PII thật."},
                ],
                cleanup=["Xóa synthetic data và xác minh DB drift=0.", "Dừng backend/DB/Redis/emulator; ports 3000/5432/6379 stopped."],
                evidence=["JSON result + raw command log", "Screenshot/UI tree", "logcat", "DB before/after", "artifact SHA-256"],
                automation_disposition="HYBRID" if "TalkBack" in title or "contrast" in title.casefold() else "AUTOMATE_NOW",
                execution_group="global-android",
                testability="HYBRID_HUMAN_ASSISTIVE_TECH" if "TalkBack" in title else "TESTABLE_NOW",
            )
        )
    return requirements, cases


def write_json(path: Path, value: Any) -> None:
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def write_csv(path: Path, rows: Iterable[dict[str, Any]], fields: list[str]) -> None:
    with path.open("w", encoding="utf-8-sig", newline="") as handle:
        writer = csv.DictWriter(handle, fieldnames=fields)
        writer.writeheader()
        for row in rows:
            writer.writerow({field: row.get(field, "") for field in fields})


def markdown_case(case: TestCase) -> str:
    lines = [
        f"### {case.tc_id} — {case.title}",
        "",
        f"- Linked REQ: `{', '.join(case.linked_req_ids)}`",
        f"- Priority: `{case.priority}`",
        f"- Type: `{case.test_type}`",
        f"- Screen: `{case.screen_id}`",
        f"- Actor: {case.actor}",
        f"- Objective: {case.objective}",
        f"- Environment: {case.environment}",
        f"- Automation: `{case.automation_disposition}` via `{case.execution_group}`",
        f"- Testability: `{case.testability}`",
        "",
        "Preconditions:",
    ]
    lines.extend(f"{index}. {value}" for index, value in enumerate(case.preconditions, start=1))
    lines.extend(["", "Test data:"])
    lines.extend(f"- {value}" for value in case.test_data)
    lines.extend(["", "| Step | Action | Expected result |", "|---:|---|---|"])
    for index, step in enumerate(case.steps, start=1):
        lines.append(f"| {index} | {md(step['action'])} | {md(step['expected'])} |")
    lines.extend(["", "Postconditions / Cleanup:"])
    lines.extend(f"{index}. {value}" for index, value in enumerate(case.cleanup, start=1))
    lines.extend(["", "Evidence to capture:"])
    lines.extend(f"- {value}" for value in case.evidence)
    return "\n".join(lines)


def build_markdown(
    requirements: list[Requirement],
    cases: list[TestCase],
    metadata: list[dict[str, Any]],
) -> str:
    req_by_phase = Counter(req.phase for req in requirements)
    case_by_priority = Counter(case.priority for case in cases)
    case_by_group = Counter(case.execution_group for case in cases)
    testability = Counter(req.testability for req in requirements)
    linked = {req_id for case in cases for req_id in case.linked_req_ids}
    uncovered = [req.req_id for req in requirements if req.req_id not in linked]
    lines = [
        "# PawMate SRS v1.1 — Bộ testcase E2E Android-first",
        "",
        "Generated: 2026-08-03",
        "",
        "## 1. Scope summary",
        "",
        "- Stakeholder decision: xác định App PawMate hiện tại có đáp ứng SRS v1.1 trên Android và bug nào phải sửa trước khi mở rộng platform/release.",
        "- Quality claim: các flow P0/P1, state, permission, persistence, navigation và layout Android hoạt động đúng trên exact build/config đã khóa.",
        "- Test basis: hai workbook SRS v1.1 ngày 22-07-2026; Flutter runtime là behavioral truth khi workbook status đã cũ; Day 78/G8 chỉ là baseline, không thay thế fresh execution.",
        "- Android-first profiles: production Rescue `false/false` (fail-closed) và staging Rescue `true/true` (opt-in test data).",
        "- Out of scope lần chạy đầu: iOS/VoiceOver, Google Play production rollout, production data mutation, active security exploitation và real-user PII.",
        "",
        "### Locked sources",
        "",
        "| Phase | Workbook | SHA-256 | Screens | Flows |",
        "|---|---|---|---:|---:|",
    ]
    for item in metadata:
        lines.append(f"| {item['phase']} | `{item['path']}` | `{item['sha256']}` | {item['screenCount']} | {item['flowCount']} |")
    lines.extend([
        "",
        "## 2. Assumptions and open questions",
        "",
        "1. Workbook v1.1 là nguồn yêu cầu mới nhất; các cột Day 37/38/G5A trong workbook là snapshot lịch sử và được thay bằng runtime/ledger hiện tại khi thực thi.",
        "2. Item có `Item Type` trống hoặc range kiểu “theo giới hạn app/theo nghiệp vụ” được đánh dấu PARTIAL; không tự bịa limit/copy.",
        "3. Các flow ghi dữ liệu dùng PostgreSQL/Redis/backend local cô lập và synthetic accounts; cloud/production chỉ health/read-only nếu được phép.",
        "4. Emulator API 35 là proof Android đầu tiên; hardware-specific camera/GPS/push vẫn cần real-device pass riêng trước production.",
        "5. TalkBack/visual quality là HYBRID: automation hỗ trợ evidence, con người xác nhận trải nghiệm/đọc hiểu.",
        "",
        "## 3. Coverage report trước execution",
        "",
        f"- Requirements: {len(requirements)} (P1={req_by_phase['P1']}, P2={req_by_phase['P2']}, GLOBAL={req_by_phase['GLOBAL']}).",
        f"- Testcases: {len(cases)} (P0={case_by_priority['P0']}, P1={case_by_priority['P1']}, P2={case_by_priority['P2']}).",
        f"- Requirement mapping: {len(linked)}/{len(requirements)}; uncovered={len(uncovered)}.",
        f"- Testability: {dict(sorted(testability.items()))}.",
        "- Không claim 100% behavior quality trước execution; chỉ claim 100% requirement-to-test mapping nếu uncovered=0.",
        "",
        "### Execution groups",
        "",
        "| Group | Cases | Existing automation / nearest proof |",
        "|---|---:|---|",
    ])
    for group, count in sorted(case_by_group.items()):
        automation = ", ".join(f"`{path}`" for path in EXISTING_AUTOMATION.get(group, []))
        lines.append(f"| {group} | {count} | {automation or 'Manual/new automation required'} |")
    lines.extend([
        "",
        "## 4. Requirement inventory",
        "",
        "Full machine-readable inventory: `requirement-inventory.json`.",
        "",
        "| REQ_ID | Phase | Screen | Category | Statement | Testability |",
        "|---|---|---|---|---|---|",
    ])
    for req in requirements:
        lines.append(f"| `{req.req_id}` | {req.phase} | {req.screen_id} | {req.category} | {md(req.statement[:260])} | `{req.testability}` |")
    lines.extend([
        "",
        "## 5. Coverage matrix",
        "",
        "Full CSV: `traceability-matrix.csv`.",
        "",
        "| REQ_ID | TC_ID | Priority | Type | Execution group | Automation |",
        "|---|---|---|---|---|---|",
    ])
    for case in cases:
        for req_id in case.linked_req_ids:
            lines.append(f"| `{req_id}` | `{case.tc_id}` | {case.priority} | {case.test_type} | {case.execution_group} | {case.automation_disposition} |")
    lines.extend(["", "## 6. Executable testcase catalog", ""])
    grouped: dict[str, list[TestCase]] = defaultdict(list)
    for case in cases:
        grouped[case.execution_group].append(case)
    for group in sorted(grouped):
        lines.extend([f"## Group: {group}", ""])
        for case in grouped[group]:
            lines.extend([markdown_case(case), ""])
    lines.extend([
        "## 7. Exit criteria and residual risk",
        "",
        "PASS chỉ khi P0/P1 AUTOMATE_NOW đã chạy trên Android, product defect P0/P1 được đóng, focused/affected/full regression PASS, fatal/ANR=0, DB drift=0 và teardown sạch.",
        "",
        "Không được đổi first-failure thành PASS bằng retry. Mỗi failure phải phân loại PRODUCT_DEFECT / TEST_DEFECT / DATA_OR_ENV_FAILURE / FLAKY_UNRESOLVED / BLOCKED.",
        "",
        "Residual risk bắt buộc báo riêng: hardware camera/GPS/push, iOS/VoiceOver, production Play signing/rollout, item oracle PARTIAL và case manual/HYBRID chưa chạy.",
        "",
    ])
    return "\n".join(lines)


def main() -> None:
    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    all_requirements: list[Requirement] = []
    all_cases: list[TestCase] = []
    metadata: list[dict[str, Any]] = []
    for phase, config in BOOKS.items():
        requirements, cases, book_metadata = parse_book(phase, config)
        all_requirements.extend(requirements)
        all_cases.extend(cases)
        metadata.append(book_metadata)
    global_requirements, global_testcases = global_cases()
    all_requirements.extend(global_requirements)
    all_cases.extend(global_testcases)

    req_ids = [item.req_id for item in all_requirements]
    tc_ids = [item.tc_id for item in all_cases]
    if len(req_ids) != len(set(req_ids)):
        raise RuntimeError("Duplicate requirement ID detected")
    if len(tc_ids) != len(set(tc_ids)):
        raise RuntimeError("Duplicate testcase ID detected")
    linked = {req_id for case in all_cases for req_id in case.linked_req_ids}
    uncovered = sorted(set(req_ids) - linked)
    if uncovered:
        raise RuntimeError(f"Uncovered requirements: {uncovered}")

    requirement_payload = {
        "schemaVersion": 1,
        "generatedAt": "2026-08-03",
        "sourceWorkbooks": metadata,
        "requirementCount": len(all_requirements),
        "requirements": [asdict(item) for item in all_requirements],
    }
    testcase_payload = {
        "schemaVersion": 1,
        "generatedAt": "2026-08-03",
        "testcaseCount": len(all_cases),
        "testcases": [asdict(item) for item in all_cases],
    }
    write_json(OUTPUT_DIR / "requirement-inventory.json", requirement_payload)
    write_json(OUTPUT_DIR / "testcase-catalog.json", testcase_payload)

    trace_rows = []
    by_req = {item.req_id: item for item in all_requirements}
    for case in all_cases:
        for req_id in case.linked_req_ids:
            req = by_req[req_id]
            trace_rows.append(
                {
                    "REQ_ID": req_id,
                    "Phase": req.phase,
                    "Screen": req.screen_id,
                    "Category": req.category,
                    "TC_ID": case.tc_id,
                    "Priority": case.priority,
                    "Type": case.test_type,
                    "Execution_Group": case.execution_group,
                    "Automation_Disposition": case.automation_disposition,
                    "Testability": case.testability,
                    "Status": "NOT_EXECUTED",
                    "Evidence_Path": "",
                    "Defect_ID": "",
                }
            )
    write_csv(
        OUTPUT_DIR / "traceability-matrix.csv",
        trace_rows,
        [
            "REQ_ID", "Phase", "Screen", "Category", "TC_ID", "Priority",
            "Type", "Execution_Group", "Automation_Disposition", "Testability",
            "Status", "Evidence_Path", "Defect_ID",
        ],
    )

    execution_matrix = {
        "schemaVersion": 1,
        "runId": "srs-e2e-android-20260803",
        "status": "PLANNED",
        "profiles": {
            "production": {"rescueBrowse": False, "rescueCreate": False, "claim": "fail-closed"},
            "staging": {"rescueBrowse": True, "rescueCreate": True, "claim": "test-data opt-in only"},
        },
        "groups": [
            {
                "id": group,
                "caseCount": sum(1 for case in all_cases if case.execution_group == group),
                "p0Count": sum(1 for case in all_cases if case.execution_group == group and case.priority == "P0"),
                "automatedNowCount": sum(1 for case in all_cases if case.execution_group == group and case.automation_disposition == "AUTOMATE_NOW"),
                "existingAutomation": EXISTING_AUTOMATION.get(group, []),
            }
            for group in sorted({case.execution_group for case in all_cases})
        ],
        "exitCriteria": {
            "p0P1AutomateNowExecuted": False,
            "openP0": None,
            "openP1": None,
            "fatalAnr": None,
            "dbDrift": None,
            "focusedAffectedFullGates": "NOT_EXECUTED",
            "teardown": "NOT_EXECUTED",
        },
    }
    write_json(OUTPUT_DIR / "android-execution-matrix.json", execution_matrix)
    (OUTPUT_DIR / "PawMate_SRS_v1.1_E2E_Test_Pack_Android_First.md").write_text(
        build_markdown(all_requirements, all_cases, metadata),
        encoding="utf-8",
    )

    summary = {
        "status": "PASS",
        "requirements": len(all_requirements),
        "testcases": len(all_cases),
        "uncoveredRequirements": 0,
        "priorities": dict(Counter(case.priority for case in all_cases)),
        "automation": dict(Counter(case.automation_disposition for case in all_cases)),
        "groups": dict(Counter(case.execution_group for case in all_cases)),
        "outputDir": str(OUTPUT_DIR.relative_to(ROOT)).replace("\\", "/"),
    }
    print(json.dumps(summary, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
