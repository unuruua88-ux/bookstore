# Номын дэлгүүр

Номын бүртгэл, үлдэгдэл, борлуулалтыг хөтлөх апп. React, Express, SQLite ашигласан.
Монгол, англи, япон хэлтэй. Орчуулга `frontend/src/i18n` хавтсанд байна.

**Вэбсайт:** https://bookstore-one-navy.vercel.app/

## Компьютер дээр ажиллуулах

Node.js 24 хэрэгтэй. `start-bookstore.bat` файл дээр хоёр дарахад `http://localhost:5000` нээгдэнэ.
Бүртгэл `backend/data/bookstore.db` файлд хадгалагдана.

## Веб хувилбар

Vercel дээрх хувилбар сервергүй. `REACT_APP_STORAGE=browser` тохиргоотой build хийгддэг бөгөөд бүртгэл зочин бүрийн хөтөч дээр (localStorage) хадгалагдана.

## Тест

```
cd backend && npm test
cd frontend && npm test
```
