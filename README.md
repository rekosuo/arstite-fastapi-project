# FastAPI Art Site

Built on the Full Stack FastAPI Template available at https://github.com/fastapi/full-stack-fastapi-template.

The purpose of this project was to learn how to build web apps using FastAPI.

[Database ER model](images/ER.png)

### How to use

To spin up the whole app, run the following in the project root:
  * docker compose up

This spins up all containers, and populates the database with example users and works.

To purge containers of saved information:
  * docker compose down -v

Rebuild containers after changing the code:
  * docker compose up --build

Run frontend in development mode:
  * Run down the frontend container if it is running
    * docker compose down frontend
  * Move to the frontend folder
    * cd frontend
  * Install Node packages
    * npm install
  * Run the server in dev mode
    * npm run dev

Run the backend locally
  * Run down the backend container if it is running
    * docker compose down backend
  * Move to the backend folder
    * cd backend
  * Create the venv
    * uv venv --python 3.12.9
  * Synchronize venv modules
    * uv sync
  * Activate venv
    * source .venv/bin/activate
  * Run the backend server in dev mode
    * fastapi dev app/main.py

#### URLs

Frontend: http://localhost:5173

Backend: http://localhost:8000

API endpoint documentation: http://localhost:8000/docs

Adminer (database management): http://localhost:8080

Traefik UI: http://localhost:8090

#### Defaulut usernames and passwords

These credentials can log into the frontend or the API documentation page.

Admin user:
  * admin@example.com / changethis

Test user:
  * user@example.com / userexample

Unapproved user:
  * unapproved@example.com / unapproved

Adminer credentials.

PostgreSQL:
  * postgres / changethis

## Backend development instructions

Notes for myself to check when I forget things.

### Work with uv

* cd backend/
* uv venv --python 3.12.9
* uv sync
* source .venv/bin/activate

### FastAPI development server

* cd backend/
* fastapi dev app/main.py

### Generate Alembic migrations

* Start PostgreSQL container
    * docker compose up -d db

* cd backend/
* alembic revision --autogenerate -m "Initial schema"

* If having trouble, remove *.py files from backend/app/alembic/versions. These are the old migrations.

### Start and remove Docker containers

* docker compose up --watch

If problems with backend, rebuild:
* docker compose up --build backend

* docker compose down -v --remove-orphans

## Frontend development instructions

* Start backend:
  * cd backend/
  * source .venv/bin/activate
  * fastapi dev app/main.py
* Start database:
  * docker compose up -d db
* For database admin/info, start adminer
  * docker compose up -d adminer
* To initiate database, run prestart
  * docker compose up -d prestart

### Generate OpenAPI client

Makes the frontend match the backend's API schema. Run after changing backend code.

* Activate backend venv
* Go project root
* run ./scripts/generate-client.sh

### Install node packages and use fnm (Fast Node Manager)

* cd frontend/
* Install node version specified in .nvmrc
  * fnm install
* Set up environment variables for fnm
  * https://github.com/Schniz/fnm?tab=readme-ov-file#shell-setup
* Switch to node version specified in .nvmrc
    * fnm use
* Install necessary npm packages
  * npm install
* Fix vulnerabilities
  * npm audit --force

### Start local development server

* cd frontend/
* npm run dev
