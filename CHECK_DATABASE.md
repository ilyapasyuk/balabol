# Проверка подключения к Realtime Database

## Где найти databaseURL

1. Откройте [Firebase Console](https://console.firebase.google.com)
2. Выберите проект `balabol-e9521`
3. Перейдите в **Realtime Database**
4. Вверху страницы будет URL вида: `https://balabol-e9521-default-rtdb.firebaseio.com`
5. Скопируйте этот URL в `databaseURL` в `src/config/firebase.ts`

## Проверка правил безопасности

Убедитесь, что правила безопасности настроены. В Firebase Console → Realtime Database → Rules:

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
        ".write": "auth != null && $uid === auth.uid"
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

## Когда появятся записи в базе

База данных пустая до первого использования. Записи появятся когда:

1. **Пользователь войдет через Google** → создастся запись в `users/{userId}`
2. **Пользователь добавит друга** → создастся запись в `friends/{userId}/{friendId}`
3. **Пользователь создаст чат** → создастся запись в `chats/{chatId}`
4. **Пользователь отправит сообщение** → создастся запись в `chats/{chatId}/messages/{messageId}`

## Тестирование подключения

1. Запустите приложение: `bun run dev`
2. Войдите через Google
3. Откройте Firebase Console → Realtime Database → Data
4. Должна появиться структура:
   ```
   users/
     {your-uid}/
       email: "..."
       displayName: "..."
       photoURL: "..."
       createdAt: ...
   ```

## Отладка

Если записи не появляются:

1. Проверьте консоль браузера на ошибки
2. Убедитесь, что `databaseURL` правильный
3. Проверьте правила безопасности (должны разрешать запись)
4. Убедитесь, что Authentication включен и Google провайдер активен

