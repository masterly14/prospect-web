# Framework de ICP y arquitectura de agentes — Prospección Real State Pilot

## 0. Diagnóstico de los dos ejemplos que diste

**SpotHost** (spothostrental.com): copy de marca de portafolio ("conecta viajeros con anfitriones únicos"), sitio en React/Next — típico de una operación que administra varias unidades bajo una sola marca, no un host individual.

**Cozy Apartments SAS** (cozyapartments.com.co): copy orientado a **demanda** (alquiler de apartamentos amoblados a ejecutivos, expatriados, productoras y empresas; estadías medias/largas) + servicios de compra/venta/arriendo. Casi no usa vocabulario de “administración para propietarios”, pero opera inventario de arriendo recurrente. Un fundador visible (Juan Mendez), oficina en Parque 93, WordPress + WhatsApp.

El ICP cubre **dos caras del mismo operador**: (A) recluta/administra para terceros propietarios, y (B) renta inventario a personas o empresas. Muchos sitios válidos solo muestran la cara B en el home. Your Host / Real State Pilot vende **infraestructura de IA + implementación** a ese operador (limpiezas, mensajes, lencería, facturas por unidad, docs del huésped, reportes a propietarios).

**Contraejemplo — no ICP:** `amobladosenmedellin.com` (Bnbsale / Amoblados.co). Parece “amoblados”, pero es marketplace: app en App Store/Google Play, “Anuncia tu Amoblado”, alianzas Airbnb/Booking/MercadoLibre como catálogo, multi-ciudad. Ellos venden plataforma; no compran automatización operativa.

Busqué otras empresas colombianas del mismo tipo para calibrar el vocabulario (Renteo, Host2u, MyHost, Hospeda Hoy, WeHost, BNBHost, entre otras). Renteo, por ejemplo, se presenta como operador profesional de Airbnb en Colombia con más de 150 unidades en varias ciudades — y varias de estas empresas son en sí mismas candidatas ICP que podrías meter directo a tu lista semilla.

---

## 1. Definición del ICP

### 1.1 Criterio núcleo (obligatorio)
La empresa **opera un portafolio de unidades de renta corta o media** (vacacional, temporal, amoblada y/o corporativa) — ya sea:
- **Cara propietarios:** administra para terceros (comisión/fee, reportes), o
- **Cara demanda:** renta inventario a personas y/o empresas (ejecutivos, expatriados, producción, etc.).

El filtro clave es **operación recurrente de arriendos con múltiples unidades**, no un anfitrión con un solo apartamento, ni inmobiliaria de solo compra-venta, ni marketplace/app/plataforma de listados.

**Geografía obligatoria:** para la campaña actual debe operar en el mercado
turístico objetivo de Colombia: Bogotá, Medellín, Pereira, Cartagena,
Santa Marta, Cali, Barranquilla, San Andrés, Armenia, Manizales,
Bucaramanga y/o Villa de Leyva. La ciudad escrita en la query de Discovery
no constituye evidencia; debe estar sustentada por el contenido del sitio.
Operadores extranjeros (p. ej. Benalmádena/Málaga, España) se descartan
aunque el modelo de negocio encaje.

### 1.2 Señales de calce (fit) — mientras más marque, mejor
| Señal | Por qué importa | Peso |
|---|---|---|
| Portafolio de múltiples unidades (no solo 1) | Sin volumen no hay dolor operativo | Alto |
| Alquiler amoblado / temporal / corporativo a huéspedes o empresas | Captura operadores que no se anuncian como “administradores” | Muy alto |
| CTA dirigido a propietarios ("publica tu propiedad", "conviértete en aliado") | Confirma reclutamiento de terceros | Muy alto |
| Menciona reportes/rendición de cuentas a propietarios | Dolor del módulo de reportes | Muy alto |
| Lista de servicios operativos (check-in/out, limpieza, mantenimiento, tarifas dinámicas, fotografía) | Confirma las tareas que Real State Pilot automatiza | Alto |
| Presencia en más de una ciudad o "+X unidades" explícito | Indica escala suficiente para justificar el ticket | Medio |
| Stack tecnológico básico (WordPress + WhatsApp, sin PMS visible) | El dolor manual está presente; hay espacio para vender | Medio |
| Empresa formal (SAS, NIT visible, redes activas) | Puede firmar un contrato de consultoría | Medio |
| Antigüedad / "llevamos X años" | Indica que sobrevivió la fase de un solo apartamento | Bajo |

### 1.3 Umbral práctico sugerido
Como punto de partida (ajustable con datos reales de tus primeras semanas de campaña):
- **Calificado automáticamente:** ≥ 8-10 unidades gestionadas/rentadas, O CTA explícito a propietarios + ≥3 servicios operativos, O inventario amoblado/temporal/corporativo claro + operación formal (SAS) + múltiples unidades.
- **Zona gris → revisión humana:** portafolio no cuantificado pero con lenguaje de gestión para terceros **o** de alquiler amoblado/corporativo.
- **Descartado:** todo lo que caiga en la sección 1.4.

---

## 2. Señales de exclusión (descarte automático)

El agente debe descartar sin duda cuando el sitio corresponde a:

- **Portales/marketplaces (OTAs):** Airbnb, Booking, Vrbo, Expedia, Despegar y agregadores similares — listan inventario de terceros pero no lo operan.
- **Hoteles, hostales, aparta-hoteles con registro hotelero o marca única de un solo edificio**, y cadenas (nacionales o internacionales).
- **Un solo anfitrión con 1 propiedad** ("mi loft", "mi apartamento en Airbnb") — es un host, no un property manager.
- **Inmobiliarias que solo hacen compra-venta**, sin ningún componente de operación/arriendo recurrente.
- **Competidores directos:** proveedores de PMS/software (Kunas, Hostfully, Guesty, Lodgify, Hospitable, Bnbsale, etc.) — no son prospectos, son competencia.
- **Marketplaces / apps de listados:** promueven app propia (App Store / Google Play), “anuncia tu amoblado”, catálogo multi-OTA o multi-ciudad como plataforma (ej. Amobladosenmedellin / Amoblados.co).
- **Coworking/coliving puro** sin componente de renta corta vacacional.
- **Directorios, blogs o medios** sobre viajes/alojamiento que no son operadores.
- **Franquicias o cadenas corporativas grandes** (Selina, Marriott, etc.) — ticket y proceso de compra incompatibles con tu modelo de consultoría actual.

### Vocabulario negativo (para el clasificador)
`reserva ahora` como único CTA sin página de propietarios · `cadena hotelera` · `hotel boutique` (como identidad única) · `compra tu apartamento` / `planes de pago` (developer inmobiliario) · página de precios de software/API · `franquicia` · `nuestra app` / `App Store` / `Google Play` · `anuncia tu amoblado` · `plataformas asociadas` · `Bnbsale`

---

## 3. Vocabulario positivo (señales para scraping y clasificación)

**Términos de administración para terceros:**
`administración de propiedades` · `gestión de alquiler vacacional` · `coanfitrión` / `co-anfitriones` · `gestionamos tu propiedad` · `deja tu propiedad en nuestras manos` · `conviértete en propietario aliado` · `publica tu propiedad`

**Términos de demanda / renta a personas y empresas (alta señal, a menudo la única visible):**
`apartamentos amoblados` · `alquiler temporal` · `estadías medias` / `estadías largas` · `renta corporativa` · `vivienda corporativa` · `ejecutivos` / `expatriados` · `alquiler para empresas` · `hogar temporal` · `ready to stay`

**Términos de reporting/negocio (alta señal):**
`reporte mensual de ingresos` · `rendición de cuentas` · `ocupación mensual` · `rentabilidad de tu inversión` · `maximiza tus ingresos`

**Términos operativos (confirman el dolor):**
`check-in / check-out` · `limpieza y mantenimiento` · `optimización de tarifas` / `precios dinámicos` · `fotografía profesional` · `atención al huésped 24/7` · `gestión de reservas multicanal` · `lencería` / `inventario`

**Términos de escala:**
`+X unidades` / `+X apartamentos` / `+X propiedades` · nombres de múltiples ciudades · `superhost` · `X años de experiencia`

---

## 4. Arquitectura del sistema multiagente

1. **Agente buscador (Discovery):** genera queries en dos ejes — (A) propietarios/administración y (B) demanda/alquiler amoblado o corporativo (ej. "administración de propiedades airbnb Medellín", "apartamentos amoblados alquiler Bogotá", "renta corporativa apartamentos amoblados Medellín"). Deduplica contra dominios ya procesados en tu DB.
2. **Agente scraper:** con Playwright, visita home + páginas clave (`nosotros/sobre-nosotros`, `servicios`, `propietarios`, `contacto`) y extrae texto visible, metadatos, contacto (email/teléfono/WhatsApp) y enlaces a redes sociales.
3. **Agente calificador ("Setter IA"):** recibe el texto scrapeado, aplica la rúbrica de la sección 1-2, y devuelve un JSON estructurado con evidencia citada del texto (no solo un veredicto) para que puedas auditar por qué calificó o descartó cada lead.
4. **Revisión humana (solo casos límite):** una cola corta para los leads en zona gris — evita que el sistema derive silenciosamente hacia leads basura sin que nadie se dé cuenta.
5. **Agente enriquecedor:** solo para leads ya calificados, busca el nombre del fundador/decisor si no está visible (LinkedIn, Instagram, o el RUES/Cámara de Comercio, que es público y legítimo para datos de representante legal).
6. **Base de datos:** guarda el registro final con procedencia (URL fuente, fecha, evidencia, score) — la trazabilidad es lo que te permite reentrenar la rúbrica cuando tus Setters te digan "este lead no servía".

---

## 5. Prompt sugerido para el Agente Calificador

```
Eres un analista de calificación de leads (Setter IA) para Agent Pilot S.A.S.
(Your Host / Real State Pilot): infraestructura de IA para operadores de
renta corta/media (limpiezas, mensajes, facturas por unidad, reportes).

ICP válido = operador que renta/administra portafolio (a personas/empresas
y/o para propietarios). NO marketplaces, apps propias ni PMS.

Descarta sin excepción: portales/OTAs, hoteles o cadenas, un solo anfitrión
con una propiedad, inmobiliarias de solo compra-venta, proveedores de
software/PMS, marketplaces con app (App Store/Google Play), coworking puro.

Responde SOLO en este formato JSON:
{
  "es_icp": true | false,
  "score": 0-100,
  "unidades_estimadas": number | null,
  "ciudades": string[],
  "tiene_cta_propietarios": boolean,
  "evidencia": string[],   // frases textuales del sitio que sustentan la decisión
  "razon_descarte": string | null,
  "contacto_detectado": { "email": string|null, "telefono": string|null, "whatsapp": string|null },
  "nivel_confianza": "alta" | "media" | "baja"
}

Si nivel_confianza es "media", el sistema lo enviará a revisión humana antes
de calificarlo. No inventes datos que no estén en el texto: si algo no
aparece, usa null.
```

---

## 6. Esquema de base de datos sugerido

| Campo | Tipo | Notas |
|---|---|---|
| `domain` | string | clave única, evita reprocesar |
| `nombre_empresa` | string | |
| `url_fuente` | string | página exacta scrapeada |
| `fecha_scraping` | datetime | |
| `score` | int | de la rúbrica |
| `es_icp` | boolean | |
| `nivel_confianza` | enum | alta / media / baja |
| `unidades_estimadas` | int/null | |
| `ciudades` | array | |
| `evidencia` | array de strings | citas del sitio que sustentan la calificación |
| `contacto_email` | string/null | |
| `contacto_telefono` | string/null | |
| `contacto_whatsapp` | string/null | |
| `nombre_fundador` | string/null | del agente enriquecedor |
| `estado_revision` | enum | pendiente / aprobado / descartado por humano |
| `estado_setter` | enum | sin_contactar / contactado / en_conversación / descartado |

---

## 7. Consideraciones prácticas y de cumplimiento

- **No scrapees el buscador de Google directamente con Playwright.** Google bloquea/muestra CAPTCHA a automatización de sus resultados y viola sus términos de servicio. Usa la API de Google Custom Search, Bing Search API, o un proveedor tipo SerpAPI para la etapa de descubrimiento — es más estable y evita bloqueos de IP.
- **Respeta `robots.txt` y limita la frecuencia de scraping por dominio** (rate limiting). Reduce el riesgo de bloqueo y de fricción legal, y es buena práctica de ingeniería independientemente de lo legal.
- **Datos personales (Ley 1581 de 2012 / Habeas Data en Colombia):** los datos que vas a capturar son en su mayoría datos de contacto corporativo/comercial (email y teléfono de la empresa o su representante legal), lo cual normalmente cae dentro de prospección comercial B2B legítima. Aun así, conviene: documentar el origen y propósito de cada dato guardado (ya está en el esquema de la sección 6), y respetar cualquier solicitud de exclusión si un lead pide no ser contactado de nuevo.
- **El RUES/Cámara de Comercio** es una fuente pública y legítima para verificar representante legal y datos formales de la empresa — mejor que inferir desde redes sociales cuando el dato no está en el sitio.
- **Muestra de QA constante:** aunque el clasificador tenga alta confianza, revisa manualmente un % de los leads "alta confianza" cada semana al inicio. Es la única forma de detectar que la rúbrica está derivando antes de que tus Setters pierdan horas llamando a leads mal calificados — el mismo problema que Real State Pilot le resuelve a tus clientes, aplicado a tu propia máquina de ventas.

---

## 8. Próximos pasos sugeridos

1. Define el umbral real de "unidades mínimas" corriendo el clasificador contra 20-30 sitios ya conocidos (tus propios clientes + los que descartaste) y ajusta la rúbrica según los resultados.
2. Arma la lista semilla con los ejemplos de la sección 0 (Renteo, Host2u, MyHost, Hospeda Hoy, WeHost, BNBHost) más SpotHost y Cozy Apartments — son tu ground truth para calibrar el agente antes de escalar el descubrimiento.
3. Empieza el pipeline con revisión humana en el 100% de los leads durante la primera semana, y ve reduciendo la muestra de QA a medida que el score de precisión se estabilice.