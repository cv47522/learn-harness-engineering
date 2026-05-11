"""Tests for DocumentService."""
import json
from pathlib import Path

from kb.schemas import Document
from kb.services.document_service import DocumentService
from kb.services.persistence import Persistence


def _new_service(tmp_path: Path) -> DocumentService:
    persistence = Persistence(tmp_path)
    persistence.ensure()
    return DocumentService(persistence)


def test_list_all_empty_returns_empty_list(tmp_path: Path) -> None:
    service = _new_service(tmp_path)
    assert service.list_all() == []


def test_list_all_returns_documents_dropped_into_documents_dir(tmp_path: Path) -> None:
    service = _new_service(tmp_path)
    doc_path = tmp_path / "documents" / "intro.json"
    doc_path.write_text(json.dumps({"id": "intro", "title": "Intro", "body": "hi"}))

    documents = service.list_all()

    assert len(documents) == 1
    assert documents[0].id == "intro"
    assert documents[0].title == "Intro"


def test_add_writes_document_json_and_reads_back(tmp_path: Path) -> None:
    service = _new_service(tmp_path)
    doc = Document(id="d1", title="One", body="b")
    service.add(doc)

    documents = service.list_all()
    assert len(documents) == 1
    assert documents[0].id == "d1"
    # Verify on-disk artifact
    assert (tmp_path / "documents" / "d1.json").is_file()


def test_list_all_skips_non_json_files(tmp_path: Path) -> None:
    service = _new_service(tmp_path)
    (tmp_path / "documents" / "stray.txt").write_text("ignored")
    assert service.list_all() == []
