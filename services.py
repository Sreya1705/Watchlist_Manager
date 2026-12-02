import os
from google import genai
from dao import WatchlistDAO

class WatchlistService:
    def __init__(self):
        self.dao = WatchlistDAO()

    def list_items(self, search: str = "", status: str = "", item_type: str = "", genre: str = ""):
        items = self.dao.fetch_items()
        if search:
            items = [i for i in items if search.lower() in i["title"].lower()]
        if status and status != "All":
            items = [i for i in items if i["status"] == status]
        if item_type and item_type != "All":
            items = [i for i in items if i["type"] == item_type]
        if genre and genre != "All":
            items = [i for i in items if i["genre"].lower() == genre.lower()]
        return items

    def add_item(self, data):
        return self.dao.insert_item(
            data.title, data.type, data.genre, data.status, data.rating, data.review
        )

    def update_item(self, watchlist_id: int, data):
        return self.dao.update_item(watchlist_id, data.status, data.rating, data.review)

    def delete_item(self, watchlist_id: int):
        return self.dao.delete_item(watchlist_id)

    def ai_recommend(self, mood: str):
        items = self.dao.fetch_items()
        planning = [i for i in items if i["status"] == "Planning to Watch"]
        pool = planning if planning else items

        if not pool:
            return {"recommendation": "Your watchlist is empty! Add a few movies or shows first."}

        titles_text = "\n".join([f"- {i['title']} ({i['type']}, {i['genre']})" for i in pool])
        api_key = os.getenv("GEMINI_API_KEY")

        if not api_key:
            return {"recommendation": f"Try watching {pool[0]['title']}! (Add GEMINI_API_KEY for AI picks)"}

        try:
            client = genai.Client(api_key=api_key)
            prompt = (
                f"User mood: '{mood}'.\n"
                f"From ONLY this watchlist:\n{titles_text}\n"
                f"Pick the single best title to watch right now and give a fun 1-sentence reason why."
            )
            response = client.models.generate_content(
                model="gemini-3.5-flash-lite",
                contents=prompt,
            )
            return {"recommendation": response.text}
        except Exception as e:
            return {"recommendation": f"Try watching {pool[0]['title']}! (AI note: {str(e)})"}
