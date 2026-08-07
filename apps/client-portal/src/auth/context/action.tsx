import type {
  SignUpInput,
  SignInInput,
  ConfirmSignUpInput,
  ResetPasswordInput,
  ResendSignUpCodeInput,
  ConfirmResetPasswordInput,
} from 'aws-amplify/auth';

import {
  confirmSignIn,
  signIn as _signIn,
  signUp as _signUp,
  signOut as _signOut,
  confirmSignUp as _confirmSignUp,
  resetPassword as _resetPassword,
  resendSignUpCode as _resendSignUpCode,
  confirmResetPassword as _confirmResetPassword,
} from 'aws-amplify/auth';

import { getErrorMessage } from '../utils';

// ----------------------------------------------------------------------

export type SignInParams = SignInInput;

export type SignUpParams = SignUpInput & {
  firstName: string;
  lastName: string;
  companyName?: string;
  companyType?: string;
  fein?: string;
  roleId?: number;
  middleName?: string;
};

export type ResendSignUpCodeParams = ResendSignUpCodeInput;

export type ConfirmSignUpParams = ConfirmSignUpInput;

export type ResetPasswordParams = ResetPasswordInput;

export type ConfirmResetPasswordParams = ConfirmResetPasswordInput;

/** **************************************
 * Sign in
 *************************************** */
export const signInWithPassword = async ({ username, password }: SignInParams): Promise<void> => {
  await _signIn({ username, password });
};

export const handleSignIn = async (username: string, password: string) => {
  try {
    const result = await _signIn({ username, password });

    if (result.nextStep?.signInStep === 'CONFIRM_SIGN_IN_WITH_NEW_PASSWORD_REQUIRED') {
      return { status: 'NEW_PASSWORD_REQUIRED', result };
    }

    return { status: 'SIGNED_IN' };
  } catch (error) {
    const errorMsg = getErrorMessage(error);
    console.error('Login error:', error);
    return { status: 'ERROR', error: errorMsg };
  }
};

export const handleCompleteNewPassword = async (newPassword: string) => {
  try {
    const result = await confirmSignIn({ challengeResponse: newPassword });
    return { status: 'SIGNED_IN', result };
  } catch (error) {
    console.error('Password update error:', error);
    return { status: 'ERROR', error };
  }
};

/** **************************************
 * Sign up
 *************************************** */
export const signUp = async ({
  username,
  password,
  firstName,
  lastName,
  companyName = '',
  companyType = '',
  fein: _fein = '',
  roleId,
}: SignUpParams): Promise<void> => {
  await _signUp({
    username,
    password,
    options: {
      userAttributes: {
        email: username,
        given_name: firstName,
        family_name: lastName,
        'custom:entity_name': companyName,
        'custom:entity_type': companyType,
        'custom:role_id': roleId ? String(roleId) : '',
        // 'custom:fein': fein,
      },
    },
  });
};

/** **************************************
 * Confirm sign up
 *************************************** */
export const confirmSignUp = async ({
  username,
  confirmationCode,
}: ConfirmSignUpParams): Promise<void> => {
  await _confirmSignUp({ username, confirmationCode });
};

/** **************************************
 * Resend code sign up
 *************************************** */
export const resendSignUpCode = async ({ username }: ResendSignUpCodeParams): Promise<void> => {
  await _resendSignUpCode({ username });
};

/** **************************************
 * Sign out
 *************************************** */
export const signOut = async (): Promise<void> => {
  await _signOut();
};

/** **************************************
 * Reset password
 *************************************** */
export const resetPassword = async ({ username }: ResetPasswordParams): Promise<void> => {
  await _resetPassword({ username });
};

/** **************************************
 * Update password
 *************************************** */
export const updatePassword = async ({
  username,
  confirmationCode,
  newPassword,
}: ConfirmResetPasswordParams): Promise<void> => {
  await _confirmResetPassword({ username, confirmationCode, newPassword });
};
