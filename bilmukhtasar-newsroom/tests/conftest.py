import importlib, os, sys, tempfile
from pathlib import Path
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))


@pytest.fixture
def nr(tmp_path, monkeypatch):
    """Fresh, isolated newsroom state for each test (DEMO data only)."""
    monkeypatch.setenv("NEWSROOM_HOME", str(tmp_path))
    import core.store, core.events, core.config, core.news, core.queue, core.costs, core.scoring
    for m in (core.store, core.events, core.config, core.news, core.queue, core.costs, core.scoring):
        importlib.reload(m)
    return core
