"""XLSX exports (espelho and consolidated reports) generated on the backend with openpyxl."""

from io import BytesIO

from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill

from lib.timeutil import hhmm

HEADER_FILL = PatternFill("solid", fgColor="0F172A")
HEADER_FONT = Font(bold=True, color="FFFFFF")


def _workbook(title: str, header: list[str], rows: list[list], summary: list | None = None) -> bytes:
    wb = Workbook()
    ws = wb.active
    ws.title = title[:31]
    ws.append(header)
    for cell in ws[1]:
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
    for row in rows:
        ws.append(row)
    if summary is not None:
        ws.append([])
        ws.append(summary)
        for cell in ws[ws.max_row]:
            cell.font = Font(bold=True)
    for column in ws.columns:
        width = max((len(str(c.value)) for c in column if c.value is not None), default=8)
        ws.column_dimensions[column[0].column_letter].width = min(max(width + 2, 10), 40)
    ws.freeze_panes = "A2"
    buffer = BytesIO()
    wb.save(buffer)
    return buffer.getvalue()


def timesheet_xlsx(employee: dict, days: list[dict], summary: dict, start: str, end: str) -> bytes:
    header = [
        "Data", "Dia", "Entrada", "Saída Intervalo", "Retorno", "Saída",
        "Trabalhado", "Previsto", "Atraso", "Extras", "Saldo", "Status", "Observação",
    ]
    rows = [
        [
            d["date"],
            d["weekday"],
            d["entrada"]["hhmm"] or "",
            d["inicio_intervalo"]["hhmm"] or "",
            d["fim_intervalo"]["hhmm"] or "",
            d["saida"]["hhmm"] or "",
            d["worked_hhmm"] or "",
            d["expected_hhmm"] or "",
            d["delay_hhmm"] or "",
            d["overtime_hhmm"] or "",
            d["balance_hhmm"] or "",
            d["status"],
            d.get("holiday_name") or "",
        ]
        for d in days
    ]
    footer = [
        "TOTAIS", "", "", "", "", "",
        hhmm(summary["total_worked_minutes"]) or "",
        hhmm(summary["total_expected_minutes"]) or "",
        hhmm(summary["total_delay_minutes"]) or "",
        hhmm(summary["total_overtime_minutes"]) or "",
        hhmm(summary["total_balance_minutes"]) or "",
        "", "",
    ]
    title = f"Espelho {employee.get('matricula', '')} {start} a {end}".strip()
    return _workbook(title, header, rows, footer)


def report_xlsx(kind: str, start: str, end: str, rows: list[dict]) -> bytes:
    header = [
        "Funcionário", "Matrícula", "Departamento", "Trabalhado", "Previsto",
        "Saldo", "Extras", "Atrasos", "Faltas", "Pendências",
    ]
    data = [
        [
            r["employee_name"],
            r.get("matricula") or "",
            r.get("department") or "",
            r["worked_hhmm"],
            r["expected_hhmm"],
            r["balance_hhmm"],
            r["overtime_hhmm"],
            r["delay_hhmm"],
            r["faltas"],
            r["incompletas"],
        ]
        for r in rows
    ]
    return _workbook(kind[:31], header, data)
