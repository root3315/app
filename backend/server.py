from fastapi import FastAPI, APIRouter, HTTPException, Depends, Header
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
from tests_data import tests_structure
import jwt
from jwt.exceptions import PyJWTError

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Telegram Bot Token and Admin ID
TELEGRAM_BOT_TOKEN = os.environ.get('TELEGRAM_BOT_TOKEN', '')
ADMIN_TELEGRAM_ID = os.environ.get('ADMIN_TELEGRAM_ID', '')

# JWT Configuration
JWT_SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'your-secret-key-change-in-production')
JWT_ALGORITHM = 'HS256'
JWT_TOKEN_EXPIRE_MINUTES = 60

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

    class Config:
        json_schema_extra = {
            "example": {
                "telegram_id": "123456789",
                "first_name": "John",
                "last_name": "Doe",
                "patronymic": "Smith",
                "phone": "+1234567890"
            }
        }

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

    class Config:
        json_schema_extra = {
            "example": {
                "user_id": "user-123",
                "test_path": "math.algebra.equations.0",
                "score": 4,
                "total_questions": 5,
                "answers": [0, 1, 2, 0, 1],
                "time_spent": 120
            }
        }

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

    class Config:
        json_schema_extra = {
            "example": {
                "site_name": "New Site Name",
                "primary_color": "#ff0000",
                "secondary_color": "#00ff00"
            }
        }

# JWT Token Models
class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

class TokenData(BaseModel):
    user_id: Optional[str] = None
    is_admin: Optional[bool] = None

# Authentication dependencies
def create_access_token(data: Dict[str, Any], expires_delta: Optional[timedelta] = None) -> str:
    """Create JWT access token with expiration."""
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (expires_delta or timedelta(minutes=JWT_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)
    return encoded_jwt

def decode_access_token(token: str) -> Optional[TokenData]:
    """Decode and validate JWT access token."""
    try:
        payload = jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
        user_id: str = payload.get("sub")
        is_admin: bool = payload.get("is_admin", False)
        if user_id is None:
            return None
        return TokenData(user_id=user_id, is_admin=is_admin)
    except PyJWTError:
        return None

async def get_current_admin_user(authorization: Optional[str] = Header(None)) -> User:
    """
    Dependency to get current admin user from JWT token.
    Requires valid JWT token in Authorization header.
    Raises HTTPException if token is invalid, expired, or user is not admin.
    """
    if not authorization:
        raise HTTPException(
            status_code=401,
            detail="Authorization header missing",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    # Extract token from "Bearer <token>" format
    token_parts = authorization.split()
    if len(token_parts) != 2 or token_parts[0].lower() != "bearer":
        raise HTTPException(
            status_code=401,
            detail="Invalid authorization header format. Use: Bearer <token>",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    token = token_parts[1]
    token_data = decode_access_token(token)
    
    if token_data is None:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    if not token_data.is_admin:
        raise HTTPException(
            status_code=403,
            detail="User is not an administrator",
        )
    
    # Fetch user from database
    user = await db.users.find_one({"id": token_data.user_id}, {"_id": 0})
    if not user or not user.get('is_admin'):
        raise HTTPException(
            status_code=401,
            detail="User not found or no longer an admin",
        )
    
    # Convert datetime string to datetime object if needed
    if isinstance(user.get('created_at'), str):
        user['created_at'] = datetime.fromisoformat(user['created_at'])
    
    return User(**user)

# Input validation models for admin endpoints
class AdminUserFilter(BaseModel):
    """Optional filter parameters for admin user queries."""
    is_admin: Optional[bool] = None
    created_after: Optional[datetime] = None
    created_before: Optional[datetime] = None

class AdminResultFilter(BaseModel):
    """Optional filter parameters for admin result queries."""
    user_id: Optional[str] = None
    test_path: Optional[str] = None
    min_score: Optional[int] = Field(None, ge=0, le=100)
    completed_after: Optional[datetime] = None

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
    # Validate phone number format (basic validation)
    if not user_data.phone.startswith('+') or len(user_data.phone) < 10:
        raise HTTPException(status_code=400, detail="Invalid phone number format")
    
    # Validate telegram_id is numeric
    if not user_data.telegram_id.isdigit():
        raise HTTPException(status_code=400, detail="Telegram ID must be numeric")
    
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

@api_router.post("/auth/login", response_model=Token)
async def login_user(telegram_id: str):
    """
    Login endpoint that returns JWT token.
    User must be registered first.
    """
    user = await db.users.find_one({"telegram_id": telegram_id}, {"_id": 0})
    if not user:
        raise HTTPException(
            status_code=401,
            detail="User not found. Please register first.",
        )
    
    # Create access token
    access_token = create_access_token(
        data={"sub": user['id'], "is_admin": user.get('is_admin', False)}
    )
    return Token(access_token=access_token)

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
    # Validate score range
    if result_data.score < 0 or result_data.score > result_data.total_questions:
        raise HTTPException(
            status_code=400,
            detail=f"Score must be between 0 and {result_data.total_questions}"
        )
    
    # Validate answers count matches total_questions
    if len(result_data.answers) != result_data.total_questions:
        raise HTTPException(
            status_code=400,
            detail=f"Answers count ({len(result_data.answers)}) must match total_questions ({result_data.total_questions})"
        )
    
    # Validate each answer is in valid range (0-3)
    for i, answer in enumerate(result_data.answers):
        if not isinstance(answer, int) or answer < 0 or answer > 3:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid answer at index {i}: must be integer between 0 and 3"
            )
    
    # Validate time_spent is positive
    if result_data.time_spent < 0:
        raise HTTPException(status_code=400, detail="time_spent must be non-negative")
    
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

# Admin endpoints (protected with JWT authentication)
@api_router.get("/admin/users", response_model=List[User])
async def get_all_users(current_admin: User = Depends(get_current_admin_user)):
    """
    Get all users. Requires valid admin JWT token.
    """
    users = await db.users.find({}, {"_id": 0}).to_list(1000)
    for user in users:
        if isinstance(user.get('created_at'), str):
            user['created_at'] = datetime.fromisoformat(user['created_at'])
    return users

@api_router.get("/admin/results")
async def get_all_results(
    current_admin: User = Depends(get_current_admin_user),
    user_id: Optional[str] = None,
    test_path: Optional[str] = None,
    min_score: Optional[int] = None,
    limit: int = Field(default=10000, ge=1, le=100000)
):
    """
    Get all test results with optional filters. Requires valid admin JWT token.
    
    Filters:
    - user_id: Filter by specific user
    - test_path: Filter by test path
    - min_score: Minimum score threshold
    - limit: Maximum results to return (default: 10000, max: 100000)
    """
    query = {}
    if user_id:
        query["user_id"] = user_id
    if test_path:
        query["test_path"] = test_path
    if min_score is not None:
        query["score"] = {"$gte": min_score}
    
    results = await db.test_results.find(query, {"_id": 0}).to_list(limit)
    for result in results:
        if isinstance(result.get('completed_at'), str):
            result['completed_at'] = datetime.fromisoformat(result['completed_at'])
    return results

@api_router.put("/admin/tests")
async def update_tests_structure(
    new_structure: Dict[str, Any],
    current_admin: User = Depends(get_current_admin_user)
):
    """
    Update tests structure. Requires valid admin JWT token.
    Validates that new_structure is not empty and has expected format.
    """
    # Validate structure is not empty
    if not new_structure:
        raise HTTPException(status_code=400, detail="Structure cannot be empty")
    
    # Validate structure has expected keys (basic validation)
    if "subjects" not in new_structure:
        raise HTTPException(
            status_code=400,
            detail="Structure must contain 'subjects' key"
        )
    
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
async def update_settings(
    settings_data: SettingsUpdate,
    current_admin: User = Depends(get_current_admin_user)
):
    """
    Update site settings. Requires valid admin JWT token.
    Validates color format and site name length.
    """
    update_data = {k: v for k, v in settings_data.model_dump().items() if v is not None}
    
    # Validate color formats if provided
    import re
    hex_color_pattern = re.compile(r'^#[0-9A-Fa-f]{6}$')
    if 'primary_color' in update_data and not hex_color_pattern.match(update_data['primary_color']):
        raise HTTPException(
            status_code=400,
            detail="Invalid primary_color format. Use hex format: #RRGGBB"
        )
    if 'secondary_color' in update_data and not hex_color_pattern.match(update_data['secondary_color']):
        raise HTTPException(
            status_code=400,
            detail="Invalid secondary_color format. Use hex format: #RRGGBB"
        )
    
    # Validate site_name length if provided
    if 'site_name' in update_data:
        if len(update_data['site_name']) < 3 or len(update_data['site_name']) > 100:
            raise HTTPException(
                status_code=400,
                detail="site_name must be between 3 and 100 characters"
            )
    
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
