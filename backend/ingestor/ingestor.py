from youtube_transcript_api import YouTubeTranscriptApi
from pypdf import PdfReader  # <-- NEW: We imported the PDF Reader tool!
import time

def process_youtube_link(url):
    print(f"⚙️ [INGESTOR] Connecting to YouTube servers...")
    try:
        video_id = ""
        if "youtu.be/" in url:
            video_id = url.split("youtu.be/")[1].split("?")[0]
        elif "watch?v=" in url:
            video_id = url.split("watch?v=")[1].split("&")[0]
        
        if video_id == "":
            print("❌ [INGESTOR] Could not find the Video ID in that link.")
            return None

        print(f"📥 [INGESTOR] Downloading subtitles for video: {video_id}")
        ytt_api = YouTubeTranscriptApi()
        transcript_data = ytt_api.fetch(video_id)
        
        full_text = ""
        for line in transcript_data:
            full_text = full_text + line.text + " "
            
        print(f"✅ [INGESTOR] Success! Extracted {len(full_text)} characters of training data.")
        return full_text
        
    except Exception as error:
        print(f"❌ [INGESTOR] YouTube blocked the request or no subtitles exist. Error: {error}")
        return None

# ==========================================
# NEW: THE REAL PDF READER!
# ==========================================
def process_uploaded_file(filename):
    print(f"⚙️ [INGESTOR] Opening the physical file: {filename}...")
    
    try:
        # 1. EXTRACT: Tell Python exactly where the Waiter saved the file
        file_path = f"uploads/{filename}" 
        reader = PdfReader(file_path)
        
        # 2. TRANSFORM: Flip through every page and scrape the text
        full_text = ""
        for page in reader.pages:
            # We grab the text from the page and add it to our massive paragraph
            extracted = page.extract_text()
            if extracted:
                full_text = full_text + extracted + "\n"
                
        print(f"✅ [INGESTOR] Success! Extracted {len(full_text)} characters from the PDF.")
        # ---------------------------------------------------------
        # 3. LOAD (NEW!): Save the text to a permanent file!
        # ---------------------------------------------------------
        text_filename = filename + "_knowledge.txt"
        save_path = f"uploads/{text_filename}"
        
        with open(save_path, "w", encoding="utf-8") as f:
            f.write(full_text)
            
        print(f"💾 [INGESTOR] Permanently saved text to: {save_path}")
        # ---------------------------------------------------------
        return full_text
        
    except Exception as error:
        print(f"❌ [INGESTOR] Failed to read the PDF. Error: {error}")
        return None