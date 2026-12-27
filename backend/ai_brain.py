import os
import ollama
import json

async def generate_reply(user_message, knowledge_filename):
    print(f"🧠 [AI BRAIN] Waking up to answer: '{user_message}'")
    
    # 1. RETRIEVE: Grab the extracted text Srishti saved
    company_knowledge = "No specific training manual provided. Rely on general knowledge."
    
    if knowledge_filename:
        text_file_path = f"uploads/{knowledge_filename}_knowledge.txt"
        if os.path.exists(text_file_path):
            print(f"📖 [AI BRAIN] Injecting knowledge file into prompt...")
            with open(text_file_path, "r", encoding="utf-8") as f:
                # Grab the first 3000 characters for the AI's context window
                company_knowledge = f.read()[:3000] 

    # 2. AUGMENT: Build the strict System Prompt
    system_rules = f"""
    You are a strict but friendly Socratic AI Tutor for a company.
    YOUR RULES:
    1. NEVER give the user the direct answer. 
    2. ALWAYS ask a guiding question to help them figure it out themselves.
    3. Keep your response under 3 sentences.
    
    COMPANY TRAINING MATERIAL TO BASE YOUR QUESTIONS ON:
    {company_knowledge}
    """
    
    # 3. GENERATE: Hand the envelope to Qwen 2.5!
    print("🤖 [AI BRAIN] Generating Socratic response using Qwen 2.5...")
    
    try:
        # We call the local Ollama model
        response = ollama.chat(model='qwen2.5', messages=[
            {'role': 'system', 'content': system_rules},
            {'role': 'user', 'content': user_message}
        ])
        
        # Extract the text the AI wrote
        real_answer = response['message']['content']
        return real_answer
        
    except Exception as e:
        print(f"❌ [AI ERROR] Is the Ollama app running? Error: {e}")
        return "I am having trouble connecting to my local AI brain!"
    
async def generate_quiz(knowledge_filename):
    print(f"📝 [AI BRAIN] Generating a quiz based on the uploaded file...")
    
    # 1. RETRIEVE: Grab the extracted text
    company_knowledge = "Safety is our number one priority. Always wear a hard hat."
    if knowledge_filename:
        text_file_path = f"uploads/{knowledge_filename}_knowledge.txt"
        if os.path.exists(text_file_path):
            with open(text_file_path, "r", encoding="utf-8") as f:
                company_knowledge = f.read()[:3000] 

    # 2. AUGMENT: The "Structured Data" Prompt
    # We are explicitly ordering the AI to ONLY return a JSON object!
    system_rules = f"""
    You are an expert test creator. Based on the following company text, write ONE multiple choice question.
    You MUST respond in strict JSON format. Do not include any other text, warnings, or pleasantries.
    
    EXPECTED FORMAT:
    {{
        "question": "What is the policy?",
        "options": ["Answer A", "Answer B", "Answer C", "Answer D"],
        "correctAnswer": "Answer A"
    }}

    COMPANY TEXT:
    {company_knowledge}
    """
    
    print("🤖 [AI BRAIN] Forcing Qwen 2.5 to output JSON data...")
    try:
        response = ollama.chat(model='qwen2.5', messages=[
            {'role': 'system', 'content': system_rules},
            {'role': 'user', 'content': 'Generate the quiz in JSON format now.'}
        ])
        
        raw_text = response['message']['content']
        
        # LLMs love to accidentally wrap JSON in markdown blocks (```json ... ```)
        # This code safely strips those out so it doesn't crash our app!
        cleaned_text = raw_text.replace("```json", "").replace("```", "").strip()
        
        # Convert the AI's text string into a real Python Dictionary
        quiz_data = json.loads(cleaned_text)
        print("✅ [AI BRAIN] Successfully generated structured quiz data!")
        
        return quiz_data
        
    except Exception as e:
        print(f"❌ [AI ERROR] The AI messed up the JSON formatting. Error: {e}")
        # Bulletproof Fallback: If the AI hallucinates, send a joke quiz so the app doesn't crash!
        return {
            "question": "The AI got confused while writing the test. What should the developer do?",
            "options": ["Panic", "Check the Python terminal", "Cry", "Give up"],
            "correctAnswer": "Check the Python terminal"
        }