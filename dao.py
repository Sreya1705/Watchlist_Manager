import os
from supabase import create_client, Client

class WatchlistDAO:
    def __init__(self):
        url = os.environ["SUPABASE_URL"]
        key = os.environ["SUPABASE_KEY"]
        self.db: Client = create_client(url, key)

    def fetch_items(self):
        res = (
            self.db.table("user_watchlist")
            .select("watchlist_id, status, rating, review, created_at, movies_shows(movie_id, title, type, movie_genres(genres(name)))")
            .order("watchlist_id", desc=True)
            .execute()
        )
        items = []
        for row in res.data:
            ms = row.get("movies_shows") or {}
            mg = ms.get("movie_genres") or []
            genre_name = mg[0]["genres"]["name"] if mg and mg[0].get("genres") else "General"
            items.append({
                "watchlist_id": row["watchlist_id"],
                "movie_id": ms.get("movie_id"),
                "title": ms.get("title", ""),
                "type": ms.get("type", "Movie"),
                "genre": genre_name,
                "status": row["status"],
                "rating": row["rating"],
                "review": row["review"] or "",
                "created_at": row["created_at"],
            })
        return items

    def insert_item(self, title: str, item_type: str, genre: str, status: str, rating: int | None, review: str):
        movie_res = self.db.table("movies_shows").insert({"title": title, "type": item_type}).execute()
        movie_id = movie_res.data[0]["movie_id"]

        genre_res = self.db.table("genres").select("genre_id").eq("name", genre).execute()
        if genre_res.data:
            genre_id = genre_res.data[0]["genre_id"]
        else:
            new_genre = self.db.table("genres").insert({"name": genre}).execute()
            genre_id = new_genre.data[0]["genre_id"]

        self.db.table("movie_genres").insert({"movie_id": movie_id, "genre_id": genre_id}).execute()

        wl_res = self.db.table("user_watchlist").insert({
            "user_id": 1,
            "movie_id": movie_id,
            "status": status,
            "rating": rating,
            "review": review,
        }).execute()
        return wl_res.data[0]

    def update_item(self, watchlist_id: int, status: str, rating: int | None, review: str):
        res = (
            self.db.table("user_watchlist")
            .update({"status": status, "rating": rating, "review": review})
            .eq("watchlist_id", watchlist_id)
            .execute()
        )
        return res.data

    def delete_item(self, watchlist_id: int):
        res = self.db.table("user_watchlist").delete().eq("watchlist_id", watchlist_id).execute()
        return res.data
