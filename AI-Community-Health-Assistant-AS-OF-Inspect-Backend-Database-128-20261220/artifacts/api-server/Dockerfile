FROM python:3.11-slim

WORKDIR /app
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PORT=8080

COPY artifacts/api-server/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt
COPY artifacts/api-server/backend ./backend

EXPOSE 8080
CMD ["sh", "-c", "uvicorn backend.main:app --host 0.0.0.0 --port ${PORT}"]
