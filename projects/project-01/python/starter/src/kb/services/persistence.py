"""Filesystem persistence for the knowledge base."""
from __future__ import annotations

from pathlib import Path


class Persistence:
    """Owns the on-disk layout under a root data directory."""

    def __init__(self, root: Path) -> None:
        self._root = root

    @property
    def root(self) -> Path:
        return self._root

    @property
    def documents_dir(self) -> Path:
        return self._root / "documents"

    @property
    def index_dir(self) -> Path:
        return self._root / "index"

    def ensure(self) -> None:
        """Create the data layout if it does not already exist."""
        self._root.mkdir(parents=True, exist_ok=True)
        self.documents_dir.mkdir(parents=True, exist_ok=True)
        self.index_dir.mkdir(parents=True, exist_ok=True)
