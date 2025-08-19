@echo off
echo Starting IntentFlow Databases...

:: Check if Docker is running
docker info >nul 2>&1
if %errorlevel% neq 0 (
    echo Error: Docker is not running. Please start Docker Desktop first.
    pause
    exit /b 1
)

:: Navigate to project root
cd /d "%~dp0\.."

:: Create necessary directories
if not exist "database\init" mkdir "database\init"
if not exist "database\neo4j" mkdir "database\neo4j"

:: Start the database services
echo Starting PostgreSQL, Neo4j, and Redis...
docker-compose up -d

:: Wait for services to be ready
echo Waiting for databases to initialize...
timeout /t 30 /nobreak >nul

:: Check PostgreSQL health
echo Checking PostgreSQL connection...
docker exec intent-flow-mvp-postgres-1 pg_isready -U intentflow_admin -d intentflow
if %errorlevel% neq 0 (
    echo Warning: PostgreSQL may not be ready yet. Please wait a moment and try again.
)

:: Check Neo4j health
echo Checking Neo4j connection...
docker exec intent-flow-mvp-neo4j-1 cypher-shell -u neo4j -p intentflow_admin "CALL db.ping()"
if %errorlevel% neq 0 (
    echo Warning: Neo4j may not be ready yet. Please wait a moment and try again.
)

echo.
echo ✅ Database services started!
echo.
echo 📊 Service URLs:
echo   PostgreSQL: localhost:5432 (intentflow/intentflow_admin)
echo   Neo4j Browser: http://localhost:7474 (neo4j/intentflow_admin)
echo   Redis: localhost:6379
echo.
echo 🔧 To stop services: docker-compose down
echo 🗑️  To reset data: docker-compose down -v
echo.
pause