# Balabol

Приложение для чатов и видеозвонков на React, TypeScript, Firebase и WebRTC.

## Технологии

- **React 18** - UI библиотека
- **TypeScript** - типизация
- **Firebase** - авторизация и Realtime Database
- **WebRTC** - видеозвонки
- **Tailwind CSS** - стилизация
- **Biome** - линтер и форматтер
- **Bun** - менеджер пакетов и рантайм

## Установка

```bash
bun install
```

## Настройка Firebase

1. Создайте проект в [Firebase Console](https://console.firebase.google.com)
2. Включите Authentication с Google провайдером
3. Создайте Realtime Database
4. Скопируйте `.env.example` в `.env` и заполните переменные

## Запуск

```bash
bun run dev
```

Сервер будет доступен по:
- `http://localhost:5173` - локальный доступ
- `http://[ваш-ip]:5173` - доступ по сети (для тестирования на других устройствах)

Чтобы узнать ваш IP адрес:
- macOS/Linux: `ifconfig | grep "inet "` или `ip addr show`
- Windows: `ipconfig`

## Сборка

```bash
bun run build
```

## Особенности

- Авторизация через Google
- Приватные и групповые чаты
- Реалтайм сообщения через Firebase Realtime Database
- Видеозвонки через WebRTC
- Минимум зависимостей, нативный JavaScript

## Структура проекта

```
src/
├── components/     # React компоненты
├── hooks/         # Кастомные хуки
├── pages/         # Страницы приложения
├── config/        # Конфигурация Firebase
├── types/         # TypeScript типы
└── main.tsx       # Точка входа
```
