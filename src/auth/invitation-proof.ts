/**
 * Header the sign-up form sends with the sign-up key from the invitation email. A password
 * sign-up (other than an allowlisted email) has to carry it. The key travels only in the
 * emailed link and is stored hashed, so the inviter — who does see the batch id — can't
 * register the invitee's address with a password of their own (see `user.create.before`).
 */
export const INVITATION_HEADER = "x-sancle-invitation";
