from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel # 1. Import the JSON reader
import aiofiles
import os
import asyncio
import sqlite3
from ingestor import ingestor
import ai_brain # <-- ADD THIS at the top!
app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"], 
    allow_credentials=True,
    allow_methods=["*"], 
    allow_headers=["*"],
)

UPLOAD_DIR = "./uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# --- THIS IS FOR FILES ---
@app.post("/upload")
async def upload_file(file: UploadFile = File(...)):
    file_path = f"{UPLOAD_DIR}/{file.filename}"
    async with aiofiles.open(file_path, 'wb') as out_file:
        while content := await file.read(1024 * 1024):  
            await out_file.write(content)

    ingestor.process_uploaded_file(file.filename)

    return {"message": f"Successfully saved {file.filename} to {UPLOAD_DIR}"}

# --- THIS IS FOR YOUTUBE LINKS ---
# 2. Define the shape of the incoming envelope
class YouTubeLink(BaseModel):
    url: str

# 3. Create the new mail slot
@app.post("/youtube")
async def handle_youtube_url(link: YouTubeLink):
    # For now, we will just print it to the terminal to prove it arrived
    print(f"🎉 HR Submitted a YouTube Link: {link.url}")

    ingestor.process_youtube_link(link.url)

    return {"message": f"Successfully received YouTube link: {link.url}"}
#THE VRAM GUARD(FIFO GUARD)
request_queue = asyncio.Queue()

class ChatMessage(BaseModel):
    user:str
    text:str

async def ai_worker():
    while True:
        request_data = await request_queue.get()
        print(f"🕵️‍♂️ [DEBUG] The envelope contains: {request_data}")
        
        user_message = request_data["text"]
        knowledge_file = request_data.get("filename", None) 
        
        print(f"👷‍♂️ [WORKER] Processing message: {user_message}")
        
        # 1. Generate the Brain's reply
        ai_reply = await ai_brain.generate_reply(user_message, knowledge_file)
        
        # 2. Put the final answer INSIDE the Return Box!
        request_data["return_box"].set_result({
            "message": ai_reply,
            "status": "success"
        })
        
        # Tell the queue this job is completely done, freeing up the RAM!
        request_queue.task_done()
@app.on_event("startup")
async def startup_event():
    # This runs the worker in the background forever
    asyncio.create_task(ai_worker())

@app.post("/chat")
async def send_chat_message(chat: ChatMessage):
    # 1. Create an empty "Return Box"
    import asyncio
    return_box = asyncio.get_running_loop().create_future()
    
    # 2. Package the envelope with the user, the text, AND the Return Box
    envelope = {
        "user": chat.user,
        "text": chat.text,
        "return_box": return_box
    }
    
    # 3. Drop it in the Worker's inbox
    await request_queue.put(envelope)
    
    # 4. Wait right here for the Worker to put the Socratic answer in the box
    final_answer = await return_box
    
    # 5. Send it back to the React UI!
    return 

@app.get("/quiz")
async def get_dynamic_quiz():
    print("🚦 [WAITER] React requested a dynamic AI quiz!")
    
    # In a fully finished app, we would dynamically pass the filename here!
    # For now, we will pass None and let it use the fallback text in the brain.
    quiz_data = await ai_brain.generate_quiz(None)
    
    # Send the JSON straight back to the frontend!
    return quiz_data

# 1. Define the name of the file
DB_FILE = "progress.db"

# 2. Build the spreadsheet (Table)
def init_db():
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    # Create a table with 4 columns: ID, Name, Score, and Pass/Fail
    cursor.execute('''
        CREATE TABLE IF NOT EXISTS quiz_results (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            employee_name TEXT,
            score INTEGER,
            passed BOOLEAN
        )
    ''')
    conn.commit()
    conn.close()

# 3. UPDATE YOUR STARTUP EVENT to build the DB when the server turns on!
@app.on_event("startup")
async def startup_event():
    init_db() # Create the progress.db file
    asyncio.create_task(ai_worker()) # Start the AI queue worker

# 4. Define the digital envelope for the quiz grade
class QuizResult(BaseModel):
    employee_name: str
    score: int
    passed: bool

# 5. The New Door to catch the grades!
@app.post("/quiz-result")
async def save_quiz_result(result: QuizResult):
    # Open the cabinet, add a new row, and lock it again
    conn = sqlite3.connect(DB_FILE)
    cursor = conn.cursor()
    
    cursor.execute('''
        INSERT INTO quiz_results (employee_name, score, passed)
        VALUES (?, ?, ?)
    ''', (result.employee_name, result.score, result.passed))
    
    conn.commit()
    conn.close()
    
    print(f"💾 Saved to SQLite: {result.employee_name} scored {result.score}%")
    return {"message": "Grade saved safely to the hard drive!"}
# 6. The Door to READ the grades!
@app.get("/quiz-results")
async def get_quiz_results():
    conn = sqlite3.connect(DB_FILE)
    
    # We use a special row factory so SQLite gives us dictionaries instead of raw lists
    conn.row_factory = sqlite3.Row 
    cursor = conn.cursor()
    
    cursor.execute('SELECT * FROM quiz_results')
    rows = cursor.fetchall()
    conn.close()
    
    # Convert the SQLite rows into a clean list of dictionaries for React
    results = [dict(row) for row in rows]
    return {"data": results}