"""Tests for Persistence."""
from pathlib import Path

from kb.services.persistence import Persistence


def test_ensure_creates_documents_and_index_subdirs(tmp_path: Path) -> None:
    persistence = Persistence(tmp_path)
    persistence.ensure()
    assert (tmp_path / "documents").is_dir()
    assert (tmp_path / "index").is_dir()


def test_documents_dir_property(tmp_path: Path) -> None:
    persistence = Persistence(tmp_path)
    assert persistence.documents_dir == tmp_path / "documents"


def test_index_dir_property(tmp_path: Path) -> None:
    persistence = Persistence(tmp_path)
    assert persistence.index_dir == tmp_path / "index"


def test_ensure_is_idempotent(tmp_path: Path) -> None:
    persistence = Persistence(tmp_path)
    persistence.ensure()
    persistence.ensure()  # second call must not raise
    assert (tmp_path / "documents").is_dir()
