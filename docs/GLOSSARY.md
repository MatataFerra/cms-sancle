# Glossary — spec (Spanish) → code (English)

UI copy stays in Spanish; identifiers use the English column. No other synonyms.

| Spec | Code | Notes |
|---|---|---|
| Propiedad (el dúplex) | `Property` | Owned by members with a role |
| Propietario / administrador | `owner` / `admin` | `MemberRole` per property |
| Reserva | `Booking` | |
| código (`#0425`) | `code` | Correlative per property; owner use shows `—` |
| Contacto / huésped | `Contact` / guest | Per agenda (shared by the owner's properties). `name`, `phone`, `email`, `city` |
| Agenda (de contactos) | address book, `addressBookId` | Whose guests a property uses: a person's agenda, shared by the properties they created, or one of the property alone since that person left |
| Cobro / pago del saldo | `Payment` | Money received after the deposit; `amount`, `paidOn` |
| Por cobrar | receivable, `amountDue` | Total − deposit (if collected) − payments |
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
| `rotura` · `mantenimiento` · `plomeria` · `electricidad` · `limpieza` · `servicios` · `problema` · `otro` | `damage` · `maintenance` · `plumbing` · `electricity` · `cleaning` · `utilities` · `issue` · `other` | |
| Evento (agendado) | `HouseEvent` | Something arranged for a day; `title`, `date`, `time`, `notes`, `done`, `plannedExpense`, `expenseId` |
| cobradoAlHuesped | `chargedToGuest` | |
| pendiente | `pending` | |
| ingresos / gastos / recuperado | `income` / `expenses` / `recovered` | |
| neto / margen | `net` / `margin` | |
| ocupación | `occupancy` | |
| Temporada | season, `SeasonWindow` | Recurring month window per property; default Nov → Mar |
| mes (`?mes=2027-01`) | `YearMonth` | |
