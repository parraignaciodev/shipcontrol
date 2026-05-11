from database import engine
from sqlalchemy import text

def add_activo_column():
    with engine.begin() as conn:
        try:
            conn.execute(text("ALTER TABLE usuarios ADD COLUMN activo BOOLEAN DEFAULT true NOT NULL;"))
            print("Columna 'activo' añadida a la tabla 'usuarios' exitosamente.")
        except Exception as e:
            if "already exists" in str(e) or "ya existe" in str(e).lower() or "DuplicateColumn" in type(e).__name__:
                print("La columna 'activo' ya existe.")
            else:
                print("Ocurrió un error al agregar la columna:", e)

if __name__ == "__main__":
    add_activo_column()
