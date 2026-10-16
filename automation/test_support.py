"""Test-only opt-in: exercise retained generator internals while production stays paused."""
import json
from pathlib import Path
from unittest.mock import patch

def enable_legacy_fixture(case):
    config_path = Path(__file__).resolve().parents[1] / 'src/config.json'
    original = Path.read_text
    def read_text(path, *args, **kwargs):
        text = original(path, *args, **kwargs)
        if path.resolve() == config_path:
            config = json.loads(text)
            config['automation']['enabled'] = True
            return json.dumps(config)
        return text
    fixture = patch.object(Path, 'read_text', read_text)
    fixture.start()
    case.addCleanup(fixture.stop)
