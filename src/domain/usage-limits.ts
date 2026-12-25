/**
 * Ceilings on what one account can store or create. Far above normal use: they only stop
 * someone (or a script) from filling the storage we pay for.
 */
export const MAX_DOCUMENTS_PER_DAY = 100;
export const MAX_PROPERTY_DOCUMENT_BYTES = 1024 * 1_048_576;
export const MAX_PHOTOS_PER_DAY = 20;
export const MAX_NEW_PROPERTIES_PER_DAY = 5;
export const MAX_OWNED_PROPERTIES = 20;

export const LIMIT_MESSAGE = {
  documentsPerDay: `Podés subir hasta ${String(MAX_DOCUMENTS_PER_DAY)} archivos por día. Probá de nuevo mañana.`,
  propertySpace:
    "Esta propiedad llegó a su límite de 1 GB de documentos. Borrá los que ya no necesites para hacer lugar.",
  photosPerDay: "Cambiaste la foto muchas veces hoy. Probá de nuevo mañana.",
  newPropertiesPerDay: `Podés crear hasta ${String(MAX_NEW_PROPERTIES_PER_DAY)} propiedades por día. Probá de nuevo mañana.`,
  ownedProperties: `Podés tener hasta ${String(MAX_OWNED_PROPERTIES)} propiedades. Si necesitás más, escribinos.`,
} as const;
