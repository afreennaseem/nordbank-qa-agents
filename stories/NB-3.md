# NB-3: Add Payee

## User Story

As a **customer**  
I want **to add external payees (recipients) to my payee list**  
So that **I can pay them without re-entering their details each time**

## Acceptance Criteria

1. Customer can access the Add Payee form
2. Customer must enter payee name (required)
3. Customer must enter payee IBAN (required)
4. IBAN must be in Danish format: DK followed by exactly 16 digits
5. IBAN checksum validation must pass (mod-97 algorithm)
6. Payee name can be up to 255 characters
7. IBAN is normalized to uppercase
8. Duplicate IBANs for the same customer are rejected with error message
9. On success, payee is added to customer's payee list
10. Customer can view all their payees in a list
11. Each payee shows name and masked IBAN for verification
12. Customer can delete payees from their list

## Technical Notes

- IBAN validation includes both format and checksum verification
- Format: DK + 16 numeric digits = 18 characters total
- Checksum algorithm: IBAN mod 97 must equal 1
- Duplicate check is per customer (different customers can have same IBAN)
- Payees are stored in normalized form (uppercase)
- IBAN can be displayed masked for security (e.g., DK50...6243)
