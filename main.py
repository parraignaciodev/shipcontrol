from typing import Optional
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError
import re
import pandas as pd
import io
import os
from datetime import datetime, timedelta, timezone
from jose import jwt
from passlib.context import CryptContext

from database import get_db, engine
from models import Base, Bulto, Carrier, UserActivity, Usuario, Pallet, EstadoPedido
import schemas

# Auth Configuration
SECRET_KEY = os.getenv("SECRET_KEY", "fallback_secret")
ALGORITHM = os.getenv("ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 # 24 hours

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def verify_password(plain_password, hashed_password):
    return pwd_context.verify(plain_password, hashed_password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(timezone.utc) + expires_delta
    else:
        expire = datetime.now(timezone.utc) + timedelta(minutes=15)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt


# Crea las tablas si no existen
Base.metadata.create_all(bind=engine)

app = FastAPI(title="ShipControl API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health_check(db: Session = Depends(get_db)):
    return {"status": "online", "database": "connected"}

# --- Endpoints para Usuarios ---

def generar_username(nombre_completo: str) -> str:
    """
    Genera un username usando las primeras 5 letras del apellido
    y las primeras 3 letras del nombre, en mayúsculas.
    Maneja correctamente nombres o apellidos cortos (ej: LARA -> LARA).
    """
    partes = nombre_completo.strip().split()
    if len(partes) >= 2:
        nombre = partes[0]
        apellido = " ".join(partes[1:]) # Para apellidos compuestos tomamos todo y limpiamos espacios luego
        apellido = apellido.replace(" ", "")
    elif len(partes) == 1:
        nombre = partes[0]
        apellido = ""
    else:
        nombre = ""
        apellido = ""
        
    ap = apellido[:5].upper() if apellido else ""
    nom = nombre[:3].upper() if nombre else ""
    return ap + nom

@app.get("/usuarios/", response_model=list[schemas.UsuarioResponse])
def get_usuarios(db: Session = Depends(get_db)):
    """
    Lista todos los usuarios incluyendo el nombre de su rol.
    """
    usuarios = db.query(Usuario).all()
    for u in usuarios:
        u.rol_name = u.rol.nombre if u.rol else "Desconocido"
    return usuarios

@app.post("/usuarios/", response_model=schemas.UsuarioResponse, status_code=status.HTTP_201_CREATED)
def create_usuario(usuario: schemas.UsuarioCreate, db: Session = Depends(get_db)):
    """
    Crea un nuevo usuario en el sistema con username autogenerado y contraseña temporal.
    """
    username_generado = generar_username(usuario.nombre_completo)
    
    existing_user = db.query(Usuario).filter(Usuario.username == username_generado).first()
    if existing_user:
        raise HTTPException(status_code=400, detail="El username generado ya existe en el sistema.")
        
    email_generado = usuario.email if usuario.email else f"{username_generado}@shipcontrol.cl"
        
    db_user = Usuario(
        nombre_completo=usuario.nombre_completo,
        username=username_generado,
        email=email_generado,
        password_hash=pwd_context.hash("Bienvenido2026"),
        rol_id=usuario.rol_id,
        activo=True
    )
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    db_user.rol_name = db_user.rol.nombre if db_user.rol else "Desconocido"
    return db_user

@app.put("/usuarios/{usuario_id}/toggle-status")
def toggle_usuario_status(usuario_id: int, db: Session = Depends(get_db)):
    """
    Activa o desactiva a un usuario.
    """
    usuario = db.query(Usuario).filter(Usuario.id == usuario_id).first()
    if not usuario:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
        
    if usuario.username == "PEREZIGN":
        raise HTTPException(status_code=400, detail="No se puede desactivar al Administrador principal.")
        
    usuario.activo = not usuario.activo
    db.commit()
    db.refresh(usuario)
    return {"message": "Estado actualizado", "activo": usuario.activo}

@app.post("/auth/login", response_model=schemas.Token)
def login_for_access_token(request: schemas.LoginRequest, db: Session = Depends(get_db)):
    user = db.query(Usuario).filter(Usuario.username == request.username.upper()).first()
    if not user or not verify_password(request.password, user.password_hash):
        if user:
            db_activity = UserActivity(
                user_id=user.id,
                activity_type="FAILED_LOGIN",
                start_time=datetime.now(timezone.utc),
                end_time=datetime.now(timezone.utc)
            )
            db.add(db_activity)
            db.commit()
            
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Usuario o contraseña incorrectos",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    if not user.activo:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Usuario inactivo. Contacte al administrador.",
            headers={"WWW-Authenticate": "Bearer"},
        )
        
    access_token_expires = timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    access_token = create_access_token(
        data={"sub": user.username, "rol_id": user.rol_id}, expires_delta=access_token_expires
    )
    return {"access_token": access_token, "token_type": "bearer", "rol_id": user.rol_id}

# --- Endpoints para Bultos (CRUD) ---

@app.post("/bultos/", response_model=schemas.BultoResponse, status_code=status.HTTP_201_CREATED)
def create_bulto(bulto: schemas.BultoCreate, db: Session = Depends(get_db)):
    """
    Crea un nuevo bulto en el sistema.
    """
    bulto_data = bulto.model_dump(by_alias=True)
    db_bulto = Bulto(**bulto_data)
    db.add(db_bulto)
    try:
        db.commit()
        db.refresh(db_bulto)
        return db_bulto
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Error: No se pueden mezclar carriers en el mismo pallet"
        )

@app.get("/bultos/export")
def export_bultos(
    ship_via: Optional[str] = None,
    status: Optional[str] = None,
    lpns: Optional[str] = None,
    tracking: Optional[str] = None,
    pallet: Optional[str] = None,
    wave: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Exporta los bultos con filtros opcionales avanzados a un archivo Excel.
    """
    query = db.query(Bulto)
    
    if ship_via:
        query = query.join(Bulto.carrier).filter(Carrier.nombre.ilike(f"%{ship_via}%"))
        
    if status == 'Packed':
        query = query.filter(Bulto.estado_id == 1)
    elif status == 'Shipped':
        query = query.filter(Bulto.estado_id == 2)
        
    if lpns:
        lpn_list = [lpn.strip() for lpn in lpns.split(',') if lpn.strip()]
        query = query.filter(Bulto.lpn.in_(lpn_list))
        
    if tracking:
        query = query.filter(Bulto.tracking_number == tracking)
        
    if pallet:
        query = query.filter(Bulto.pallet_code == pallet)
        
    if wave:
        query = query.filter(Bulto.wave_number == wave)
        
    bultos = query.all()

    data = []
    for b in bultos:
        created_at = b.created_at.strftime('%Y-%m-%d %H:%M:%S') if b.created_at else '-'
        shipment_date = b.shipment_date.strftime('%Y-%m-%d %H:%M:%S') if b.shipment_date else '-'
        
        items_str = "-"
        if b.items:
            if isinstance(b.items, list):
                items_str = ", ".join(map(str, b.items))
            elif isinstance(b.items, dict):
                items_str = str(b.items)
            else:
                items_str = str(b.items)

        data.append({
            "Create Time": created_at,
            "Location": b.location or '-',
            "Ship VIA": b.carrier_name or '-',
            "Status": b.status_name or '-',
            "LPN": b.lpn,
            "Dist. Order": b.distribution_order or '-',
            "Tracking": b.tracking_number or '-',
            "Qty": b.unidades,
            "Pallet": b.pallet_code or '-',
            "Items": items_str,
            "Wave": b.wave_number or '-',
            "Shipment Date": shipment_date
        })

    df = pd.DataFrame(data)
    
    output = io.BytesIO()
    with pd.ExcelWriter(output, engine='openpyxl') as writer:
        df.to_excel(writer, index=False, sheet_name='Bultos')
    
    output.seek(0)
    
    current_date = datetime.now().strftime("%Y-%m-%d")
    filename = f"Reporte_Bultos_{current_date}.xlsx"
    
    headers = {
        'Content-Disposition': f'attachment; filename="{filename}"'
    }
    
    return StreamingResponse(
        output, 
        headers=headers,
        media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    )

@app.get("/bultos/{bulto_id}", response_model=schemas.BultoResponse)
def read_bulto(bulto_id: int, db: Session = Depends(get_db)):
    """
    Obtiene un bulto específico por su ID.
    """
    bulto = db.query(Bulto).filter(Bulto.id == bulto_id).first()
    if bulto is None:
        raise HTTPException(status_code=404, detail="Bulto no encontrado")
    return bulto

@app.get("/bultos/", response_model=list[schemas.BultoResponse])
def list_bultos(
    skip: int = 0, 
    limit: int = 100, 
    ship_via: Optional[str] = None,
    status: Optional[str] = None,
    lpns: Optional[str] = None,
    tracking: Optional[str] = None,
    pallet: Optional[str] = None,
    wave: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """
    Lista bultos con filtros opcionales avanzados.
    """
    query = db.query(Bulto)
    
    if ship_via:
        query = query.join(Bulto.carrier).filter(Carrier.nombre.ilike(f"%{ship_via}%"))
        
    if status == 'Packed':
        query = query.filter(Bulto.estado_id == 1)
    elif status == 'Shipped':
        query = query.filter(Bulto.estado_id == 2)
        
    if lpns:
        lpn_list = [lpn.strip() for lpn in lpns.split(',') if lpn.strip()]
        query = query.filter(Bulto.lpn.in_(lpn_list))
        
    if tracking:
        query = query.filter(Bulto.tracking_number == tracking)
        
    if pallet:
        query = query.filter(Bulto.pallet_code == pallet)
        
    if wave:
        query = query.filter(Bulto.wave_number == wave)
        
    return query.offset(skip).limit(limit).all()

@app.put("/bultos/{bulto_id}", response_model=schemas.BultoResponse)
def update_bulto(bulto_id: int, bulto_update: schemas.BultoUpdate, db: Session = Depends(get_db)):
    """
    Actualiza un bulto. Permite cambiar el estado e integridad.
    """
    db_bulto = db.query(Bulto).filter(Bulto.id == bulto_id).first()
    if db_bulto is None:
        raise HTTPException(status_code=404, detail="Bulto no encontrado")

    update_data = bulto_update.model_dump(exclude_unset=True)
    
    # --- REGLA DE ORO ---
    nuevo_estado_id = update_data.get("estado_id", db_bulto.estado_id)
    nueva_integridad_qa = update_data.get("integridad_qa", db_bulto.integridad_qa)
    
    if nuevo_estado_id == 1:
        nueva_integridad_qa = True
        update_data["integridad_qa"] = True
        
    if nuevo_estado_id == 2 and not nueva_integridad_qa:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="REGLA DE ORO FALLIDA: No se puede cambiar el estado a 'Shipped' (ID 2) porque la integridad QA es False."
        )

    for key, value in update_data.items():
        setattr(db_bulto, key, value)
        
    try:
        db.commit()
        db.refresh(db_bulto)
        return db_bulto
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Error: No se pueden mezclar carriers en el mismo pallet"
        )

@app.delete("/bultos/{bulto_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_bulto(bulto_id: int, db: Session = Depends(get_db)):
    """
    Elimina un bulto del sistema.
    """
    db_bulto = db.query(Bulto).filter(Bulto.id == bulto_id).first()
    if db_bulto is None:
        raise HTTPException(status_code=404, detail="Bulto no encontrado")
        
    db.delete(db_bulto)
    db.commit()
    return None

# --- Endpoint SMART PALLETIZE ---

class PalletizeRequest(schemas.BaseModel):
    lpn: str
    pallet_code: str

@app.post("/smart-palletize/")
def smart_palletize(request: PalletizeRequest, db: Session = Depends(get_db)):
    """
    SMART PALLETIZE: Valida que el carrier_id del bulto coincida con el carrier 
    asignado a la jaula (pallet_code) antes de permitir el ingreso.
    """
    pallet = db.query(Pallet).filter(Pallet.pallet_code == request.pallet_code).first()
    if not pallet:
        raise HTTPException(status_code=404, detail="El pallet escaneado no existe.")
        
    if pallet.estado == 'Shipped':
        raise HTTPException(
            status_code=400, 
            detail=f"Error: El pallet {pallet.pallet_code} ya fue despachado y no puede ser modificado"
        )

    db_bulto = db.query(Bulto).filter(Bulto.lpn == request.lpn).first()
    if db_bulto is None:
        raise HTTPException(status_code=404, detail="Bulto no encontrado.")
        
    if db_bulto.estado_id == 2:
        raise HTTPException(
            status_code=400, 
            detail="Error: El bulto ya está en estado 'Shipped' y no puede ser transferido."
        )
        
    if db_bulto.carrier_id != pallet.carrier_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Error: El bulto es del carrier {db_bulto.carrier.nombre}, pero la jaula es de {pallet.carrier.nombre}."
        )
        
    if db_bulto.pallet_id == pallet.id:
        raise HTTPException(status_code=400, detail="Este bulto ya está en este pallet.")

    es_reasignacion = db_bulto.pallet_id is not None
    
    db_bulto.pallet_id = pallet.id
    db_bulto.pallet_code = pallet.pallet_code
    db_bulto.integridad_qa = True # Alineación PACKED/QA
    db_bulto.estado_id = 1 # También lo forzamos a PACKED por si acaso

    try:
        db.commit()
        db.refresh(db_bulto)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Error: No se pueden mezclar carriers en el mismo pallet"
        )
    
    mensaje = f"Bulto re-asignado al Pallet {pallet.pallet_code}" if es_reasignacion else "Bulto agregado a pallet exitosamente."
    
    return {
        "message": mensaje,
        "bulto_id": db_bulto.id,
        "pallet_code": db_bulto.pallet_code
    }

# --- Endpoints de Pallets ---

@app.post("/pallets/create", response_model=schemas.PalletResponse, status_code=status.HTTP_201_CREATED)
def create_pallet(request: schemas.PalletCreateRequest, db: Session = Depends(get_db)):
    match = re.match(r"^PL([A-Z]+)(\d{4})$", request.pallet_code)
    if not match:
        raise HTTPException(status_code=400, detail="Formato inválido. Debe ser PL + CARRIER + 4 dígitos (Ej: PLCHX0001)")
    
    carrier_name = match.group(1)
    carrier = db.query(Carrier).filter(Carrier.nombre == carrier_name).first()
    if not carrier:
        raise HTTPException(status_code=400, detail=f"Carrier '{carrier_name}' no existe en el sistema.")
        
    usuario = db.query(Usuario).filter(Usuario.username == request.username).first()
    if not usuario:
        raise HTTPException(status_code=404, detail="Usuario no encontrado.")
        
    existing = db.query(Pallet).filter(Pallet.pallet_code == request.pallet_code).first()
    if existing:
        raise HTTPException(status_code=400, detail="Este código de pallet ya existe.")
        
    new_pallet = Pallet(
        pallet_code=request.pallet_code,
        carrier_id=carrier.id,
        usuario_id=usuario.id,
        estado="Packed" # Pallet Abierto / Packed por defecto
    )
    db.add(new_pallet)
    db.commit()
    db.refresh(new_pallet)
    return new_pallet

class ShipPalletRequest(schemas.BaseModel):
    pallet_code: str
    username: str

@app.post("/pallets/ship")
def ship_pallet(request: ShipPalletRequest, db: Session = Depends(get_db)):
    pallet = db.query(Pallet).filter(Pallet.pallet_code == request.pallet_code).first()
    if not pallet:
        raise HTTPException(status_code=404, detail="Pallet no encontrado.")
        
    bultos = db.query(Bulto).filter(Bulto.pallet_id == pallet.id).all()
    if not bultos:
        raise HTTPException(status_code=400, detail="El pallet está vacío.")
        
    for bulto in bultos:
        if bulto.estado_id != 1:
            raise HTTPException(
                status_code=400, 
                detail=f"Error de Seguridad: El bulto {bulto.lpn} NO está en estado PACKED. No se puede despachar la jaula completa."
            )
            
    for bulto in bultos:
        bulto.estado_id = 2
        
    pallet.estado = "Shipped" # Cerrar la jaula

        
    from datetime import datetime, timezone
    usuario = db.query(Usuario).filter(Usuario.username == request.username).first()
    if usuario:
        now = datetime.now(timezone.utc)
        db_activity = UserActivity(
            user_id=usuario.id,
            activity_type=f"DESPACHO MASIVO: {pallet.pallet_code} ({len(bultos)} bultos)",
            start_time=now,
            end_time=now
        )
        db.add(db_activity)
        
    db.commit() # Operación atómica
    return {"message": f"Pallet {request.pallet_code} despachado exitosamente con {len(bultos)} bultos."}

@app.post("/bulk-update-status")
def bulk_update_status(request: schemas.BulkUpdateStatusRequest, db: Session = Depends(get_db)):
    """
    Actualiza masivamente el estado de todos los bultos en una ubicación específica.
    """
    bultos = db.query(Bulto).filter(Bulto.location == request.location).all()
    if not bultos:
        raise HTTPException(status_code=404, detail="No se encontraron bultos en la ubicación proporcionada")
    
    updated_count = 0
    for bulto in bultos:
        if request.nuevo_estado == 2 and not bulto.integridad_qa:
            continue
        
        bulto.estado_id = request.nuevo_estado
        updated_count += 1
        
    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Error: No se pueden mezclar carriers en el mismo pallet"
        )
    
    return {"message": f"Se actualizaron {updated_count} bultos en la ubicación {request.location} al estado {request.nuevo_estado}"}

# --- Endpoint UserActivity ---
@app.post("/activity/", response_model=schemas.UserActivityResponse, status_code=status.HTTP_201_CREATED)
def create_activity(activity: schemas.UserActivityCreate, db: Session = Depends(get_db)):
    """
    Registra el inicio de una actividad del usuario.
    """
    usuario = db.query(Usuario).filter(Usuario.username == activity.username).first()
    if not usuario:
        raise HTTPException(status_code=404, detail=f"Usuario con username '{activity.username}' no encontrado")
        
    db_activity = UserActivity(
        user_id=usuario.id,
        activity_type=activity.activity_type,
        start_time=activity.start_time,
        end_time=activity.end_time
    )
    db.add(db_activity)
    db.commit()
    db.refresh(db_activity)
    return db_activity

@app.put("/activity/{activity_id}", response_model=schemas.UserActivityResponse)
def end_activity(activity_id: int, activity_update: schemas.UserActivityUpdate, db: Session = Depends(get_db)):
    """
    Actualiza la hora de finalización de una actividad.
    """
    db_activity = db.query(UserActivity).filter(UserActivity.id == activity_id).first()
    if db_activity is None:
        raise HTTPException(status_code=404, detail="Actividad no encontrada")
    
    db_activity.end_time = activity_update.end_time
    db.commit()
    db.refresh(db_activity)
    return db_activity
    
@app.get("/activity/current/{username}")
def get_current_activity(username: str, db: Session = Depends(get_db)):
    """
    Busca la actividad actual (sin cerrar) de un usuario en base a su username.
    """
    usuario = db.query(Usuario).filter(Usuario.username == username.upper()).first()
    if not usuario:
        raise HTTPException(status_code=404, detail="Usuario no encontrado")
        
    actividad = db.query(UserActivity).filter(
        UserActivity.user_id == usuario.id,
        UserActivity.end_time == None
    ).order_by(UserActivity.start_time.desc()).first()
    
    if not actividad:
        raise HTTPException(status_code=404, detail="No hay actividad en curso")
        
    return actividad

# --- Endpoint Analítico (Dashboard) ---
@app.get("/stats/summary", response_model=schemas.StatsSummaryResponse)
def get_stats_summary(db: Session = Depends(get_db)):
    """
    Retorna métricas y datos agregados para el Dashboard de Gestión.
    Graceful handling: Devuelve 0 o [] en lugar de errores si no hay datos.
    """
    now_utc = datetime.now(timezone.utc)
    hoy_start = now_utc.replace(hour=0, minute=0, second=0, microsecond=0)
    hace_24h = now_utc - timedelta(hours=24)
    
    total_bultos_hoy = db.query(Bulto).filter(Bulto.created_at >= hoy_start).count()
    pallets_cerrados = db.query(Pallet).filter(Pallet.estado == 'Shipped').count()
    usuarios_activos = db.query(Usuario).filter(Usuario.activo == True).count()
    
    intentos_fallidos = db.query(UserActivity).filter(
        UserActivity.activity_type == "FAILED_LOGIN",
        UserActivity.start_time >= hace_24h
    ).count()
    
    from sqlalchemy import func
    bultos_carrier = db.query(Carrier.nombre, func.count(Bulto.id)).join(Bulto).group_by(Carrier.nombre).all()
    bultos_por_carrier = [{"name": c[0], "value": c[1]} for c in bultos_carrier]
    
    estados_b = db.query(EstadoPedido.nombre, func.count(Bulto.id)).join(Bulto).group_by(EstadoPedido.nombre).all()
    estados_bultos = [{"name": e[0], "value": e[1]} for e in estados_b]
    
    actividad_reciente = []
    activities = db.query(UserActivity).filter(UserActivity.start_time >= hace_24h).all()
    
    from collections import defaultdict
    hour_counts = defaultdict(int)
    for a in activities:
        hr = a.start_time.strftime("%m-%d %H:00")
        hour_counts[hr] += 1
        
    for i in range(23, -1, -1):
        t = now_utc - timedelta(hours=i)
        hr_str = t.strftime("%m-%d %H:00")
        actividad_reciente.append({
            "time": t.strftime("%H:00"),
            "count": hour_counts.get(hr_str, 0)
        })
        
    return {
        "total_bultos_hoy": total_bultos_hoy or 0,
        "pallets_cerrados": pallets_cerrados or 0,
        "usuarios_activos": usuarios_activos or 0,
        "intentos_fallidos": intentos_fallidos or 0,
        "bultos_por_carrier": bultos_por_carrier or [],
        "estados_bultos": estados_bultos or [],
        "actividad_reciente": actividad_reciente or []
    }