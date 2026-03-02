# Образовательная платформа тестирования - Telegram Mini App

Современное веб-приложение для прохождения образовательных тестов с интеграцией Telegram Mini App.

## 🎯 Возможности

### Для пользователей:
- **Регистрация через Telegram ID** - автоматическая проверка при входе
- **Структурированные тесты** по предметам:
  - 📐 Математика (Алгебра, Геометрия)
  - ⚛️ Физика (Механика)
  - 🧪 Химия (Органическая, Неорганическая)
  - 🧬 Биология (Ботаника, Зоология)
  
- **Таймер на тест** - 10 минут на каждый тест (5 вопросов)
- **Цветовые индикаторы результатов**:
  - 🟢 Зелёный - отлично (80%+)
  - 🟡 Жёлтый - хорошо (60-79%)
  - 🔴 Красный - плохо (<60%)
  
- **Детальная статистика** с правильными ответами
- **Возможность пересдачи** тестов

### Для администраторов:
- 👥 **Управление пользователями** - просмотр всех зарегистрированных
- 📊 **Статистика тестов** - результаты всех пользователей
- ⚙️ **Настройки сайта**:
  - Изменение названия
  - Выбор основного цвета
  - Выбор дополнительного цвета
- ✏️ **Редактирование тестов** через файл `tests_data.py`

## 🚀 Технологии

### Backend:
- FastAPI (Python)
- MongoDB
- Pydantic для валидации
- Motor (асинхронный драйвер MongoDB)

### Frontend:
- React 19
- React Router для навигации
- Axios для API запросов
- Shadcn/UI компоненты
- Tailwind CSS
- Lucide React для иконок
- Sonner для уведомлений
- Telegram WebApp SDK

## 📁 Структура проекта

```
/app/
├── backend/
│   ├── server.py              # FastAPI приложение
│   ├── tests_data.py          # Файл с тестами (легко редактировать)
│   ├── requirements.txt       # Python зависимости
│   └── .env                   # Переменные окружения
├── frontend/
│   ├── src/
│   │   ├── App.js            # Главный компонент
│   │   ├── App.css           # Основные стили
│   │   ├── pages/            # Страницы приложения
│   │   │   ├── AuthPage.jsx
│   │   │   ├── HomePage.jsx
│   │   │   ├── TopicsPage.jsx
│   │   │   ├── TestsListPage.jsx
│   │   │   ├── TestTakingPage.jsx
│   │   │   ├── TestResultPage.jsx
│   │   │   └── AdminPanel.jsx
│   │   └── components/ui/    # Shadcn компоненты
│   └── package.json
└── README.md
```

## 🔑 Конфигурация

### Backend (.env)
```env
MONGO_URL="mongodb://localhost:27017"
DB_NAME="test_database"
CORS_ORIGINS="*"
TELEGRAM_BOT_TOKEN="YOUR_BOT_TOKEN"
ADMIN_TELEGRAM_ID="YOUR_ADMIN_TELEGRAM_ID"
JWT_SECRET_KEY="your-super-secret-jwt-key-change-in-production"
```

**Текущие настройки:**
- Bot Token: `8556341345:AAEq9pOLdgL4-qnNBt5Z3eTEV2mF6fmN_Kw`
- Admin ID: `5707638365`
- JWT Secret: `your-super-secret-jwt-key-change-in-production` (⚠️ измените в production!)

### Frontend (.env)
```env
REACT_APP_BACKEND_URL=https://your-domain.com
```

## ✏️ Редактирование тестов

Все тесты находятся в файле `/app/backend/tests_data.py`. 

### Структура теста:
```python
{
    "title": "Название теста",
    "time_limit": 600,  # в секундах (10 минут)
    "questions": [
        {
            "question": "Текст вопроса",
            "options": ["Вариант 1", "Вариант 2", "Вариант 3", "Вариант 4"],
            "correct": 0  # индекс правильного ответа (0-3)
        }
    ]
}
```

### Добавление нового теста:
1. Откройте `/app/backend/tests_data.py`
2. Найдите нужный раздел (subject → topic → subtopic)
3. Добавьте новый тест в массив `tests`
4. Перезапустите backend: `sudo supervisorctl restart backend`

## 🎨 Дизайн

Приложение использует:
- **Градиенты** для красивых переходов
- **Анимации** при наведении и переходах
- **Адаптивный дизайн** для мобильных устройств
- **Современные шрифты**: Space Grotesk для заголовков, Inter для текста
- **Плавные тени** и скругления

## 🔐 Безопасность

- **JWT аутентификация** - токены с истечением срока действия для админских endpoints
- **Middleware для проверки админа** - автоматическая валидация токенов через `get_current_admin_user`
- **Валидация входных данных** - Pydantic модели с проверкой форматов (телефон, цвета, названия)
- **CORS настройки** - конфигурируемые origins
- **Защита админских endpoints** - все админские routes требуют валидный JWT токен

## 📱 Telegram Mini App

Приложение готово к интеграции с Telegram Mini Apps:
- Использует Telegram WebApp SDK
- Получает данные пользователя из Telegram
- Автоматическая регистрация по Telegram ID
- Расширяется на весь экран

## 🛠️ Команды

### Backend:
```bash
# Перезапуск
sudo supervisorctl restart backend

# Логи
tail -f /var/log/supervisor/backend.err.log

# Установка зависимостей
pip install -r requirements.txt
```

### Frontend:
```bash
# Перезапуск
sudo supervisorctl restart frontend

# Логи
tail -f /var/log/supervisor/frontend.err.log

# Установка зависимостей
yarn install
```

## 🔐 JWT Аутентификация

### Получение токена:
```bash
POST /api/auth/login?telegram_id=5707638365
```

Ответ:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer"
}
```

### Использование токена для админских endpoints:
```bash
GET /api/admin/users
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### Параметры JWT:
- **Алгоритм**: HS256
- **Время жизни токена**: 60 минут
- **Секретный ключ**: JWT_SECRET_KEY из .env

### Примеры запросов:

**Получить всех пользователей:**
```bash
curl -X GET "http://localhost:8001/api/admin/users" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Получить результаты с фильтрами:**
```bash
curl -X GET "http://localhost:8001/api/admin/results?min_score=80&limit=100" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Обновить настройки:**
```bash
curl -X PUT "http://localhost:8001/api/settings" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"site_name": "New Name", "primary_color": "#ff0000"}'
```

**Обновить структуру тестов:**
```bash
curl -X PUT "http://localhost:8001/api/admin/tests" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"subjects": {...}}'
```

## 📊 API Endpoints

### Аутентификация
- `POST /api/auth/check` - проверка пользователя
- `POST /api/auth/register` - регистрация
- `POST /api/auth/login` - получение JWT токена (требует telegram_id)

### Тесты
- `GET /api/tests/structure` - структура всех тестов
- `GET /api/tests/subjects` - список предметов

### Результаты
- `POST /api/results` - сохранение результата (валидация: score, answers, time_spent)
- `GET /api/results/user/{user_id}` - результаты пользователя
- `GET /api/results/test/{test_path}` - результат конкретного теста

### Админ панель (требует JWT токен в Authorization header)
- `GET /api/admin/users` - все пользователи
- `GET /api/admin/results` - все результаты (фильтры: user_id, test_path, min_score, limit)
- `PUT /api/admin/tests` - обновление структуры тестов (валидация структуры)

### Настройки
- `GET /api/settings` - получить настройки
- `PUT /api/settings` - обновить настройки (требует JWT токен, валидация цветов и названия)

## 🎓 Использование

1. Откройте приложение
2. Зарегистрируйтесь (имя, фамилия, отчество, телефон)
3. Выберите предмет
4. Выберите раздел и подраздел
5. Начните тест
6. Ответьте на 5 вопросов за 10 минут
7. Просмотрите результаты
8. Пересдайте при необходимости

## 👨‍💼 Доступ к админке

Пользователь с Telegram ID `5707638365` автоматически становится администратором при регистрации.

Админ может:
- Просматривать всех пользователей
- Просматривать все результаты тестов
- Настраивать внешний вид сайта

## 🌐 Deployment

Приложение готово к развертыванию:
- Backend работает на порту 8001
- Frontend работает на порту 3000
- Используется supervisord для управления процессами
- Hot reload включен для разработки

## 📝 Лицензия

MIT License

---

**Создано с ❤️ для образования**
