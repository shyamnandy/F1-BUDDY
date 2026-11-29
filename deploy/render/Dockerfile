# Combined image for Render's free web service (spec §16): API, Kafka consumer and producer worker
# as three processes in one container (Render background workers aren't free).
# Build from the repository root:  docker build -f deploy/render/Dockerfile -t f1-render .
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PIP_NO_CACHE_DIR=1 PIP_ROOT_USER_ACTION=ignore
WORKDIR /srv

COPY backend/requirements.txt /tmp/backend-requirements.txt
COPY producer/requirements.txt /tmp/producer-requirements.txt
RUN pip install -r /tmp/backend-requirements.txt -r /tmp/producer-requirements.txt

# Both apps use the package name `app`; each process runs from its own directory.
COPY backend/app /srv/backend/app
COPY backend/migrations /srv/backend/migrations
COPY producer/app /srv/producer/app
COPY scripts/start-render.sh /srv/start-render.sh

RUN chmod +x /srv/start-render.sh && useradd --create-home --uid 10001 app
USER app

EXPOSE 8000
CMD ["/srv/start-render.sh"]
