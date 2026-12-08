export const authAndLegalEn = {
  'auth.login.tagline': 'Intelligence, made visible.',
  'auth.login.subtitle':
    'Real-time multi-exchange order book screener and institutional liquidity wall alerts.',
  'auth.login.valuesPill': 'Precision · Data · Analytics · Trust',
  'auth.login.signInDivider': 'Sign in',
  'auth.login.continueWithGoogle': 'Continue with Google',
  'auth.login.signingIn': 'Signing you in…',
  'auth.login.legalPrefix': 'By continuing, you agree to our',
  'auth.login.legalAnd': 'and',
  'auth.login.accountAutoCreated': 'Your account is created automatically on first sign-in.',
  'auth.login.errSignInFailed': 'Google sign-in failed. Please try again.',
  'auth.login.errNotConfigured':
    'Google sign-in is not configured yet. Please set GOOGLE_CLIENT_ID in the server .env file.',
  'auth.login.errInitFailed': 'Failed to initialize Google sign-in.',
  'auth.login.errScriptLoadFailed': 'Failed to load Google Sign-In script.',

  'auth.admin.title': 'Administrator Access',
  'auth.admin.subtitle':
    'Restricted area. Sign in with an administrator account to manage the platform.',
  'auth.admin.divider': 'Admin sign in',
  'auth.admin.emailLabel': 'Email',
  'auth.admin.passwordLabel': 'Password',
  'auth.admin.signIn': 'Sign in',
  'auth.admin.signingIn': 'Signing in…',
  'auth.admin.footerNote': 'Administrator accounts are provisioned via server configuration.',
  'auth.admin.errNoAdminAccess': 'This account does not have administrator access.',
  'auth.admin.errSignInFailed': 'Sign-in failed. Please try again.',

  'legal.back': 'Back',
  'legal.effectiveDate': 'Effective Date: September 4, 2026',
  'legal.termsTitle': 'Terms of Service',
  'legal.privacyTitle': 'Privacy Policy',
  'legal.cookiesTitle': 'Cookie Policy',
  'legal.aupTitle': 'Acceptable Use Policy',

  'boundary.loading': 'Loading',
  'boundary.loadingData': 'Loading data',
  'boundary.errorTitle': 'Something went wrong',
  'boundary.errorFallback': 'An unexpected error occurred while rendering this view.',
  'boundary.tryAgain': 'Try again',
  'boundary.backToScreener': 'Back to Screener',
  'boundary.globalErrorTitle': 'Application error',
  'boundary.globalErrorFallback': 'A critical error occurred. Please reload the application.',
  'boundary.reload': 'Reload',
  'boundary.notFoundTitle': 'Page not found',
  'boundary.notFoundDesc': "The page you are looking for doesn't exist or has been moved.",
} as const;

export const authAndLegalRu: Record<keyof typeof authAndLegalEn, string> = {
  'auth.login.tagline': 'Аналитика, ставшая наглядной.',
  'auth.login.subtitle':
    'Мультибиржевой скринер стакана ордеров в реальном времени и уведомления об институциональных стенах ликвидности.',
  'auth.login.valuesPill': 'Точность · Данные · Аналитика · Надёжность',
  'auth.login.signInDivider': 'Вход',
  'auth.login.continueWithGoogle': 'Войти через Google',
  'auth.login.signingIn': 'Выполняется вход…',
  'auth.login.legalPrefix': 'Продолжая, вы принимаете наши',
  'auth.login.legalAnd': 'и',
  'auth.login.accountAutoCreated':
    'Учётная запись создаётся автоматически при первом входе.',
  'auth.login.errSignInFailed': 'Не удалось войти через Google. Попробуйте ещё раз.',
  'auth.login.errNotConfigured':
    'Вход через Google ещё не настроен. Укажите GOOGLE_CLIENT_ID в файле .env на сервере.',
  'auth.login.errInitFailed': 'Не удалось инициализировать вход через Google.',
  'auth.login.errScriptLoadFailed': 'Не удалось загрузить скрипт Google Sign-In.',

  'auth.admin.title': 'Доступ администратора',
  'auth.admin.subtitle':
    'Закрытая зона. Войдите с учётной записью администратора для управления платформой.',
  'auth.admin.divider': 'Вход для администратора',
  'auth.admin.emailLabel': 'Эл. почта',
  'auth.admin.passwordLabel': 'Пароль',
  'auth.admin.signIn': 'Войти',
  'auth.admin.signingIn': 'Выполняется вход…',
  'auth.admin.footerNote':
    'Учётные записи администраторов создаются через конфигурацию сервера.',
  'auth.admin.errNoAdminAccess': 'У этой учётной записи нет прав администратора.',
  'auth.admin.errSignInFailed': 'Не удалось войти. Попробуйте ещё раз.',

  'legal.back': 'Назад',
  'legal.effectiveDate': 'Дата вступления в силу: 4 сентября 2026 г.',
  'legal.termsTitle': 'Условия использования',
  'legal.privacyTitle': 'Политика конфиденциальности',
  'legal.cookiesTitle': 'Политика использования файлов cookie',
  'legal.aupTitle': 'Политика допустимого использования',

  'boundary.loading': 'Загрузка',
  'boundary.loadingData': 'Загрузка данных',
  'boundary.errorTitle': 'Что-то пошло не так',
  'boundary.errorFallback': 'При отображении страницы произошла непредвиденная ошибка.',
  'boundary.tryAgain': 'Повторить попытку',
  'boundary.backToScreener': 'Вернуться в скринер',
  'boundary.globalErrorTitle': 'Ошибка приложения',
  'boundary.globalErrorFallback':
    'Произошла критическая ошибка. Пожалуйста, перезагрузите приложение.',
  'boundary.reload': 'Перезагрузить',
  'boundary.notFoundTitle': 'Страница не найдена',
  'boundary.notFoundDesc': 'Запрашиваемая страница не существует или была перемещена.',
};
