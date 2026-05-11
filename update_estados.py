from database import SessionLocal
import models
db = SessionLocal()

# Borrar bultos para no violar FK
db.query(models.ActivityTracking).delete()
db.query(models.Bulto).delete()
db.commit()

e4 = db.query(models.EstadoPedido).filter(models.EstadoPedido.id == 4).first()
if e4:
    e4.nombre = 'Shipped_Old'
db.commit()

e1 = db.query(models.EstadoPedido).filter(models.EstadoPedido.id == 1).first()
if e1: e1.nombre = 'Packed'

e2 = db.query(models.EstadoPedido).filter(models.EstadoPedido.id == 2).first()
if e2: e2.nombre = 'Shipped'

db.commit()

db.query(models.EstadoPedido).filter(models.EstadoPedido.id > 2).delete()
db.commit()

print("Estados limpiados y actualizados a Packed (1) y Shipped (2)!")
