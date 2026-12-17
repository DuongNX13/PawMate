# -*- coding: utf-8 -*-
"""Generate Day 3 route/API/test artifacts from PawMate SRS Impact_Matrix sheets.

The script is intentionally conservative: it does not infer product behavior beyond
the SRS Impact_Matrix plus current route/backend evidence captured in Day 3 docs.
"""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Iterable

from openpyxl import load_workbook


ROOT = Path(__file__).resolve().parents[2]
SRS_DIR = ROOT / "product" / "srs_v027_08-07-2026_impact_matrix"
ENGINEERING_DIR = ROOT / "engineering"

PHASE1_XLSX = SRS_DIR / "PawMate_SRS_Phase1_08-07-2026_v1.0.xlsx"
PHASE2_XLSX = SRS_DIR / "PawMate_SRS_Phase2_08-07-2026_v1.0.xlsx"


@dataclass(frozen=True)
class ImpactRow:
    phase: str
    impact_id: str
    priority: str
    module: str
    source_screen: str
    target_screen: str
    trigger: str
    data_passed: str
    permission: str
    fallback_state: str
    regression_scope: str

    @property
    def flow(self) -> str:
        if self.source_screen and self.target_screen:
            return f"{self.source_screen} -> {self.target_screen}"
        return self.trigger or self.impact_id


def norm(value: object) -> str:
    return "" if value is None else str(value).strip()


def find_col(headers: list[str], candidates: Iterable[str]) -> int | None:
    lowered = [h.lower() for h in headers]
    for candidate in candidates:
        c = candidate.lower()
        for idx, header in enumerate(lowered):
            if c == header or c in header:
                return idx
    return None


def read_impacts(path: Path, phase: str) -> list[ImpactRow]:
    wb = load_workbook(path, data_only=True)
    if "Impact_Matrix" not in wb.sheetnames:
        raise RuntimeError(f"Missing Impact_Matrix sheet: {path}")

    ws = wb["Impact_Matrix"]
    rows = list(ws.iter_rows(values_only=True))
    header_idx = None
    headers: list[str] = []
    for i, row in enumerate(rows):
        current = [norm(cell) for cell in row]
        if any("Impact" in cell for cell in current) and any("Priority" in cell for cell in current):
            header_idx = i
            headers = current
            break

    if header_idx is None:
        raise RuntimeError(f"Cannot detect Impact_Matrix header: {path}")

    col = {
        "impact_id": find_col(headers, ["Impact ID", "Impact_ID", "ID"]),
        "priority": find_col(headers, ["Priority"]),
        "module": find_col(headers, ["Module", "Function", "Nhóm"]),
        "source_screen": find_col(headers, ["Source Screen", "From", "Màn nguồn"]),
        "target_screen": find_col(headers, ["Target Screen", "To", "Màn đích"]),
        "trigger": find_col(headers, ["Trigger"]),
        "data_passed": find_col(headers, ["Data Passed", "Data", "Shared State"]),
        "permission": find_col(headers, ["Permission"]),
        "fallback_state": find_col(headers, ["Fallback", "State"]),
        "regression_scope": find_col(headers, ["Regression", "Scope"]),
    }

    impacts: list[ImpactRow] = []
    for row in rows[header_idx + 1 :]:
        cells = [norm(cell) for cell in row]

        def get(key: str) -> str:
            idx = col[key]
            return cells[idx] if idx is not None and idx < len(cells) else ""

        impact_id = get("impact_id")
        priority = get("priority")
        if not impact_id or not priority:
            continue
        if not impact_id.upper().startswith(("P1-", "P2-", "IM-")):
            continue

        impacts.append(
            ImpactRow(
                phase=phase,
                impact_id=impact_id,
                priority=priority,
                module=get("module") or phase,
                source_screen=get("source_screen"),
                target_screen=get("target_screen"),
                trigger=get("trigger"),
                data_passed=get("data_passed"),
                permission=get("permission"),
                fallback_state=get("fallback_state"),
                regression_scope=get("regression_scope"),
            )
        )
    return impacts


def route_for(row: ImpactRow) -> tuple[str, str]:
    text = f"{row.flow} {row.trigger}".lower()

    if row.phase == "Phase 2":
        if "p2-11" in text and "p2-12" in text:
            return "/adoption/:petId/request -> /adoption/chat/:threadId", "PLANNED_BLOCKED_BACKEND"
        if "p2-05" in text:
            return "/rescue/map", "PLANNED_BLOCKED_BACKEND"
        if "p2-07" in text or "status" in text:
            return "/rescue/:caseId/status", "PLANNED_BLOCKED_BACKEND"
        if "p2-06" in text or "comment" in text:
            return "/rescue/:caseId/comment", "PLANNED_BLOCKED_BACKEND"
        if "p2-08" in text or "discussion" in text:
            return "/rescue/:caseId/discussion", "PLANNED_BLOCKED_BACKEND"
        if "p2-03" in text:
            return "/rescue/create/details", "PLANNED_BLOCKED_BACKEND"
        if "p2-02" in text:
            return "/rescue/create", "PLANNED_BLOCKED_BACKEND"
        if "p2-04" in text:
            return "/rescue/:caseId", "PLANNED_BLOCKED_BACKEND"
        if "p2-01" in text or "rescue" in text:
            return "/rescue", "PLANNED_BLOCKED_BACKEND"
        if "p2-12" in text or "shelter chat" in text:
            return "/adoption/chat/:threadId", "PLANNED_BLOCKED_BACKEND"
        if "p2-11" in text or "request form" in text:
            return "/adoption/:petId/request", "PLANNED_BLOCKED_BACKEND"
        if "p2-10" in text or "adoption profile" in text:
            return "/adoption/:petId", "PLANNED_BLOCKED_BACKEND"
        if "p2-09" in text or "adoption" in text or "adopt" in text:
            return "/adoption", "PLANNED_BLOCKED_BACKEND"
        if "p2-13" in text:
            return "/health/knowledge", "PLANNED_NAV_ONLY"
        if "p2-14" in text:
            return "/profile/notifications", "PLANNED_BLOCKED_BACKEND"
        if "p2-15" in text:
            return "/profile/privacy", "PLANNED_BLOCKED_BACKEND"
        if "p2-16" in text:
            return "/profile", "CURRENT/REUSE"

    phase2_blocked = (
        row.phase == "Phase 2"
        and any(key in text for key in ["rescue", "adoption", "case", "lost", "comment", "shelter", "privacy", "notification"])
    )

    if "login" in text:
        return "/auth/login", "CURRENT/REUSE"
    if "register" in text:
        return "/auth/register", "CURRENT/REUSE"
    if "otp" in text:
        return "/auth/otp", "CURRENT/REUSE"
    if "home" in text or "pet list" in text:
        return "/pets", "CURRENT/REUSE"
    if "pet form" in text or "create pet" in text:
        return "/pets/create", "CURRENT/REUSE"
    if "vet detail" in text:
        return "/vets/:id", "CURRENT/REUSE"
    if "vet list" in text:
        return "/vets/list", "CURRENT/REUSE"
    if "vet map" in text:
        return "/vets/map", "CURRENT/REUSE"
    if "health" in text or "reminder" in text:
        return "/health", "CURRENT/REUSE"
    if "notification" in text and row.phase == "Phase 1":
        return "/notifications", "CURRENT/REUSE"
    if "profile" in text and row.phase == "Phase 1":
        return "/profile", "CURRENT/REUSE"

    status = "PLANNED_BLOCKED_BACKEND" if phase2_blocked else "NEEDS_SPIKE"
    return "TBD", status


def api_contract(row: ImpactRow) -> str:
    text = f"{row.flow} {row.trigger} {row.data_passed}".lower()
    apis: list[str] = []
    if row.phase == "Phase 2":
        if any(key in text for key in ["p2-01", "p2-02", "p2-03", "p2-04", "p2-05", "p2-06", "p2-07", "p2-08", "rescue", "lost", "case", "comment", "status", "map"]):
            return "MISSING: rescue_cases, MISSING: rescue_comments, MISSING: rescue_status_events"
        if any(key in text for key in ["p2-09", "p2-10", "p2-11", "p2-12", "adoption", "adopt", "shelter"]):
            return "MISSING: adoption_pets, MISSING: adoption_requests, MISSING: shelter_chat"
        if "p2-15" in text or "privacy" in text:
            return "MISSING: privacy_preferences"
        if "p2-14" in text or "notification" in text:
            return "MISSING: notification_preferences"
        if "p2-13" in text:
            return "/health, /vets"

    if any(key in text for key in ["login", "register", "otp", "auth"]):
        apis.extend(["/auth/register", "/auth/login", "/auth/verify-otp"])
    if "pet" in text or "home" in text:
        apis.append("/pets")
    if "vet" in text:
        apis.extend(["/vets", "/reviews"])
    if "health" in text or "reminder" in text:
        apis.extend(["/health", "/reminders"])
    if "notification" in text:
        apis.append("/notifications")
    seen: list[str] = []
    for api in apis:
        if api not in seen:
            seen.append(api)
    return ", ".join(seen) if seen else "Không phát sinh API mới trong contract hiện tại"


def test_target(row: ImpactRow, route_status: str) -> str:
    text = f"{row.flow} {row.trigger}".lower()
    if row.phase == "Phase 2" and route_status.startswith("PLANNED_BLOCKED"):
        return "Contract test trước; implementation test sau khi backend/schema Phase 2 được chốt"
    if any(key in text for key in ["login", "register", "otp", "auth"]):
        return "Auth route/provider tests + app navigation smoke"
    if "pet" in text or "home" in text:
        return "Pet provider tests + Home/app shell widget regression"
    if "vet" in text:
        return "Vet route tests + Vet map/list/detail widget regression"
    if "health" in text or "reminder" in text:
        return "Health/reminder provider tests + notification regression"
    if "profile" in text:
        return "Profile widget regression + auth session smoke"
    return "Add focused widget/integration regression from Impact_Matrix"


def md_table(headers: list[str], rows: list[list[str]]) -> str:
    def esc(value: str) -> str:
        return value.replace("|", "\\|").replace("\n", "<br>")

    out = ["| " + " | ".join(headers) + " |"]
    out.append("| " + " | ".join(["---"] * len(headers)) + " |")
    for row in rows:
        out.append("| " + " | ".join(esc(cell) for cell in row) + " |")
    return "\n".join(out)


def generate_route_contract(p1: list[ImpactRow], p2: list[ImpactRow]) -> str:
    baseline = [
        ["/launch", "CURRENT", "Launch/splash route"],
        ["/onboarding", "CURRENT", "P1-01 Onboarding"],
        ["/auth/login", "CURRENT", "P1-02 Login"],
        ["/auth/register", "CURRENT", "P1-03 Register"],
        ["/auth/otp", "CURRENT", "P1-04 OTP Verification"],
        ["/pets", "CURRENT", "Home tab target and P1-07 rebuild route for now"],
        ["/pets/create", "CURRENT", "P1-06 Pet Form"],
        ["/pets/:id", "CURRENT", "Pet detail route"],
        ["/vets/map", "CURRENT", "P1-08 Vet Finder Map"],
        ["/vets/list", "CURRENT", "P1-09 Vet List"],
        ["/vets/:id", "CURRENT", "P1-10 Vet Detail"],
        ["/health", "CURRENT", "P1-12 Health Timeline"],
        ["/health/reminders", "CURRENT", "P1-14 Reminder Calendar"],
        ["/notifications", "CURRENT", "P1-15 Notification Center"],
        ["/profile", "CURRENT", "P1-16 Profile"],
        ["/rescue", "CURRENT SPIKE", "Existing Phase 2 placeholder; must be rewritten to v0.27/SRS"],
    ]

    def rows_for(impacts: list[ImpactRow]) -> list[list[str]]:
        rows: list[list[str]] = []
        for row in impacts:
            route, status = route_for(row)
            rows.append(
                [
                    row.impact_id,
                    row.priority,
                    row.module,
                    row.flow,
                    route,
                    status,
                    api_contract(row),
                    test_target(row, status),
                    row.fallback_state or "Theo state coverage v0.16 nếu có liên quan",
                ]
            )
        return rows

    return "\n\n".join(
        [
            "# PawMate Day 3 Route/API/Test Contract",
            "Nguồn: `Impact_Matrix` trong hai SRS v1.0, router hiện tại, backend route/schema hiện tại và test suite hiện có.",
            "## Quyết định chính",
            "- Giữ `/pets` là route Home/top-level hiện tại cho `P1-07 Home Screen` trong Phase 1 rebuild. Không thêm `/home` ở Day 3 để tránh phá route/test cũ khi chưa có migration rõ.",
            "- Nếu cần `/home` sau này, tạo ticket migration riêng gồm redirect `/pets -> /home`, cập nhật bottom nav, deep link, test và SRS impact.",
            "- Phase 2 route trong bảng là planned route. Rescue/Adoption/Privacy/Preference chưa có backend schema/API đủ, nên chưa coi là implementation-ready.",
            "- Figma MCP hiện đang chọn text OTP, chưa chọn bottom nav v0.27; bottom-nav visual spec vẫn cần Figma-node proof trước khi đổi UI.",
            "## Current route baseline",
            md_table(["Route", "Status", "Ghi chú"], baseline),
            "## Phase 1 route/API/test mapping",
            md_table(
                ["Impact ID", "Priority", "Module", "Flow", "Route", "Route status", "API/data contract", "Test target", "Fallback/state"],
                rows_for(p1),
            ),
            "## Phase 2 route/API/test mapping",
            md_table(
                ["Impact ID", "Priority", "Module", "Flow", "Route", "Route status", "API/data contract", "Test target", "Fallback/state"],
                rows_for(p2),
            ),
        ]
    ) + "\n"


def generate_regression_matrix(impacts: list[ImpactRow]) -> str:
    filtered = [row for row in impacts if row.priority.upper() in {"P0", "P1"}]
    rows: list[list[str]] = []
    for row in filtered:
        route, status = route_for(row)
        case_id = f"TC-{row.impact_id.replace('_', '-')}"
        layer = "Contract/API" if status.startswith("PLANNED_BLOCKED") else "Widget/Integration"
        rows.append(
            [
                case_id,
                row.impact_id,
                row.priority,
                row.flow,
                row.permission or "User/session/permission state theo SRS",
                row.trigger or "Thực hiện trigger được mô tả trong Impact_Matrix",
                row.data_passed or "Không có dữ liệu truyền liên màn hình được ghi rõ",
                row.fallback_state or "Áp dụng state coverage v0.16 nếu API/network/permission lỗi",
                layer,
                test_target(row, status),
            ]
        )

    return "\n\n".join(
        [
            "# PawMate Day 3 P0/P1 Regression Test Matrix",
            "Nguồn: `Impact_Matrix` trong SRS v1.0. Chỉ gồm priority `P0` và `P1`; `P2` để backlog sau khi core regression ổn định.",
            "## Quy tắc dùng ma trận",
            "- P0 phải có smoke/regression trước khi rebuild UI chính.",
            "- P1 phải có test hoặc manual QA checklist trước khi merge màn liên quan.",
            "- Phase 2 đang thiếu backend/schema thì viết contract test trước, chưa đánh dấu pass implementation.",
            "## Regression cases",
            md_table(
                [
                    "Test case",
                    "Impact ID",
                    "Priority",
                    "Scenario",
                    "Precondition",
                    "Steps",
                    "Data/assertion",
                    "Expected fallback",
                    "Layer",
                    "Coverage action",
                ],
                rows,
            ),
        ]
    ) + "\n"


def main() -> None:
    p1 = read_impacts(PHASE1_XLSX, "Phase 1")
    p2 = read_impacts(PHASE2_XLSX, "Phase 2")

    (ENGINEERING_DIR / "day3_route_api_test_contract.md").write_text(
        generate_route_contract(p1, p2), encoding="utf-8"
    )
    (ENGINEERING_DIR / "day3_regression_test_matrix.md").write_text(
        generate_regression_matrix(p1 + p2), encoding="utf-8"
    )

    print(f"Phase 1 impacts: {len(p1)}")
    print(f"Phase 2 impacts: {len(p2)}")
    print("Wrote day3_route_api_test_contract.md")
    print("Wrote day3_regression_test_matrix.md")


if __name__ == "__main__":
    main()
