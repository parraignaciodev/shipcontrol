from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, Dict, Any, List
from datetime import datetime

# --- Role ---
class RoleBase(BaseModel):
    nombre: str

class RoleCreate(RoleBase):
    pass

class RoleResponse(RoleBase):
    id: int
    model_config = ConfigDict(from_attributes=True)

# --- Usuario ---
class UsuarioBase(BaseModel):
    nombre_completo: str
    username: Optional[str] = None
    email: Optional[str] = None
    rol_id: int
    activo: bool = True

class UsuarioCreate(UsuarioBase):
    pass

class UsuarioResponse(UsuarioBase):
    id: int
    rol_name: Optional[str] = None
    # SEGURIDAD: Excluimos password_hash por diseño, ya que no se define en UsuarioBase
    # ni en UsuarioResponse, asegurando que nunca se exponga.
    model_config = ConfigDict(from_attributes=True)

# --- Carrier ---
class CarrierBase(BaseModel):
    nombre: str

class CarrierCreate(CarrierBase):
    pass

class CarrierResponse(CarrierBase):
    id: int
    model_config = ConfigDict(from_attributes=True)

# --- Estado Pedido ---
class EstadoPedidoBase(BaseModel):
    nombre: str

class EstadoPedidoCreate(EstadoPedidoBase):
    pass

class EstadoPedidoResponse(EstadoPedidoBase):
    id: int
    model_config = ConfigDict(from_attributes=True)

# --- Bulto ---
class BultoBase(BaseModel):
    tracking_number: str
    lpn: str
    pallet_id: Optional[int] = None
    pallet_code: Optional[str] = None
    location: Optional[str] = None
    distribution_order: Optional[str] = None
    wave_number: Optional[str] = None
    items: Optional[List[str]] = None
    unidades: int
    peso: float
    largo: float
    ancho: float
    alto: float
    carrier_id: int
    estado_id: int
    integridad_qa: bool = False
    # Usamos alias para mapear 'metadata' al campo 'metadata_' del ORM si fuera necesario
    metadata_: Optional[Dict[str, Any]] = None

class BultoCreate(BultoBase):
    pass

class BultoUpdate(BaseModel):
    # Permite cambiar el estado y la integridad de forma independiente
    estado_id: Optional[int] = None
    integridad_qa: Optional[bool] = None

class BultoResponse(BultoBase):
    id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
    carrier_name: Optional[str] = None
    status_name: Optional[str] = None
    shipment_date: Optional[datetime] = None
    model_config = ConfigDict(from_attributes=True)

# --- Activity Tracking ---
class ActivityTrackingBase(BaseModel):
    bulto_id: int
    usuario_id: int
    actividad: str

class ActivityTrackingCreate(ActivityTrackingBase):
    pass

class ActivityTrackingResponse(ActivityTrackingBase):
    id: int
    timestamp: datetime
    model_config = ConfigDict(from_attributes=True)

# --- User Activity ---
class UserActivityBase(BaseModel):
    user_id: int
    activity_type: str
    start_time: datetime
    end_time: Optional[datetime] = None

class UserActivityCreate(BaseModel):
    username: str
    activity_type: str
    start_time: datetime
    end_time: Optional[datetime] = None

class UserActivityUpdate(BaseModel):
    end_time: datetime

class UserActivityResponse(UserActivityBase):
    id: int
    model_config = ConfigDict(from_attributes=True)

# --- Bulk Update ---
class BulkUpdateStatusRequest(BaseModel):
    location: str
    nuevo_estado: int

# --- Pallet ---
class PalletBase(BaseModel):
    pallet_code: str
    carrier_id: int
    usuario_id: int

class PalletCreateRequest(BaseModel):
    pallet_code: str
    username: str

class PalletResponse(PalletBase):
    id: int
    created_at: datetime
    model_config = ConfigDict(from_attributes=True)

# --- Auth ---
class Token(BaseModel):
    access_token: str
    token_type: str
    rol_id: int

class LoginRequest(BaseModel):
    username: str
    password: str

# --- Analytics ---
class ChartDataPoint(BaseModel):
    name: str
    value: int

class TimelineDataPoint(BaseModel):
    time: str
    count: int

class StatsSummaryResponse(BaseModel):
    total_bultos_hoy: int
    pallets_cerrados: int
    usuarios_activos: int
    intentos_fallidos: int
    bultos_por_carrier: List[ChartDataPoint]
    estados_bultos: List[ChartDataPoint]
    actividad_reciente: List[TimelineDataPoint]
