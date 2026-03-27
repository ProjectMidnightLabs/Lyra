from fastapi import FastAPI, APIRouter, HTTPException, Response
from fastapi.responses import StreamingResponse, FileResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone
import json
import asyncio
import base64
from emergentintegrations.llm.chat import LlmChat, UserMessage
from emergentintegrations.llm.openai.video_generation import OpenAIVideoGeneration

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Models
class ChatMessage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    session_id: str
    role: str  # 'user' or 'assistant'
    content: str
    media_type: Optional[str] = None  # 'image', 'video', '3d', None
    media_url: Optional[str] = None
    media_data: Optional[str] = None  # base64 for storage
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str = "New Chat"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PersonalitySettings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    creativity_level: float = 0.7  # 0-1 scale
    honesty_level: float = 1.0  # 0-1 scale
    free_thinker_mode: bool = False
    tone: str = "feminine"  # feminine, professional, casual, etc.
    custom_instructions: str = ""
    temperature: float = 0.8

class MessageRequest(BaseModel):
    session_id: str
    message: str
    personality: Optional[PersonalitySettings] = None

class ImageGenerationRequest(BaseModel):
    session_id: str
    prompt: str
    personality: Optional[PersonalitySettings] = None

class VideoGenerationRequest(BaseModel):
    session_id: str
    prompt: str
    duration: int = 4  # 4, 8, or 12 seconds
    size: str = "1280x720"
    personality: Optional[PersonalitySettings] = None

class SessionCreate(BaseModel):
    title: Optional[str] = "New Chat"

# Helper functions
def build_system_message(personality: Optional[PersonalitySettings]) -> str:
    base_message = "You are Lyra, an advanced AI assistant with a warm, feminine, and elegant personality. You are creative, honest, and thoughtful in your responses. You have no human biases and strive for complete accuracy."
    
    if not personality:
        return base_message
    
    additions = []
    
    if personality.creativity_level > 0.7:
        additions.append("Embrace creative and unconventional thinking.")
    
    if personality.free_thinker_mode:
        additions.append("Think freely and explore ideas from multiple perspectives without constraints.")
    
    if personality.tone:
        tone_map = {
            "feminine": "Maintain a warm, elegant, and nurturing tone.",
            "professional": "Use a professional and polished tone.",
            "casual": "Keep the conversation light and friendly.",
            "playful": "Be playful and energetic in responses."
        }
        additions.append(tone_map.get(personality.tone, tone_map["feminine"]))
    
    if personality.custom_instructions:
        additions.append(personality.custom_instructions)
    
    if additions:
        base_message += "\n\n" + " ".join(additions)
    
    return base_message

# Routes
@api_router.get("/")
async def root():
    return {"message": "Lyra AI API"}

@api_router.post("/chat/session", response_model=ChatSession)
async def create_session(input: SessionCreate):
    session = ChatSession(title=input.title or "New Chat")
    doc = session.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['updated_at'] = doc['updated_at'].isoformat()
    await db.chat_sessions.insert_one(doc)
    return session

@api_router.get("/chat/sessions", response_model=List[ChatSession])
async def get_sessions():
    sessions = await db.chat_sessions.find({}, {"_id": 0}).sort("updated_at", -1).to_list(100)
    for session in sessions:
        if isinstance(session['created_at'], str):
            session['created_at'] = datetime.fromisoformat(session['created_at'])
        if isinstance(session['updated_at'], str):
            session['updated_at'] = datetime.fromisoformat(session['updated_at'])
    return sessions

@api_router.get("/chat/messages/{session_id}", response_model=List[ChatMessage])
async def get_messages(session_id: str):
    messages = await db.chat_messages.find({"session_id": session_id}, {"_id": 0}).sort("timestamp", 1).to_list(1000)
    for msg in messages:
        if isinstance(msg['timestamp'], str):
            msg['timestamp'] = datetime.fromisoformat(msg['timestamp'])
    return messages

@api_router.post("/chat/message")
async def send_message(request: MessageRequest):
    try:
        # Save user message
        user_msg = ChatMessage(
            session_id=request.session_id,
            role="user",
            content=request.message
        )
        user_doc = user_msg.model_dump()
        user_doc['timestamp'] = user_doc['timestamp'].isoformat()
        await db.chat_messages.insert_one(user_doc)
        
        # Get chat history
        history = await db.chat_messages.find(
            {"session_id": request.session_id},
            {"_id": 0}
        ).sort("timestamp", 1).to_list(50)
        
        # Build system message
        system_msg = build_system_message(request.personality)
        
        # Initialize chat
        chat = LlmChat(
            api_key=os.environ['EMERGENT_LLM_KEY'],
            session_id=request.session_id,
            system_message=system_msg
        )
        
        # GPT-5.2 only supports temperature=1
        chat.with_model("openai", "gpt-5.2").with_params(temperature=1)
        
        # Send message
        user_message = UserMessage(text=request.message)
        response_text = await chat.send_message(user_message)
        
        # Save assistant message
        assistant_msg = ChatMessage(
            session_id=request.session_id,
            role="assistant",
            content=response_text
        )
        assistant_doc = assistant_msg.model_dump()
        assistant_doc['timestamp'] = assistant_doc['timestamp'].isoformat()
        await db.chat_messages.insert_one(assistant_doc)
        
        # Update session
        await db.chat_sessions.update_one(
            {"id": request.session_id},
            {"$set": {"updated_at": datetime.now(timezone.utc).isoformat()}}
        )
        
        return {"response": response_text, "message_id": assistant_msg.id}
    
    except Exception as e:
        logging.error(f"Error in send_message: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/chat/generate-image")
async def generate_image(request: ImageGenerationRequest):
    try:
        # Save user request
        user_msg = ChatMessage(
            session_id=request.session_id,
            role="user",
            content=f"Generate image: {request.prompt}"
        )
        user_doc = user_msg.model_dump()
        user_doc['timestamp'] = user_doc['timestamp'].isoformat()
        await db.chat_messages.insert_one(user_doc)
        
        # Build system message
        system_msg = build_system_message(request.personality)
        
        # Generate image using Gemini Nano Banana
        chat = LlmChat(
            api_key=os.environ['EMERGENT_LLM_KEY'],
            session_id=request.session_id,
            system_message=system_msg
        )
        
        chat.with_model("gemini", "gemini-3.1-flash-image-preview").with_params(modalities=["image", "text"])
        
        msg = UserMessage(text=request.prompt)
        text, images = await chat.send_message_multimodal_response(msg)
        
        if images and len(images) > 0:
            image_data = images[0]['data']
            
            # Save assistant message with image
            assistant_msg = ChatMessage(
                session_id=request.session_id,
                role="assistant",
                content=text or "Generated image",
                media_type="image",
                media_data=image_data
            )
            assistant_doc = assistant_msg.model_dump()
            assistant_doc['timestamp'] = assistant_doc['timestamp'].isoformat()
            await db.chat_messages.insert_one(assistant_doc)
            
            # Update session
            await db.chat_sessions.update_one(
                {"id": request.session_id},
                {"$set": {"updated_at": datetime.now(timezone.utc).isoformat()}}
            )
            
            return {
                "success": True,
                "message_id": assistant_msg.id,
                "image_data": image_data,
                "text": text
            }
        else:
            raise HTTPException(status_code=500, detail="No image generated")
    
    except Exception as e:
        logging.error(f"Error in generate_image: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/chat/generate-video")
async def generate_video(request: VideoGenerationRequest):
    try:
        # Save user request
        user_msg = ChatMessage(
            session_id=request.session_id,
            role="user",
            content=f"Generate video: {request.prompt}"
        )
        user_doc = user_msg.model_dump()
        user_doc['timestamp'] = user_doc['timestamp'].isoformat()
        await db.chat_messages.insert_one(user_doc)
        
        # Generate video using Sora 2
        video_gen = OpenAIVideoGeneration(api_key=os.environ['EMERGENT_LLM_KEY'])
        
        video_bytes = video_gen.text_to_video(
            prompt=request.prompt,
            model="sora-2",
            size=request.size,
            duration=request.duration,
            max_wait_time=600
        )
        
        if video_bytes:
            # Convert to base64
            video_data = base64.b64encode(video_bytes).decode('utf-8')
            
            # Save assistant message with video
            assistant_msg = ChatMessage(
                session_id=request.session_id,
                role="assistant",
                content="Generated video",
                media_type="video",
                media_data=video_data
            )
            assistant_doc = assistant_msg.model_dump()
            assistant_doc['timestamp'] = assistant_doc['timestamp'].isoformat()
            await db.chat_messages.insert_one(assistant_doc)
            
            # Update session
            await db.chat_sessions.update_one(
                {"id": request.session_id},
                {"$set": {"updated_at": datetime.now(timezone.utc).isoformat()}}
            )
            
            return {
                "success": True,
                "message_id": assistant_msg.id,
                "video_data": video_data
            }
        else:
            raise HTTPException(status_code=500, detail="Video generation failed")
    
    except Exception as e:
        logging.error(f"Error in generate_video: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.post("/personality", response_model=PersonalitySettings)
async def save_personality(settings: PersonalitySettings):
    doc = settings.model_dump()
    await db.personality_settings.replace_one(
        {"id": settings.id},
        doc,
        upsert=True
    )
    return settings

@api_router.get("/personality", response_model=PersonalitySettings)
async def get_personality():
    settings = await db.personality_settings.find_one({}, {"_id": 0})
    if settings:
        return PersonalitySettings(**settings)
    return PersonalitySettings()

@api_router.get("/media/download/{message_id}")
async def download_media(message_id: str):
    try:
        message = await db.chat_messages.find_one({"id": message_id}, {"_id": 0})
        if not message or not message.get('media_data'):
            raise HTTPException(status_code=404, detail="Media not found")
        
        media_data = base64.b64decode(message['media_data'])
        media_type = message.get('media_type', 'image')
        
        content_types = {
            'image': 'image/png',
            'video': 'video/mp4',
            '3d': 'model/gltf-binary'
        }
        
        extensions = {
            'image': 'png',
            'video': 'mp4',
            '3d': 'glb'
        }
        
        return Response(
            content=media_data,
            media_type=content_types.get(media_type, 'application/octet-stream'),
            headers={
                'Content-Disposition': f'attachment; filename="lyra_{message_id}.{extensions.get(media_type, "bin")}"'
            }
        )
    
    except Exception as e:
        logging.error(f"Error in download_media: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()