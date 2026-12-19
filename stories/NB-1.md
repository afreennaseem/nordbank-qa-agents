# NB-1: Login with Lockout Protection

## User Story

As a **customer**  
I want **my account to be locked after 3 failed login attempts**  
So that **unauthorized users cannot repeatedly guess my password**

## Acceptance Criteria

1. Customer can login with correct email and password
2. Failed login with incorrect password shows error message
3. After 1 failed attempt, customer can still login normally
4. After 2 failed attempts, customer can still login normally
5. After 3 failed attempts, account is locked and login is blocked
6. Locked account displays message indicating lock duration
7. Lock duration is 15 minutes from the time of the 3rd failed attempt
8. After 15 minutes, customer can login normally again
9. Lock is cleared immediately upon successful login
10. Each customer's failed attempts are tracked independently

## Technical Notes

- Locked state includes both the lock flag and the lock expiry timestamp
- Lock resets automatically when the time expires OR when login succeeds
- Error messages distinguish between "account locked" and "invalid credentials"
