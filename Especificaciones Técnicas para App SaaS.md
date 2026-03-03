# **Documento de Especificación de Requerimientos (SRS) V3.0**

## **Sistema SaaS de Control de Inventario y Punto de Venta (POS) \- Fase MVP**

**(Optimizado para Generación por IA / Antigravity)**

### **1\. Visión General y Arquitectura Tecnológica**

Desarrollo de una aplicación web tipo SaaS para la gestión de inventario y Punto de Venta (POS).

* **Fase Actual:** MVP (Producto Mínimo Viable). Un negocio \= Un inventario.  
* **Backend y BaaS:** Supabase (PostgreSQL para base de datos, Supabase Auth para autenticación de usuarios).  
* **Frontend (Restricción estricta):** SPA (Single Page Application) construida con React (o Vue) utilizando Vite. Compilación 100% estática (HTML/CSS/JS) para alojamiento en un servidor PHP/Apache estándar. Prohibido el uso de SSR (Server-Side Rendering) como Next.js App Router.  
* **Estilos:** Tailwind CSS (para diseño rápido y responsivo).  
* **Manejo de Estado Global:** Zustand (si es React) o Pinia (si es Vue) con persistencia en localStorage o IndexedDB para el módulo POS.

### **2\. Modelo de Datos, Multi-tenancy y Seguridad**

* **Multi-tenancy:** Arquitectura de esquema compartido. Todas las tablas (excepto la de negocios) deben incluir tenant\_id.  
* **Seguridad y RLS:** Políticas de Row Level Security (RLS) en Supabase obligatorias. Un usuario autenticado solo puede hacer CRUD en filas donde el tenant\_id coincida con el suyo.  
* **Roles de Usuario:** Implementación en la tabla de perfiles de Supabase con los roles admin y cashier.  
* **Tipos de Datos Críticos:** Todo campo monetario o de inventario fraccional debe usar **NUMERIC(12,4)** en PostgreSQL. Prohibido el uso de FLOAT.  
* **Timezones:** Marcas de tiempo en TIMESTAMPTZ (UTC). Conversión a hora local solo en el frontend (ej. usando date-fns o la API de Intl).

### **3\. Estructura de Catálogo e Inventario**

* **Categorías Polimórficas (Adjacency List):** Una sola tabla categories con clave foránea parent\_id apuntando a la misma tabla para soportar N niveles de profundidad.  
* **Unidades de Medida:** Soporte para venta unitaria (integer) y fraccional/peso (NUMERIC).  
* **Semaforización Visual:** Lógica en el frontend que compara current\_stock vs min\_stock\_alert para renderizar badges de color (Verde, Amarillo, Rojo).

### **4\. Especificaciones del Punto de Venta (POS) y Caja**

* **Rendimiento (\<150ms):** El catálogo de productos debe precargarse en el estado global (Zustand/Pinia) al iniciar sesión para que la búsqueda en el POS sea instantánea.  
* **Flujo Multi-ticket:** El estado del POS debe ser un array de objetos "Ticket". Cada ticket contiene sus items, estado (open, suspended, paid) y cliente. Este array debe persistir en el almacenamiento local del navegador para no perderse al recargar la página.  
* **Métodos de Pago:** Soporte para efectivo (calculadora de vuelto), transferencia, tarjetas (con multiplicadores de recargo/descuento aplicados dinámicamente al total).  
* **Apertura y Cierre:** Tabla cash\_registers para registrar quién abrió la caja, el monto inicial (fondo de caja), total de ventas calculadas por el sistema y el cierre declarado por el cajero.

### **5\. Reportes y Dashboard (Métricas Clave)**

* **Ventas Brutas:** Gráficos de barras o líneas (sugerencia: usar biblioteca Recharts o Chart.js).  
* **Distribución:** Gráfico de torta (pie chart) para métodos de pago.  
* **Top Productos:** Tabla simple ordenada por volumen y recaudación.

### ---

**6\. Diseño de Interfaz (UI/UX System)**

Para que la IA genere componentes coherentes, se establecen las siguientes directrices de diseño:

* **Layout Principal:** Layout de tipo Dashboard. Barra lateral (Sidebar) colapsable a la izquierda para navegación (Dashboard, POS, Inventario, Reportes, Configuración). Contenido principal a la derecha.  
* **Layout del POS:** Dividido en dos columnas.  
  * Columna Izquierda (65%): Buscador prominente, grilla de categorías rápidas y tarjetas de productos.  
  * Columna Derecha (35%): "Carrito" del ticket actual, selector de cliente, desglose de subtotales, botones de suspensión de ticket y botón gigante de "Cobrar".  
* **Componentes UI:** Utilizar componentes limpios tipo shadcn/ui o Radix UI (sin head, estilizados con Tailwind).  
* **Interacciones:** Uso de modales (Dialogs) para confirmaciones de pago y cierres de caja. Toasts (notificaciones flotantes) para alertas de "Producto agregado" o "Stock insuficiente".

### ---

**7\. Esquema de Base de Datos Base (Supabase SQL)**

La IA debe generar y utilizar el siguiente modelo relacional básico:

1. **tenants**: id, name, created\_at.  
2. **users** (Extendiendo auth.users): id, tenant\_id, role, full\_name.  
3. **categories**: id, tenant\_id, parent\_id (nullable), name, level.  
4. **products**: id, tenant\_id, category\_id, name, sku/barcode, price (NUMERIC), cost (NUMERIC, opcional para futuro), is\_fractional (boolean), current\_stock (NUMERIC), min\_stock (NUMERIC).  
5. **cash\_sessions**: id, tenant\_id, user\_id, opened\_at, closed\_at, opening\_balance, closing\_expected, closing\_actual, status (open/closed).  
6. **sales (Tickets pagados):** id, tenant\_id, cash\_session\_id, total\_amount (NUMERIC), payment\_method, created\_at.  
7. **sale\_items**: id, sale\_id, product\_id, quantity (NUMERIC), unit\_price (NUMERIC), subtotal (NUMERIC).

