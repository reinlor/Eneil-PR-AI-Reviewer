from fastapi import FastAPI

app = FastAPI()

@app.get("/")
def sample():
    return{"message": "Hello!"}

@app.get("/health")
async def health_check():
    return {"status": "ok"}