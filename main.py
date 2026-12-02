from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional
from services import WatchlistService

app = FastAPI(title="Watchlist Manager API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

service = WatchlistService()

class ItemCreate(BaseModel):
    title: str
    type: str = "Movie"
    genre: str = "Drama"
    status: str = "Planning to Watch"
    rating: Optional[int] = None
    review: str = ""

class ItemUpdate(BaseModel):
    status: str
    rating: Optional[int] = None
    review: str = ""

class MoodRequest(BaseModel):
    mood: str

@app.get("/")
def home():
    return {"message": "Watchlist Manager 3-Tier API is live!"}

@app.get("/watchlist")
def get_watchlist(search: str = "", status: str = "", type: str = "", genre: str = ""):
    return service.list_items(search=search, status=status, item_type=type, genre=genre)

@app.post("/watchlist")
def add_watchlist_item(item: ItemCreate):
    return service.add_item(item)

@app.put("/watchlist/{watchlist_id}")
def update_watchlist_item(watchlist_id: int, item: ItemUpdate):
    return service.update_item(watchlist_id, item)

@app.delete("/watchlist/{watchlist_id}")
def delete_watchlist_item(watchlist_id: int):
    return service.delete_item(watchlist_id)

@app.post("/ai/recommend")
def recommend_by_mood(req: MoodRequest):
    return service.ai_recommend(req.mood)
