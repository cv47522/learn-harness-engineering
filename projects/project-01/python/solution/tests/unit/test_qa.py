"""Tests for QaService."""
from pathlib import Path

from kb.schemas import Document
from kb.services.document_service import DocumentService
from kb.services.persistence import Persistence
from kb.services.qa_service import QaService


def _new_service(tmp_path: Path) -> QaService:
    persistence = Persistence(tmp_path)
    persistence.ensure()
    document_service = DocumentService(persistence)
    return QaService(persistence, document_service)


def test_ask_returns_non_empty_answer_on_empty_store(tmp_path: Path) -> None:
    service = _new_service(tmp_path)
    answer = service.ask("what is harness?")
    assert answer.answer  # non-empty
    assert len(answer.citations) >= 1


def test_ask_uses_fallback_citation_when_no_documents(tmp_path: Path) -> None:
    service = _new_service(tmp_path)
    answer = service.ask("anything")
    assert answer.citations[0].source == "<no documents available>"


def test_ask_cites_first_document_when_present(tmp_path: Path) -> None:
    persistence = Persistence(tmp_path)
    persistence.ensure()
    document_service = DocumentService(persistence)
    document_service.add(Document(id="intro", title="Intro", body="x"))
    service = QaService(persistence, document_service)

    answer = service.ask("what is harness?")

    assert any(c.source == "intro" for c in answer.citations)


def test_ask_is_deterministic_for_same_input(tmp_path: Path) -> None:
    service = _new_service(tmp_path)
    first = service.ask("same?")
    second = service.ask("same?")
    assert first.answer == second.answer
    assert [c.source for c in first.citations] == [c.source for c in second.citations]
