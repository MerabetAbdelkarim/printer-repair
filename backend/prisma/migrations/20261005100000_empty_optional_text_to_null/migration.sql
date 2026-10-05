-- Empty optional text was stored as '' instead of NULL. On the unique Printer.serialNumber column this let
-- only one printer without a serial number exist; every later one failed. Normalise all optional text to NULL.
UPDATE "Printer" SET "serialNumber" = NULL WHERE btrim("serialNumber") = '';
UPDATE "Printer" SET "printerType"  = NULL WHERE btrim("printerType")  = '';
UPDATE "Printer" SET "color"        = NULL WHERE btrim("color")        = '';

UPDATE "Customer" SET "secondaryPhone" = NULL WHERE btrim("secondaryPhone") = '';
UPDATE "Customer" SET "city"           = NULL WHERE btrim("city")           = '';
UPDATE "Customer" SET "address"        = NULL WHERE btrim("address")        = '';
UPDATE "Customer" SET "notes"          = NULL WHERE btrim("notes")          = '';
UPDATE "Customer" SET "taxId"          = NULL WHERE btrim("taxId")          = '';
