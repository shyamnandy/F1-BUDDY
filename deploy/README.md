# 🚢 Deploy

> **Three services, one free container.** Render's free tier gives you one web service; background workers cost money. So the API, the Kafka consumer and the producer worker ship together in a single image and run as three processes side by side.

---

## 📦 What's here

```
deploy/
└── render/
    └── Dockerfile      # 🐳 the combined image: backend + producer + start script
```

The start command lives in [`scripts/start-render.sh`](../scripts/start-render.sh).

---

## 🧩 Inside the container

```
  🐳 python:3.12-slim   (runs as non-root user "app")
  │
  ├── /srv/backend/    ⚙️ app/ + migrations/
  ├── /srv/producer/   📡 app/
  └── /srv/start-render.sh
         │
         ├──→ 🔄 python -m app.kafka.consumer_worker   (cwd /srv/backend)
         ├──→ 📡 python -m app.main worker             (cwd /srv/producer)
         └──→ ⚡ uvicorn app.main:app --port $PORT     (cwd /srv/backend)

         💥 any one exits → stop the other two → container exits → Render restarts it
```

| Detail | Why |
|---|---|
| 📂 Each process runs from **its own directory** | Both apps use the package name `app` |
| 🛑 `wait -n`, then stop the rest | A half-alive container (API up, consumer dead) would look healthy forever |
| 👤 Non-root user (uid 10001) | Least privilege |
| 🧮 One uvicorn worker | 512 MB / 0.1 CPU shared by three processes; the login and AI rate limits live in memory |

Locally, Docker Compose runs the same three as **separate** services instead.

---

## 🔨 Build and run it yourself

From the repository root:

```bash
docker build -f deploy/render/Dockerfile -t f1-render .
```

On Render the settings (`DATABASE_URL`, Kafka SASL and CA, `GEMINI_*`, `JWT_SECRET`…) come from the service's environment, never from a file in the image.

---

## ☁️ The full picture

| Piece | Host |
|---|---|
| 🐳 **This image** (API + consumer + producer) | Render free web service, Singapore |
| 🖥️ Frontend + Gemini relay | Vercel Hobby |
| 📨 Kafka | Aiven free |
| 🐘 Postgres | Supabase free (session pooler) |
| ⏰ Keep-alive | cron-job.org → `GET /health` every 10 min |

Render redeploys on every push to `main`. Secrets, migrations, loading a race and the troubleshooting list: 📖 [**docs/deployment.md**](../docs/deployment.md).
