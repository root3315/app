from fastapi import FastAPI, APIRouter, HTTPException, Depends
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
from tests_data import tests_structure

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Telegram Bot Token and Admin ID
TELEGRAM_BOT_TOKEN = os.environ.get('TELEGRAM_BOT_TOKEN', '')
ADMIN_TELEGRAM_ID = os.environ.get('ADMIN_TELEGRAM_ID', '')

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")

# Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    telegram_id: str
    first_name: str
    last_name: str
    patronymic: Optional[str] = None
    phone: str
    is_admin: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserCreate(BaseModel):
    telegram_id: str
    first_name: str
    last_name: str
    patronymic: Optional[str] = None
    phone: str

class TestResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    test_path: str  # "math.algebra.equations.0" (subject.topic.subtopic.test_index)
    score: int
    total_questions: int
    answers: List[int]
    time_spent: int  # seconds
    completed_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class TestResultCreate(BaseModel):
    user_id: str
    test_path: str
    score: int
    total_questions: int
    answers: List[int]
    time_spent: int

class Settings(BaseModel):
    model_config = ConfigDict(extra="ignore")
    id: str = "site_settings"
    site_name: str = "Образовательные Тесты"
    primary_color: str = "#6366f1"
    secondary_color: str = "#8b5cf6"
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SettingsUpdate(BaseModel):
    site_name: Optional[str] = None
    primary_color: Optional[str] = None
    secondary_color: Optional[str] = None

# Initialize tests in database on startup
@app.on_event("startup")
async def startup_db():
    # Initialize settings if not exists
    existing_settings = await db.settings.find_one({"id": "site_settings"})
    if not existing_settings:
        default_settings = Settings()
        settings_dict = default_settings.model_dump()
        settings_dict['updated_at'] = settings_dict['updated_at'].isoformat()
        await db.settings.insert_one(settings_dict)
    
    # Initialize tests structure
    existing_tests = await db.tests_structure.find_one({"id": "main_structure"})
    if not existing_tests:
        await db.tests_structure.insert_one({
            "id": "main_structure",
            "data": tests_structure
        })

# Auth & User endpoints
@api_router.post("/auth/check", response_model=Dict[str, Any])
async def check_user(telegram_id: str):
    user = await db.users.find_one({"telegram_id": telegram_id}, {"_id": 0})
    if user:
        if isinstance(user.get('created_at'), str):
            user['created_at'] = datetime.fromisoformat(user['created_at'])
        return {"exists": True, "user": user}
    return {"exists": False, "user": None}

@api_router.post("/auth/register", response_model=User)
async def register_user(user_data: UserCreate):
    # Check if user already exists
    existing = await db.users.find_one({"telegram_id": user_data.telegram_id})
    if existing:
        raise HTTPException(status_code=400, detail="User already registered")
    
    # Check if user is admin
    is_admin = user_data.telegram_id == ADMIN_TELEGRAM_ID
    
    user = User(**user_data.model_dump(), is_admin=is_admin)
    user_dict = user.model_dump()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    return user

@api_router.get("/users/{user_id}", response_model=User)
async def get_user(user_id: str):
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if isinstance(user.get('created_at'), str):
        user['created_at'] = datetime.fromisoformat(user['created_at'])
    return user

# Tests endpoints
@api_router.get("/tests/structure")
async def get_tests_structure():
    structure = await db.tests_structure.find_one({"id": "main_structure"}, {"_id": 0})
    if not structure:
        return {"data": tests_structure}
    return structure

@api_router.get("/tests/subjects")
async def get_subjects():
    structure = await db.tests_structure.find_one({"id": "main_structure"})
    if not structure:
        return tests_structure["subjects"]
    return structure["data"]["subjects"]

# Test Results endpoints
@api_router.post("/results", response_model=TestResult)
async def save_test_result(result_data: TestResultCreate):
    result = TestResult(**result_data.model_dump())
    result_dict = result.model_dump()
    result_dict['completed_at'] = result_dict['completed_at'].isoformat()
    
    await db.test_results.insert_one(result_dict)
    return result

@api_router.get("/results/user/{user_id}")
async def get_user_results(user_id: str):
    results = await db.test_results.find({"user_id": user_id}, {"_id": 0}).to_list(1000)
    for result in results:
        if isinstance(result.get('completed_at'), str):
            result['completed_at'] = datetime.fromisoformat(result['completed_at'])
    return results

@api_router.get("/results/test/{test_path}")
async def get_test_result(user_id: str, test_path: str):
    result = await db.test_results.find_one(
        {"user_id": user_id, "test_path": test_path},
        {"_id": 0}
    )
    if result and isinstance(result.get('completed_at'), str):
        result['completed_at'] = datetime.fromisoformat(result['completed_at'])
    return result

# Admin endpoints
@api_router.get("/admin/users")
async def get_all_users(admin_id: str):
    # Verify admin
    admin = await db.users.find_one({"id": admin_id})
    if not admin or not admin.get('is_admin'):
        raise HTTPException(status_code=403, detail="Access denied")
    
    users = await db.users.find({}, {"_id": 0}).to_list(1000)
    for user in users:
        if isinstance(user.get('created_at'), str):
            user['created_at'] = datetime.fromisoformat(user['created_at'])
    return users

@api_router.get("/admin/results")
async def get_all_results(admin_id: str):
    # Verify admin
    admin = await db.users.find_one({"id": admin_id})
    if not admin or not admin.get('is_admin'):
        raise HTTPException(status_code=403, detail="Access denied")
    
    results = await db.test_results.find({}, {"_id": 0}).to_list(10000)
    for result in results:
        if isinstance(result.get('completed_at'), str):
            result['completed_at'] = datetime.fromisoformat(result['completed_at'])
    return results

@api_router.put("/admin/tests")
async def update_tests_structure(admin_id: str, new_structure: Dict[str, Any]):
    # Verify admin
    admin = await db.users.find_one({"id": admin_id})
    if not admin or not admin.get('is_admin'):
        raise HTTPException(status_code=403, detail="Access denied")
    
    await db.tests_structure.update_one(
        {"id": "main_structure"},
        {"$set": {"data": new_structure}},
        upsert=True
    )
    return {"success": True}

# Settings endpoints
@api_router.get("/settings", response_model=Settings)
async def get_settings():
    settings = await db.settings.find_one({"id": "site_settings"}, {"_id": 0})
    if not settings:
        default_settings = Settings()
        return default_settings
    if isinstance(settings.get('updated_at'), str):
        settings['updated_at'] = datetime.fromisoformat(settings['updated_at'])
    return settings

@api_router.put("/settings")
async def update_settings(admin_id: str, settings_data: SettingsUpdate):
    # Verify admin
    admin = await db.users.find_one({"id": admin_id})
    if not admin or not admin.get('is_admin'):
        raise HTTPException(status_code=403, detail="Access denied")
    
    update_data = {k: v for k, v in settings_data.model_dump().items() if v is not None}
    update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.settings.update_one(
        {"id": "site_settings"},
        {"$set": update_data},
        upsert=True
    )
    
    updated = await db.settings.find_one({"id": "site_settings"}, {"_id": 0})
    if isinstance(updated.get('updated_at'), str):
        updated['updated_at'] = datetime.fromisoformat(updated['updated_at'])
    return updated

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
