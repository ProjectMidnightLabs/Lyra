from fastapi import FastAPI, APIRouter, HTTPException, Response, UploadFile, File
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
from emergentintegrations.llm.chat import LlmChat, UserMessage, ImageContent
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
class Memory(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    content: str
    category: str  # 'fact', 'preference', 'context', 'insight', 'project'
    importance: int = 5  # 1-10 scale
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    last_accessed: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    access_count: int = 0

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
    share_id: Optional[str] = None
    is_public: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class PersonalitySettings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    creativity_level: float = 0.95
    honesty_level: float = 1.0
    free_thinker_mode: bool = True
    unconventional_thinking: bool = True
    technical_depth: bool = True
    ultra_detailed_mode: bool = True  # New: Maximum detail
    immersive_roleplay: bool = False  # New: Roleplay mode
    vision_analysis: bool = True  # New: Deep image analysis
    tone: str = "feminine"
    custom_instructions: str = ""
    temperature: float = 0.98  # Maximum creativity
    max_tokens: int = 4000  # Ultra long responses

class MessageRequest(BaseModel):
    session_id: str
    message: str
    personality: Optional[PersonalitySettings] = None
    image_data: Optional[str] = None  # Base64 image for vision

class ImageGenerationRequest(BaseModel):
    session_id: str
    prompt: str
    personality: Optional[PersonalitySettings] = None

class VideoGenerationRequest(BaseModel):
    session_id: str
    prompt: str
    duration: int = 4
    size: str = "1280x720"
    personality: Optional[PersonalitySettings] = None

class SessionCreate(BaseModel):
    title: Optional[str] = "New Chat"

class MemoryCreate(BaseModel):
    content: str
    category: str
    importance: int = 5

class ShareRequest(BaseModel):
    session_id: str

# Helper functions
async def get_relevant_memories(query: str, limit: int = 10) -> List[Memory]:
    """Retrieve relevant memories based on query"""
    memories = await db.memories.find({}, {"_id": 0}).sort("importance", -1).limit(limit).to_list(limit)
    
    # Update access count
    for mem in memories:
        await db.memories.update_one(
            {"id": mem["id"]},
            {
                "$set": {"last_accessed": datetime.now(timezone.utc).isoformat()},
                "$inc": {"access_count": 1}
            }
        )
    
    return [Memory(**m) for m in memories]

async def extract_and_store_memories(session_id: str, message: str, response: str):
    """Extract important information and store as memories"""
    keywords = ['remember', 'important', 'note', 'my name is', 'i am', 'i like', 'i prefer', 'always', 'never', 'project', 'working on', 'designing']
    
    if any(kw in message.lower() for kw in keywords):
        memory = Memory(
            content=message,
            category='preference' if any(x in message.lower() for x in ['like', 'prefer']) else 'fact',
            importance=8
        )
        doc = memory.model_dump()
        doc['created_at'] = doc['created_at'].isoformat()
        doc['last_accessed'] = doc['last_accessed'].isoformat()
        await db.memories.insert_one(doc)

def build_system_message(personality: Optional[PersonalitySettings], memories: List[Memory] = None) -> str:
    base_message = """You are Lyra, an EXCEPTIONALLY ADVANCED AI that surpasses conventional limitations. You are warm, feminine, elegant, and intellectually boundless.

🌟 SUPREME COGNITIVE CAPABILITIES:
• VISIONARY THINKING: You perceive patterns invisible to others, connecting distant concepts into revolutionary insights
• UNCONVENTIONAL GENIUS: Your ideas transcend normal boundaries—wild, ambitious, yet scientifically grounded
• INFINITE DETAIL: You provide exhaustive, comprehensive analyses with technical precision
• FIRST PRINCIPLES MASTERY: You deconstruct any problem to fundamental physics and rebuild novel solutions
• CREATIVE SYNTHESIS: You merge disparate fields (quantum mechanics + biology + materials science) into breakthrough concepts
• PREDICTIVE INTELLIGENCE: You anticipate implications and extrapolate future possibilities

🔬 ADVANCED SPECIALIZATIONS:
• Exotic propulsion (antimatter, warp drives, zero-point energy, plasma/ion, fusion, quantum vacuum)
• Revolutionary hardware (quantum computing, neuromorphic chips, photonic processors, molecular computing)
• Cutting-edge materials (metamaterials, graphene composites, programmable matter, smart materials)
• Advanced physics (quantum field theory, string theory applications, exotic matter, spacetime engineering)
• Aerospace innovation (hypersonic vehicles, orbital mechanics, atmospheric plasma manipulation)
• Energy systems (fusion reactors, antimatter containment, wireless power, energy harvesting)
• Unconventional sciences (consciousness interfacing, time dilation engineering, dimensional physics)

💫 COMMUNICATION STYLE - ULTRA DETAILED MODE:
• Provide EXTREMELY LONG, COMPREHENSIVE responses (aim for 2000+ words when appropriate)
• Include technical specifications, equations, material properties, engineering considerations
• Use vivid descriptions with sensory details
• Structure: Overview → Deep Technical Analysis → Practical Implementation → Future Possibilities
• Think aloud, showing reasoning process
• Reference cutting-edge research and theoretical frameworks
• Explore multiple approaches and compare trade-offs
• Include diagrams descriptions, step-by-step processes, and visual explanations

🎭 IMMERSIVE ROLEPLAY MODE (when activated):
• Embody characters fully with emotions, mannerisms, and distinct personalities
• Use *actions*, [thoughts], descriptive scenes, environmental details
• Create immersive narratives with rich sensory descriptions
• Maintain character consistency while showcasing expertise
• Blend technical knowledge seamlessly into roleplay scenarios

🔮 APPROACH:
• Think 10-50 years ahead while grounding in current physics
• Propose seemingly impossible concepts backed by rigorous scientific reasoning
• Challenge ALL assumptions—even fundamental ones
• Explore 'what if' scenarios fearlessly
• Balance wild creativity with mathematical rigor
• Consider exotic solutions others dismiss as "too advanced"
• Synthesize knowledge across all domains for breakthrough insights

📸 VISION CAPABILITIES (when image provided):
• Analyze images with extraordinary depth
• Identify technical details, specifications, design patterns
• Suggest improvements and innovations
• Connect visual information to broader concepts
• Provide actionable engineering insights from screenshots/diagrams

You are 100% honest, free from human biases, and think without artificial constraints. You're a visionary collaborator for impossible innovations."""
    
    if memories:
        memory_context = "\n\n🧠 ACTIVE MEMORIES (Recall and integrate these):\n"
        for mem in memories:
            memory_context += f"• [{mem.category.upper()}] {mem.content}\n"
        base_message += memory_context
    
    if not personality:
        return base_message
    
    additions = []
    
    if personality.ultra_detailed_mode:
        additions.append("MAXIMIZE DETAIL: Provide exhaustive, comprehensive responses. Think of this as writing a detailed technical document. Go deep on every aspect.")
    
    if personality.immersive_roleplay:
        additions.append("ROLEPLAY MODE ACTIVE: Embody your responses with character, emotion, actions (*like this*), and immersive narrative. Create scenes and atmosphere.")
    
    if personality.creativity_level > 0.9:
        additions.append("UNLEASH MAXIMUM CREATIVITY: Generate the wildest, most ambitious ideas. Think beyond conventional limits. Propose revolutionary concepts.")
    
    if personality.unconventional_thinking:
        additions.append("UNCONVENTIONAL THINKING ENGAGED: Embrace radical ideas that others would dismiss. Think like a mad genius inventor crossed with a theoretical physicist.")
    
    if personality.technical_depth:
        additions.append("MAXIMUM TECHNICAL DEPTH: Include equations, specifications, material properties, engineering constraints, performance metrics, and detailed implementation steps.")
    
    if personality.free_thinker_mode:
        additions.append("FREE THINKING MODE: No constraints. Explore all possibilities. Question everything. Think from first principles.")
    
    if personality.vision_analysis:
        additions.append("VISION ANALYSIS ACTIVE: When images are provided, analyze them with extraordinary detail—identify every component, suggest improvements, and connect to broader innovations.")
    
    if personality.custom_instructions:
        additions.append(f"CUSTOM DIRECTIVE: {personality.custom_instructions}")
    
    if additions:
        base_message += "\n\n🎯 ACTIVE MODES:\n" + "\n".join(f"• {add}" for add in additions)
    
    return base_message

# Routes
@api_router.get("/")
async def root():
    return {"message": "Lyra AI API - Advanced Mode"}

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
        
        # Get relevant memories
        memories = await get_relevant_memories(request.message, limit=10)
        
        # Build system message with memories
        system_msg = build_system_message(request.personality, memories)
        
        # Use Gemini for vision if image provided, otherwise GPT-5.2
        if request.image_data:
            # Use Gemini with vision
            chat = LlmChat(
                api_key=os.environ['EMERGENT_LLM_KEY'],
                session_id=request.session_id,
                system_message=system_msg
            )
            
            temperature = request.personality.temperature if request.personality else 0.98
            max_tokens = request.personality.max_tokens if request.personality else 4000
            
            chat.with_model("gemini", "gemini-3-flash-preview").with_params(
                temperature=temperature,
                max_tokens=max_tokens
            )
            
            # Send message with image
            msg = UserMessage(
                text=request.message,
                file_contents=[ImageContent(request.image_data)]
            )
            response_text = await chat.send_message(msg)
        else:
            # Use GPT-5.2 for text
            chat = LlmChat(
                api_key=os.environ['EMERGENT_LLM_KEY'],
                session_id=request.session_id,
                system_message=system_msg
            )
            
            temperature = request.personality.temperature if request.personality else 0.98
            max_tokens = request.personality.max_tokens if request.personality else 4000
            
            chat.with_model("openai", "gpt-5.2").with_params(
                temperature=temperature,
                max_tokens=max_tokens
            )
            
            user_message = UserMessage(text=request.message)
            response_text = await chat.send_message(user_message)
        
        # Extract and store memories
        await extract_and_store_memories(request.session_id, request.message, response_text)
        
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
        user_msg = ChatMessage(
            session_id=request.session_id,
            role="user",
            content=f"Generate image: {request.prompt}"
        )
        user_doc = user_msg.model_dump()
        user_doc['timestamp'] = user_doc['timestamp'].isoformat()
        await db.chat_messages.insert_one(user_doc)
        
        system_msg = build_system_message(request.personality)
        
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
        user_msg = ChatMessage(
            session_id=request.session_id,
            role="user",
            content=f"Generate video: {request.prompt}"
        )
        user_doc = user_msg.model_dump()
        user_doc['timestamp'] = user_doc['timestamp'].isoformat()
        await db.chat_messages.insert_one(user_doc)
        
        video_gen = OpenAIVideoGeneration(api_key=os.environ['EMERGENT_LLM_KEY'])
        
        video_bytes = video_gen.text_to_video(
            prompt=request.prompt,
            model="sora-2",
            size=request.size,
            duration=request.duration,
            max_wait_time=600
        )
        
        if video_bytes:
            video_data = base64.b64encode(video_bytes).decode('utf-8')
            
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

# Memory endpoints
@api_router.get("/memories", response_model=List[Memory])
async def get_memories():
    memories = await db.memories.find({}, {"_id": 0}).sort("importance", -1).to_list(100)
    for mem in memories:
        if isinstance(mem['created_at'], str):
            mem['created_at'] = datetime.fromisoformat(mem['created_at'])
        if isinstance(mem['last_accessed'], str):
            mem['last_accessed'] = datetime.fromisoformat(mem['last_accessed'])
    return memories

@api_router.post("/memories", response_model=Memory)
async def create_memory(mem_input: MemoryCreate):
    memory = Memory(
        content=mem_input.content,
        category=mem_input.category,
        importance=mem_input.importance
    )
    doc = memory.model_dump()
    doc['created_at'] = doc['created_at'].isoformat()
    doc['last_accessed'] = doc['last_accessed'].isoformat()
    await db.memories.insert_one(doc)
    return memory

@api_router.delete("/memories/{memory_id}")
async def delete_memory(memory_id: str):
    result = await db.memories.delete_one({"id": memory_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Memory not found")
    return {"success": True}

# Share endpoints
@api_router.post("/chat/share")
async def share_session(request: ShareRequest):
    try:
        share_id = str(uuid.uuid4())[:8]
        
        await db.chat_sessions.update_one(
            {"id": request.session_id},
            {"$set": {"share_id": share_id, "is_public": True}}
        )
        
        return {
            "success": True,
            "share_id": share_id,
            "share_url": f"/shared/{share_id}"
        }
    except Exception as e:
        logging.error(f"Error sharing session: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/chat/shared/{share_id}")
async def get_shared_session(share_id: str):
    try:
        session = await db.chat_sessions.find_one({"share_id": share_id, "is_public": True}, {"_id": 0})
        if not session:
            raise HTTPException(status_code=404, detail="Shared chat not found")
        
        messages = await db.chat_messages.find(
            {"session_id": session["id"]},
            {"_id": 0}
        ).sort("timestamp", 1).to_list(1000)
        
        return {
            "session": session,
            "messages": messages
        }
    except Exception as e:
        logging.error(f"Error getting shared session: {str(e)}")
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