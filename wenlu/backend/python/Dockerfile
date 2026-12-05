FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY wenlu/backend/python/requirements.txt /tmp/requirements.txt
RUN pip install --no-cache-dir -r /tmp/requirements.txt \
    && useradd --system --uid 10001 --no-create-home wenlu
COPY --chown=10001:10001 wenlu/backend/python /app/wenlu/backend/python
USER 10001:10001
EXPOSE 8000
CMD ["uvicorn", "wenlu.backend.python.app:app", "--host", "0.0.0.0", "--port", "8000", "--ws-max-size", "16384", "--no-access-log", "--no-proxy-headers"]
