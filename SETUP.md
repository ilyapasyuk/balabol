# Инструкция по настройке

## Firebase настройка

1. Создайте проект в [Firebase Console](https://console.firebase.google.com)

2. **Authentication:**
   - Включите Google провайдер
   - Для разработки: домены добавлять не нужно (localhost работает автоматически)
   - Для продакшена: добавьте ваш домен в Authentication → Settings → Authorized domains
   - Подробнее см. `FIREBASE_DOMAINS.md`

3. **Realtime Database:**
   - Создайте базу данных в режиме тестирования
   - Создайте индекс для поиска пользователей по email:
     - Перейдите в раздел "Indexes" в Firebase Console
     - Добавьте индекс: путь `users`, поле `email`
   - Настройте правила безопасности:
   ```json
   {
     "rules": {
       "users": {
         "$uid": {
           ".read": "auth != null",
           ".write": "auth != null && $uid === auth.uid"
         }
       },
       "friends": {
         "$uid": {
           ".read": "auth != null && $uid === auth.uid",
           ".write": "auth != null && $uid === auth.uid",
           "$friendId": {
             ".read": "auth != null && $uid === auth.uid",
             ".write": "auth != null && $uid === auth.uid"
           }
         }
       },
       "chats": {
         "$chatId": {
           ".read": "auth != null && (data.child('participants').hasChild(auth.uid) || root.child('chats').child($chatId).child('participants').hasChild(auth.uid))",
           ".write": "auth != null && (data.child('participants').hasChild(auth.uid) || root.child('chats').child($chatId).child('participants').hasChild(auth.uid))",
           "messages": {
             ".read": "auth != null && (data.parent().child('participants').hasChild(auth.uid) || root.child('chats').child($chatId).child('participants').hasChild(auth.uid))",
             ".write": "auth != null && (data.parent().parent().child('participants').hasChild(auth.uid) || root.child('chats').child($chatId).child('participants').hasChild(auth.uid))"
           }
         }
       },
       "calls": {
         "$chatId": {
           ".read": "auth != null",
           ".write": "auth != null"
         }
       }
     }
   }
   ```

4. Скопируйте конфигурацию Firebase в `.env` файл

## Установка зависимостей

```bash
bun install
```

## Запуск

```bash
bun run dev
```

## Альтернативы Realtime Database

Для продакшена рассмотрите:
- **Firestore** - лучше для масштабирования, но сложнее для реалтайм чатов
- **Supabase Realtime** - PostgreSQL с реалтайм подписками
- **Pusher/Ably** - специализированные сервисы для реалтайм

Для текущего проекта Realtime Database оптимален - простой, быстрый, бесплатный для небольших проектов.

## WebRTC

Используются бесплатные Google STUN серверы. Для продакшена добавьте TURN серверы:
- Twilio STUN/TURN
- Cloudflare TURN
- Собственный TURN сервер (coturn)

