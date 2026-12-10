# Editar contactos — diseño corto

**Por qué:** los contactos se crean solos al guardar una reserva y hoy no hay forma de corregirlos (nombre mal escrito, teléfono o email viejos).

**Objetivo:** editar nombre, teléfono, email y ciudad desde la ficha del contacto (pantalla Contactos).

**Fuera de alcance:** borrar contactos (pendiente de decisión del owner; los que tienen reservas no se pueden borrar por la FK `booking.contact_id`).

## Approaches

- **Edición inline en la ficha (elegida):** un botón "Editar" convierte la cabecera de la ficha en formulario. Simple, funciona igual en celular, mismo patrón que los ajustes de la propiedad.
- Modal (Base UI dialog): más código y otra capa en mobile sin beneficio.
- Página aparte (`/contactos/[id]/editar`): navegación extra para cuatro campos.

## Reglas

- Nombre requerido y único en la agenda sin distinguir mayúsculas (índice `contact_address_book_name_unique`). Si choca: "Ya hay un contacto llamado X." y no se guarda.
- Teléfono, email y ciudad se pueden vaciar; email inválido muestra error.
- Permiso `contact:update` (owner y admin), ya existente.
- La agenda es compartida: el cambio se ve en todas las propiedades de esa agenda. Las reservas siguen apuntando al mismo `contact.id`.

## Cómo

- `contactInputSchema` (Zod) en `src/domain/contact-input.ts` (archivo nuevo, así `contacts.ts` sigue libre de zod para el bundle cliente), con las mismas reglas de nombre/teléfono/email que el formulario de reserva. La validación corre en el servidor; el cliente solo muestra el mensaje que vuelve.
- `updateContactAction(propertyId, contactId, input)` en `src/data/server/actions.ts`: valida, autoriza `contact:update` en la propiedad, verifica que el contacto pertenezca a la agenda de la propiedad, traduce la violación de unicidad (`23505`) a `Result` con mensaje, y `refresh()`.
- `updateContact` en `Repository` + implementación servidor.
- UI: `ContactCard` con modo edición; botón "Editar" solo si `can(role, "contact:update")`.
- Tests en `src/domain/__tests__/`.
