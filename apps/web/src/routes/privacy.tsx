import React from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { LanguageSwitcher, useI18n } from '@/i18n';

export const Route = createFileRoute('/privacy')({
  component: PrivacyPage,
});

function PrivacyPage() {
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
            <h1 className="text-2xl font-bold text-main">{t('legal.privacyTitle')}</h1>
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
                '1.1. This Privacy Policy describes how MyScreener (hereinafter "we", "our") collects, uses, stores, and protects your personal data when you use the MyScreener web application (hereinafter the "Service").',
                '1.1. Настоящая Политика конфиденциальности описывает, как MyScreener (далее — «мы», «наш») собирает, использует, хранит и защищает ваши персональные данные при использовании веб-приложения MyScreener (далее — «Сервис»).',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '1.2. We value your privacy and are committed to protecting your personal data in accordance with the legislation of the Republic of Armenia, including the Law on Protection of Personal Data, and, where applicable, the EU General Data Protection Regulation (GDPR).',
                '1.2. Мы ценим вашу конфиденциальность и обязуемся защищать ваши персональные данные в соответствии с законодательством Республики Армения, включая Закон «О защите персональных данных», а также, в применимых случаях, Общим регламентом ЕС по защите данных (GDPR).',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '1.3. The Service processes personal data but is not a banking or financial service.',
                '1.3. Сервис обрабатывает персональные данные, однако не является банковской или финансовой услугой.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('2. Data We Collect', '2. Какие данные мы собираем')}
            </h2>
            <p>
              {tr(
                'We may collect the following categories of data:',
                'Мы можем собирать следующие категории данных:',
              )}
            </p>
            <ul className="list-disc list-inside pl-4 space-y-1">
              <li>
                <strong>{tr('Identification data:', 'Идентификационные данные:')}</strong>{' '}
                {tr(
                  'first name, last name, email address, phone number;',
                  'имя, фамилия, адрес электронной почты, номер телефона;',
                )}
              </li>
              <li>
                <strong>{tr('Account data:', 'Данные учётной записи:')}</strong>{' '}
                {tr(
                  'username, password (encrypted), account settings;',
                  'имя пользователя, пароль (в зашифрованном виде), настройки учётной записи;',
                )}
              </li>
              <li>
                <strong>{tr('Technical data:', 'Технические данные:')}</strong>{' '}
                {tr(
                  'IP address, browser type, device information, operating system, access timestamps;',
                  'IP-адрес, тип браузера, сведения об устройстве, операционная система, время доступа;',
                )}
              </li>
              <li>
                <strong>{tr('Usage data:', 'Данные об использовании:')}</strong>{' '}
                {tr(
                  'feature usage history, alert configurations, activity logs;',
                  'история использования функций Сервиса, созданные оповещения, журналы действий;',
                )}
              </li>
              <li>
                <strong>
                  {tr('Cookies and similar technologies.', 'Файлы cookie и аналогичные технологии.')}
                </strong>
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('3. How We Use Your Data', '3. Как мы используем данные')}
            </h2>
            <p>{tr('We use your data to:', 'Мы используем ваши данные для:')}</p>
            <ul className="list-disc list-inside pl-4 space-y-1">
              <li>
                {tr(
                  'provide, operate, and improve the Service;',
                  'предоставления, эксплуатации и совершенствования Сервиса;',
                )}
              </li>
              <li>
                {tr(
                  'manage and authenticate your account;',
                  'управления вашей учётной записью и аутентификации;',
                )}
              </li>
              <li>
                {tr(
                  'process payments and manage subscriptions;',
                  'обработки платежей и управления подписками;',
                )}
              </li>
              <li>
                {tr(
                  'respond to your inquiries and provide customer support;',
                  'обработки ваших обращений и предоставления технической поддержки;',
                )}
              </li>
              <li>
                {tr(
                  'ensure the security of the Service and prevent fraud and abuse;',
                  'обеспечения безопасности Сервиса, предотвращения мошенничества и злоупотреблений;',
                )}
              </li>
              <li>
                {tr(
                  'comply with legal obligations.',
                  'исполнения предусмотренных законом обязательств.',
                )}
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('4. Legal Bases for Processing', '4. Правовые основания обработки')}
            </h2>
            <p>
              {tr(
                'We process your personal data on the following legal bases:',
                'Мы обрабатываем ваши персональные данные на следующих правовых основаниях:',
              )}
            </p>
            <ul className="list-disc list-inside pl-4 space-y-1">
              <li>{tr('your consent;', 'ваше согласие;')}</li>
              <li>{tr('performance of a contract;', 'исполнение договора;')}</li>
              <li>{tr('compliance with legal obligations;', 'исполнение юридических обязательств;')}</li>
              <li>
                {tr(
                  'our legitimate interests in securing and improving the Service.',
                  'наши законные интересы по обеспечению безопасности и развитию Сервиса.',
                )}
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('5. Data Retention', '5. Срок хранения данных')}
            </h2>
            <p>
              {tr(
                '5.1. We retain your data for as long as your account remains active and for a reasonable period thereafter to comply with legal obligations or for legitimate business purposes.',
                '5.1. Мы храним ваши данные в течение всего периода активности вашей учётной записи, а также в течение разумного срока после её закрытия для выполнения юридических обязательств или законных деловых целей.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '5.2. Security logs and evidence may be retained for longer periods for legal proceedings or security purposes.',
                '5.2. Журналы безопасности и доказательства могут храниться более длительный срок для целей судебной защиты или обеспечения безопасности.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('6. Sharing Data with Third Parties', '6. Передача данных третьим лицам')}
            </h2>
            <p>
              {tr(
                '6.1. We do not sell your personal data.',
                '6.1. Мы не продаём ваши персональные данные.',
              )}
            </p>
            <p className="mt-2">
              {tr('6.2. We may share data with:', '6.2. Мы можем передавать данные:')}
            </p>
            <ul className="list-disc list-inside pl-4 space-y-1">
              <li>
                {tr(
                  'service providers and contractors (e.g., Stripe for payments, cloud hosting, email delivery);',
                  'сторонним поставщикам услуг и подрядчикам (например, Stripe для обработки платежей, облачному хостингу, сервисам рассылки электронной почты);',
                )}
              </li>
              <li>
                {tr(
                  'law enforcement authorities when required by law or to protect our rights;',
                  'правоохранительным органам в случаях, предусмотренных законом, или для защиты наших прав;',
                )}
              </li>
              <li>
                {tr(
                  'affiliated companies for business operations.',
                  'аффилированным компаниям в рамках ведения хозяйственной деятельности.',
                )}
              </li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('7. Data Security Measures', '7. Меры по защите данных')}
            </h2>
            <p>
              {tr(
                '7.1. We implement industry-standard organizational and technical measures to protect your data from unauthorized access, alteration, disclosure, or destruction, including encryption in transit (TLS/HTTPS) and at rest, access controls, and periodic security reviews.',
                '7.1. Мы применяем соответствующие отраслевым стандартам организационные и технические меры для защиты ваших данных от несанкционированного доступа, изменения, раскрытия или уничтожения, включая шифрование при передаче (TLS/HTTPS) и хранении, контроль доступа и регулярные проверки безопасности.',
              )}
            </p>
            <p className="mt-2">
              {tr(
                '7.2. However, no method of transmission over the Internet is 100% secure.',
                '7.2. Тем не менее ни один способ передачи данных через Интернет не может гарантировать 100% безопасность.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('8. User Rights', '8. Права пользователя')}
            </h2>
            <p>{tr('You have the right to:', 'Вы имеете право на:')}</p>
            <ul className="list-disc list-inside pl-4 space-y-1">
              <li>
                <strong>{tr('Right of access:', 'Право на доступ:')}</strong>{' '}
                {tr(
                  'request a copy of your personal data;',
                  'запросить копию ваших персональных данных;',
                )}
              </li>
              <li>
                <strong>{tr('Right to rectification:', 'Право на исправление:')}</strong>{' '}
                {tr(
                  'request correction of inaccurate data;',
                  'потребовать исправления неточных данных;',
                )}
              </li>
              <li>
                <strong>{tr('Right to erasure:', 'Право на удаление:')}</strong>{' '}
                {tr(
                  'request deletion of your data ("right to be forgotten");',
                  'потребовать удаления ваших данных («право на забвение»);',
                )}
              </li>
              <li>
                <strong>
                  {tr('Right to restriction of processing:', 'Право на ограничение обработки:')}
                </strong>{' '}
                {tr(
                  'restrict how we use your data;',
                  'ограничить способы использования ваших данных;',
                )}
              </li>
              <li>
                <strong>{tr('Right to data portability:', 'Право на переносимость данных:')}</strong>{' '}
                {tr(
                  'receive your data in a structured format;',
                  'получить ваши данные в структурированном формате;',
                )}
              </li>
              <li>
                <strong>{tr('Right to object:', 'Право на возражение:')}</strong>{' '}
                {tr(
                  'object to the processing of your data.',
                  'возразить против обработки ваших данных.',
                )}
              </li>
            </ul>
            <p className="mt-2">
              {tr('To exercise these rights, contact us at ', 'Чтобы воспользоваться этими правами, напишите нам на адрес ')}
              <a
                href="mailto:privacy@myscreener.com"
                className="text-[#24C4E8] hover:underline font-medium"
              >
                privacy@myscreener.com
              </a>
              {tr('. We will respond within 30 days.', '. Мы ответим в течение 30 дней.')}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('9. International Data Transfers', '9. Трансграничная передача данных')}
            </h2>
            <p>
              {tr(
                '9.1. Your data may be transferred to and stored outside your country of residence. In such cases, we ensure an appropriate level of protection in compliance with applicable law.',
                '9.1. Ваши данные могут передаваться и храниться за пределами страны вашего проживания. В таких случаях мы обеспечиваем надлежащий уровень защиты в соответствии с применимым законодательством.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('10. Privacy of Minors', '10. Конфиденциальность несовершеннолетних')}
            </h2>
            <p>
              {tr(
                '10.1. The Service is not intended for individuals under 18 years of age. We do not knowingly collect personal data from minors. If we become aware that data of a minor has been collected, we will promptly delete it.',
                '10.1. Сервис не предназначен для лиц младше 18 лет. Мы сознательно не собираем персональные данные несовершеннолетних. Если нам станет известно, что были собраны данные несовершеннолетнего, мы незамедлительно удалим их.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('11. Changes to This Policy', '11. Изменения в настоящей Политике')}
            </h2>
            <p>
              {tr(
                '11.1. We may update this Policy from time to time. We will notify you of material changes by publishing the updated policy on this page. Continued use of the Service after changes constitutes acceptance of the updated policy.',
                '11.1. Мы можем периодически обновлять настоящую Политику. О существенных изменениях мы уведомим путём публикации обновлённой версии на данной странице. Продолжение использования Сервиса после внесения изменений означает ваше согласие с обновлённой Политикой.',
              )}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-white mt-6">
              {tr('12. Contact Information', '12. Контактная информация')}
            </h2>
            <p>
              {tr(
                'If you have any questions regarding this Privacy Policy, please contact us at:',
                'По всем вопросам, касающимся настоящей Политики конфиденциальности, обращайтесь по адресу:',
              )}
              <br />
              <a
                href="mailto:privacy@myscreener.com"
                className="text-[#24C4E8] hover:underline font-medium"
              >
                privacy@myscreener.com
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
