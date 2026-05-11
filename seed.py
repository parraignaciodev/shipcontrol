import os
from sqlalchemy.orm import Session
from database import SessionLocal, engine
import models
import random
from datetime import datetime, timedelta

def get_random_date(start_days_ago=30, end_days_ago=0):
    start = datetime.now() - timedelta(days=start_days_ago)
    end = datetime.now() - timedelta(days=end_days_ago)
    random_date = start + (end - start) * random.random()
    return random_date

def seed_data():
    db: Session = SessionLocal()
    print("🌱 Iniciando carga de datos de prueba...")

    # Borrar bultos y pallets existentes (y sus referencias)
    print("🗑️  Eliminando bultos y pallets existentes...")
    db.query(models.ActivityTracking).delete()
    db.query(models.Bulto).delete()
    db.query(models.Pallet).delete()
    db.commit()

    carriers = db.query(models.Carrier).all()
    estados = db.query(models.EstadoPedido).all()
    usuarios = db.query(models.Usuario).all()
    
    # Filtrar solo Packed (1) y Shipped (2)
    estados_validos = [e for e in estados if e.id in [1, 2]]
    if not estados_validos:
        estados_validos = [e for e in estados if e.nombre.lower() in ['packed', 'shipped']]
        if not estados_validos:
            estados_validos = estados

    if not carriers or not usuarios:
        print("❌ Error: No se encontraron Carriers o Usuarios.")
        return

    usuario = usuarios[0] # Usar el primer usuario para los pallets
    carrier_chx = next((c for c in carriers if c.nombre == 'CHX'), None)
    carrier_blex = next((c for c in carriers if c.nombre == 'BLEX'), None)

    print(f"📦 Generando Pallets y 50 bultos nuevos...")
    chx_sin_pallet_count = 0
    blex_sin_pallet_count = 0
    
    locations = ['ZONA-A', 'ZONA-B', 'ZONA-C', 'STAGE-1', 'STAGE-2']
    waves = ['WAVE-1001', 'WAVE-1002', 'WAVE-1003', 'WAVE-1004']
    posibles_items = ['iPhone 15', 'MacBook Pro', 'AirPods', 'Cable USB-C', 'Cargador', 'Funda Silicone']

    # Guardaremos los pallets en un diccionario {codigo: pallet_id}
    pallets_db = {}

    for i in range(1, 51):
        lpn_code = f"LPN2026{i:03d}"
        tracking = "".join([str(random.randint(0, 9)) for _ in range(10)])
        
        # Asignar carriers para asegurar cupos sin pallet
        if chx_sin_pallet_count < 5 and carrier_chx and i <= 5:
            carrier_to_use = carrier_chx
        elif blex_sin_pallet_count < 5 and carrier_blex and i > 5 and i <= 10:
            carrier_to_use = carrier_blex
        else:
            carrier_to_use = random.choice(carriers)
            
        estado_id = random.choice(estados_validos).id
        integridad = random.choice([True, False])
        
        # Lógica del pallet: 5 CHX y 5 BLEX sin pallet
        pallet_code_str = f"PL{carrier_to_use.nombre}{random.randint(1, 5):04d}"
        pallet_id_db = None
        
        if carrier_chx and carrier_to_use.id == carrier_chx.id and chx_sin_pallet_count < 5:
            pallet_code_str = None
            chx_sin_pallet_count += 1
        elif carrier_blex and carrier_to_use.id == carrier_blex.id and blex_sin_pallet_count < 5:
            pallet_code_str = None
            blex_sin_pallet_count += 1
            
        if pallet_code_str:
            if pallet_code_str not in pallets_db:
                nuevo_pallet = models.Pallet(
                    pallet_code=pallet_code_str,
                    carrier_id=carrier_to_use.id,
                    usuario_id=usuario.id
                )
                db.add(nuevo_pallet)
                db.commit()
                db.refresh(nuevo_pallet)
                pallets_db[pallet_code_str] = nuevo_pallet.id
            pallet_id_db = pallets_db[pallet_code_str]
            
        # Fechas
        created_at = get_random_date(30, 2)
        if estado_id == 2: # Shipped
            updated_at = created_at + timedelta(hours=random.randint(2, 48))
        else:
            updated_at = created_at + timedelta(hours=random.randint(1, 10))
            
        commitment_date = created_at + timedelta(days=random.randint(2, 5))
        
        items_qty = random.randint(1, 4)
        selected_items = random.sample(posibles_items, items_qty)
        
        nuevo_bulto = models.Bulto(
            tracking_number=tracking,
            lpn=lpn_code,
            pallet_code=pallet_code_str,
            pallet_id=pallet_id_db,
            location=random.choice(locations),
            distribution_order=f"DO-{random.randint(1000, 9999)}",
            wave_number=random.choice(waves),
            items=selected_items,
            unidades=random.randint(1, 10),
            peso=round(random.uniform(0.5, 15.0), 2),
            largo=40.0,
            ancho=30.0,
            alto=20.0,
            carrier_id=carrier_to_use.id,
            estado_id=estado_id,
            integridad_qa=integridad,
            metadata_={
                "fuente": "seed_script_v4", 
                "prioridad": random.choice(["alta", "normal", "baja"]),
                "commitment_date": commitment_date.isoformat()
            },
            created_at=created_at,
            updated_at=updated_at
        )
        
        db.add(nuevo_bulto)

    try:
        db.commit()
        print("✅ ¡Carga completada con éxito!")
        print(f"🚀 Ahora tienes {db.query(models.Bulto).count()} bultos listos para probar en tu sistema.")
    except Exception as e:
        db.rollback()
        print(f"❌ Error al cargar datos: {e}")
    finally:
        db.close()

if __name__ == "__main__":
    seed_data()