# Flight Reservation: mapping from `DTC SNDT2.accdb`

This records how the Access database maps to the web application. It was read from a copy of
the file; the original was not modified. No customer data is recorded here.

## What the Access file contains for flights

- **Table `Flight Order`** (primary key `ID`, AutoNumber). Everything below comes from it.
- **Form `Flight Order`**: the order entry screen. No events, VBA or control-level calculations.
- **Form `Pax Details`**: a saved-passenger register stored in the same table, with two macro
  buttons: **Add Record** (go to a new record) and **Find Record** (Access Find dialog).
- **Queries**: only the two forms' record sources. **Relationships, validation rules, VBA
  modules**: none. The only macro object is a temporary clipboard macro (`~TMPCLPMacro`).
- **Calculated field**: `Due Amt = [Fare1] - [Advance]`. It is the only calculation.
- Other tables (train orders, DTC shift and cash books, tickets master) are not part of the
  Flight Order form and were not migrated.

## Field mapping

| Access field | Type | Form control | Default | Application field |
|---|---|---|---|---|
| ID | AutoNumber | Text box | auto | `FlightOrder.id` |
| Order Date | Date | Text box, mask `99/99` | none | `orderDate` |
| Booking Date | Date | Text box, mask `99/99` | none | `bookingDate` |
| Source | Text(255) | Combo box (Source list) | none | `source` |
| From, To | Text(255) | Text boxes | none | `fromPlace`, `toPlace` |
| Outward Journey | Date | Text box, mask `99/99` | none | `travelDate` ("Travel Date (Outward Journey)") |
| Remarks Source & Date | Text(255) | Text box | none | `remarksSource` |
| Remarks Journey | Text(255) | Text box | none | `remarksJourney` |
| Onward Flight No | Text(255) | Text box | none | `onwardFlightNo` |
| Fare Type | Text(255) | Combo box (Fare Type list) | none | `fareType` |
| Adults, Child, Infant | Long | Text boxes | 0 | `adults`, `child`, `infant` |
| Salutation 1 to 9 | Text(255) | Combo boxes (Salutation list) | none | `FlightPassenger.salutation` |
| Pax 1 to 9 | Text(255) | Text boxes | none | `FlightPassenger.name` |
| DOB 1 to 9 | Date | Text boxes, mask `99/99/9999` | none | `FlightPassenger.dob` |
| PNR No | Text(255) | Text box | none | `FlightPassenger.pnr` (now one per passenger) |
| Fare1, Fare2 | Currency | Text boxes | 0 | `fare1`, `fare2` |
| Advance | Currency | Text box | 0 | `advance` |
| Due Amt | Currency, calculated | Text box | n/a | not stored; computed as `fare1 - advance` |
| Payment To | Text(255) | Text box | none | `paymentTo` |
| Payment Date | Date | Text box | none | `paymentDate` |
| Paid Rs | Currency | Text box | 0 | `paidRs` |
| Bill No | Text(255) | Text box | none | `billNo` |
| Clearance of Due | Date | Text box | none | `dueClearedOn` |
| Remarks Payment | Text(255) | Text box | none | `remarksPayment` |
| Payment Type | Text(255) | not on the form (list in table) | none | `paymentType` |
| Inward Journey Date | Date | not on the form | none | `returnDate` |
| Inward Flight No | Text(255) | not on the form | none | `returnFlightNo` |
| In Source | Text(255) | not on the form (Source list) | none | `returnSource` |
| In From, In To | Text(255) | not on the form | none | `returnFrom`, `returnTo` |
| In Fare Type | Text(255) | not on the form (Fare Type list) | none | `returnFareType` |
| Party's Name, Address | Text(255) | not on the form | none | `partyName`, `address` |
| Mobile No, Whatsapp Number | Long | not on the form | 0 | `mobile`, `whatsapp` (text: a 10-digit number does not fit a Long) |
| Name | Text(255) | Pax Details | none | `FlightPaxRecord.name` |
| R Pax 1 to 10 | Text(255) | Pax Details | none | `FlightPaxMember.name` |
| R DOB 1 to 10 | Date (`R DOB 9` is Text) | Pax Details | none | `FlightPaxMember.dob` (date) |
| Passport 1 to 10 | Text(255) | Pax Details | none | `FlightPaxMember.passportNo` |

No field of the `Flight Order` table was left out.

## Dropdown values

Stored in `FlightLookup`, seeded by migration `20261213090000_add_flight_module` (safe to run
again). The Access lists begin with `Select`, which is used as the placeholder, not as a value.

| List | Values, in Access order |
|---|---|
| Source (also In Source) | TKTE, TKT, TKTGGT, RICHA, TKTA, TKTG, Offline, Others |
| Fare Type (also In Fare Type) | Saver, Tactical, Special, Corporate, Student, SME, Non Refundable |
| Salutation 1 to 9 | MR, MRS, MS, MISS, MSTR |
| Payment Type | Online, Cash, Credit, Others |

Access allows users to edit these lists. The application has no screen for that: add a row to
`FlightLookup`, or set `active` to false to retire a value.

## Fields that do not exist in Access

Added at the client's request: **Airline, Flight No, Sector, Ticket No, Debit Amount, Credit
Amount, Balance Amount, Dr/Cr, Passport Issue Date, Passport Expiry Date, Passport Issuing
Country / State**.

- **Airline** has no list anywhere in Access, so it is typed, with suggestions from earlier orders.
- **Sector** is derived from From and To.
- **Country / State** is typed, with country names suggested from the ISO 3166 locale data.

## Rules applied that are not in Access

Access defines no validation. These were added, and each can be relaxed:

- Required fields follow the asterisks in the approved design (Access requires none).
- Passenger rows must equal Adults + Child + Infant; at most 9, the number of slots on the form.
- Dates of birth and passport issue dates cannot be in the future; expiry must follow issue;
  a return date cannot precede the travel date.
- A passport number is needed if other passport details are entered.
- A ticket number cannot repeat within one order.
- Money is 0 or more, with at most two decimals. Names, PNRs and flight numbers are upper-cased.

## Open questions for the office

1. **Debit, Credit, Balance and Dr/Cr** have no formula anywhere. They are typed by hand. Should
   Balance be calculated, and how?
2. **Due Amt ignores Fare2 and Paid Rs** (`Fare1 - Advance`). The application keeps that rule.
   Is it still what the office wants?
3. **What are Fare1 and Fare2?** Access gives no description.
4. **Should an infant or child age limit be checked** against the date of birth? Access has none.
