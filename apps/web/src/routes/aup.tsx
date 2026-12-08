import React from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { LanguageSwitcher, useI18n } from '@/i18n';

export const Route = createFileRoute('/aup')({
  component: AupPage,
});

function AupPage() {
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
            <h1 className="text-2xl font-bold text-main">{t('legal.aupTitle')}</h1>
          </div>
          <LanguageSwitcher variant="compact" />
        </div>

        <div className="space-y-4 text-sm text-main leading-relaxed">
          <p className="text-muted">{t('legal.effectiveDate')}</p>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('1. Introduction', '1. Введение')}
            </h2>
            <p>
              {tr(
                '1.1. This Acceptable Use Policy (hereinafter the "Policy") defines permitted and prohibited uses of the MyScreener web application (hereinafter the "Service").',
                '1.1. Настоящая Политика допустимого использования (далее — «Политика») определяет допустимые и запрещённые способы использования веб-приложения MyScreener (далее — «Сервис»).',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '1.2. This Policy forms an integral part of the Terms of Service. Any violation of this Policy constitutes a violation of the Terms of Service.',
                '1.2. Настоящая Политика является неотъемлемой частью Условий использования. Нарушение настоящей Политики считается нарушением Условий использования.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('2. General Rules', '2. Общие правила')}
            </h2>
            <p>
              {tr(
                '2.1. You must use the Service solely for lawful purposes.',
                '2.1. Вы обязаны использовать Сервис исключительно в законных целях.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '2.2. You must respect the rights, privacy, and security of other users.',
                '2.2. Вы обязаны уважать права, конфиденциальность и безопасность других пользователей.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '2.3. You must not interfere with the normal operation of the Service.',
                '2.3. Вы обязаны не препятствовать нормальному функционированию Сервиса.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('3. List of Prohibited Activities', '3. Перечень запрещённых действий')}
            </h2>

            <h3 className="text-base font-semibold text-[#24C4E8] mt-4">
              {tr('3.1. Unauthorized Access', '3.1. Несанкционированный доступ')}
            </h3>
            <p>{tr('You are prohibited from:', 'Запрещается:')}</p>
            <ul className="list-disc list-inside pl-4 space-y-1">
              <li>
                {tr(
                  'attempting to access systems or data you are not authorized to access;',
                  'предпринимать попытки доступа к системам или данным, на доступ к которым у вас нет полномочий;',
                )}
              </li>
              <li>
                {tr(
                  'bypassing authentication or access control mechanisms;',
                  'обходить механизмы аутентификации или контроля доступа;',
                )}
              </li>
              <li>
                {tr(
                  'using another user’s credentials without permission.',
                  'использовать учётные данные других пользователей без их разрешения.',
                )}
              </li>
            </ul>

            <h3 className="text-base font-semibold text-[#24C4E8] mt-4">
              {tr('3.2. Bots and Automated Scripts', '3.2. Боты и автоматизированные скрипты')}
            </h3>
            <p>
              {tr(
                'Running bots, automated scripts, or other automated software that interacts with the Service without prior written authorization is prohibited.',
                'Запрещается запускать ботов, автоматизированные скрипты или иное программное обеспечение для взаимодействия с Сервисом без предварительного письменного разрешения.',
              )}
            </p>

            <h3 className="text-base font-semibold text-[#24C4E8] mt-4">
              {tr('3.3. Mass Data Collection', '3.3. Массовый сбор данных')}
            </h3>
            <p>
              {tr(
                'Mass collection of data from the Service via scraping, crawling, or other automated means, as well as unauthorized reproduction or distribution of Service content, is prohibited.',
                'Запрещается массовый сбор данных Сервиса с помощью scraping, crawling или иных автоматизированных средств, а также воспроизведение или распространение контента Сервиса без разрешения.',
              )}
            </p>

            <h3 className="text-base font-semibold text-[#24C4E8] mt-4">
              {tr('3.4. Attempts to Disrupt the Service', '3.4. Попытки нарушения работы Сервиса')}
            </h3>
            <p>{tr('You are prohibited from:', 'Запрещается:')}</p>
            <ul className="list-disc list-inside pl-4 space-y-1">
              <li>
                {tr(
                  'conducting server overload (DDoS) or similar attacks;',
                  'проводить атаки, направленные на перегрузку серверов (DDoS) и аналогичные атаки;',
                )}
              </li>
              <li>
                {tr(
                  'disrupting the normal operation of the Service, servers, or network;',
                  'нарушать нормальную работу Сервиса, серверов или сетевой инфраструктуры;',
                )}
              </li>
              <li>
                {tr(
                  'conducting brute-force password attacks.',
                  'осуществлять атаки методом подбора паролей (brute force).',
                )}
              </li>
            </ul>

            <h3 className="text-base font-semibold text-[#24C4E8] mt-4">
              {tr('3.5. Distribution of Malicious Code', '3.5. Распространение вредоносного кода')}
            </h3>
            <p>
              {tr(
                'Uploading or distributing viruses, worms, Trojan horses, or other malicious code is prohibited.',
                'Запрещается размещение или распространение вирусов, сетевых червей, троянских программ или иного вредоносного кода.',
              )}
            </p>

            <h3 className="text-base font-semibold text-[#24C4E8] mt-4">
              {tr('3.6. Content Abuse', '3.6. Злоупотребление контентом')}
            </h3>
            <p>{tr('You are prohibited from:', 'Запрещается:')}</p>
            <ul className="list-disc list-inside pl-4 space-y-1">
              <li>
                {tr(
                  'posting unlawful, defamatory, offensive, threatening, or discriminatory content;',
                  'размещать незаконный, клеветнический, оскорбительный, угрожающий или дискриминационный контент;',
                )}
              </li>
              <li>
                {tr(
                  'infringing the intellectual property rights of others;',
                  'нарушать права интеллектуальной собственности третьих лиц;',
                )}
              </li>
              <li>
                {tr(
                  'engaging in fraudulent or misleading activities.',
                  'осуществлять мошеннические или вводящие в заблуждение действия.',
                )}
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('4. Consequences', '4. Последствия нарушений')}
            </h2>
            <p>
              {tr(
                '4.1. In the event of a violation of this Policy, we may take the following measures:',
                '4.1. В случае нарушения настоящей Политики мы можем применить следующие меры:',
              )}
            </p>
            <ul className="list-disc list-inside pl-4 space-y-1">
              <li>{tr('issuing a warning;', 'вынесение предупреждения;')}</li>
              <li>
                {tr(
                  'temporarily suspending access;',
                  'временная блокировка доступа;',
                )}
              </li>
              <li>
                {tr(
                  'permanently terminating the account without prior notice.',
                  'бессрочное прекращение действия учётной записи без предварительного предупреждения.',
                )}
              </li>
            </ul>
            <p className="mt-2">
              {tr(
                '4.2. In cases of severe violations—including unauthorized access attempts, brute-force attacks, mass data collection, attempts to disrupt the Service, or distribution of malicious code—we reserve the right to immediately terminate your access without prior notice.',
                '4.2. В случае грубых нарушений — включая попытки несанкционированного доступа, атаки brute force, массовый сбор данных, попытки нарушения работы Сервиса или распространение вредоносного кода — мы вправе немедленно и без предупреждения прекратить ваш доступ.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr(
                '5. Logging of Violations and Evidence Retention',
                '5. Фиксация нарушений и хранение доказательств',
              )}
            </h2>
            <p>
              {tr(
                '5.1. We reserve the right to record and retain all evidence related to violations of this Policy, including IP addresses, timestamps, logs, and technical data.',
                '5.1. Мы вправе фиксировать и сохранять все доказательства, связанные с нарушениями настоящей Политики, включая IP-адреса, временные метки, журналы событий и технические данные.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '5.2. Such evidence may be used in legal proceedings or provided to law enforcement authorities.',
                '5.2. Указанные доказательства могут быть использованы для защиты прав в судебном порядке или переданы правоохранительным органам.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('6. Appeal Process', '6. Порядок обжалования')}
            </h2>
            <p>
              {tr(
                '6.1. If you believe your access was terminated or suspended in error, you may submit an appeal using the contact details in Section 7 of this Policy.',
                '6.1. Если вы считаете, что ваш доступ был прекращён или заблокирован ошибочно, вы можете подать обращение на пересмотр решения, воспользовавшись контактными данными из раздела 7 настоящей Политики.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '6.2. We will review your appeal within a reasonable timeframe and provide a response.',
                '6.2. Мы рассмотрим ваше обращение в разумный срок и предоставим ответ.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('7. Contact Information', '7. Контактная информация')}
            </h2>
            <p>
              {tr(
                'If you have any questions regarding this Policy, please contact us at:',
                'По всем вопросам, касающимся настоящей Политики, обращайтесь по адресу:',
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
