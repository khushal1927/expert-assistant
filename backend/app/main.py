from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.db.mongo import close_mongo_connection, connect_to_mongo, mongo
from app.routers import auth, documents, events, notes, preference, tasks


@asynccontextmanager
async def lifespan(_: FastAPI):
    await connect_to_mongo()
    yield
    await close_mongo_connection()


app = FastAPI(title=settings.APP_NAME, version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=list(
        {settings.FRONTEND_ORIGIN, "http://localhost:3000", "http://127.0.0.1:3000"}
    ),
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

app.include_router(auth.router)
app.include_router(tasks.router)
app.include_router(notes.router)
app.include_router(events.router)
app.include_router(preference.router)
app.include_router(documents.router)


@app.get("/api/health", tags=["Health"])
async def health_check():
    if mongo.client is None:
        raise HTTPException(status_code=503, detail="Database connection is not initialized.")
    await mongo.client.admin.command("ping")
    return {"status": "ok", "database": "connected"}