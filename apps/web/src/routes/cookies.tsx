import React from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { LanguageSwitcher, useI18n } from '@/i18n';

export const Route = createFileRoute('/cookies')({
  component: CookiesPage,
});

function CookiesPage() {
  const { t, tr } = useI18n();

  return (
    <div className="min-h-screen bg-primary text-main flex justify-center p-6">
      <div className="w-full max-w-[1600px] bg-[#0B1E33] border border-divider rounded-2xl p-6 md:p-10 shadow-2xl">
        <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-muted hover:text-[#24C4E8] transition-colors text-sm"
            >
              ← {t('legal.back')}
            </Link>
            <h1 className="text-2xl font-bold text-main">{t('legal.cookiesTitle')}</h1>
          </div>
          <LanguageSwitcher variant="compact" />
        </div>

        <div className="space-y-4 text-sm text-main leading-relaxed">
          <p className="text-muted">{t('legal.effectiveDate')}</p>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('1. What Are Cookies', '1. Что такое файлы cookie')}
            </h2>
            <p>
              {tr(
                '1.1. Cookies are small text files stored on your device when you visit the MyScreener web application (hereinafter the "Service"). They help the Service recognize your device, remember your preferences, and improve your user experience.',
                '1.1. Файлы cookie — это небольшие текстовые файлы, сохраняемые на вашем устройстве при посещении веб-приложения MyScreener (далее — «Сервис»). Они помогают Сервису распознавать ваше устройство, запоминать выбранные настройки и повышать удобство использования.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('2. Types of Cookies We Use', '2. Какие типы файлов cookie мы используем')}
            </h2>

            <h3 className="text-base font-semibold text-[#24C4E8] mt-4">
              {tr('2.1. Strictly Necessary Cookies', '2.1. Строго необходимые файлы cookie')}
            </h3>
            <p>
              {tr(
                'These cookies are essential for the core functionality of the Service, such as authentication and security. They cannot be disabled.',
                'Эти файлы cookie необходимы для базовой работы Сервиса, включая аутентификацию и обеспечение безопасности. Их нельзя отключить.',
              )}
            </p>

            <h3 className="text-base font-semibold text-[#24C4E8] mt-4">
              {tr('2.2. Functional Cookies', '2.2. Функциональные файлы cookie')}
            </h3>
            <p>
              {tr(
                'These cookies remember your preferences and enhance your user experience.',
                'Эти файлы cookie запоминают ваши предпочтения (например, язык интерфейса) и повышают удобство работы с Сервисом.',
              )}
            </p>

            <h3 className="text-base font-semibold text-[#24C4E8] mt-4">
              {tr('2.3. Analytics Cookies', '2.3. Аналитические файлы cookie')}
            </h3>
            <p>
              {tr(
                'These cookies help us understand how users interact with the Service by analyzing traffic and usage statistics.',
                'Эти файлы cookie помогают нам понимать, как пользователи взаимодействуют с Сервисом, посредством анализа статистики посещений.',
              )}
            </p>

            <h3 className="text-base font-semibold text-[#24C4E8] mt-4">
              {tr('2.4. Advertising Cookies', '2.4. Рекламные файлы cookie')}
            </h3>
            <p>
              {tr(
                'These cookies are used to display advertisements relevant to your interests.',
                'Эти файлы cookie используются для показа рекламы, соответствующей вашим интересам.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('3. How to Manage Cookies', '3. Как управлять файлами cookie')}
            </h2>
            <p>
              {tr(
                '3.1. You can manage or delete cookies through your browser settings.',
                '3.1. Вы можете управлять файлами cookie или удалить их в настройках вашего браузера.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '3.2. Disabling strictly necessary cookies may cause certain features of the Service to stop functioning properly.',
                '3.2. Отключение строго необходимых файлов cookie может привести к некорректной работе отдельных функций Сервиса.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('4. Third-Party Cookies', '4. Сторонние файлы cookie')}
            </h2>
            <p>
              {tr(
                '4.1. The Service may use third-party services (such as analytics tools) that place their own cookies. Such cookies are governed by the respective privacy policies of those third parties.',
                '4.1. Сервис может использовать сторонние сервисы (например, инструменты аналитики), которые устанавливают собственные файлы cookie. Использование таких файлов регулируется политиками соответствующих третьих лиц.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('5. Changes to This Policy', '5. Изменения в настоящей Политике')}
            </h2>
            <p>
              {tr(
                '5.1. We may update this Policy at any time by publishing the revised version with a new effective date.',
                '5.1. Мы вправе обновлять настоящую Политику в любое время путём публикации обновлённой редакции с новой датой вступления в силу.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('6. Contact Information', '6. Контактная информация')}
            </h2>
            <p>
              {tr(
                'If you have any questions regarding this Cookie Policy, please contact us at:',
                'По всем вопросам, касающимся настоящей Политики использования файлов cookie, обращайтесь по адресу:',
              )}
              <br />
              <a
                href="mailto:support@myscreener.com"
                className="text-[#24C4E8] hover:underline font-medium"
              >
                support@myscreener.com
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
