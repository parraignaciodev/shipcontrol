-- 1. Creación de la tabla de Roles
CREATE TABLE roles (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL UNIQUE -- Admin, Operador, In-House
);

-- 2. Creación de la tabla de Usuarios
CREATE TABLE usuarios (
    id SERIAL PRIMARY KEY,
    nombre_completo VARCHAR(100) NOT NULL,
    email VARCHAR(100) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    rol_id INTEGER REFERENCES roles(id),
    activo BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. Creación de la tabla de Carriers (Empresas de transporte)
CREATE TABLE carriers (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE, -- Chilexpress, Bluexpress, etc.
    codigo_carrier VARCHAR(20) UNIQUE
);

-- 4. Creación de la tabla de Estados de Pedido
CREATE TABLE estados_pedido (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL UNIQUE -- Planificado, Picking, Auditado, Shipped, Cancelado
);

-- 5. Creación de la tabla principal de Bultos
CREATE TABLE bultos (
    id SERIAL PRIMARY KEY,
    tracking_number VARCHAR(100) UNIQUE, -- Código de la empresa de correos
    lpn VARCHAR(100) NOT NULL UNIQUE,     -- Código interno de bodega (License Plate Number)
    pallet_code VARCHAR(100),            -- Código de la jaula o cartón de palletize
    unidades INTEGER DEFAULT 1,
    peso DECIMAL(10, 2),
    largo DECIMAL(10, 2),
    ancho DECIMAL(10, 2),
    alto DECIMAL(10, 2),
    carrier_id INTEGER REFERENCES carriers(id),
    estado_id INTEGER REFERENCES estados_pedido(id),
    integridad_qa BOOLEAN DEFAULT FALSE, -- Bloqueo de seguridad: debe ser TRUE para Shipped
    metadata JSONB,                      -- Columna escalable para datos futuros
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 6. Creación de la tabla de Trazabilidad (Activity Tracking)
CREATE TABLE activity_tracking (
    id SERIAL PRIMARY KEY,
    bulto_id INTEGER REFERENCES bultos(id) ON DELETE CASCADE,
    usuario_id INTEGER REFERENCES usuarios(id),
    estado_anterior_id INTEGER REFERENCES estados_pedido(id),
    estado_nuevo_id INTEGER REFERENCES estados_pedido(id),
    observaciones TEXT,
    fecha_hora TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. Índices para Optimización (Garantizar respuesta < 0.8s en RF)
CREATE INDEX idx_bultos_tracking ON bultos(tracking_number);
CREATE INDEX idx_bultos_lpn ON bultos(lpn);
CREATE INDEX idx_bultos_pallet ON bultos(pallet_code);

-- 8. Carga de Datos Iniciales (Seed Data)
INSERT INTO roles (nombre) VALUES ('Administrador'), ('Operador'), ('In-House');

INSERT INTO carriers (nombre, codigo_carrier) VALUES 
('Chilexpress', 'CHX'), 
('Bluexpress', 'BLX'), 
('Mercado Libre', 'MELI'),
('Starken', 'STK');


-- Ejecuta esto en el SQL Editor de Supabase
ALTER TABLE bultos ADD COLUMN IF NOT EXISTS location VARCHAR;
ALTER TABLE bultos ADD COLUMN IF NOT EXISTS distribution_order VARCHAR;
ALTER TABLE bultos ADD COLUMN IF NOT EXISTS wave_number VARCHAR;
ALTER TABLE bultos ADD COLUMN IF NOT EXISTS items JSONB;

-- También asegúrate de crear la tabla de actividad si no existe
CREATE TABLE IF NOT EXISTS user_activities (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES usuarios(id),
    activity_type VARCHAR,
    start_time TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    end_time TIMESTAMP WITH TIME ZONE
);

-- rol
INSERT INTO roles (id, nombre) VALUES (1, 'Administrador') ON CONFLICT DO NOTHING;

-- creacion usuario
ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS username VARCHAR(20) UNIQUE;
-- 2. Creamos el usuario inicial para que el ID 1 exista
-- Nombre: IGNACIO (Apellido Ejemplo: PEREZ -> PEREZIGN)
INSERT INTO usuarios (id, nombre_completo, username, email, password_hash, rol_id)
VALUES (1, 'IGNACIO PEREZ', 'PEREZIGN', 'ignacio@shipcontrol.cl', 'hash_secreto', 1)
ON CONFLICT (id) DO UPDATE SET username = 'PEREZIGN';

-- 1. Agregar la columna de fecha de compromiso
ALTER TABLE bultos ADD COLUMN IF NOT EXISTS shipment_date TIMESTAMP WITH TIME ZONE;


-- 1. Limpiar estados antiguos y dejar solo los necesarios
-- (Reiniciamos para que Packed sea ID 1 y Shipped sea ID 2)
TRUNCATE TABLE activity_tracking CASCADE;
TRUNCATE TABLE bultos CASCADE;
DELETE FROM estados_pedido;
INSERT INTO estados_pedido (id, nombre) VALUES (1, 'Packed'), (2, 'Shipped');

-- Función de validación para el Pallet (No mezclar Carriers)
CREATE OR REPLACE FUNCTION check_pallet_carrier_consistency()
RETURNS TRIGGER AS $$
DECLARE
    existing_carrier_id INTEGER;
BEGIN
    -- Si el bulto no tiene pallet_code, no validamos nada
    IF NEW.pallet_code IS NULL OR NEW.pallet_code = '' THEN
        RETURN NEW;
    END IF;

    -- Buscamos si ya hay bultos en ese pallet y de qué carrier son
    SELECT carrier_id INTO existing_carrier_id
    FROM bultos
    WHERE pallet_code = NEW.pallet_code
    LIMIT 1;

    -- Si el pallet ya tiene bultos y el carrier es diferente, lanzamos error
    IF existing_carrier_id IS NOT NULL AND existing_carrier_id <> NEW.carrier_id THEN
        RAISE EXCEPTION 'Restricción de Pallet: El bulto (Carrier %) no coincide con el Carrier del Pallet % (Carrier %)', 
            NEW.carrier_id, NEW.pallet_code, existing_carrier_id;
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 3. Crear el Trigger
DROP TRIGGER IF EXISTS trg_check_pallet_carrier ON bultos;
CREATE TRIGGER trg_check_pallet_carrier
BEFORE INSERT OR UPDATE ON bultos
FOR EACH ROW EXECUTE FUNCTION check_pallet_carrier_consistency();

-- 1. Crear la tabla de Pallets
CREATE TABLE pallets (
    id SERIAL PRIMARY KEY,
    pallet_code VARCHAR(100) UNIQUE NOT NULL, -- Ej: PLCHX0001
    carrier_id INTEGER REFERENCES carriers(id),
    usuario_id INTEGER REFERENCES usuarios(id),
    estado VARCHAR(20) DEFAULT 'Abierto', -- Abierto, Shipped
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Modificar la tabla Bultos para que use una relación real
-- Esto asegura que no puedas asignar un bulto a un pallet que no existe
ALTER TABLE bultos 
ADD COLUMN IF NOT EXISTS pallet_id INTEGER REFERENCES pallets(id);