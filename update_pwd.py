from database import SessionLocal
from models import Usuario
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

db = SessionLocal()
usuario = db.query(Usuario).filter(Usuario.username == "PEREZIGN").first()
if usuario:
    usuario.password_hash = pwd_context.hash("hash_secreto")
    db.commit()
    print("Contraseña actualizada para PEREZIGN")
else:
    print("No se encontro a PEREZIGN")
db.close()
