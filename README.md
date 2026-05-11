# ShipControl WMS

ShipControl es un Warehouse Management System (WMS) de nivel profesional, diseñado para gestionar el armado de pallets (palletization), despacho masivo de bultos (bulk dispatching), trazabilidad de actividad de usuarios y reportes analíticos.

## Stack Tecnológico (Technology Stack)

- **Backend**: Python 3.10+, FastAPI, SQLAlchemy, PostgreSQL (Supabase), Pydantic v2
- **Frontend**: React, TypeScript, Vite
- **Security**: JWT tokens, bcrypt password hashing

## Instalación y Configuración (Installation & Setup)

### Requisitos Previos (Prerequisites)
- Node.js (v18+)
- Python (3.10+)
- PostgreSQL Database

### Configuración del Backend (Backend Setup)
1. Navega al directorio raíz del proyecto.
2. Crea y activa un entorno virtual (virtual environment):
   ```bash
   python -m venv venv
   source venv/bin/activate  # En Windows: venv\Scripts\activate
   ```
3. Instala las dependencias:
   ```bash
   pip install -r requirements.txt
   ```
4. Inicia el servidor backend:
   ```bash
   uvicorn main:app --reload
   ```

### Configuración del Frontend (Frontend Setup)
1. Navega al directorio `frontend`:
   ```bash
   cd frontend
   ```
2. Instala las dependencias:
   ```bash
   npm install
   ```
3. Inicia el servidor de desarrollo (development server):
   ```bash
   npm run dev
   ```
