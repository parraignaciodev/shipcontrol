from sqlalchemy import Column, Integer, String, Boolean, Float, ForeignKey, DateTime
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from database import Base

class Role(Base):
    __tablename__ = "roles"
    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String, unique=True, index=True, nullable=False)
    
    usuarios = relationship("Usuario", back_populates="rol")

class Usuario(Base):
    __tablename__ = "usuarios"
    id = Column(Integer, primary_key=True, index=True)
    nombre_completo = Column(String, nullable=False)
    username = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    rol_id = Column(Integer, ForeignKey("roles.id"))
    email = Column(String, unique=True, index=True, nullable=False)
    activo = Column(Boolean, default=True, nullable=False)
    
    rol = relationship("Role", back_populates="usuarios")

class Carrier(Base):
    __tablename__ = "carriers"
    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String, unique=True, index=True, nullable=False)
    
    bultos = relationship("Bulto", back_populates="carrier")

class EstadoPedido(Base):
    __tablename__ = "estados_pedido"
    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String, unique=True, index=True, nullable=False)
    
    bultos = relationship("Bulto", back_populates="estado")

class Pallet(Base):
    __tablename__ = "pallets"
    id = Column(Integer, primary_key=True, index=True)
    pallet_code = Column(String, unique=True, index=True, nullable=False)
    carrier_id = Column(Integer, ForeignKey("carriers.id"), nullable=False)
    usuario_id = Column(Integer, ForeignKey("usuarios.id"), nullable=False)
    estado = Column(String, default="Packed", nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    
    carrier = relationship("Carrier")
    usuario = relationship("Usuario")
    bultos = relationship("Bulto", back_populates="pallet")

class Bulto(Base):
    __tablename__ = "bultos"
    id = Column(Integer, primary_key=True, index=True)
    tracking_number = Column(String, unique=True, index=True, nullable=False)
    lpn = Column(String, unique=True, index=True, nullable=False)
    pallet_id = Column(Integer, ForeignKey("pallets.id"), nullable=True)
    pallet_code = Column(String, index=True, nullable=True) # Mantenido por compatibilidad

    location = Column(String, index=True, nullable=True)
    distribution_order = Column(String, index=True, nullable=True)
    wave_number = Column(String, index=True, nullable=True)
    items = Column(JSONB, nullable=True)
    unidades = Column(Integer, nullable=False)
    peso = Column(Float, nullable=False)
    largo = Column(Float, nullable=False)
    ancho = Column(Float, nullable=False)
    alto = Column(Float, nullable=False)
    carrier_id = Column(Integer, ForeignKey("carriers.id"), nullable=False)
    estado_id = Column(Integer, ForeignKey("estados_pedido.id"), nullable=False)
    integridad_qa = Column(Boolean, default=False, nullable=False)
    
    # IMPORTANTE: Usamos el tipo JSONB de PostgreSQL para escalabilidad.
    metadata_ = Column("metadata", JSONB, nullable=True) 
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    carrier = relationship("Carrier", back_populates="bultos")
    estado = relationship("EstadoPedido", back_populates="bultos")
    actividades = relationship("ActivityTracking", back_populates="bulto")
    pallet = relationship("Pallet", back_populates="bultos")

    @property
    def carrier_name(self):
        return self.carrier.nombre if self.carrier else None

    @property
    def status_name(self):
        return self.estado.nombre if self.estado else None

    @property
    def shipment_date(self):
        # Asumimos que si está Shipped (ID 2), el updated_at es el shipment_date
        return self.updated_at if self.estado_id == 2 else None

class ActivityTracking(Base):
    __tablename__ = "activity_tracking"
    id = Column(Integer, primary_key=True, index=True)
    bulto_id = Column(Integer, ForeignKey("bultos.id"), nullable=False)
    usuario_id = Column(Integer, ForeignKey("usuarios.id"), nullable=False)
    actividad = Column(String, nullable=False)
    timestamp = Column(DateTime(timezone=True), server_default=func.now())
    
    bulto = relationship("Bulto", back_populates="actividades")
    usuario = relationship("Usuario")

class UserActivity(Base):
    __tablename__ = "user_activities"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("usuarios.id"), nullable=False)
    activity_type = Column(String, index=True, nullable=False) # Login, B2C-SUPPORT, BREAK
    start_time = Column(DateTime(timezone=True), nullable=False)
    end_time = Column(DateTime(timezone=True), nullable=True)
    
    usuario = relationship("Usuario")