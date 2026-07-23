/**
 * Synthetic exclusion fixtures for classifier/rule tests.
 * Labeled as synthetic — not real company websites.
 */
export const syntheticFixtures = {
  hotel: {
    label: "synthetic-hotel",
    text: `
      Bienvenido a Hotel Boutique Cascada.
      Somos una cadena hotelera con registro hotelero.
      Reserva ahora tu habitación en nuestro único edificio.
    `,
  },
  ota: {
    label: "synthetic-ota",
    text: `
      Compara alojamientos en Airbnb, Booking.com y Vrbo.
      Marketplace de inventario de terceros. Reserva ahora.
    `,
  },
  salesOnly: {
    label: "synthetic-sales-only",
    text: `
      Compra tu apartamento con planes de pago.
      Venta de proyectos inmobiliarios. Sin administración de arriendos.
    `,
  },
  pmsCompetitor: {
    label: "synthetic-pms",
    text: `
      Guesty y Lodgify alternativas. Página de precios de la API.
      Software PMS para property managers.
    `,
  },
  propertyManager: {
    label: "synthetic-pm-positive",
    text: `
      Administramos tu propiedad de alquiler vacacional.
      Publica tu propiedad y conviértete en propietario aliado.
      Ofrecemos check-in / check-out, limpieza y mantenimiento,
      optimización de tarifas y reporte mensual de ingresos.
      +80 unidades en Medellín y Cartagena.
    `,
  },
} as const
