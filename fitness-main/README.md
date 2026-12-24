# FitTrack

**Train. Track. See progress.**

FitTrack is a fitness-tracking web application that brings workout logging, exercise management, progress analytics, nutrition tracking, and motivation features together in one place.

- **GitHub repository:** https://github.com/AayushhSharma/fitness
- **Live application:** https://fitness-ochre-seven.vercel.app/

## Overview

FitTrack is designed to help users organise their fitness journey from a single dashboard. It brings together workout records, exercise information, nutrition entries, and progress insights.

The project presentation describes the application as having:

- 9 major pages
- 16 exercises in the exercise library
- 12 achievement badges

## Features

### Dashboard
- Summary of current weight, weekly workouts, calories, and workout streak
- Weekly activity and weight-trend visualisations
- Today's workout and recent activity
- Goal and challenge progress

### Workout Tracking
- Record exercise sets, weight, and repetitions
- Mark sets as completed
- View workout-session progress
- Use a session timer and a 90-second rest countdown
- Review exercise and personal-record information displayed in the interface

### Exercise Library
- Browse the exercise collection
- Search for exercises
- Filter by exercise type and muscle group
- View difficulty and exercise-category information

### Progress Analytics
- Track weight trends
- Review strength progress for exercises such as bench press, back squat, and deadlift
- View body-composition information and personal records

### Nutrition Tracking
- Add and review food entries
- Track calories, protein, carbohydrates, and fat
- Compare intake against daily goals
- View macro distribution, weekly calorie trends, and hydration progress

### Motivation
- Leaderboard with points and rankings
- Workout streaks and levels
- Achievement badges for milestones and consistency

## Technology Stack

The repository's `package.json` identifies the following technologies and dependencies:

| Technology | Purpose |
|---|---|
| React 19 | Building the user interface |
| TypeScript | Static typing in the frontend codebase |
| Vite | Frontend development server and production build |
| Tailwind CSS 4 | Utility-first styling |
| Node.js | Backend JavaScript runtime |
| Express 5 | Backend server and API routes |
| MongoDB / Mongoose | Database and object modelling |
| JWT (`jsonwebtoken`) | Token-based authentication support |
| `bcryptjs` | Password hashing support |
| `cors` | Cross-origin request handling |
| `dotenv` | Loading environment variables |

## Getting Started

### Prerequisites

- Node.js and npm
- MongoDB access, if running the database-backed backend locally
- Git

### 1. Clone the repository

```bash
git clone https://github.com/AayushhSharma/fitness.git
cd fitness
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

The repository includes an `.env.example` file. Use it as the reference for the environment variables required by the project.

Create your local `.env` file and fill in the values required by `.env.example`. Do not commit real passwords, database credentials, JWT secrets, or other private keys to GitHub.

### 4. Start the application

```bash
npm run dev
```

The repository's development script starts the backend server (`node backend/server.js`) and the Vite development server together.

Open the local frontend URL printed by Vite in your terminal.

### 5. Create a production build

```bash
npm run build
```

### 6. Preview the production build

```bash
npm run preview
```

The available scripts can be checked in `package.json`. The `dev` script starts both the backend and frontend; `build` and `preview` are the Vite frontend build commands.

## How the Main Calculations Work

### Workout set volume

```text
Set volume = weight (kg) × repetitions
Example: 60 kg × 10 reps = 600 kg
```

This is a training-volume measure for the set, not the amount of weight lifted at one instant.

### Workout session progress

```text
Session progress = completed sets ÷ total sets × 100
Example: 1 ÷ 17 × 100 ≈ 6%
```

### Remaining calories

```text
Remaining calories = daily calorie goal − calories consumed
Example: 2,400 − 1,940 = 460 kcal
```

### Macronutrient energy estimate

```text
Energy (kcal) = protein (g) × 4
              + carbohydrates (g) × 4
              + fat (g) × 9
```

Fitness values shown in the interface are based on user-entered or estimated data. They should not be treated as medical measurements.

## Repository Structure

The repository includes these top-level areas and configuration files:

- `src/` — frontend application source
- `backend/` — backend server code
- `api/` — API-related code
- `public/` — public static assets, if present
- `.env.example` — environment-variable template
- `package.json` — dependencies and npm scripts
- `vite.config.ts` — Vite configuration
- `tsconfig.json` — TypeScript configuration
- `VERCEL-DEPLOY.md` — deployment notes

Refer to the repository itself for the latest file and folder contents.

## Future Improvements

The project presentation identifies the following possible improvements:

- Ensure the workout **Finish** action stops the session timer correctly
- Improve the mobile layout and remove unnecessary horizontal scrolling
- Add stronger validation for weight and other numeric inputs
- Add offline persistence using browser local storage

These are future-scope items from the presentation; they should not be considered implemented unless verified in the current codebase.

## Team

- **Aayush Sharma**
- **Aditya Mishra**
- **Anirudh Singh**

**Project Guide:** Dr. Mahima Tayal  
**Institution:** KIET Deemed to be University  
**Presentation / Course Code:** 26CA205PCB

## Project Links

- [Source code on GitHub](https://github.com/AayushhSharma/fitness)
- [Live FitTrack application](https://fitness-ochre-seven.vercel.app/)

---

**FitTrack — Small sets, logged well, add up.**
