# V2Ray Config Panel

یک وب اپلیکیشن برای مدیریت و ساخت کانفیگ‌های V2Ray با قابلیت مدیریت کاربران.

## ویژگی‌ها

- 🔐 سیستم ورود و ثبت نام ایمن
- 👥 مدیریت کاربران و کلاینت‌ها
- 📊 تنظیم حجم و تاریخ انقضا
- 📝 تولید خودکار کانفیگ V2Ray
- 💾 دانلود کانفیگ
- 🔄 رابط کاربری ریسپانسیو

## نیازمندی‌ها

- Node.js 18+
- npm یا yarn

## نصب و راه‌اندازی

### محلی

```bash
# Clone کنید
git clone https://github.com/kianheidari91-cmyk/v2ray-config-panel.git
cd v2ray-config-panel

# نصب dependency‌ها
npm install

# ایجاد فایل .env
cp .env.example .env

# اجرای سرور
npm start
```

سرور روی `http://localhost:3000` اجرا می‌شود.

### استقرار روی Railway

1. به [Railway.app](https://railway.app) رفته و لاگین کنید
2. "New Project" کلیک کنید
3. "Deploy from GitHub" انتخاب کنید
4. این repository را انتخاب کنید
5. متغیرهای محیط را تنظیم کنید:
   - `SESSION_SECRET`: یک کلید امنی قوی
   - `NODE_ENV`: production

## استفاده

1. به `https://your-railway-url.up.railway.app` رفته و ثبت‌نام کنید
2. وارد شوید
3. کاربران جدید اضافه کنید
4. برای هر کاربر حجم و تاریخ انقضا تنظیم کنید
5. کانفیگ را دانلود یا کپی کنید

## ساختار پروژه

```
v2ray-config-panel/
├── server.js              # سرور اصلی
├── package.json           # Dependencies
├── Dockerfile             # برای Docker
├── railway.json           # تنظیمات Railway
├── .env.example           # نمونه متغیرهای محیط
└── public/
    ├── index.html         # صفحه اصلی
    ├── style.css          # استایل‌ها
    └── app.js             # جاوااسکریپت فرانت‌اند
```

## API Endpoints

- `POST /api/register` - ثبت‌نام کاربر جدید
- `POST /api/login` - ورود کاربر
- `POST /api/logout` - خروج کاربر
- `GET /api/user` - دریافت اطلاعات کاربر
- `POST /api/users` - اضافه کردن کاربر جدید
- `GET /api/users` - دریافت لیست کاربران
- `GET /api/config/:id` - دریافت کانفیگ
- `DELETE /api/config/:id` - حذف کاربر

## مجوز

MIT

## تماس

برای سوالات و مشکلات، یک issue ایجاد کنید یا تماس بگیرید.
