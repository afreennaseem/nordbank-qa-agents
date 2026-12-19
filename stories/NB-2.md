# NB-2: Internal Transfer

## User Story

As a **customer**  
I want **to transfer money between my own accounts**  
So that **I can manage my finances across multiple account types**

## Acceptance Criteria

1. Customer can view a list of their own accounts
2. Customer can select a source account and destination account
3. Source and destination accounts must be different
4. Customer can enter an amount in Danish currency format (e.g., 1.234,56 kr)
5. Amount must be greater than 0
6. Amount must have maximum 2 decimal places (øre precision)
7. Amount cannot exceed the available balance in source account
8. Transfers are subject to a daily limit of 50.000 kr per account per day
9. If transfer would exceed the daily limit, operation is rejected with clear error message
10. On successful transfer, both accounts are updated immediately
11. Transfer description (optional) can be added
12. Customer receives success confirmation
13. Transfer appears in transaction history

## Technical Notes

- Amounts are stored internally as integer øre (1 kr = 100 øre)
- Daily limit applies per source account (not per customer)
- Transaction records include timestamp, from/to accounts, and amount
- Display currency in Danish format: 1.234,56 kr (dot for thousands, comma for decimals)
