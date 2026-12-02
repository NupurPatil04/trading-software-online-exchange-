import { Amplify } from 'aws-amplify';
import {
  confirmSignUp,
  fetchAuthSession,
  getCurrentUser,
  signIn,
  signOut,
  signUp,
} from 'aws-amplify/auth';
import type { AuthUser } from '../types/auction';

const userPoolId = import.meta.env.VITE_COGNITO_USER_POOL_ID;
const userPoolClientId = import.meta.env.VITE_COGNITO_CLIENT_ID;

export const isAuthConfigured = Boolean(userPoolId && userPoolClientId);

if (userPoolId && userPoolClientId) {
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId,
        userPoolClientId,
        loginWith: {
          email: true,
        },
      },
    },
  });
}

export async function getAuthenticatedUser(): Promise<AuthUser | null> {
  if (!isAuthConfigured) return null;

  try {
    const user = await getCurrentUser();
    const session = await fetchAuthSession();
    const payload = session.tokens?.idToken?.payload ?? {};
    const rawGroups = payload['cognito:groups'];
    const groups = Array.isArray(rawGroups) ? rawGroups : [];

    return {
      id: typeof payload.sub === 'string' ? payload.sub : user.userId,
      email:
        typeof payload.email === 'string'
          ? payload.email
          : user.signInDetails?.loginId ?? user.username,
      isOrganizer: groups.includes('organizers'),
    };
  } catch {
    return null;
  }
}

export async function getIdToken(): Promise<string> {
  const session = await fetchAuthSession();
  const token = session.tokens?.idToken?.toString();
  if (!token) {
    throw new Error('Authentication session expired. Please sign in again.');
  }
  return token;
}

export async function loginWithEmail(email: string, password: string): Promise<AuthUser | null> {
  const result = await signIn({ username: email.trim(), password });
  if (!result.isSignedIn) {
    throw new Error(`Additional sign-in step required: ${result.nextStep.signInStep}`);
  }
  return getAuthenticatedUser();
}

export async function registerWithEmail(email: string, password: string) {
  return signUp({
    username: email.trim(),
    password,
    options: {
      userAttributes: {
        email: email.trim(),
      },
    },
  });
}

export async function verifyEmailCode(email: string, code: string) {
  return confirmSignUp({
    username: email.trim(),
    confirmationCode: code.trim(),
  });
}

export async function logoutUser(): Promise<void> {
  await signOut();
}

