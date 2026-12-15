// Supabase's error messages are written for developers.
// These are the ones students will actually see.
const MESSAGES = {
  invalid_credentials: "That email and password don't match. Try again?",
  email_not_confirmed:
    'Please confirm your email first. Look for the link in your inbox.',
  user_already_exists:
    'There is already an account with this email. Try logging in instead.',
  weak_password: 'That password is too easy to guess. Try a longer one.',
  over_email_send_rate_limit:
    'Too many emails have been sent for now. Please try again in an hour.',
  over_request_rate_limit:
    'Too many attempts in a short time. Wait a minute and try again.',
  email_address_not_authorized:
    "Bloomodoro can't send emails to this address yet while it's being tested.",
}

export function friendlyAuthError(error) {
  if (error?.code && MESSAGES[error.code]) return MESSAGES[error.code]
  if (error?.name === 'AuthRetryableFetchError') {
    return "Can't reach Bloomodoro right now. Check your internet connection."
  }
  return error?.message ?? 'Something went wrong. Please try again.'
}
