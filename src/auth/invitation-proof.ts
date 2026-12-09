/**
 * Header the sign-up form sends with the invitation id from the email link. A password
 * sign-up has to carry it: the id only reaches the invitee's mailbox, so it proves the person
 * choosing the password can read that mailbox (see `user.create.before` in auth.ts).
 */
export const INVITATION_HEADER = "x-sancle-invitation";
