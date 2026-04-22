@echo off
echo ========================================
echo AuditOS v1.0 — Setup
echo ========================================

echo.
echo [1/4] Installing server dependencies...
cd server
npm install
cd ..

echo.
echo [2/4] Installing client dependencies...
cd client
npm install
cd ..

echo.
echo [3/4] Setting up .env file...
if not exist server\.env (
  copy server\.env.example server\.env
  echo Created server\.env from example. Edit DATABASE_URL before continuing.
) else (
  echo server\.env already exists — skipping.
)

echo.
echo [4/4] Done!
echo.
echo Next steps:
echo   1. Edit server\.env — set DATABASE_URL to your PostgreSQL connection string
echo   2. Run: cd server ^&^& npx prisma migrate dev --name init
echo   3. Run: cd server ^&^& npm run db:seed
echo   4. In terminal 1: cd server ^&^& npm run dev
echo   5. In terminal 2: cd client ^&^& npm run dev
echo   6. Open http://localhost:3000
echo.
pause
