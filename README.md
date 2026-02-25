# 🚀 SAFE.RU Universal Parser

**Universal catalog parser for safe.ru built with Node.js**  
Automated product extraction • Media downloading • Excel export

---

## 📖 Overview

**SAFE.RU Universal Parser** — универсальный веб-парсер каталога сайта **safe.ru**, разработанный на **Node.js** для автоматизированного сбора структурированных данных товаров.

Парсер:

- рекурсивно обходит категории сайта
- автоматически определяет страницы товаров
- извлекает характеристики
- скачивает изображения и документы
- нормализует данные
- формирует единый dataset
- экспортирует результат в Excel (`.xlsx`)

### 💡 Возможные применения

- 🔹 база для e-commerce парсеров
- 🔹 ETL pipeline источника данных
- 🔹 аналитическая подготовка каталогов
- 🔹 автоматизация наполнения CMS

---

## ✨ Features

- ✅ Recursive category crawling
- ✅ Automatic product page detection
- ✅ Table-based specification parsing
- ✅ Dimension extraction (Height / Width / Depth)
- ✅ Image downloading
- ✅ Document downloading (PDF, manuals)
- ✅ Data normalization & cleaning
- ✅ Duplicate prevention
- ✅ Excel export (.xlsx)
- ✅ Universal parsing logic

---

## 🧱 Tech Stack

| Technology           | Purpose                |
| -------------------- | ---------------------- |
| Node.js              | Runtime environment    |
| Cheerio              | HTML parsing           |
| Undici               | File downloading       |
| XLSX                 | Excel generation       |
| fs-extra             | File system operations |
| curl (child_process) | Stable page loading    |

---

## 📦 Dependencies

```json
{
	"axios": "^1.13.5",
	"axios-cookiejar-support": "^6.0.5",
	"cheerio": "^1.2.0",
	"fs-extra": "^11.3.3",
	"https-proxy-agent": "^7.0.6",
	"playwright": "^1.58.2",
	"tough-cookie": "^6.0.0",
	"undici": "^7.22.0",
	"xlsx": "^0.18.5"
}
```

---

## 📁 Project Structure

```bash
parser/
│
├── parser.js          # Main parser logic
├── package.json
├── package-lock.json
├── images/            # Downloaded product images
├── documents/         # Downloaded documents
├── result.xlsx        # Parsing result
└── README.md
```

---

## ⚙️ Installation

### 1. Clone repository

```bash
git clone https://github.com/Arseny2210/parser-for-a-website-on-Node.js.git
```

### 2. Enter project folder

```bash
cd parser-for-a-website-on-Node.js
```

### 3. Install dependencies

```bash
npm install
```

---

## ▶️ Usage

Run parser:

```bash
node parser.js
```

---

## 🔧 Configuration

Чтобы изменить категорию парсинга — измени одну строку:

```js
const START_URL = `${BASE}/catalog/mobilnyy-arkhiv/`
```

Парсер автоматически:

- найдёт вложенные категории
- определит страницы товаров
- обработает весь каталог

---

## 📊 Output

После завершения работы создаются:

```bash
images/        → product images
documents/     → product documents
result.xlsx    → final dataset
```

### Excel содержит:

- URL товара
- Подкатегорию
- Название
- Цену
- Фото
- Документы
- Высоту
- Ширину
- Глубину
- Все характеристики товара

---

## 🧠 How It Works

1. Start from `START_URL`
2. Discover nested categories
3. Detect page type (category / product)
4. Extract specifications
5. Download media files
6. Build unified dataset
7. Export data to Excel

---

## 🛡 Implementation Details

- URL normalization
- Duplicate prevention via `Set()`
- Universal dimension fallback parsing
- Request delay control
- IPv4 dispatcher for stable downloads
- Text cleaning before saving
- Safe file handling

---

## 👨‍💻 Author

**Arseny Mashavets**  
Fullstack Developer

- React / Next.js
- FastAPI
- PostgreSQL
- Web Scraping & Automation

---

⭐ If you like this project — consider giving it a star
