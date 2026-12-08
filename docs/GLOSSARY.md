# Glossary — spec (Spanish) → code (English)

UI copy stays in Spanish; identifiers use the English column. No other synonyms.

| Spec | Code | Notes |
|---|---|---|
| Propiedad (el dúplex) | `Property` | Owned by members with a role |
| Propietario / administrador | `owner` / `admin` | `MemberRole` per property |
| Reserva | `Booking` | |
| código (`#0425`) | `code` | Correlative per property; owner use shows `—` |
| Contacto / huésped | `Contact` / guest | Per property. `name`, `phone`, `email`, `city` |
| entrada / salida | `checkIn` / `checkOut` | `PlainDate`; check-in 15:00, check-out 10:00 |
| personas | `guests` | 1–8 |
| noches | `nights` | `checkOut − checkIn` |
| estado | `status` | |
| `confirmada` | `confirmed` | |
| `falta_sena` | `deposit_pending` | |
| `uso_propio` | `owner_use` | |
| precioNoche | `nightlyRate` | integer ARS |
| totalPersonalizado | `customTotal` | |
| seña | `deposit` | |
| saldo | `balance` | |
| recambio | `turnover` | One checks out, another checks in the same day |
| superposición | `overlap` | |
| Documento | `Document` | |
| `dni` · `contrato` · `sena` · `otro` | `id_card` · `contract` · `deposit_receipt` · `other` | |
| Gasto | `Expense` | |
| `rotura` · `mantenimiento` · `limpieza` · `servicios` · `problema` · `otro` | `damage` · `maintenance` · `cleaning` · `utilities` · `issue` · `other` | |
| cobradoAlHuesped | `chargedToGuest` | |
| pendiente | `pending` | |
| ingresos / gastos / recuperado | `income` / `expenses` / `recovered` | |
| neto / margen | `net` / `margin` | |
| ocupación | `occupancy` | |
| mes (`?mes=2027-01`) | `YearMonth` | |
