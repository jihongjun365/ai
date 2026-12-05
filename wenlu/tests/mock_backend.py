"""Isolated E2E only: route the fixed provider to the local mock, never use for deployment."""
import uvicorn
from wenlu.backend.python import app

app.MODEL_PROVIDERS['deepseek'] = 'http://127.0.0.1:8010/v1'
uvicorn.run(app.app, host='127.0.0.1', port=8000, ws_max_size=16384, access_log=False)
