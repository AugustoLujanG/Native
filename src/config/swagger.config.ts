export const swaggerConfig = {
    title: process.env.SERVICE_NAME,
    description: `The ${process.env.SERVICE_NAME} API description

    All endpoints that allow filtering support the following operators: fieldName_operator=value

        Available operators:
        - _eq: Equals (default when no operator specified)
        - _gt: Greater than
        - _gte: Greater than or equal
        - _lt: Less than
        - _lte: Less than or equal
        - _ne: Not equal
        - _in: In array (comma-separated)
        - _like: Case-sensitive partial match
        - _ilike: Case-insensitive partial match

        Examples:
        - createdAt_lt=2024-03-19          → Find profiles created before date
        - status_eq=PRELOAD                → Find profiles with PRELOAD status
        - phoneNumber_in=123,456           → Find profiles with these phone numbers
        - mail_like=@gmail.com             → Find profiles whose mail contains '@gmail.com' (case-sensitive)
        - firstName_ilike=juan             → Find profiles whose first name contains 'juan' (case-insensitive)

        Notes:
        - All field names must use camelCase (e.g. createdAt, phoneNumber).
        - For relationships, use dot notation (e.g. accounts.provider.name_ilike=COMAFI).
        - The _like and _ilike operators perform substring searches:
        - _like matches with exact case.
        - _ilike matches ignoring case.`,
    version: "1.0",
};
