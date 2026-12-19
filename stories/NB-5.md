# NB-5: Transaction History

## User Story

As a **customer**  
I want **to view my transaction history with filtering options**  
So that **I can track my account activity and find specific transactions**

## Acceptance Criteria

1. Customer can access their transaction history
2. Transactions are displayed in reverse chronological order (newest first)
3. Each transaction shows: date, type, description, and amount
4. Transaction type is displayed clearly (transfer, payment, etc.)
5. For transfers, source and destination account types are shown
6. For payments, payee IBAN is shown
7. Customer can filter transactions by date range
8. Date filter has optional "from date" field
9. Date filter has optional "to date" field
10. Transactions are shown for all customer accounts combined
11. Internal transfers appear in the history of both involved accounts
12. Customer can clear filters to view all transactions
13. Empty result shows appropriate message when no transactions match criteria

## Technical Notes

- Newest transactions appear first (descending by created_at timestamp)
- Transfer transactions include both "from account" and "to account" in the display
- A transfer between customer's own accounts appears as one transaction visible to both accounts
- Date filtering is inclusive (includes transactions on the from/to dates)
- Amounts are displayed in Danish format (1.234,56 kr)
- Description can be empty (shown as "-")
- System tracks transaction created_at timestamp for ordering and filtering
