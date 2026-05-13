from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import shutil
import os
from utils import extract_text_from_pdf, analyze_resume_content, generate_tailored_resume
from motor.motor_asyncio import AsyncIOMotorClient
from datetime import datetime
from dotenv import load_dotenv
from bson import ObjectId

# Load environment variables
load_dotenv()

app = FastAPI()

# MongoDB Configuration
MONGO_URI = os.getenv("MONGO_URI")
if not MONGO_URI:
    raise ValueError("MONGO_URI environment variable is not set")
client = AsyncIOMotorClient(MONGO_URI)
db = client.ResumeMatcher
history_collection = db.analysis_history

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def read_root():
    return {"message": "Resume Matcher API is running", "status": "online"}

@app.post("/analyze")
async def analyze_resume(resume: UploadFile = File(...), job_description: str = Form(...)):
    try:
        # Save uploaded file temporarily
        temp_file_path = f"temp_{resume.filename}"
        with open(temp_file_path, "wb") as buffer:
            shutil.copyfileobj(resume.file, buffer)
        
        # Extract text
        resume_text = extract_text_from_pdf(temp_file_path)
        
        # Analyze
        result = analyze_resume_content(resume_text, job_description)
        
        # Save to MongoDB
        analysis_record = {
            "filename": resume.filename,
            "job_description_snippet": job_description[:100] + "..." if len(job_description) > 100 else job_description,
            "score": result["score"],
            "timestamp": datetime.utcnow(),
            "result": result
        }
        await history_collection.insert_one(analysis_record)
        
        # Cleanup
        if os.path.exists(temp_file_path):
            os.remove(temp_file_path)
        
        return result
    except Exception as e:
        import traceback
        print(traceback.format_exc())
        raise HTTPException(status_code=500, detail=str(e))

@app.get("/history")
async def get_history():
    try:
        cursor = history_collection.find().sort("timestamp", -1).limit(20)
        history = []
        async for document in cursor:
            document["_id"] = str(document["_id"])
            history.append(document)
        return history
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.delete("/history/{item_id}")
async def delete_history(item_id: str):
    try:
        await history_collection.delete_one({"_id": ObjectId(item_id)})
        return {"message": "Deleted successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/generate")
async def generate_resume(resume: UploadFile = File(...), job_description: str = Form(...)):
    try:
        # Save uploaded file temporarily
        temp_file_path = f"temp_gen_{resume.filename}"
        with open(temp_file_path, "wb") as buffer:
            shutil.copyfileobj(resume.file, buffer)
        
        # Extract text
        resume_text = extract_text_from_pdf(temp_file_path)
        
        # Generate
        tailored_resume = generate_tailored_resume(resume_text, job_description)
        
        # Cleanup
        if os.path.exists(temp_file_path):
            os.remove(temp_file_path)
        
        return {"tailored_resume": tailored_resume}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    port = int(os.getenv("PORT", 8000))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
