# NB-4: Pay a Payee

## User Story

As a **customer**  
I want **to send payments to my saved payees**  
So that **I can pay external recipients without entering their IBAN each time**

## Acceptance Criteria

1. Customer can access the payment form
2. Customer must select a source account (required)
3. Customer must select a payee from their saved list (required)
4. Customer must enter payment amount (required)
5. All amount rules from NB-2 apply (minimum, decimals, overdraft, daily limit)
6. Customer receives a confirmation screen before submitting payment
7. Confirmation screen displays payee name, IBAN (masked), and amount
8. Customer must explicitly confirm the payment
9. Customer can cancel and return to edit the payment
10. On confirmation submit, payment is processed and account debited
11. Payment appears in transaction history
12. Customer receives success message
13. Only one payment per submission (no duplicate processing on retry)

## Technical Notes

- Payment confirmation is a mandatory step (2-step process)
- Confirmation data must be validated on final submission (not just at confirmation step)
- Currency display and storage rules match NB-2
- Each payment is a unique transaction record
- IBAN can be displayed masked for security (e.g., DK50...6243)
- Payment description (optional) can be added
