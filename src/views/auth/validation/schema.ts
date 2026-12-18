import { object, string, ref as yupRef } from 'yup';
import { t } from '@/i18n';

// Messages are functions so they follow the language in use when a form is checked.
const email = () => string()
  .email(() => t('auth.validation.emailInvalid'))
  .required(() => t('auth.validation.emailRequired'));

export const signupSchema = object({
  first_name: string().required(() => t('auth.validation.firstNameRequired')).max(50, () => t('auth.validation.nameMax')),
  last_name: string().required(() => t('auth.validation.lastNameRequired')).max(50, () => t('auth.validation.nameMax')),
  email: email(),
  password: string()
    .min(8, () => t('auth.validation.passwordMin'))
    .required(() => t('auth.validation.passwordRequired'))
    .matches(/[A-Z]/, () => t('auth.validation.passwordUpper'))
    .matches(/[a-z]/, () => t('auth.validation.passwordLower'))
    .matches(/\d/, () => t('auth.validation.passwordNumber'))
    .matches(/[@$!%*?&]/, () => t('auth.validation.passwordSpecial')),
  agreed: string()
    .oneOf(['true'], () => t('auth.validation.agree'))
    .required(() => t('auth.validation.agree')),
});

export const signinSchema = object({
  email: email(),
  password: string().required(() => t('auth.validation.passwordRequired')),
});

export const resetPasswordSchema = object({
  email: email(),
  token: string().required(() => t('auth.validation.codeRequired')),
  password: string()
    .min(8, () => t('auth.validation.passwordMin'))
    .required(() => t('auth.validation.passwordRequired')),
  password_confirmation: string()
    .oneOf([yupRef('password')], () => t('auth.validation.passwordMatch'))
    .required(() => t('auth.validation.passwordConfirm')),
});
