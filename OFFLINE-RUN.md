# Run This Project Offline

This app is already local-first, so you can keep working even without internet once the project has been set up on your machine.

## First-time preparation while online

Do this once before going offline:

```bash
npm install
```

That makes sure all dependencies are already cached on your computer.

## Option 1: Run Expo locally offline

For the normal app server:

```bash
npm run dev:offline
```

For web preview through Expo:

```bash
npm run dev:web:offline
```

Notes:

- Expo will use local files only.
- Shared online sync features will simply stay on cached/local data until internet comes back.
- If Expo asks for a different port, allow it or stop the old process first.

## Option 2: Run the exported web build offline

This is the most stable browser preview.

Build the web app:

```bash
npm run build:web
```

Then serve the generated `dist` folder:

```bash
npm run preview:web
```

Open:

```text
http://127.0.0.1:8081
```

## If port 8081 is already busy

Close the old preview process, then run:

```bash
npm run preview:web
```

## What still works offline

- practice
- exam sessions
- lessons
- flashcards
- planner data
- admin changes saved locally

## What waits until internet returns

- Supabase sync
- pushing shared admin changes to other devices
- pulling new remote updates
